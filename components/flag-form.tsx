"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { submitFlag } from "@/lib/challenge-api";

type Props = { challengeId: string; points: number };

export function FlagForm({ challengeId, points }: Props) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [flag, setFlag] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setIsSending(true);
    setMessage("");
    const result = await submitFlag(challengeId, flag);
    setIsSending(false);

    if ("error" in result) setMessage(result.error);
    else if (!result.correct) setMessage("That is not your flag for this challenge.");
    else if (!result.firstSolve) setMessage("Correct, but you had already solved this one.");
    else {
      setMessage(`Correct! You earned ${points} points.`);
      // The challenge menu and the leaderboard have changed.
      router.refresh();
    }
  }

  if (isPending) return null;
  if (!session) {
    return (
      <p className="text-sm text-muted">
        You can play without an account. To earn points, sign in before you boot the VM.
        The leaderboard then shows your GitHub username.
      </p>
    );
  }
  return (
    <form onSubmit={submit} className="space-y-2 text-sm">
      <label htmlFor="flag" className="block font-medium">
        Found the flag?
      </label>
      <div className="flex gap-2">
        <input
          id="flag"
          value={flag}
          onChange={(event) => setFlag(event.target.value)}
          placeholder="FLAG{...}"
          required
          maxLength={200}
          autoComplete="off"
          spellCheck={false}
          className="w-full min-w-0 rounded border border-line bg-transparent px-3 py-1.5 font-mono placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={isSending}
          className="rounded bg-accent px-4 py-1.5 font-medium text-background hover:brightness-110 disabled:opacity-60"
        >
          Submit
        </button>
      </div>
      <output htmlFor="flag" className="block min-h-5">
        {message}
      </output>
    </form>
  );
}
