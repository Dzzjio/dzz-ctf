"use client";

import { useRouter } from "next/navigation";
import { signOut, useSession } from "@/lib/auth-client";
import { SignInButton } from "./sign-in-button";

export function AccountMenu() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  async function leave() {
    await signOut();
    // Clears the player's solved marks from the challenge menu.
    router.refresh();
  }

  if (isPending) return null;
  if (!session) return <SignInButton />;
  return (
    <div className="flex items-center gap-4 text-sm">
      <span>{session.user.name}</span>
      <button
        type="button"
        onClick={leave}
        className="text-muted hover:text-foreground"
      >
        Sign out
      </button>
    </div>
  );
}
