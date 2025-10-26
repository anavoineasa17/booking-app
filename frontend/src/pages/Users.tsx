import { useEffect, useState } from "react";
import Topbar from "../components/Topbar";
import { api, authHeader } from "../api";

type User = { id: string; email: string; name: string; role: "USER" | "ADMIN"; createdAt: string };

export default function Users() {
  const [items, setItems] = useState<User[]>([]);
  const [name, setName] = useState("");
  const [role, setRole] = useState<"USER"|"ADMIN">("USER");
  const [selected, setSelected] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const data = await api<User[]>("/users", { headers: authHeader() });
      setItems(data);
    } catch (e:any) { setError(e.message); }
  }
  useEffect(() => { load(); }, []);

  async function save() {
    if (!selected) return;
    await api(`/users/${selected.id}`, {
      method: "PUT",
      headers: { ...authHeader() },
      body: JSON.stringify({ name, role })
    });
    setName(""); setRole("USER"); setSelected(null); load();
  }

  async function remove(id: string) {
    await api(`/users/${id}`, { method: "DELETE", headers: authHeader() });
    load();
  }

  return (
    <div>
      <Topbar />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <h1 className="text-xl font-semibold mb-4">Users (admin)</h1>
        {error && <div className="text-red-600">{error}</div>}
        <div className="grid md:grid-cols-2 gap-4">
          {items.map(u => (
            <div key={u.id} className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900">
              <div className="font-medium">{u.name} <span className="text-xs ml-2 px-2 py-0.5 border rounded">{u.role}</span></div>
              <div className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900">{u.email}</div>
              <div className="mt-3 flex gap-2">
                <button className="px-3 py-1 border rounded" onClick={() => { setSelected(u); setName(u.name); setRole(u.role); }}>Edit</button>
                <button className="px-3 py-1 border rounded text-red-600" onClick={() => remove(u.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
        {selected && (
          <div className="mt-8 card p-4 max-w-xl !text-black dark:!text-white">
            <h2 className="font-semibold mb-2">Edit User</h2>
            <input className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900" placeholder="Name" value={name} onChange={e=>setName(e.target.value)} />
            <select className="w-full border rounded px-3 py-2 mb-2 text-black dark:text-white bg-white dark:bg-neutral-900" value={role} onChange={e=>setRole(e.target.value as any)}>
              <option>USER</option><option>ADMIN</option>
            </select>
            <button className="px-3 py-1 bg-black text-white rounded" onClick={save}>Save</button>
          </div>
        )}
      </main>
    </div>
  );
}
