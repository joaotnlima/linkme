ALTER TABLE "links"."settings" ADD COLUMN "wallpaper_image_desktop_url" text;--> statement-breakpoint
ALTER TABLE "links"."settings" ADD COLUMN "wallpaper_dim" integer DEFAULT 40 NOT NULL;--> statement-breakpoint
ALTER TABLE "links"."settings" ADD COLUMN "wallpaper_blur" boolean DEFAULT false NOT NULL;