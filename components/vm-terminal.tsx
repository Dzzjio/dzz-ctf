"use client";

import "@xterm/xterm/css/xterm.css";
import { useEffect, useRef, useState } from "react";
import { bootVm } from "@/lib/vm/boot";
import type { ChallengeInput } from "@/lib/vm/machine";

type Status =
  | { name: "off" }
  | { name: "downloading"; bytes: number }
  | { name: "running" }
  | { name: "failed"; message: string };

function statusText(status: Status): string {
  switch (status.name) {
    case "off":
      return "Powered off";
    case "downloading":
      return `Downloading and starting: ${(status.bytes / 1e6).toFixed(1)} MB`;
    case "running":
      return "Running";
    case "failed":
      return status.message;
  }
}

export function VmTerminal({ challengeId, flag }: ChallengeInput) {
  const container = useRef<HTMLDivElement>(null);
  const shutDown = useRef<() => void>(() => {});
  const [status, setStatus] = useState<Status>({ name: "off" });

  // Leaving the page must stop the VM, or it keeps a CPU core busy.
  useEffect(() => () => shutDown.current(), []);

  async function start() {
    shutDown.current();
    setStatus({ name: "downloading", bytes: 0 });

    let cancelled = false;
    const cleanups: (() => void)[] = [];
    shutDown.current = () => {
      cancelled = true;
      for (const cleanup of cleanups) cleanup();
    };

    try {
      const { Terminal } = await import("@xterm/xterm");
      if (cancelled || !container.current) return;

      // Fixed at 80x24: a serial line cannot tell the guest about a resize.
      const terminal = new Terminal({
        cols: 80,
        rows: 24,
        cursorBlink: true,
        fontSize: 14,
        // Shorter rows cut off the underscores of some fonts, such as DejaVu Sans Mono.
        lineHeight: 1.3,
        theme: { background: "#0b0f0e", foreground: "#d5ddd9", cursor: "#5fd38d" },
      });
      cleanups.push(() => terminal.dispose());
      terminal.open(container.current);
      terminal.focus();

      const stopVm = await bootVm(
        terminal,
        { challengeId, flag },
        {
          onDownload: (bytes) => setStatus({ name: "downloading", bytes }),
          onFirstOutput: () => setStatus({ name: "running" }),
          onError: (message) => setStatus({ name: "failed", message }),
        },
      );
      if (cancelled) stopVm();
      else cleanups.push(stopVm);
    } catch (error) {
      console.error(error);
      setStatus({ name: "failed", message: "The VM could not start in this browser." });
    }
  }

  const canStart = status.name === "off" || status.name === "failed";

  return (
    <section aria-label="Virtual machine" className="w-fit max-w-full">
      <div className="flex min-h-10 items-center justify-between gap-4 pb-3">
        <output className="font-mono text-sm text-muted">{statusText(status)}</output>
        {canStart && (
          <button
            type="button"
            onClick={start}
            className="rounded bg-accent px-4 py-2 text-sm font-medium text-background hover:brightness-110"
          >
            {status.name === "failed" ? "Try again" : "Boot VM (14 MB)"}
          </button>
        )}
      </div>
      <div className="overflow-x-auto rounded border border-line bg-terminal p-3">
        {/* Sized for 80x24 so the page does not jump when the terminal opens. */}
        <div ref={container} className="min-h-[480px] min-w-[680px]" />
      </div>
    </section>
  );
}
