ALTER TABLE "links"."settings" ADD COLUMN IF NOT EXISTS "wallpaper_image_desktop_url" text;--> statement-breakpoint
ALTER TABLE "links"."settings" ADD COLUMN IF NOT EXISTS "wallpaper_dim" integer DEFAULT 40 NOT NULL;--> statement-breakpoint
ALTER TABLE "links"."settings" ADD COLUMN IF NOT EXISTS "wallpaper_blur" boolean DEFAULT false NOT NULL;