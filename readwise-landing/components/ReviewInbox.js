"use client";
import { useEffect, useState } from "react";
import { createClient } from "../lib/supabase/client";

// Reviews on books matched by ISBN (publisher titles or a writer's claimed books), with a reply box.
export default function ReviewInbox({ isbns }) {
  const supabase = createClient();
  const [rows, setRows] = useState(null);
  const [me, setMe] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState(null);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setMe(user);
    if (!isbns.length) return setRows([]);
    const { data: copies } = await supabase.from("public_books").select("id, title, isbn").in("isbn", isbns);
    const ids = (copies || []).map((c) => c.id);
    const tm = Object.fromEntries((copies || []).map((c) => [c.id, c.title]));
    if (!ids.length) return setRows([]);
    const { data: rv } = await supabase.from("user_reviews").select("*").in("book_id", ids).eq("is_approved", true).order("created_at", { ascending: false }).limit(50);
    const rids = (rv || []).map((r) => r.id);
    const uids = [...new Set((rv || []).map((r) => r.user_id))];
    const [{ data: rp }, { data: ps }] = await Promise.all([
      rids.length ? supabase.from("review_replies").select("*").in("review_id", rids) : { data: [] },
      uids.length ? supabase.from("public_profiles").select("id, full_name").in("id", uids) : { data: [] },
    ]);
    const pm = Object.fromEntries((ps || []).map((p) => [p.id, p.full_name]));
    setRows((rv || []).map((r) => ({ ...r, title: tm[r.book_id], who: pm[r.user_id] || "A reader", reply: (rp || []).find((x) => x.review_id === r.id && x.responder_id === user?.id) })));
  };
  useEffect(() => { load(); }, [isbns.join(",")]);

  const send = async (r) => {
    const body = (drafts[r.id] || "").trim();
    if (body.length < 2) return;
    setBusy(r.id);
    const { error } = await supabase.from("review_replies").insert({ review_id: r.id, responder_id: me.id, body });
    if (error) alert("Could not send the reply: " + error.message);
    setDrafts({ ...drafts, [r.id]: "" }); setBusy(null); load();
  };
  const removeReply = async (id) => { await supabase.from("review_replies").delete().eq("id", id); load(); };

  if (!rows) return <p className="text-forest-600">Loading reviews...</p>;
  if (rows.length === 0) return <p className="bg-white rounded-2xl border border-peach-200 p-6 text-forest-700">No reviews yet on your books. Reviews appear here when readers who finished your titles write one and it is approved.</p>;
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <article key={r.id} className="bg-white rounded-xl border border-peach-200 p-4">
          <p className="text-sm font-medium text-forest-900">{r.title} <span className="text-gold-500 ml-2" aria-label={`${r.rating} out of 5`}>{"★".repeat(r.rating)}</span></p>
          <p className="text-forest-800 mt-1">{r.review_text}</p>
          <p className="text-xs text-forest-600 mt-1">{r.who} on {new Date(r.created_at).toLocaleDateString("en-IN")}</p>
          {r.reply ? (
            <div className="mt-3 ml-4 pl-3 border-l-2 border-gold-400">
              <p className="text-sm text-forest-900">{r.reply.body}</p>
              <button onClick={() => removeReply(r.reply.id)} className="text-xs text-gray-500 underline mt-1">Delete reply</button>
            </div>
          ) : (
            <div className="mt-3 flex gap-2">
              <input value={drafts[r.id] || ""} onChange={(e) => setDrafts({ ...drafts, [r.id]: e.target.value })} maxLength={1000} placeholder="Write a public reply" className="flex-1 border border-peach-200 rounded-lg px-3 py-1.5 text-sm" />
              <button onClick={() => send(r)} disabled={busy === r.id} className="bg-forest-900 text-peach-50 px-4 py-1.5 rounded-lg text-sm disabled:opacity-50">Reply</button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
