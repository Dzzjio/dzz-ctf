export type Challenge = {
  /** Also the name of the challenge's directory in vm/challenges. */
  id: string;
  title: string;
  points: number;
  briefing: string;
};

// Briefings set the scene and point at the right area. They must not name the bug.
export const challenges: Challenge[] = [
  {
    id: "backup-notes",
    title: "Backup Notes",
    points: 100,
    briefing:
      "The admin wrote a small program so that everyone can back up their own notes. It needs more rights than you have to do its job. How does it use them?",
  },
  {
    id: "log-search",
    title: "Log Search",
    points: 100,
    briefing:
      "You are on call, so you were given permission to search the server logs, and nothing else. Check exactly what you are allowed to run.",
  },
  {
    id: "tidy-up",
    title: "Tidy Up",
    points: 150,
    briefing:
      "Unfinished uploads keep disappearing from this server, even when nobody is logged in. Find out what is deleting them, and who it works for.",
  },
];

export function findChallenge(id: string): Challenge | undefined {
  return challenges.find((challenge) => challenge.id === id);
}
