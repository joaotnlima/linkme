import "server-only";
import { lookup as resolve, type LookupAddress } from "node:dns";
import http, { type IncomingMessage } from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { pipeline, Transform, type Readable } from "node:stream";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";

/**
 * SSRF guard: visitors and owners give us addresses to read, and none of them may lead inside.
 * Only public internet addresses are reached, on every hop of a redirect chain, and the check
 * is made on the very address the connection uses. Checking a name first and letting `fetch`
 * look it up again would let it answer something else the second time.
 */
const closed = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
] as const) closed.addSubnet(net, bits, "ipv4");
// The rest of IPv6 is never public: loopback, private, link-local, and IPv4 written as IPv6.
const publicV6 = new BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
const closedV6 = new BlockList();
// Tunnels to IPv4 (Teredo, 6to4) and addresses reserved for documentation.
for (const [net, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as const) closedV6.addSubnet(net, bits, "ipv6");

export function isPublicAddress(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) return !closed.check(ip, "ipv4");
  return v === 6 && publicV6.check(ip, "ipv6") && !closedV6.check(ip, "ipv6");
}

/** Looks a name up and refuses it if any of its addresses is not public. */
export const publicLookup: LookupFunction = (host, options, done) => {
  resolve(host, { ...options, all: true }, (err, found) => {
    const list = found as LookupAddress[] | undefined;
    if (err || !list?.length) return done(err ?? new Error("Unresolvable host"), "", 0);
    if (!list.every((a) => isPublicAddress(a.address))) return done(new Error("Non-public address"), "", 0);
    if (options.all) done(null, list);
    else done(null, list[0].address, list[0].family);
  });
};

/** What can be told without connecting. An address written as a number never goes through a lookup. */
function checkUrl(raw: string): URL {
  const u = new URL(raw);
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Only http(s) URLs are fetched");
  if (u.username || u.password) throw new Error("Credentials in URLs are not allowed");
  const host = u.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (host === "localhost" || /\.(localhost|local|internal)$/.test(host)) throw new Error("Internal host");
  if (isIP(host) && !isPublicAddress(host)) throw new Error("Non-public address");
  return u;
}

/** For addresses we store or show. To read one, use `safeFetch`: it checks again as it connects. */
export async function assertPublicUrl(raw: string): Promise<URL> {
  const u = checkUrl(raw);
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (!isIP(host)) await new Promise<void>((ok, no) => publicLookup(host, { all: true }, (err) => (err ? no(err) : ok())));
  return u;
}

type Init = Pick<RequestInit, "method" | "headers" | "signal" | "cache">; // nothing is cached here
const MAX_BYTES = 25 * 1024 * 1024;
const unpack: Record<string, (() => Transform) | undefined> = { gzip: createGunzip, "x-gzip": createGunzip, deflate: createInflate, br: createBrotliDecompress };

/** Not `Readable.toWeb`: in Node 22 it throws outside any promise when the reader cancels. */
function toWeb(from: Readable): ReadableStream<Uint8Array> {
  const parts = from[Symbol.asyncIterator]();
  return new ReadableStream({
    async pull(to) {
      const { value, done } = await parts.next();
      if (done) to.close();
      else to.enqueue(new Uint8Array(value));
    },
    cancel() { from.destroy(); },
  });
}

function toResponse(url: URL, res: IncomingMessage, method: string): Response {
  const headers = new Headers();
  for (const [k, v] of Object.entries(res.headers)) for (const one of [v ?? []].flat()) headers.append(k, one);
  const status = res.statusCode ?? 502;
  const packing = unpack[(headers.get("content-encoding") ?? "").toLowerCase()];
  let body: Readable | null = null;
  if (method === "HEAD" || [204, 205, 304].includes(status)) res.resume();
  else {
    let size = 0;
    const limit = new Transform({ transform(part, _, next) { next((size += part.length) > MAX_BYTES ? new Error("Too large") : null, part); } });
    // An error on the way ends `limit`, and with it whoever is reading.
    if (packing) pipeline(res, packing(), limit, () => {});
    else pipeline(res, limit, () => {});
    body = limit;
    if (packing) for (const h of ["content-encoding", "content-length"]) headers.delete(h);
  }
  const out = new Response(body && toWeb(body), { status, headers });
  Object.defineProperty(out, "url", { value: url.toString() });
  return out;
}

/** One request, no redirects. An object so that tests can stand in for the web. */
export const outgoing = {
  send: (url: URL, { method = "GET", headers, signal }: Init): Promise<Response> =>
    new Promise((ok, no) => {
      const sent = Object.fromEntries(new Headers(headers));
      const req = (url.protocol === "https:" ? https : http).request(
        url,
        { method, headers: { "accept-encoding": "gzip, deflate, br", ...sent }, signal: signal ?? undefined, lookup: publicLookup, agent: false },
        (res) => { try { ok(toResponse(url, res, method)); } catch (e) { res.destroy(); no(e); } },
      );
      req.setTimeout(30_000, () => req.destroy(new Error("Timed out")));
      req.on("error", no).end();
    }),
};

/** Like `fetch`, for public addresses only. The guard covers every redirect hop (max 3). */
export async function safeFetch(raw: string, init: Init & { maxRedirects?: number } = {}): Promise<Response> {
  const { maxRedirects = 3, ...rest } = init;
  let url = checkUrl(raw);
  for (let hop = 0; ; hop++) {
    const res = await outgoing.send(url, rest);
    if (![301, 302, 303, 307, 308].includes(res.status)) return res;
    await res.body?.cancel().catch(() => {});
    const loc = res.headers.get("location");
    if (!loc || hop === maxRedirects) throw new Error("Too many redirects");
    url = checkUrl(new URL(loc, url).toString());
  }
}
