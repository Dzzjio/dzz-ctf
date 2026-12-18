// Applies db/migrations/*.sql in order, each one once. Uses DATABASE_URL from the
// environment, or from .env.local.
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Client } from "pg";

const root = path.join(import.meta.dirname, "..");
const envFile = path.join(root, ".env.local");
if (!process.env.DATABASE_URL && existsSync(envFile)) process.loadEnvFile(envFile);
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");

const directory = path.join(root, "db/migrations");
const files = (await readdir(directory)).filter((file) => file.endsWith(".sql")).toSorted();

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  // One transaction: either the database ends up fully migrated, or unchanged.
  await client.query("begin");
  // Makes a second migration running at the same time wait for this one.
  await client.query("select pg_advisory_xact_lock(hashtext('dzz-ctf-migrations'))");
  await client.query("create table if not exists migrations (name text primary key)");
  for (const name of files) {
    const { rowCount } = await client.query("select from migrations where name = $1", [name]);
    if (rowCount) continue;
    await client.query(await readFile(path.join(directory, name), "utf8"));
    await client.query("insert into migrations (name) values ($1)", [name]);
    console.log(`Applied ${name}`);
  }
  await client.query("commit");
  console.log("Database is up to date");
} finally {
  await client.end();
}
