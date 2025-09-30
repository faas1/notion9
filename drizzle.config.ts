import { defineConfig } from "drizzle-kit";

// Database URL is optional - we use JSON file storage as fallback
const databaseUrl = process.env.DATABASE_URL || "postgresql://localhost:5432/notionclone";

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
});
