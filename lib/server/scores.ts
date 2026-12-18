import { challenges } from "../../challenges/index.ts";
import { getDb } from "./db.ts";

const LEADERBOARD_SIZE = 100;

/** Records a solve. Returns false if the player had already solved the challenge. */
export async function recordSolve(playerId: string, challengeId: string): Promise<boolean> {
  const { rowCount } = await getDb().query(
    "insert into solves (user_id, challenge_id) values ($1, $2) on conflict do nothing",
    [playerId, challengeId],
  );
  return rowCount === 1;
}

/** The ids of the challenges a player has solved. */
export async function getSolvedChallenges(playerId: string): Promise<string[]> {
  const { rows } = await getDb().query<{ challenge_id: string }>(
    "select challenge_id from solves where user_id = $1",
    [playerId],
  );
  return rows.map((row) => row.challenge_id);
}

export type Score = { id: string; name: string; solved: number; points: number };

/** The best players first. On equal points, whoever got there first wins. */
export async function getLeaderboard(): Promise<Score[]> {
  // Points live in the code, so hand them to the database to add up.
  const { rows } = await getDb().query<Score>(
    `select player.id, player.name, count(*)::int as solved, sum(challenge.points)::int as points
     from solves
     join unnest($1::text[], $2::int[]) as challenge(id, points) on challenge.id = solves.challenge_id
     join "user" as player on player.id = solves.user_id
     group by player.id
     order by points desc, max(solves.solved_at), player.id
     limit $3`,
    [challenges.map(({ id }) => id), challenges.map(({ points }) => points), LEADERBOARD_SIZE],
  );
  return rows;
}
