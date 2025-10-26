export function apiOrigin(): string {
  // Prefer explicit origin. Otherwise, derive from VITE_API_URL.
  const explicit = import.meta.env.VITE_API_ORIGIN as string | undefined;
  if (explicit) return explicit.replace(/\/$/, "");
  const api = (import.meta.env.VITE_API_URL as string | undefined) || "";
  try {
    const u = new URL(api);
    return u.origin; // strip path (/api)
  } catch {
    return "";
  }
}

export function imgUrl(u?: string): string {
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u; // already absolute (Unsplash, etc.)
  return `${apiOrigin()}${u.startsWith("/") ? "" : "/"}${u}`;
}
