// frontend/src/pages/Venues.tsx
import { useEffect, useState } from "react";
import Topbar from "../components/Topbar";
import { api, authHeader, hasToken } from "../api";
import SafeImg from "../components/SafeImg";

/* ------------------------------------------------------------------ *
 * Inline helper: upload images (multipart) and attach to a target
 * targetType: "venue" | "room" | "event"
 * Requires backend route: POST /api/images/upload
 * ------------------------------------------------------------------ */
async function uploadImagesInline(
  targetType: "venue" | "room" | "event",
  targetId: string,
  files: FileList | File[],
  authHeaderFn: () => Record<string, string>
) {
  // If VITE_API_URL is "http://localhost:4000/api", we can POST to `${base}/images/upload`
  const baseEnv = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "");
  const base = baseEnv || "/api"; // works if Vite proxies /api to backend
  const headers = authHeaderFn(); // MUST be only { Authorization: "Bearer ..." }

  const list = Array.from(files);
  for (let i = 0; i < list.length; i++) {
    const fd = new FormData();
    fd.append("file", list[i]);
    fd.append("targetType", targetType);
    fd.append("targetId", targetId);

    const url = `${base}/images/upload`;
    console.log(`[upload] POST ${url}`, { targetType, targetId, name: list[i].name });

    const res = await fetch(url, {
      method: "POST",
      headers: headers as any, // do NOT set Content-Type when sending FormData
      body: fd,
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[upload] failed", res.status, detail);
      throw new Error(`Upload failed: ${res.status} ${detail}`);
    }
  }
  console.log("[upload] success");
}

/* ------------------------------------------------------------------ *
 * Types
 * ------------------------------------------------------------------ */
type Image = { id: string; url: string; alt?: string };
type Venue = {
  id: string;
  name: string;
  type: "EVENTS" | "CONFERENCE" | "SPORTS";
  address: string;
  description?: string;
  images?: Image[];
};

/* ------------------------------------------------------------------ *
 * Component
 * ------------------------------------------------------------------ */
export default function Venues() {
  const [items, setItems] = useState<Venue[]>([]);
  const [form, setForm] = useState<Partial<Venue>>({ type: "CONFERENCE" });
  const [editId, setEditId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [newFiles, setNewFiles] = useState<FileList | null>(null);

  /* ---------------------------- load venues --------------------------- */
  async function load() {
    try {
      setLoading(true);
      const data = await api<Venue[]>(`/venues?ts=${Date.now()}`);
      setItems(data);
    } catch (e: any) {
      setError(e.message || "Failed to load venues");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  /* --------------------------- create / edit -------------------------- */
  async function submit() {
    setError(null);
    if (!form.name || !form.type || !form.address) {
      setError("Name, type, and address are required.");
      return;
    }
    if (editId) await updateVenue(editId);
    else await createVenue();
  }

  async function updateVenue(id: string) {
    setSaving(true);
    const body = {
      name: form.name,
      type: form.type,
      address: form.address,
      description: form.description,
    };
    try {
      // optimistic UI
      setItems((prev) => prev.map((v) => (v.id === id ? ({ ...v, ...body } as Venue) : v)));

      await api(`/venues/${id}`, {
        method: "PUT",
        headers: authHeader(),
        body: JSON.stringify(body),
      });

      // If files chosen while editing, upload them
      if (newFiles && newFiles.length) {
        try {
          await uploadImagesInline("venue", id, newFiles, authHeader);
        } catch (e: any) {
          alert(e.message || "Venue saved, but image upload failed");
        }
      }

      setForm({ type: "CONFERENCE" });
      setEditId(null);
      setNewFiles(null);
      await load();
    } catch (e: any) {
      setError(e.message || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function createVenue() {
    setSaving(true);
    const body = {
      name: form.name,
      type: form.type,
      address: form.address,
      description: form.description,
    };
    try {
      // Backend should return the created venue JSON (with id)
      const created = await api<Venue>(`/venues`, {
        method: "POST",
        headers: authHeader(),
        body: JSON.stringify(body),
      });

      if (created?.id && newFiles && newFiles.length) {
        try {
          await uploadImagesInline("venue", created.id, newFiles, authHeader);
        } catch (e: any) {
          alert(e.message || "Venue created, but image upload failed");
        }
      }

      setForm({ type: "CONFERENCE" });
      setNewFiles(null);
      await load();
    } catch (e: any) {
      setError(e.message || "Create failed");
    } finally {
      setSaving(false);
    }
  }

  /* ------------------------------ delete ------------------------------ */
  async function remove(id: string) {
    setError(null);
    try {
      setItems((prev) => prev.filter((v) => v.id !== id)); // optimistic
      await api(`/venues/${id}`, { method: "DELETE", headers: authHeader() });
      await load();
    } catch (e: any) {
      setError(e.message || "Delete failed");
      load(); // restore if needed
    }
  }

  /* ------------------------------- render ----------------------------- */
  return (
    <div>
      <Topbar />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <h1 className="text-xl font-semibold mb-4">Venues</h1>
        {error && <div className="mb-4 text-red-600">{error}</div>}

        {loading ? (
          <div>Loading…</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {items.map((v) => (
              <div key={v.id} className="card p-4 hover:shadow-lg transition-shadow">
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {(v.images ?? []).slice(0, 4).map((img) => (
                    <SafeImg
                      key={img.id}
                      src={img.url}
                      alt={img.alt || v.name}
                      className="h-28 w-full object-cover rounded"
                      loading="lazy"
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between">
                  <div className="font-medium">{v.name}</div>
                  <span className="text-xs px-2 py-0.5 rounded-full border dark:border-neutral-700">
                    {v.type}
                  </span>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">{v.address}</div>
                {v.description && <p className="mt-2 text-sm">{v.description}</p>}

                <div className="mt-3 flex gap-2">
                  <button
                    className="px-3 py-1 border rounded"
                    onClick={() => {
                      setEditId(v.id);
                      setForm({
                        name: v.name,
                        type: v.type,
                        address: v.address,
                        description: v.description,
                      });
                    }}
                    disabled={!hasToken()}
                  >
                    Edit
                  </button>
                  <button
                    className="px-3 py-1 border rounded text-red-600 disabled:opacity-50"
                    onClick={() => remove(v.id)}
                    disabled={!hasToken()}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Form */}
        <div className="mt-8 card p-4 max-w-xl !text-black dark:!text-white">
          <h2 className="font-semibold mb-2">{editId ? "Edit Venue" : "Create Venue"}</h2>

          <input
            className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900"
            placeholder="Name"
            value={form.name || ""}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />

          <select
            className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900"
            value={form.type || "CONFERENCE"}
            onChange={(e) =>
              setForm((f) => ({ ...f, type: e.target.value as Venue["type"] }))
            }
          >
            <option value="CONFERENCE">CONFERENCE</option>
            <option value="SPORTS">SPORTS</option>
            <option value="EVENTS">EVENTS</option>
          </select>

          <input
            className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900"
            placeholder="Address"
            value={form.address || ""}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
          />

          <textarea
            className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900"
            placeholder="Description"
            value={form.description || ""}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />

          {/* Attach images (create or edit) */}
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => setNewFiles(e.target.files)}
            className="mb-3 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
          />
          {newFiles && newFiles.length > 0 && (
            <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-2">
              {Array.from(newFiles).map((f) => f.name).join(", ")}
            </div>
          )}

          <button
            className="px-4 py-2 rounded-lg text-sm font-medium transition bg-gradient-to-r from-indigo-500 to-fuchsia-600 text-white shadow-md hover:shadow-lg disabled:opacity-50"
            onClick={submit}
            disabled={saving || !hasToken()}
          >
            {saving ? "Saving…" : editId ? "Save" : "Create"}
          </button>

          {!hasToken() && (
            <p className="text-xs text-amber-600 mt-2">Login to create or edit.</p>
          )}
        </div>
      </main>
    </div>
  );
}
