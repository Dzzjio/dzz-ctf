"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-4 px-4 py-8">
      <h1 className="text-2xl font-semibold">This page could not load</h1>
      <p className="text-muted">The server did not answer as expected. Try again in a moment.</p>
      <button
        type="button"
        onClick={retry}
        className="rounded bg-accent px-4 py-2 text-sm font-medium text-background hover:brightness-110"
      >
        Try again
      </button>
    </main>
  );
}
