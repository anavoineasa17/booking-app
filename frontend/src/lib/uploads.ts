// Upload one or more images to the backend and attach them to a target
// targetType: "venue" | "room" | "event"
import { authHeader } from "../api";

export async function uploadImages(
  targetType: "venue" | "room" | "event",
  targetId: string,
  files: FileList | File[],
  alts?: string[]
) {
  // Use your existing API base (e.g. http://localhost:4000/api)
  const base = (import.meta.env.VITE_API_URL as string).replace(/\/$/, "");
  const headers = authHeader(); // should contain ONLY Authorization

  const list = Array.from(files);
  for (let i = 0; i < list.length; i++) {
    const fd = new FormData();
    fd.append("file", list[i]);
    fd.append("targetType", targetType);
    fd.append("targetId", targetId);
    if (alts?.[i]) fd.append("alt", alts[i]);

    const res = await fetch(`${base}/images/upload`, {
      method: "POST",
      headers: headers as any, // do NOT set Content-Type for FormData
      body: fd,
    });
    if (!res.ok) {
      let msg = `Upload failed (${res.status})`;
      try { const j = await res.json(); if (j?.error) msg = j.error; } catch {}
      throw new Error(msg);
    }
  }
}
