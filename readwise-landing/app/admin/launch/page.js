"use client";
import { useEffect, useState } from "react";
import { createClient } from "../../../lib/supabase/client";

const GOAL = 100;
const DAY = 86400000;
const CHECKS = [
  "Vercel: all environment variables set (Supabase URL, publishable key, secret key)",
  "DeepSeek key revoked and replaced",
  "Shelf Pledge tested on the live sign-up page",
  "Contact email added to the site footer and sign-up emails",
  "Poster and share messages ready (Launch Kit)",
  "CA consulted about GST/TCS before any payments",
  "First 10 friends invited and their feedback collected",
  "Demo account with a full shelf ready to show",
];

export default function LaunchPage() {
  const supabase = createClient();
  const [d, setD] = useState(null);
  const [done, setDone] = useState({});

  useEffect(() => {
    try { setDone(JSON.parse(localStorage.getItem("mbs_launch_checks") || "{}")); } catch {}
    (async () => {
      const [{ data: people }, { data: books }] = await Promise.all([
        supabase.from("profiles").select("id, role, created_at, is_approved").limit(5000),
        supabase.from("books").select("user_id").limit(20000),
      ]);
      const p = people || [];
      const withBooks = new Set((books || []).map((b) => b.user_id));
      const now = Date.now();
      const readers = p.filter((x) => (x.role || "reader") === "reader");
      setD({
        total: p.length,
        readers: readers.length,
        writers: p.filter((x) => x.role === "writer").length,
        publishers: p.filter((x) => x.role === "publisher").length,
        week: p.filter((x) => now - new Date(x.created_at).getTime() < 7 * DAY).length,
        active: p.filter((x) => withBooks.has(x.id)).length,
        pending: p.filter((x) => (x.role === "writer" || x.role === "publisher") && !x.is_approved).length,
      });
    })();
  }, []);

  const toggle = (i) => {
    const n = { ...done, [i]: !done[i] };
    setDone(n);
    try { localStorage.setItem("mbs_launch_checks", JSON.stringify(n)); } catch {}
  };

  if (!d) return <div className="p-6">Loading...</div>;
  const pct = Math.min(100, Math.round((d.total / GOAL) * 100));
  const doneCount = CHECKS.filter((_, i) => done[i]).length;
  const activePct = d.total ? Math.round((d.active / d.total) * 100) : 0;

  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-3xl text-forest-900 mb-1">Road to {GOAL} users</h1>
      <p className="text-forest-700 mb-6">Real accounts so far, and what is left before you invite people.</p>

      <div className="bg-white rounded-2xl border border-peach-200 p-5 mb-6">
        <div className="flex justify-between items-end mb-2">
          <span className="font-display text-4xl text-forest-900">{d.total}<span className="text-lg text-forest-600"> of {GOAL}</span></span>
          <span className="text-sm text-forest-700">{d.week} joined in the last 7 days</span>
        </div>
        <div className="h-3 rounded-full bg-peach-200 overflow-hidden"><div className="h-full bg-gold-400" style={{ width: `${pct}%` }} /></div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[[d.readers, "readers"], [d.writers, "writers"], [d.publishers, "publishers"], [d.pending, "waiting for approval"]].map(([n, l]) => (
          <div key={l} className="bg-white rounded-2xl border border-peach-200 p-4 text-center">
            <div className="font-display text-3xl text-forest-900">{n}</div>
            <div className="text-xs text-forest-600 mt-1">{l}</div>
          </div>
        ))}
      </div>
      <p className="mb-8 text-forest-800"><strong>{d.active}</strong> accounts ({activePct}%) have added at least one book. That is the number that shows people stay.</p>

      <h2 className="font-display text-2xl text-forest-900 mb-3">Before you invite people ({doneCount} of {CHECKS.length})</h2>
      <div className="space-y-2">
        {CHECKS.map((c, i) => (
          <label key={c} className="flex gap-3 items-start bg-white rounded-xl border border-peach-200 p-3 cursor-pointer">
            <input type="checkbox" checked={!!done[i]} onChange={() => toggle(i)} className="mt-1" />
            <span className={done[i] ? "text-forest-500 line-through" : "text-forest-900"}>{c}</span>
          </label>
        ))}
      </div>
      <p className="text-xs text-forest-600 mt-3">Ticks are saved in this browser only.</p>
    </div>
  );
}
