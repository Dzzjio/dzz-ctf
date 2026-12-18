import { VmTerminal } from "@/components/vm-terminal";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-12">
      <header className="max-w-prose space-y-2">
        <h1 className="text-2xl font-semibold">dzz-ctf</h1>
        <p className="text-muted">
          A real 32-bit Linux machine, running inside this tab. Nothing you do in it leaves your
          browser, and closing the tab wipes it.
        </p>
      </header>
      <VmTerminal />
    </main>
  );
}
