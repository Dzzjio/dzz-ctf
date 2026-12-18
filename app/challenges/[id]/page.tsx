import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { challenges, findChallenge } from "@/challenges";
import { FlagForm } from "@/components/flag-form";
import { VmTerminal } from "@/components/vm-terminal";

// Every page is built ahead of time. Without this, an unknown challenge would
// answer with status 200 instead of 404.
export const ensureStatic = "navigation";
// The whole page depends on the id, so there is no shared part to show early.
export const instant = false;

export function generateStaticParams() {
  return challenges.map(({ id }) => ({ id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/challenges/[id]">): Promise<Metadata> {
  const challenge = findChallenge((await params).id);
  return { title: challenge?.title };
}

export default async function ChallengePage({ params }: PageProps<"/challenges/[id]">) {
  const challenge = findChallenge((await params).id);
  if (!challenge) notFound();

  return (
    <main className="flex w-full flex-col gap-6 py-8">
      <div className="mx-auto grid w-full max-w-4xl gap-6 px-4 md:grid-cols-[1fr_20rem] md:gap-12">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold">{challenge.title}</h1>
          <p className="font-mono text-sm text-muted">{challenge.points} points</p>
          <p className="max-w-prose">{challenge.briefing}</p>
          <p className="text-muted">
            Become root and read <code>/root/flag.txt</code>.
          </p>
        </header>
        <FlagForm key={challenge.id} challengeId={challenge.id} points={challenge.points} />
      </div>
      <div className="px-4">
        <VmTerminal key={challenge.id} challengeId={challenge.id} />
      </div>
    </main>
  );
}
