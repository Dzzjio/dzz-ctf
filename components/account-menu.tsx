"use client";

import { signOut, useSession } from "@/lib/auth-client";
import { SignInButton } from "./sign-in-button";

export function AccountMenu() {
  const { data: session, isPending } = useSession();

  if (isPending) return null;
  if (!session) return <SignInButton />;
  return (
    <div className="flex items-center gap-4 text-sm">
      <span>{session.user.name}</span>
      <button
        type="button"
        onClick={() => void signOut()}
        className="text-muted hover:text-foreground"
      >
        Sign out
      </button>
    </div>
  );
}
