/** Only accept same-origin paths; URL parsing strips some control characters. */
export function safeNext(value: unknown, fallback = "/projects"): string {
  if (typeof value !== "string" || !value.startsWith("/") ||
      value.startsWith("//") || /[\\\x00-\x20\x7f]/.test(value)) return fallback;
  try {
    const base = "https://961-dev.invalid";
    const url = new URL(value, base);
    return url.origin === base && !url.pathname.startsWith("//")
      ? url.pathname + url.search + url.hash : fallback;
  } catch {
    return fallback;
  }
}
