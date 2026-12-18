import Link from "next/link";
import { challenges } from "@/challenges";

/** The list of challenges, made to look like the boot menu of a computer. */
export function ChallengeMenu({ solved }: { solved: string[] }) {
  return (
    <nav
      aria-labelledby="menu-title"
      className="w-[632px] max-w-full overflow-y-auto font-mono xl:h-[456px] xl:py-8"
    >
      <h2 id="menu-title" className="px-4 pb-6">
        Choose a machine to boot
      </h2>
      <ul>
        {challenges.map(({ id, title, points }) => (
          <li key={id}>
            <Link
              href={`/challenges/${id}`}
              className="flex flex-wrap items-baseline gap-x-6 px-4 py-3 outline-none hover:bg-foreground hover:text-terminal focus-visible:bg-foreground focus-visible:text-terminal"
            >
              <span className="grow">{title}</span>
              {solved.includes(id) && <span>Solved</span>}
              <span>{points} points</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
