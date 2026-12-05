/**
 * Profile links are user-supplied and rendered as `href`s on public pages, so only plain web
 * URLs are ever accepted or rendered: a `javascript:` or `data:` URL would run in a visitor's
 * session.
 */
const MAX_URL_LENGTH = 300;

export function isSafeWebUrl(value: string): boolean {
  if (value.length > MAX_URL_LENGTH) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && Boolean(url.hostname);
  } catch {
    return false;
  }
}

/** Returns the URL when it is safe to use as a link target, otherwise an empty string. */
export function safeWebUrl(value: string | null | undefined): string {
  return value && isSafeWebUrl(value) ? value : "";
}

/**
 * Turns what people actually type into a full URL: "github.com/me" gains a scheme, and a
 * bare handle ("@me" or "me") is placed on `handleBase` when one is given.
 */
export function normalizeProfileUrl(raw: string, handleBase?: string): string {
  const value = raw.trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  const handle = value.replace(/^@/, "");
  if (handleBase && /^[A-Za-z0-9_.-]+$/.test(handle) && !handle.includes(".")) {
    return `${handleBase}/${handle}`;
  }
  return `https://${value.replace(/^\/+/, "")}`;
}
