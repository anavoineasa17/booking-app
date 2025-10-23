import { useEffect, useMemo, useState } from "react";
import Topbar from "../components/Topbar";
import { api, authHeader, hasToken } from "../api";
import SafeImg from "../components/SafeImg";

type Img = {
  id: string;
  url: string;
  alt?: string | null;
  createdAt: string;
  venue?: { id: string; name: string } | null;
  room?: { id: string; name: string; venue?: { id: string; name: string } | null } | null;
  event?: { id: string; title: string } | null;
};

export default function ImagesPage() {
  const [items, setItems] = useState<Img[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      setLoading(true);
      const data = await api<Img[]>(`/images?ts=${Date.now()}`);
      setItems(data);
    } catch (e: any) {
      setError(e.message || "Failed to load images");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function remove(id: string) {
    try {
      // optimistic
      setItems(prev => prev.filter(x => x.id !== id));
      await api(`/images/${id}`, { method: "DELETE", headers: authHeader() });
    } catch (e: any) {
      setError(e.message || "Delete failed");
      load();
    }
  }

  const byVenue = useMemo(() => items.filter(i => !!i.venue), [items]);
  const byRoom  = useMemo(() => items.filter(i => !!i.room && !i.event), [items]);
  const byEvent = useMemo(() => items.filter(i => !!i.event), [items]);

  return (
    <div>
      <Topbar />
      <main className="mx-auto max-w-7xl px-6 py-8">
        <h1 className="text-xl font-semibold mb-4">Images</h1>
        {error && <div className="mb-4 text-red-600">{error}</div>}

        {loading ? (
          <div>Loading…</div>
        ) : (
          <>
            <Section
              title="Venue images"
              items={byVenue}
              subtitle={(i) => i.venue?.name || ""}
              onDelete={remove}
            />

            <Section
              title="Room images"
              items={byRoom}
              subtitle={(i) =>
                `${i.room?.name || ""}${i.room?.venue?.name ? ` — ${i.room?.venue?.name}` : ""}`
              }
              onDelete={remove}
            />

            <Section
              title="Event images"
              items={byEvent}
              subtitle={(i) => i.event?.title || ""}
              onDelete={remove}
            />
          </>
        )}
      </main>
    </div>
  );
}

function Section({
  title,
  items,
  subtitle,
  onDelete,
}: {
  title: string;
  items: Img[];
  subtitle: (i: Img) => string;
  onDelete: (id: string) => void;
}) {
  if (!items.length) return null;
  return (
    <section className="mb-10">
      <h2 className="font-semibold text-lg mb-3">{title}</h2>

      <div className="grid md:grid-cols-3 gap-4">
        {items.map((img) => (
          <div key={img.id} className="card p-3">
            <SafeImg
              src={img.url}
              alt={subtitle(img) || "image"}
              className="w-full h-48 object-cover rounded mb-2"
              loading="lazy"
            />
            <div className="text-sm text-neutral-600 dark:text-neutral-400 truncate">
              {subtitle(img)}
            </div>
            <div className="mt-2 flex gap-2">
              <button
                className="px-3 py-1 border rounded text-red-600 disabled:opacity-50"
                onClick={() => onDelete(img.id)}
                disabled={!hasToken()}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
