/** Reads a required setting. Called on use, so a build works without secrets. */
export function requireEnv(name: string, minLength = 1): string {
  const value = process.env[name] ?? "";
  if (value.length < minLength) {
    throw new Error(`${name} must be set to at least ${minLength} characters. See .env.example.`);
  }
  return value;
}
