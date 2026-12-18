import Link from "next/link";
import { challenges } from "@/challenges";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8">
      <header className="max-w-prose space-y-2">
        <h1 className="text-2xl font-semibold">Challenges</h1>
        <p className="text-muted">
          Practise Linux privilege escalation on real 32-bit machines that run inside this tab. You
          start as an ordinary user. Become root and read <code>/root/flag.txt</code>.
        </p>
      </header>
      <ul className="divide-y divide-line border-y border-line">
        {challenges.map(({ id, title, points }) => (
          <li key={id}>
            <Link
              href={`/challenges/${id}`}
              className="flex items-baseline justify-between gap-4 py-4 hover:text-accent"
            >
              <span className="font-medium">{title}</span>
              <span className="font-mono text-sm text-muted">{points} points</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
