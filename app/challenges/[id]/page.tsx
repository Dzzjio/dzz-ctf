import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { challenges, findChallenge } from "@/challenges";
import { VmTerminal } from "@/components/vm-terminal";

// Placeholder until flags are generated per player on the server.
const DUMMY_FLAG = "FLAG{dummy-flag-until-accounts-exist}";

export function generateStaticParams() {
  return challenges.map(({ id }) => ({ id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/challenges/[id]">): Promise<Metadata> {
  const challenge = findChallenge((await params).id);
  return { title: challenge ? `${challenge.title} | dzz-ctf` : "dzz-ctf" };
}

export default async function ChallengePage({ params }: PageProps<"/challenges/[id]">) {
  const challenge = findChallenge((await params).id);
  if (!challenge) notFound();

  return (
    <main className="flex w-full flex-col gap-6 px-4 py-12">
      <header className="mx-auto w-full max-w-4xl space-y-2">
        <Link href="/" className="text-sm text-muted hover:text-foreground">
          All challenges
        </Link>
        <h1 className="text-2xl font-semibold">{challenge.title}</h1>
        <p className="font-mono text-sm text-muted">{challenge.points} points</p>
        <p className="max-w-prose">{challenge.briefing}</p>
        <p className="text-muted">
          Become root and read <code>/root/flag.txt</code>.
        </p>
      </header>
      <VmTerminal key={challenge.id} challengeId={challenge.id} flag={DUMMY_FLAG} />
    </main>
  );
}
