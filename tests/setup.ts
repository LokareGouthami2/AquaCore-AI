import { config } from "dotenv";
import path from "path";

// vitest doesn't auto-load .env like Next.js does — load it explicitly so
// tests that touch Prisma/the real dev database pick up DATABASE_URL etc.
config({ path: path.resolve(__dirname, "../.env") });
