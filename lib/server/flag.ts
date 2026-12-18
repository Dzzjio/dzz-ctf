import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { requireEnv } from "./env.ts";

/** The flag of one player for one challenge. Derived, so it is never stored. */
export function createFlag(userId: string, challengeId: string): string {
  // JSON keeps the two ids apart: plain joining would give ("ab", "c") and
  // ("a", "bc") the same flag.
  const message = JSON.stringify([userId, challengeId]);
  const mac = createHmac("sha256", requireEnv("FLAG_SECRET", 32)).update(message).digest("hex");
  // Half of the MAC (128 bits) is still impossible to guess, and shorter to copy.
  return `FLAG{${mac.slice(0, 32)}}`;
}

const digest = (value: string) => createHash("sha256").update(value).digest();

export function isCorrectFlag(submitted: string, userId: string, challengeId: string): boolean {
  // timingSafeEqual needs equal lengths, which hashing both sides guarantees.
  return timingSafeEqual(digest(submitted), digest(createFlag(userId, challengeId)));
}
