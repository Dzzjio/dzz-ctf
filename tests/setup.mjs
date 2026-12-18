// Gives the tests their own settings and an empty database, next to the
// development one. Needs `docker compose up -d`.
import { execFileSync } from "node:child_process";
import { createHmac, randomUUID } from "node:crypto";
import path from "node:path";
import { Client, Pool } from "pg";

export const root = path.join(import.meta.dirname, "..");
const SERVER = "postgres://dzz_ctf:local-development-only@127.0.0.1:5434";

/** Creates an empty, migrated database and points process.env at it. */
export async function createTestDatabase(name, baseUrl) {
  const admin = new Client({ connectionString: `${SERVER}/dzz_ctf` });
  await admin.connect();
  await admin.query(`drop database if exists ${name} with (force)`);
  await admin.query(`create database ${name}`);
  await admin.end();

  Object.assign(process.env, {
    DATABASE_URL: `${SERVER}/${name}`,
    BETTER_AUTH_SECRET: "test-only-session-secret-0123456789",
    BETTER_AUTH_URL: baseUrl,
    FLAG_SECRET: "test-only-flag-secret-0123456789abc",
    GITHUB_CLIENT_ID: "test-client-id",
    GITHUB_CLIENT_SECRET: "test-client-secret",
  });
  execFileSync("node", [path.join(root, "db/migrate.mjs")]);
  return new Pool({ connectionString: process.env.DATABASE_URL, application_name: "tests" });
}

/** Adds a player with a session, and returns their id and session cookie. */
export async function createPlayer(db, { expiresIn = "1 hour" } = {}) {
  const id = randomUUID();
  const token = randomUUID();
  await db.query(`insert into "user" (id, name, email, "emailVerified") values ($1, $1, $1, false)`, [
    id,
  ]);
  await db.query(
    `insert into session (id, token, "userId", "expiresAt", "updatedAt")
     values ($1, $1, $2, now() + $3::interval, now())`,
    [token, id, expiresIn],
  );
  return { id, cookie: signCookie(token, process.env.BETTER_AUTH_SECRET) };
}

export function signCookie(token, secret) {
  const signature = createHmac("sha256", secret).update(token).digest("base64");
  return `better-auth.session_token=${encodeURIComponent(`${token}.${signature}`)}`;
}
