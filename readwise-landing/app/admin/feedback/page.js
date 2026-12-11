"use client";
import { useEffect, useState } from "react";
import { createClient } from "../../../lib/supabase/client";

export default function AdminFeedback() {
  const supabase = createClient();
  const [rows, setRows] = useState(null);
  const [tab, setTab] = useState("new");
  const load = async () => {
    const { data } = await supabase.from("feedback").select("*").order("created_at", { ascending: false }).limit(300);
    const ids = [...new Set((data || []).map((r) => r.user_id))];
    const { data: ps } = ids.length ? await supabase.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
    const pm = Object.fromEntries((ps || []).map((p) => [p.id, p]));
    setRows((data || []).map((r) => ({ ...r, who: pm[r.user_id] })));
  };
  useEffect(() => { load(); }, []);
  const setStatus = async (id, status) => { await supabase.from("feedback").update({ status }).eq("id", id); load(); };
  const remove = async (id) => { if (confirm("Delete this message?")) { await supabase.from("feedback").delete().eq("id", id); load(); } };
  if (!rows) return <div className="p-6">Loading...</div>;
  const shown = rows.filter((r) => r.status === tab);
  const n = (s) => rows.filter((r) => r.status === s).length;
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-3xl text-forest-900 mb-4">Feedback</h1>
      <div className="flex gap-2 mb-4">
        {[["new", "New"], ["done", "Done"]].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`px-3 py-1 rounded-full text-sm ${tab === k ? "bg-gold-400 text-forest-900 font-semibold" : "bg-white border border-peach-200 text-forest-800"}`}>{l} ({n(k)})</button>)}
      </div>
      {shown.length === 0 && <p className="bg-white rounded-2xl border border-peach-200 p-8 text-center text-forest-700">Nothing here.</p>}
      <div className="space-y-3">
        {shown.map((r) => (
          <article key={r.id} className="bg-white rounded-2xl border border-peach-200 p-4">
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <span className={`px-2 py-0.5 rounded-full text-xs ${r.kind === "problem" ? "bg-red-100 text-red-700" : "bg-gold-100 text-gold-800"}`}>{r.kind === "problem" ? "Problem" : "Idea"}</span>
              <span className="text-forest-600">{new Date(r.created_at).toLocaleString("en-IN")}</span>
            </div>
            <p className="text-forest-900 mt-2 whitespace-pre-wrap">{r.message}</p>
            <p className="text-xs text-forest-600 mt-2">{r.who?.full_name || "Member"}{r.who?.email ? `, ${r.who.email}` : ""} · page {r.page}</p>
            <p className="text-[11px] text-forest-500 break-all">{r.device}</p>
            <div className="flex gap-3 mt-3 text-sm">
              <button onClick={() => setStatus(r.id, r.status === "new" ? "done" : "new")} className="underline text-forest-800">{r.status === "new" ? "Mark done" : "Reopen"}</button>
              <button onClick={() => remove(r.id)} className="underline text-red-600">Delete</button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
