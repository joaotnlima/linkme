"use client";

import { useState } from "react";
import type { Feed, Link, Post, Settings } from "@/lib/db/schema";
import { updateSettings } from "@/lib/actions";
import { ActionForm, Status } from "./ui";
import { BannerImage } from "./BannerImage";
import { WallpaperImage } from "./WallpaperImage";
import { LivePreview } from "./LivePreview";
import { ProfilePhotoForm } from "./ProfilePhotoForm";
import { ContentFields } from "./ContentFields";
import { DesignFields } from "./DesignFields";
import { FeedsPanel } from "./FeedsPanel";

type Props = { settings: Settings; feeds: Feed[]; links: Link[]; posts: Post[]; hasInstagram: boolean };

/**
 * Standalone Look admin: Content | Design tabs + a live preview. Composed from the
 * same panels the engine exports (ProfilePhotoForm, ContentFields, DesignFields,
 * FeedsPanel, LivePreview) so a host can rearrange them into its own layout.
 */
export function LookAdmin({ settings, feeds, links, posts, hasInstagram }: Props) {
  const [tab, setTab] = useState<"content" | "design">("content");

  return (
    <div className="look-wide xl:grid xl:grid-cols-[minmax(0,1fr)_490px] xl:gap-8 xl:items-start">
      <div className="flex flex-col gap-3 min-w-0">
        <div className="flex gap-1 bg-card border border-line rounded-full p-1 self-start text-sm font-semibold">
          <button type="button" onClick={() => setTab("content")} aria-current={tab === "content"} className={`h-9 px-5 rounded-full cursor-pointer ${tab === "content" ? "bg-ink text-bg" : "text-muted"}`}>Content</button>
          <button type="button" onClick={() => setTab("design")} aria-current={tab === "design"} className={`h-9 px-5 rounded-full cursor-pointer ${tab === "design" ? "bg-ink text-bg" : "text-muted"}`}>Design</button>
        </div>

        {tab === "content" ? <ProfilePhotoForm settings={settings} /> : null}
        {tab === "design" ? <BannerImage url={settings.bannerUrl} videoUrl={settings.bannerVideoUrl} /> : null}
        {tab === "design" ? <WallpaperImage url={settings.wallpaperImageUrl} desktopUrl={settings.wallpaperImageDesktopUrl} active={settings.wallpaper === "image"} dark={settings.themeDefault === "dark"} dim={settings.wallpaperDim} blur={settings.wallpaperBlur} /> : null}

        <ActionForm id="look-form" action={updateSettings} className="flex flex-col gap-3.5">
          {(state, pending) => {
            const f = state && !state.ok ? state.fields ?? {} : {};
            return (
              <>
                <div className={tab === "content" ? "" : "hidden"}><ContentFields settings={settings} links={links} errors={f} /></div>
                <div className={tab === "design" ? "" : "hidden"}><DesignFields settings={settings} /></div>
                <div className="flex items-center gap-3 pt-1"><button type="submit" disabled={pending} className="h-12 px-5 rounded-2xl bg-accent text-white font-semibold disabled:opacity-60 cursor-pointer">{pending ? "Saving…" : "Save & publish"}</button><Status state={state} /></div>
              </>
            );
          }}
        </ActionForm>

        {tab === "content" ? <FeedsPanel feeds={feeds} posts={posts} hasInstagram={hasInstagram} /> : null}
      </div>
      <aside className="hidden xl:block xl:sticky xl:top-4">
        <LivePreview settings={settings} links={links} feeds={feeds} posts={posts} />
      </aside>
    </div>
  );
}
