import { useEffect, useState } from "react";
import Topbar from "../components/Topbar";
import { api, authHeader } from "../api";

type Booking = { id: string; userId: string; eventId: string; quantity: number; status: "CONFIRMED"|"CANCELLED" };
type User = { id:string; email:string };
type Event = { id:string; title:string };

export default function Bookings() {
  const [items, setItems] = useState<Booking[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [form, setForm] = useState<Partial<Booking>>({ status: "CONFIRMED" });
  const [editId, setEditId] = useState<string|null>(null);
  const [error, setError] = useState<string|null>(null);

  async function load() {
    try {
      setItems(await api<Booking[]>("/bookings", { headers: authHeader() }));
      setEvents((await api<any[]>("/events")).map(e => ({ id:e.id, title:e.title })));
      try {
        setUsers(await api<User[]>("/users", { headers: authHeader() }));
      } catch { setUsers([]); }
    } catch (e:any) { setError(e.message); }
  }
  useEffect(() => { load(); }, []);

  async function submit() {
    try {
      const body = { ...form, quantity: Number(form.quantity) };
      if (editId) await api(`/bookings/${editId}`, { method:"PUT", headers:authHeader(), body:JSON.stringify(body) });
      else await api("/bookings", { method:"POST", headers:authHeader(), body:JSON.stringify(body) });
      setForm({ status: "CONFIRMED" }); setEditId(null); load();
    } catch (e:any) { setError(e.message); }
  }

  async function remove(id: string) {
    await api(`/bookings/${id}`, { method:"DELETE", headers:authHeader() }); load();
  }

  return (
    <div>
      <Topbar />
      <main className="mx-auto max-w-6xl px-6 py-8">
        <h1 className="text-xl font-semibold mb-4">Bookings</h1>
        {error && <div className="text-red-600 mb-4">{error}</div>}

        <div className="space-y-3">
          {items.map(b => (
            <div key={b.id} className="card p-4 hover:shadow-lg transition-shadow">
              <div>Event: {events.find(e=>e.id===b.eventId)?.title || b.eventId}</div>
              <div className="text-sm text-gray-600">User: {users.find(u=>u.id===b.userId)?.email || b.userId} · Qty: {b.quantity} · {b.status}</div>
              <div className="mt-3 flex gap-2">
                <button className="px-3 py-1 border rounded" onClick={() => { setEditId(b.id); setForm(b); }}>Edit</button>
                <button className="px-3 py-1 border rounded text-red-600" onClick={() => remove(b.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 card p-4 max-w-xl !text-black dark:!text-white">
          <h2 className="font-semibold mb-2">{editId ? "Edit Booking" : "Create Booking"}</h2>
          <select className="w-full border rounded px-3 py-2 mb-2" value={form.userId||""} onChange={e=>setForm(f=>({...f, userId:e.target.value}))}>
            <option value="">Choose user</option>
            {users.map(u=><option key={u.id} value={u.id}>{u.email}</option>)}
          </select>
          <select className="w-full border rounded px-3 py-2 mb-2" value={form.eventId||""} onChange={e=>setForm(f=>({...f, eventId:e.target.value}))}>
            <option value="">Choose event</option>
            {events.map(ev=><option key={ev.id} value={ev.id}>{ev.title}</option>)}
          </select>
          <input className="w-full border rounded px-3 py-2 mb-2" placeholder="Quantity" type="number" value={form.quantity||""} onChange={e=>setForm(f=>({...f, quantity:Number(e.target.value)}))}/>
          <select className="w-full border rounded px-3 py-2 mb-2" value={form.status||"CONFIRMED"} onChange={e=>setForm(f=>({...f, status:e.target.value as any}))}>
            <option>CONFIRMED</option><option>CANCELLED</option>
          </select>
          <button className="px-3 py-1 bg-black text-white rounded" onClick={submit}>{editId?"Save":"Create"}</button>
        </div>
      </main>
    </div>
  );
}
