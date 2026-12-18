"use client";

import "@xterm/xterm/css/xterm.css";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import head from "@/assets/terminal-head.webp";
import { fetchFlag } from "@/lib/challenge-api";
import { bootVm } from "@/lib/vm/boot";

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

export function VmTerminal({ challengeId }: { challengeId: string }) {
  const container = useRef<HTMLDivElement>(null);
  const shutDown = useRef<() => void>(() => {});
  const [status, setStatus] = useState<Status>({ name: "off" });

  // Leaving the page must stop the VM, or it keeps a CPU core busy.
  useEffect(() => () => shutDown.current(), []);

  async function start() {
    shutDown.current();
    setStatus({ name: "downloading", bytes: 0 });
    container.current?.scrollIntoView({ block: "center" });

    let cancelled = false;
    const cleanups: (() => void)[] = [];
    shutDown.current = () => {
      cancelled = true;
      for (const cleanup of cleanups) cleanup();
    };

    try {
      const [{ Terminal }, result] = await Promise.all([
        import("@xterm/xterm"),
        fetchFlag(challengeId),
      ]);
      if (cancelled || !container.current) return;
      if ("error" in result) {
        setStatus({ name: "failed", message: result.error });
        return;
      }

      // Fixed at 80x24: a serial line cannot tell the guest about a resize.
      const terminal = new Terminal({
        cols: 80,
        rows: 24,
        cursorBlink: true,
        fontSize: 13,
        // Shorter rows cut off the underscores of some fonts, such as DejaVu Sans Mono.
        lineHeight: 1.3,
        // See-through, so the screen of the picture behind it shows.
        allowTransparency: true,
        theme: {
          background: "#00000000",
          foreground: "#e6ecea",
          cursor: "#5fd38d",
          cursorAccent: "#11165e",
        },
      });
      cleanups.push(() => terminal.dispose());
      terminal.open(container.current);
      terminal.focus();

      const stopVm = await bootVm(
        terminal,
        { challengeId, flag: result.flag },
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
    <section aria-label="Virtual machine" className="relative mx-auto w-fit max-w-full">
      {/* Too wide for small windows, which get a plain box instead. The picture's
          black background disappears because "lighten" keeps the brighter colour. */}
      <Image
        src={head}
        alt=""
        unoptimized
        className="hidden h-[1357px] w-[1197px] max-w-none mix-blend-lighten xl:block"
      />
      {/* From xl up, this covers the blue screen in the picture. */}
      <div className="relative overflow-x-auto rounded border border-line bg-terminal p-3 xl:absolute xl:top-[248px] xl:left-[290px] xl:overflow-visible xl:border-0 xl:bg-transparent xl:p-0">
        {/* Sized for 80x24 so the page does not jump when the terminal opens. */}
        <div
          ref={container}
          className="min-h-[456px] min-w-[632px] [&_.xterm-viewport]:bg-transparent! [&_.xterm-viewport]:[scrollbar-width:none]"
        />
        <div
          className={
            status.name === "running"
              ? "sr-only"
              : "absolute inset-0 flex flex-col items-center justify-center gap-4"
          }
        >
          <output className="font-mono text-sm">{statusText(status)}</output>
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
      </div>
    </section>
  );
}
