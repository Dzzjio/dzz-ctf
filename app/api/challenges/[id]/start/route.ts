import { findChallenge } from "@/challenges";
import { getPlayerId } from "@/lib/server/auth";
import { createFlag } from "@/lib/server/flag";
import { isWithinLimit, tooManyRequests } from "@/lib/server/rate-limit";

const STARTS_PER_MINUTE = 20;

/** Gives the signed-in player their own flag, to be put into their VM. */
export async function POST(request: Request, { params }: RouteContext<"/api/challenges/[id]/start">) {
  const challenge = findChallenge((await params).id);
  if (!challenge) return Response.json({ error: "Unknown challenge." }, { status: 404 });

  const playerId = await getPlayerId(request.headers);
  if (!playerId) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await isWithinLimit(`start:${playerId}`, STARTS_PER_MINUTE))) return tooManyRequests();

  return Response.json(
    { flag: createFlag(playerId, challenge.id) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
