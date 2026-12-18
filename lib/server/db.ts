import { Pool } from "pg";
import { requireEnv } from "./env.ts";

let pool: Pool | undefined;

export function getDb(): Pool {
  pool ??= new Pool({ connectionString: requireEnv("DATABASE_URL"), max: 5 });
  return pool;
}
