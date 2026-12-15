"use client";

/* eslint-disable @next/next/no-img-element */
import { useState, type ReactNode } from "react";
import type { Feed, Post } from "@/lib/db/schema";
import { addPostByUrl, deleteFeed, deletePost, moveFeed, refetchPost, syncInstagram, updatePost, upsertFeed } from "@/lib/actions";
import { ActionButton, ActionForm, Field, Status, Toggle, inputCls } from "./ui";
import { hostOf } from "@/lib/slug";

const sectionCls = "text-xs font-semibold uppercase tracking-[0.08em] text-muted pt-3 px-1";
const cardCls = "rounded-2xl border border-line bg-card p-4 flex flex-col gap-3";

/** Feeds manager: list of feeds, add/edit feed + add/edit post, Instagram sync.
 *  Self-contained (its own server actions) — not part of the settings form. */
export function FeedsPanel({ feeds, posts, hasInstagram }: { feeds: Feed[]; posts: Post[]; hasInstagram: boolean }) {
  const [feedEditing, setFeedEditing] = useState<Feed | "new" | null>(null);
  const [postEditing, setPostEditing] = useState<Post | null>(null);

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between"><span className={sectionCls}>Feeds</span><button type="button" onClick={() => setFeedEditing("new")} className="h-8 px-2.5 rounded-lg border border-line bg-card text-[13px] font-semibold cursor-pointer">+ Add feed</button></div>
      {feeds.length === 0 ? <p className="text-sm text-muted px-1">No feeds. Add one to show your latest posts under the links.</p> : null}
      {feeds.map((f, i) => {
        const list = posts.filter((p) => p.feedId === f.id);
        return (
          <div key={f.id} className={`${cardCls} ${f.enabled ? "" : "opacity-70"}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{f.title}</span>
              <span className="text-xs text-muted">{f.source === "instagram_graph" ? `Instagram sync${hasInstagram ? "" : " · token missing"}` : "paste URLs"} · {f.style}{f.enabled ? "" : " · hidden"}</span>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button type="button" onClick={() => setFeedEditing(f)} className="h-9 px-3 rounded-xl border border-line text-[13px] font-semibold cursor-pointer">Edit</button>
              <ActionButton run={() => moveFeed(f.id, "up")} className={`h-9 w-9 rounded-xl border border-line text-[13px] ${i === 0 ? "invisible" : ""}`}>▲</ActionButton>
              <ActionButton run={() => moveFeed(f.id, "down")} className={`h-9 w-9 rounded-xl border border-line text-[13px] ${i === feeds.length - 1 ? "invisible" : ""}`}>▼</ActionButton>
              {f.source === "instagram_graph" ? <ActionButton run={() => syncInstagram(f.id)} className="h-9 px-3 rounded-xl border border-line text-[13px] font-semibold">Sync now</ActionButton> : null}
              <ActionButton run={() => deleteFeed(f.id)} confirm={`Delete feed "${f.title}" and its ${list.length} posts?`} className="h-9 px-3 rounded-xl text-[13px] font-semibold text-[#B45309]">Delete</ActionButton>
            </div>
            {f.source === "manual" ? (
              <ActionForm action={addPostByUrl} className="flex gap-2">
                {(state, pending) => (
                  <div className="flex flex-col gap-1.5 w-full">
                    <div className="flex gap-2">
                      <input type="hidden" name="feedId" value={f.id} />
                      <input name="url" type="url" required placeholder="Paste a post URL" className={inputCls} />
                      <button type="submit" disabled={pending} className="h-12 px-4 rounded-xl bg-ink text-bg font-semibold shrink-0 disabled:opacity-60 cursor-pointer">{pending ? "Fetching…" : "Add"}</button>
                    </div>
                    <Status state={state} />
                  </div>
                )}
              </ActionForm>
            ) : null}
            <div className="rounded-2xl border border-line bg-bg overflow-hidden">
              {list.length === 0 ? <p className="p-3.5 text-sm text-muted">No posts yet.</p> : null}
              {list.map((p, j) => (
                <div key={p.id} className={`flex items-center gap-3 p-3 ${j ? "border-t border-line" : ""} ${p.enabled ? "" : "opacity-60"}`}>
                  <div className="w-10 h-10 rounded-lg bg-tile overflow-hidden shrink-0">{p.imageUrl ? <img src={p.imageUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : null}</div>
                  <button type="button" onClick={() => setPostEditing(p)} className="flex-1 min-w-0 text-left flex flex-col cursor-pointer">
                    <span className="text-sm font-medium truncate">{p.title || p.excerpt || p.url}</span>
                    <span className={`text-xs ${!p.title && !p.excerpt ? "text-[#B45309]" : "text-muted"}`}>
                      {hostOf(p.url)}{p.publishedAt ? ` · ${p.publishedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""} · {p.source === "og" ? "preview fetched" : p.source === "instagram_graph" ? "synced" : !p.title && !p.excerpt ? "preview blocked — add a title" : "manual"}
                    </span>
                  </button>
                  <ActionButton run={() => deletePost(p.id)} confirm="Remove this post from the feed?" className="w-9 h-9 rounded-lg text-muted">✕</ActionButton>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {feedEditing ? (
        <Modal onClose={() => setFeedEditing(null)} title={feedEditing === "new" ? "New feed" : "Edit feed"}>
          <ActionForm action={upsertFeed} className="flex flex-col gap-3.5" onDone={(r) => { if (r.ok) setFeedEditing(null); }}>
            {(state, pending) => {
              const f = feedEditing === "new" ? null : feedEditing;
              return (
                <>
                  {f ? <input type="hidden" name="id" value={f.id} /> : null}
                  <Field label="Title (shown on the page)" name="title"><input id="title" name="title" required maxLength={60} defaultValue={f?.title ?? ""} placeholder="Latest on LinkedIn" className={inputCls} /></Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Source" name="source">
                      <select id="source" name="source" defaultValue={f?.source ?? "manual"} className={inputCls}><option value="manual">Paste URLs (any site)</option><option value="instagram_graph">Instagram sync</option></select>
                    </Field>
                    <Field label="Style" name="style">
                      <select id="style" name="style" defaultValue={f?.style ?? "cards"} className={inputCls}><option value="cards">List (title · date)</option><option value="grid">Image grid (3 columns)</option><option value="carousel">Carousel (swipe sideways)</option><option value="showcase">Showcase (first item featured)</option></select>
                    </Field>
                  </div>
                  <Toggle name="enabled" defaultChecked={f?.enabled ?? true} label="Show on the page" />
                  <button type="submit" disabled={pending} className="h-12 rounded-2xl bg-accent text-white font-semibold disabled:opacity-60 cursor-pointer">{pending ? "Saving…" : "Save"}</button>
                  <Status state={state} />
                </>
              );
            }}
          </ActionForm>
        </Modal>
      ) : null}

      {postEditing ? (
        <Modal onClose={() => setPostEditing(null)} title="Edit post">
          <ActionForm action={updatePost} className="flex flex-col gap-3.5" onDone={(r) => { if (r.ok) setPostEditing(null); }}>
            {(state, pending) => (
              <>
                <input type="hidden" name="id" value={postEditing.id} />
                <Field label="Post URL" name="url"><input id="url" name="url" type="text" inputMode="url" required defaultValue={postEditing.url} className={inputCls} /></Field>
                <Field label="Title" name="title"><input id="title" name="title" maxLength={200} defaultValue={postEditing.title ?? ""} className={inputCls} /></Field>
                <Field label="Excerpt" name="excerpt"><textarea id="excerpt" name="excerpt" rows={3} maxLength={400} defaultValue={postEditing.excerpt ?? ""} className={`${inputCls} h-auto py-3`} /></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Image URL" name="imageUrl"><input id="imageUrl" name="imageUrl" type="url" defaultValue={postEditing.imageUrl ?? ""} className={inputCls} /></Field>
                  <Field label="…or upload an image" name="image"><input id="image" name="image" type="file" accept="image/*" className="h-12 w-full text-sm file:mr-3 file:h-12 file:px-3 file:rounded-xl file:border file:border-line file:bg-card file:text-ink file:font-semibold" /></Field>
                </div>
                <p className="text-xs text-muted">LinkedIn hides post previews from non-browsers; a screenshot of the post works well as the image.</p>
                <Toggle name="enabled" defaultChecked={postEditing.enabled} label="Show in feed" />
                {postEditing.platform === "youtube" ? <Toggle name="autoplay" defaultChecked={postEditing.autoplay} label="Autoplay (muted) when the page loads" /> : null}
                <div className="flex gap-2">
                  <button type="submit" disabled={pending} className="flex-1 h-12 rounded-2xl bg-accent text-white font-semibold disabled:opacity-60 cursor-pointer">{pending ? "Saving…" : "Save"}</button>
                  <ActionButton run={() => refetchPost(postEditing.id).then((r) => { if (r.ok) setPostEditing(null); return r; })} className="h-12 px-4 rounded-2xl border border-line font-semibold">Re-fetch preview</ActionButton>
                </div>
                <p className="text-xs text-muted">Save first if you changed the URL, then re-fetch.</p>
                <Status state={state} />
              </>
            )}
          </ActionForm>
        </Modal>
      ) : null}
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-30 flex items-end md:items-center md:justify-center bg-black/55" onClick={onClose}>
      <div className="w-full md:max-w-lg max-h-[92dvh] overflow-y-auto bg-card text-ink rounded-t-3xl md:rounded-2xl p-4 pb-8 md:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3"><h2 className="text-lg font-bold">{title}</h2><button type="button" onClick={onClose} aria-label="Close" className="w-10 h-10 rounded-full bg-bg cursor-pointer">✕</button></div>
        {children}
      </div>
    </div>
  );
}
