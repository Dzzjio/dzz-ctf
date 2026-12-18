import { Pool } from "pg";
import { requireEnv } from "./env.ts";

let pool: Pool | undefined;

export function getDb(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: requireEnv("DATABASE_URL"), max: 5 });
    // Neon closes idle connections when it goes to sleep. The pool replaces them,
    // but without a listener the error would stop the whole process.
    pool.on("error", (error) => console.warn("Lost an idle database connection:", error.message));
  }
  return pool;
}
