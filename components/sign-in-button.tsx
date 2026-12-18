"use client";

import { useState } from "react";
import { signIn } from "@/lib/auth-client";

export function SignInButton() {
  const [failed, setFailed] = useState(false);

  async function start() {
    setFailed(false);
    const page = window.location.pathname;
    const { error } = await signIn.social({
      provider: "github",
      callbackURL: page,
      errorCallbackURL: page,
    });
    if (error) setFailed(true);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={start}
        className="rounded border border-line px-3 py-1.5 text-sm hover:border-accent hover:text-accent"
      >
        Sign in with GitHub
      </button>
      {failed && <p className="text-sm text-muted">Sign-in is not available right now.</p>}
    </div>
  );
}
