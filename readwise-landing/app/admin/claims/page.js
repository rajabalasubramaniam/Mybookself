"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/client";

export default function AdminClaims() {
  const supabase = createClient();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const { data } = await supabase.from("book_claims").select("*").eq("status", "pending").order("created_at", { ascending: false });
    const ids = [...new Set((data || []).map((c) => c.writer_id))];
    const { data: ps } = ids.length ? await supabase.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
    const pm = Object.fromEntries((ps || []).map((p) => [p.id, p]));
    setRows((data || []).map((c) => ({ ...c, writer: pm[c.writer_id] })));
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const decide = async (id, status) => {
    const { error } = await supabase.from("book_claims").update({ status }).eq("id", id);
    if (error) alert(error.message);
    load();
  };

  if (loading) return <div className="p-6">Loading...</div>;
  return (
    <div className="p-6 max-w-4xl">
      <Link href="/admin" className="text-blue-900 hover:underline">← Admin</Link>
      <h1 className="text-2xl font-bold text-blue-900 mt-3 mb-1">Book claims</h1>
      <p className="text-gray-600 mb-6">Check that the writer is really the author before approving.</p>
      {rows.length === 0 && <p className="bg-white rounded-xl shadow p-6 text-gray-500">No claims waiting.</p>}
      <div className="space-y-3">
        {rows.map((c) => (
          <div key={c.id} className="bg-white rounded-xl shadow p-4 flex flex-wrap gap-3 justify-between items-center">
            <div className="flex gap-3 items-center min-w-0">
              {c.cover_url ? <img src={c.cover_url} alt="" className="w-10 h-14 object-cover rounded" /> : <div className="w-10 h-14 rounded bg-gray-200" />}
              <div className="min-w-0">
                <p className="font-semibold text-gray-900">{c.title}</p>
                <p className="text-sm text-gray-500">Book author: {c.author || "unknown"}</p>
                <p className="text-sm text-gray-700">Claimed by {c.writer?.full_name} ({c.writer?.email})</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => decide(c.id, "approved")} className="bg-green-600 text-white px-3 py-1.5 rounded text-sm hover:bg-green-700">Approve</button>
              <button onClick={() => decide(c.id, "rejected")} className="border border-red-300 text-red-700 px-3 py-1.5 rounded text-sm hover:bg-red-50">Reject</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
