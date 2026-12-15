"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";

function LoginForm() {
  const params = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      // a server crash returns an HTML page — never let that surface as "Unexpected token <"
      const data = await res.json().catch(() => ({} as { error?: string }));
      if (!res.ok) throw new Error(data.error || `Login failed (HTTP ${res.status}). Server settings check karein.`);
      const next = params.get("next");
      window.location.replace(next && next.startsWith("/prescription-pad") ? next : "/prescription-pad/dashboard");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to login"); }
    finally { setBusy(false); }
  }

  return (
    <main className="min-h-screen bg-[#f7f8fc] px-4 py-10 flex items-center justify-center">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[#8d2525] text-3xl text-white">✦</div>
          <p className="text-xs font-bold uppercase tracking-[.22em] text-[#a02d2d]">Acharya Bhalchandra D Pathak</p>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">Prescription Pad Login</h1>
          <p className="mt-2 text-sm text-slate-500">Sign in to access the prescription workspace</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-semibold text-slate-700">Username
            <input required autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none focus:border-[#a02d2d] focus:ring-2 focus:ring-[#a02d2d]/10" placeholder="Enter username"/>
          </label>
          <label className="block text-sm font-semibold text-slate-700">Password
            <span className="relative mt-1.5 block">
              <input required type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 pr-16 text-base outline-none focus:border-[#a02d2d] focus:ring-2 focus:ring-[#a02d2d]/10" placeholder="Enter password"/>
              <button type="button" onClick={()=>setShow(v=>!v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#8d2525]">{show ? "Hide" : "Show"}</button>
            </span>
          </label>
          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button disabled={busy} className="w-full rounded-xl bg-[#8d2525] px-4 py-3 font-bold text-white shadow-lg shadow-red-900/15 transition hover:bg-[#701c1c] disabled:opacity-60">{busy ? "Signing in..." : "Sign in securely"}</button>
        </form>
        <p className="mt-6 text-center text-xs text-slate-400">Protected workspace · Secure session</p>
      </div>
    </main>
  );
}
import { Suspense } from "react";
export default function RxLoginPage() {
  return <Suspense fallback={<div className="min-h-screen bg-slate-50"/>}><LoginForm /></Suspense>;
}
