// The browser's side of app/api/challenges.

/** What players without an account find in /root/flag.txt. It scores nothing. */
const GUEST_FLAG = "FLAG{sign-in-to-get-your-own-flag}";
const SERVER_ERROR = "The server has a problem. Try again in a moment.";

type Failure = { error: string };

async function post<T>(path: string, body?: unknown): Promise<{ status: number; data: T | Failure }> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    return { status: response.status, data: (await response.json()) as T | Failure };
  } catch {
    // No connection, or an answer that is not JSON.
    return { status: 0, data: { error: SERVER_ERROR } };
  }
}

export async function fetchFlag(challengeId: string): Promise<{ flag: string } | Failure> {
  const { status, data } = await post<{ flag: string }>(`/api/challenges/${challengeId}/start`);
  return status === 401 ? { flag: GUEST_FLAG } : data;
}

export type SubmitResult = { correct: false } | { correct: true; firstSolve: boolean };

export async function submitFlag(
  challengeId: string,
  flag: string,
): Promise<SubmitResult | Failure> {
  const { data } = await post<SubmitResult>(`/api/challenges/${challengeId}/submit`, { flag });
  return data;
}
