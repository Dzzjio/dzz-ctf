// Runs a whole GitHub login against our auth setup, with GitHub itself faked.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createTestDatabase } from "./setup.mjs";

const BASE = "http://localhost:3988";
const db = await createTestDatabase("dzz_ctf_test_login", BASE);
const { getAuth } = await import("../lib/server/auth.ts");
const { getDb } = await import("../lib/server/db.ts");
after(() => Promise.all([db.end(), getDb().end()]));

const realFetch = globalThis.fetch;
after(() => {
  globalThis.fetch = realFetch;
});
globalThis.fetch = async (input) => {
  const url = input instanceof Request ? input.url : String(input);
  if (url === "https://github.com/login/oauth/access_token") {
    return Response.json({ access_token: "github-token", token_type: "bearer", scope: "" });
  }
  if (url === "https://api.github.com/user") {
    return Response.json({
      id: 4242,
      login: "octo-player",
      name: "Real Name",
      email: "real@example.com",
      avatar_url: "https://example.com/me.png",
    });
  }
  // Without the email permission, GitHub refuses the list of addresses.
  if (url === "https://api.github.com/user/emails") return new Response("{}", { status: 404 });
  throw new Error(`Unexpected request to ${url}`);
};

const cookiesOf = (response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

async function startLogin() {
  const response = await getAuth().handler(
    new Request(`${BASE}/api/auth/sign-in/social`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: BASE },
      body: JSON.stringify({ provider: "github", callbackURL: "/challenges/tidy-up" }),
    }),
  );
  const { url } = await response.json();
  return { github: new URL(url), cookies: cookiesOf(response) };
}

async function login() {
  const { github, cookies } = await startLogin();
  const callback = await getAuth().handler(
    new Request(
      `${BASE}/api/auth/callback/github?code=code&state=${github.searchParams.get("state")}`,
      { headers: { Cookie: cookies } },
    ),
  );
  return { github, callback };
}

test("a login asks GitHub for nothing and stores only the username", async () => {
  const { github, callback } = await login();
  assert.equal(github.origin + github.pathname, "https://github.com/login/oauth/authorize");
  assert.equal(github.searchParams.get("client_id"), "test-client-id");
  assert.equal(github.searchParams.get("redirect_uri"), `${BASE}/api/auth/callback/github`);
  assert.ok(!github.searchParams.get("scope"), github.href);

  assert.equal(callback.status, 302);
  assert.match(callback.headers.get("location"), /\/challenges\/tidy-up$/);
  const sessionCookie = callback.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith("better-auth.session_token="));
  // SameSite=Lax is what keeps other sites from submitting flags for a player.
  assert.match(sessionCookie, /HttpOnly/i);
  assert.match(sessionCookie, /SameSite=Lax/i);

  const { rows: users } = await db.query('select * from "user"');
  assert.equal(users.length, 1);
  assert.equal(users[0].name, "octo-player");
  assert.equal(users[0].email, "4242@github.invalid");
  assert.equal(users[0].image, null);
  const { rows: accounts } = await db.query("select * from account");
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].accountId, "4242");
  assert.equal(accounts[0].accessToken, null);
  assert.doesNotMatch(JSON.stringify([users, accounts]), /github-token|real@|Real Name/);
});

test("logging in again reuses the account and still stores no token", async () => {
  await login();
  const { rows } = await db.query('select "accessToken" from account join "user" on true');
  assert.deepEqual(rows, [{ accessToken: null }]);
});

test("a callback without the browser's own state cookie is refused", async () => {
  const { rows: before } = await db.query("select count(*) from session");
  const { github } = await startLogin();
  const state = github.searchParams.get("state");
  const response = await getAuth().handler(
    new Request(`${BASE}/api/auth/callback/github?code=code&state=${state}`),
  );
  assert.doesNotMatch(cookiesOf(response), /session_token=[^;]/);
  const { rows: afterwards } = await db.query("select count(*) from session");
  assert.deepEqual(afterwards, before);
});
