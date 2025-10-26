import { useEffect, useState } from "react";
import Topbar from "../components/Topbar";
import { api, authHeader, hasToken } from "../api";
import SafeImg from "../components/SafeImg";

/* -------------------------- inline uploader -------------------------- */
async function uploadImagesInline(
  targetType: "venue" | "room" | "event",
  targetId: string,
  files: FileList | File[],
  authHeaderFn: () => Record<string, string>
) {
  const baseEnv = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "");
  const base = baseEnv || "/api";
  const headers = authHeaderFn();

  const list = Array.from(files);
  for (let i = 0; i < list.length; i++) {
    const fd = new FormData();
    fd.append("file", list[i]);
    fd.append("targetType", targetType);
    fd.append("targetId", targetId);

    const res = await fetch(`${base}/images/upload`, {
      method: "POST",
      headers: headers as any,
      body: fd,
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`Upload failed: ${res.status} ${txt}`);
    }
  }
}

/* ------------------------------ types -------------------------------- */
type Image = { id: string; url: string; alt?: string };
type Venue = { id: string; name: string };
type Room = {
  id: string;
  name: string;
  capacity: number;
  venueId: string;
  venue?: Venue;
  images?: Image[];
};

export default function Rooms() {
  const [items, setItems] = useState<Room[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [form, setForm] = useState<Partial<Room>>({});
  const [editId, setEditId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newFiles, setNewFiles] = useState<FileList | null>(null);

  async function load() {
    try {
      setLoading(true);
      const [rooms, allVenues] = await Promise.all([
        api<Room[]>(`/rooms?ts=${Date.now()}`), // make sure your /rooms includes images + venue
        api<Venue[]>(`/venues?ts=${Date.now()}`),
      ]);
      setItems(rooms);
      setVenues(allVenues);
    } catch (e: any) {
      setError(e.message || "Failed to load rooms");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function submit() {
    setError(null);
    if (!form.venueId || !form.name || form.capacity == null) {
      setError("Venue, name, and capacity are required.");
      return;
    }
    if (editId) await updateRoom(editId);
    else await createRoom();
  }

  async function createRoom() {
    setSaving(true);
    const body = {
      venueId: form.venueId!,
      name: form.name!,
      capacity: Number(form.capacity || 0),
    };
    try {
      const created = await api<Room>(`/rooms`, {
        method: "POST",
        headers: authHeader(),
        body: JSON.stringify(body),
      });

      if (created?.id && newFiles?.length) {
        try {
          await uploadImagesInline("room", created.id, newFiles, authHeader);
        } catch (e: any) {
          alert(e.message || "Room created, but image upload failed");
        }
      }
      setForm({});
      setNewFiles(null);
      await load();
    } catch (e: any) {
      setError(e.message || "Create failed");
    } finally {
      setSaving(false);
    }
  }

  async function updateRoom(id: string) {
    setSaving(true);
    const body = {
      venueId: form.venueId!,
      name: form.name!,
      capacity: Number(form.capacity || 0),
    };
    try {
      setItems((prev) => prev.map((r) => (r.id === id ? ({ ...r, ...body } as Room) : r)));

      await api(`/rooms/${id}`, {
        method: "PUT",
        headers: authHeader(),
        body: JSON.stringify(body),
      });

      if (newFiles?.length) {
        try {
          await uploadImagesInline("room", id, newFiles, authHeader);
        } catch (e: any) {
          alert(e.message || "Room saved, but image upload failed");
        }
      }
      setForm({});
      setEditId(null);
      setNewFiles(null);
      await load();
    } catch (e: any) {
      setError(e.message || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    try {
      setItems((prev) => prev.filter((r) => r.id !== id));
      await api(`/rooms/${id}`, { method: "DELETE", headers: authHeader() });
      await load();
    } catch (e: any) {
      setError(e.message || "Delete failed");
      load();
    }
  }

  return (
    <div>
      <Topbar />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <h1 className="text-xl font-semibold mb-4">Rooms</h1>
        {error && <div className="mb-4 text-red-600">{error}</div>}

        {loading ? (
          <div>Loading…</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {items.map((r) => (
              <div key={r.id} className="card p-4 hover:shadow-lg transition-shadow">
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {(r.images ?? []).slice(0, 4).map((img) => (
                    <SafeImg
                      key={img.id}
                      src={img.url}
                      alt={img.alt || r.name}
                      className="h-28 w-full object-cover rounded"
                      loading="lazy"
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between">
                  <div className="font-medium">{r.name}</div>
                  <span className="text-xs px-2 py-0.5 rounded-full border dark:border-neutral-700">
                    Cap {r.capacity}
                  </span>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Venue: {r.venue?.name || venues.find(v => v.id === r.venueId)?.name || "—"}
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    className="px-3 py-1 border rounded"
                    onClick={() => {
                      setEditId(r.id);
                      setForm({ venueId: r.venueId, name: r.name, capacity: r.capacity });
                    }}
                    disabled={!hasToken()}
                  >
                    Edit
                  </button>
                  <button
                    className="px-3 py-1 border rounded text-red-600 disabled:opacity-50"
                    onClick={() => remove(r.id)}
                    disabled={!hasToken()}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* form */}
        <div className="mt-8 card p-4 max-w-xl !text-black dark:!text-white">
          <h2 className="font-semibold mb-2">{editId ? "Edit Room" : "Create Room"}</h2>

          <select
            className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900"
            value={form.venueId || ""}
            onChange={(e) => setForm((f) => ({ ...f, venueId: e.target.value }))}
          >
            <option value="" disabled>
              Select venue…
            </option>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>

          <input
            className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900"
            placeholder="Name"
            value={form.name || ""}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />

          <input
            type="number"
            min={0}
            className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900"
            placeholder="Capacity"
            value={form.capacity ?? ""}
            onChange={(e) => setForm((f) => ({ ...f, capacity: Number(e.target.value) }))}
          />

          <input
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => setNewFiles(e.target.files)}
            className="mb-3 w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
          />
          {newFiles?.length ? (
            <div className="text-xs text-neutral-500 dark:text-neutral-400 mb-2">
              {Array.from(newFiles).map((f) => f.name).join(", ")}
            </div>
          ) : null}

          <button
            className="px-4 py-2 rounded-lg text-sm font-medium transition bg-gradient-to-r from-indigo-500 to-fuchsia-600 text-white shadow-md hover:shadow-lg disabled:opacity-50"
            onClick={submit}
            disabled={saving || !hasToken()}
          >
            {saving ? "Saving…" : editId ? "Save" : "Create"}
          </button>
          {!hasToken() && <p className="text-xs text-amber-600 mt-2">Login to create or edit.</p>}
        </div>
      </main>
    </div>
  );
}
