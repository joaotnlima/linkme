/**
 * Attribution footer. The "made by" link is intentionally hardcoded: the license
 * (see LICENSE, clause 2) requires it on every public deployment. Restyle, don't remove.
 * `credit={false}` exists only for the author's own hosted service: the copyright holder
 * is not bound by the license, everyone else is.
 */
export function MadeBy({ footer, credit = true }: { footer: string | null; credit?: boolean }) {
  if (!credit && !footer) return null;
  return (
    <footer className="mt-8 flex flex-col items-center gap-1 text-center text-xs text-muted">
      {footer ? <span>{footer}</span> : null}
      {credit ? <span>
        open sourced by{" "}
        <a href="https://github.com/joaotnlima/linkme/" rel="author noopener" className="font-semibold text-ink underline-offset-2 hover:underline">

          joaotnlima
        </a>
      </span> : null}
    </footer>
  );
}
