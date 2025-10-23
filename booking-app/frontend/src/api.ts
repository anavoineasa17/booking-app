// frontend/src/api.ts
console.log("API base:", import.meta.env.VITE_API_URL);

const RAW_BASE = (import.meta.env.VITE_API_URL as string | undefined) || "/api";
const BASE = RAW_BASE.replace(/\/$/, "");

function getToken() { return localStorage.getItem("token"); }

export function authHeader() {
  const t = getToken();
  return t ? ({ Authorization: `Bearer ${t}` } as Record<string, string>) : {};
}
export function hasToken() { return Boolean(getToken()); }

function joinUrl(base: string, path: string) {
  if (!path.startsWith("/")) path = `/${path}`;
  return `${base}${path}`;
}
function isFormDataBody(init?: RequestInit) {
  return !!init?.body && typeof FormData !== "undefined" && init.body instanceof FormData;
}

export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const isFD = isFormDataBody(init);
  const incoming = init.headers ?? {};
  const incomingObj = Array.isArray(incoming) ? Object.fromEntries(incoming as any) : (incoming as Record<string, string>);
  const baseHeaders: Record<string, string> = { ...authHeader() };
  if (!isFD && !("Content-Type" in incomingObj)) baseHeaders["Content-Type"] = "application/json";
  const headers = { ...baseHeaders, ...incomingObj };

  const res = await fetch(joinUrl(BASE, path), { ...init, headers });

  if (res.status === 204) return undefined as T;

  const raw = await res.text().catch(() => "");
  if (!res.ok) {
    let msg = raw || res.statusText || `HTTP ${res.status}`;
    try { const j = raw ? JSON.parse(raw) : null; if (j?.error) msg = j.error; } catch {}
    throw new Error(msg);
  }
  if (!raw) return undefined as T;
  try { return JSON.parse(raw) as T; } catch { return raw as unknown as T; }
}
