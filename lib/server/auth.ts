import { betterAuth } from "better-auth";
import { getSessionCookie } from "better-auth/cookies";
import { getDb } from "./db.ts";
import { requireEnv } from "./env.ts";

function createAuth() {
  return betterAuth({
    database: getDb(),
    secret: requireEnv("BETTER_AUTH_SECRET", 32),
    baseURL: requireEnv("BETTER_AUTH_URL"),
    socialProviders: {
      github: {
        clientId: process.env.GITHUB_CLIENT_ID ?? "",
        clientSecret: process.env.GITHUB_CLIENT_SECRET ?? "",
        // Ask for no permissions. GitHub then only shares the public profile.
        disableDefaultScope: true,
        // Keep only the username. Better Auth needs a unique email address, so
        // make one up instead of storing a real one.
        mapProfileToUser: (profile) => ({
          name: profile.login,
          email: `${profile.id}@github.invalid`,
          emailVerified: false,
          image: undefined,
        }),
      },
    },
    account: { updateAccountOnSignIn: false },
    databaseHooks: {
      account: {
        create: {
          // We never call GitHub again after the login, so don't keep the keys to it.
          before: async (account) => ({
            data: { ...account, accessToken: null, refreshToken: null, idToken: null },
          }),
        },
      },
    },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  auth ??= createAuth();
  return auth;
}

/** The id of the signed-in player, or undefined. */
export async function getPlayerId(headers: Headers): Promise<string | undefined> {
  // Guests need no database. Preview deployments, for example, have none.
  if (!getSessionCookie(headers)) return undefined;
  const session = await getAuth().api.getSession({
    headers,
    // Only /api/auth can renew the cookie along with the session.
    query: { disableRefresh: true },
  });
  return session?.user.id;
}
