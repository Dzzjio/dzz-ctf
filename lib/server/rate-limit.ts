import { getDb } from "./db.ts";

const WINDOW_SECONDS = 60;

/**
 * Counts a request and returns whether it is within `limit` per minute. Counted in
 * the database, because serverless functions don't share memory.
 */
export async function isWithinLimit(key: string, limit: number): Promise<boolean> {
  const { rows } = await getDb().query<{ count: number }>(
    `insert into rate_limits as r (key, window_start, count)
     values ($1, now(), 1)
     on conflict (key) do update set
       count = case when r.window_start <= now() - make_interval(secs => $2)
                    then 1 else r.count + 1 end,
       window_start = case when r.window_start <= now() - make_interval(secs => $2)
                           then now() else r.window_start end
     returning count`,
    [key, WINDOW_SECONDS],
  );
  return rows[0].count <= limit;
}

export function tooManyRequests(): Response {
  return Response.json(
    { error: "Too many attempts. Wait a minute." },
    { status: 429, headers: { "Retry-After": String(WINDOW_SECONDS) } },
  );
}
