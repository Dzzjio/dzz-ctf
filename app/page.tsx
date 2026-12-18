import { headers } from "next/headers";
import { Suspense } from "react";
import { ChallengeMenu } from "@/components/challenge-menu";
import { HeadScreen } from "@/components/head-screen";
import { getPlayerId } from "@/lib/server/auth";
import { getSolvedChallenges } from "@/lib/server/scores";

async function PlayerChallengeMenu() {
  const playerId = await getPlayerId(await headers());
  return <ChallengeMenu solved={playerId ? await getSolvedChallenges(playerId) : []} />;
}

export default function Home() {
  return (
    <main className="flex flex-col gap-8 py-8">
      <header className="mx-auto w-full max-w-4xl space-y-4 px-4">
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Become root on a Linux machine that runs in your browser
        </h1>
        <p className="max-w-prose text-muted">
          Each challenge boots a real 32-bit Linux machine inside this tab. You log in as an
          ordinary user and look for the mistake that lets you take over. Break anything you like:
          the machine is gone when you close the tab.
        </p>
      </header>
      <div className="px-4">
        <HeadScreen>
          <Suspense fallback={<ChallengeMenu solved={[]} />}>
            <PlayerChallengeMenu />
          </Suspense>
        </HeadScreen>
      </div>
    </main>
  );
}
