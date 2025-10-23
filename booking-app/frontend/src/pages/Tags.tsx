import { useEffect, useState } from "react";
import Topbar from "../components/Topbar";
import { api, authHeader } from "../api";

type Tag = { id:string; name:string };

export default function Tags() {
  const [items, setItems] = useState<Tag[]>([]);
  const [name, setName] = useState("");
  const [editId, setEditId] = useState<string|null>(null);

  async function load() { setItems(await api<Tag[]>("/tags")); }
  useEffect(() => { load(); }, []);

  async function submit() {
    if (editId) await api(`/tags/${editId}`, { method:"PUT", headers:authHeader(), body:JSON.stringify({ name }) });
    else await api("/tags", { method:"POST", headers:authHeader(), body:JSON.stringify({ name }) });
    setName(""); setEditId(null); load();
  }

  async function remove(id: string) {
    await api(`/tags/${id}`, { method:"DELETE", headers:authHeader() }); load();
  }

  return (
    <div>
      <Topbar />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <h1 className="text-xl font-semibold mb-4">Tags</h1>
        <div className="grid md:grid-cols-3 gap-3">
          {items.map(t => (
            <div key={t.id} className="card p-4 hover:shadow-lg transition-shadow">
              <div className="font-medium">{t.name}</div>
              <div className="mt-3 flex gap-2">
                <button className="px-3 py-1 border rounded" onClick={() => { setEditId(t.id); setName(t.name); }}>Edit</button>
                <button className="px-3 py-1 border rounded text-red-600" onClick={() => remove(t.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 card p-4 max-w-xl !text-black dark:!text-white">
          <h2 className="font-semibold mb-2">{editId ? "Edit Tag" : "Create Tag"}</h2>
          <input className="w-full border rounded px-3 py-2 mb-2" placeholder="Name" value={name} onChange={e=>setName(e.target.value)} />
          <button className="px-3 py-1 bg-black text-white rounded" onClick={submit}>{editId?"Save":"Create"}</button>
        </div>
      </main>
    </div>
  );
}
