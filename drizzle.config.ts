import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./packages/core/lib/db/schema.ts",
  out: "./packages/core/drizzle",
  dialect: "postgresql",
  schemaFilter: ["links"],
  // Keep this app's migration ledger in its OWN schema, isolated from the default
  // `drizzle` schema (which the platform's yolink migrations once shared, polluting it).
  migrations: { schema: "drizzle_links" },
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgres://localhost:5432/unused",
  },
});
