import { findChallenge } from "@/challenges";
import { getPlayerId } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { isCorrectFlag } from "@/lib/server/flag";
import { isWithinLimit, tooManyRequests } from "@/lib/server/rate-limit";

const SUBMISSIONS_PER_MINUTE = 10;
const MAX_FLAG_LENGTH = 200;

async function readFlag(request: Request): Promise<string | undefined> {
  const body: unknown = await request.json().catch(() => undefined);
  if (typeof body !== "object" || body === null || !("flag" in body)) return undefined;
  if (typeof body.flag !== "string" || body.flag.length > MAX_FLAG_LENGTH) return undefined;
  return body.flag.trim();
}

/** Checks a flag and records the solve. */
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/challenges/[id]/submit">,
) {
  const challenge = findChallenge((await params).id);
  if (!challenge) return Response.json({ error: "Unknown challenge." }, { status: 404 });

  const playerId = await getPlayerId(request);
  if (!playerId) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await isWithinLimit(`submit:${playerId}`, SUBMISSIONS_PER_MINUTE))) return tooManyRequests();

  const flag = await readFlag(request);
  if (!flag) return Response.json({ error: "Enter a flag." }, { status: 400 });
  if (!isCorrectFlag(flag, playerId, challenge.id)) return Response.json({ correct: false });

  const { rowCount } = await getDb().query(
    "insert into solves (user_id, challenge_id) values ($1, $2) on conflict do nothing",
    [playerId, challenge.id],
  );
  return Response.json({ correct: true, firstSolve: rowCount === 1 });
}
