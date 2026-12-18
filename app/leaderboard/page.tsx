import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getLeaderboard } from "@/lib/server/scores";

export const metadata: Metadata = { title: "Leaderboard" };

async function Scores() {
  await connection();
  const players = await getLeaderboard();

  if (players.length === 0) {
    return (
      <p>
        Nobody has scored yet.{" "}
        <Link href="/" className="text-accent underline underline-offset-4">
          Solve a challenge
        </Link>{" "}
        to take first place.
      </p>
    );
  }
  return (
    <table className="w-full tabular-nums">
      <thead className="border-b border-line text-left text-sm text-muted">
        <tr>
          <th className="w-12 py-2 font-normal">Rank</th>
          <th className="py-2 pl-4 font-normal">Player</th>
          <th className="py-2 pl-4 text-right font-normal">Solved</th>
          <th className="py-2 pl-4 text-right font-normal">Points</th>
        </tr>
      </thead>
      <tbody>
        {players.map(({ id, name, solved, points }, index) => (
          <tr key={id} className="border-b border-line">
            <td className="py-3 text-muted">{index + 1}</td>
            <td className="py-3 pl-4 font-medium break-all">{name}</td>
            <td className="py-3 pl-4 text-right">{solved}</td>
            <td className="py-3 pl-4 text-right">{points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function LeaderboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8">
      <header className="max-w-prose space-y-2">
        <h1 className="text-2xl font-semibold">Leaderboard</h1>
        <p className="text-muted">
          These scores run on trust. The machines run on the players&apos; own computers, so a
          player could read their flag without solving the challenge. On equal points, whoever got
          there first ranks higher.
        </p>
      </header>
      <Suspense fallback={<p className="text-muted">Loading the scores</p>}>
        <Scores />
      </Suspense>
    </main>
  );
}
