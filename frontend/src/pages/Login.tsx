import { useState } from "react";
import { api } from "../api";
import { setToken } from "../auth";
import Topbar from "../components/Topbar";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [email, setEmail] = useState("demo@user.com");
  const [password, setPassword] = useState("demo123");
  const [error, setError] = useState<string | null>(null);
  const nav = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const data = await api<{ token: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      setToken(data.token);
      nav("/events");
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <div>
      <Topbar />
      <main className="mx-auto max-w-md px-6 py-10">
        <h1 className="text-xl font-semibold mb-4">Login</h1>
        <form onSubmit={submit} className="space-y-3">
          <input className="w-full border rounded px-3 py-2" placeholder="Email"
                 value={email} onChange={e=>setEmail(e.target.value)} />
          <input className="w-full border rounded px-3 py-2" placeholder="Password" type="password"
                 value={password} onChange={e=>setPassword(e.target.value)} />
          {error && <div className="text-red-600 text-sm">{error}</div>}
          <button className="rounded px-4 py-2 bg-black text-white">Sign in</button>
        </form>
      </main>
    </div>
  );
}
