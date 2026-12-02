"use client";
import { useEffect, useState } from "react";
import { createClient } from "../../../lib/supabase/client";
import PublisherNav from "../../../components/PublisherNav";

const LABEL = { new: "New", replied: "Replied", closed: "Closed" };

export default function Enquiries() {
  const supabase = createClient();
  const [rows, setRows] = useState(null);
  const [filter, setFilter] = useState("new");

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("publisher_enquiries").select("*").eq("publisher_id", user.id).order("created_at", { ascending: false });
    const ids = [...new Set((data || []).map((e) => e.sender_id))];
    const { data: ps } = ids.length ? await supabase.from("public_profiles").select("id, full_name").in("id", ids) : { data: [] };
    const pm = Object.fromEntries((ps || []).map((p) => [p.id, p.full_name]));
    setRows((data || []).map((e) => ({ ...e, sender: pm[e.sender_id] || "A member" })));
  };
  useEffect(() => { load(); }, []);

  const setStatus = async (id, status) => { await supabase.from("publisher_enquiries").update({ status }).eq("id", id); load(); };

  if (!rows) return <div className="p-6">Loading...</div>;
  const shown = rows.filter((r) => filter === "all" || r.status === filter);
  const count = (k) => rows.filter((r) => k === "all" || r.status === k).length;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl text-forest-900 mb-5">Enquiries</h1>
      <PublisherNav active="/publisher/enquiries" />
      <div className="flex gap-2 mb-4 flex-wrap">
        {["new", "replied", "closed", "all"].map((k) => (
          <button key={k} onClick={() => setFilter(k)} className={`px-3 py-1 rounded-full text-sm ${filter === k ? "bg-gold-400 text-forest-900 font-semibold" : "bg-white border border-peach-200 text-forest-800"}`}>{k === "all" ? "All" : LABEL[k]} ({count(k)})</button>
        ))}
      </div>
      {shown.length === 0 && <p className="bg-white rounded-2xl border border-peach-200 p-8 text-center text-forest-700">Nothing here.</p>}
      <div className="space-y-3">
        {shown.map((e) => (
          <article key={e.id} className="bg-white rounded-2xl border border-peach-200 p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <p className="font-semibold text-forest-900">{e.sender}{e.book_title ? <span className="font-normal text-forest-700"> asks about {e.book_title}</span> : null}</p>
              <span className="text-xs text-forest-600">{new Date(e.created_at).toLocaleString("en-IN")}</span>
            </div>
            {e.quantity && <p className="text-sm text-forest-700 mt-1">Copies wanted: {e.quantity}</p>}
            <p className="text-forest-900 mt-2 whitespace-pre-wrap">{e.message}</p>
            <p className="text-sm text-forest-700 mt-2">{e.share_contact ? <>Contact: <b>{e.share_contact}</b></> : "No contact shared."}</p>
            <div className="flex gap-2 mt-3">
              {e.status !== "replied" && <button onClick={() => setStatus(e.id, "replied")} className="text-sm bg-forest-900 text-peach-50 px-3 py-1.5 rounded-lg">Mark replied</button>}
              {e.status !== "closed" && <button onClick={() => setStatus(e.id, "closed")} className="text-sm border border-peach-200 px-3 py-1.5 rounded-lg">Close</button>}
              {e.status !== "new" && <button onClick={() => setStatus(e.id, "new")} className="text-sm text-forest-700 underline">Mark new</button>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
