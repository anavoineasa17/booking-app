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
type Room = { id: string; name: string; venue?: { id: string; name: string } };
type Tag = { id: string; name: string };
type Event = {
  id: string;
  title: string;
  description?: string;
  roomId: string;
  room?: Room;
  startsAt: string; // ISO
  endsAt: string;   // ISO
  images?: Image[];
  tags?: Tag[];
};

export default function Events() {
  const [items, setItems] = useState<Event[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [form, setForm] = useState<Partial<Event>>({});
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newFiles, setNewFiles] = useState<FileList | null>(null);

  async function load() {
    try {
      setLoading(true);
      const [evts, rms, tgs] = await Promise.all([
        api<Event[]>(`/events?ts=${Date.now()}`), // make sure your /events includes images + tags + room
        api<Room[]>(`/rooms?ts=${Date.now()}`),
        api<Tag[]>(`/tags?ts=${Date.now()}`),
      ]);
      setItems(evts);
      setRooms(rms);
      setTags(tgs);
    } catch (e: any) {
      setError(e.message || "Failed to load events");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);

  function toggleTag(id: string) {
    setSelectedTags((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  }

  async function submit() {
    setError(null);
    if (!form.roomId || !form.title || !form.startsAt || !form.endsAt) {
      setError("Title, room, and both times are required.");
      return;
    }
    if (editId) await updateEvent(editId);
    else await createEvent();
  }

  async function createEvent() {
    setSaving(true);
    const body = {
      roomId: form.roomId!,
      title: form.title!,
      description: form.description || "",
      startsAt: form.startsAt!,
      endsAt: form.endsAt!,
      tagIds: selectedTags, // backend should accept this and connect tags
    };
    try {
      const created = await api<Event>(`/events`, {
        method: "POST",
        headers: authHeader(),
        body: JSON.stringify(body),
      });

      if (created?.id && newFiles?.length) {
        try {
          await uploadImagesInline("event", created.id, newFiles, authHeader);
        } catch (e: any) {
          alert(e.message || "Event created, but image upload failed");
        }
      }
      setForm({});
      setSelectedTags([]);
      setNewFiles(null);
      await load();
    } catch (e: any) {
      setError(e.message || "Create failed");
    } finally {
      setSaving(false);
    }
  }

  async function updateEvent(id: string) {
    setSaving(true);
    const body = {
      roomId: form.roomId!,
      title: form.title!,
      description: form.description || "",
      startsAt: form.startsAt!,
      endsAt: form.endsAt!,
      tagIds: selectedTags,
    };
    try {
      setItems((prev) => prev.map((ev) => (ev.id === id ? ({ ...ev, ...body } as Event) : ev)));

      await api(`/events/${id}`, {
        method: "PUT",
        headers: authHeader(),
        body: JSON.stringify(body),
      });

      if (newFiles?.length) {
        try {
          await uploadImagesInline("event", id, newFiles, authHeader);
        } catch (e: any) {
          alert(e.message || "Event saved, but image upload failed");
        }
      }
      setForm({});
      setSelectedTags([]);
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
      setItems((prev) => prev.filter((e) => e.id !== id));
      await api(`/events/${id}`, { method: "DELETE", headers: authHeader() });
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
        <h1 className="text-xl font-semibold mb-4">Events</h1>
        {error && <div className="mb-4 text-red-600">{error}</div>}

        {loading ? (
          <div>Loading…</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {items.map((e) => (
              <div key={e.id} className="card p-4 hover:shadow-lg transition-shadow">
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {(e.images ?? []).slice(0, 4).map((img) => (
                    <SafeImg
                      key={img.id}
                      src={img.url}
                      alt={img.alt || e.title}
                      className="h-28 w-full object-cover rounded"
                      loading="lazy"
                    />
                  ))}
                </div>

                <div className="font-medium">{e.title}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Room: {e.room?.name || rooms.find(r => r.id === e.roomId)?.name || "—"}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {new Date(e.startsAt).toLocaleString()} → {new Date(e.endsAt).toLocaleString()}
                </div>
                {e.description && <p className="mt-2 text-sm">{e.description}</p>}

                {!!(e.tags?.length) && (
                  <div className="mt-2 flex gap-2 flex-wrap">
                    {e.tags!.map((t) => (
                      <span key={t.id} className="text-xs px-2 py-0.5 rounded-full border dark:border-neutral-700">
                        {t.name}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex gap-2">
                  <button
                    className="px-3 py-1 border rounded"
                    onClick={() => {
                      setEditId(e.id);
                      setForm({
                        roomId: e.roomId,
                        title: e.title,
                        description: e.description,
                        startsAt: e.startsAt.slice(0, 16), // for datetime-local
                        endsAt: e.endsAt.slice(0, 16),
                      });
                      setSelectedTags(e.tags?.map((t) => t.id) || []);
                    }}
                    disabled={!hasToken()}
                  >
                    Edit
                  </button>
                  <button
                    className="px-3 py-1 border rounded text-red-600 disabled:opacity-50"
                    onClick={() => remove(e.id)}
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
          <h2 className="font-semibold mb-2">{editId ? "Edit Event" : "Create Event"}</h2>

          <input
            className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900"
            placeholder="Title"
            value={form.title || ""}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />

          <textarea
            className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900"
            placeholder="Description"
            value={form.description || ""}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />

          <select
            className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900"
            value={form.roomId || ""}
            onChange={(e) => setForm((f) => ({ ...f, roomId: e.target.value }))}
          >
            <option value="" disabled>
              Select room…
            </option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} {r.venue?.name ? `— ${r.venue.name}` : ""}
              </option>
            ))}
          </select>

          <label className="text-sm mb-1 block">Starts At</label>
          <input
            type="datetime-local"
            className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900"
            value={form.startsAt || ""}
            onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
          />

          <label className="text-sm mb-1 block">Ends At</label>
          <input
            type="datetime-local"
            className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900"
            value={form.endsAt || ""}
            onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
          />

          {/* Tags */}
          {!!tags.length && (
            <div className="mt-2 mb-3 flex gap-2 flex-wrap">
              {tags.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggleTag(t.id)}
                  className={`text-xs px-2 py-1 rounded border ${
                    selectedTags.includes(t.id)
                      ? "bg-white text-black dark:bg-white dark:text-black"
                      : "dark:border-neutral-700"
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          )}

          {/* File upload */}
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
