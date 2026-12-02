"use client";
import { useEffect, useState } from "react";
import { createClient } from "../../../lib/supabase/client";
import WriterNav from "../../../components/WriterNav";

export default function Claims() {
  const supabase = createClient();
  const [me, setMe] = useState(null);
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [claims, setClaims] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const loadClaims = async (uid) => {
    const { data } = await supabase.from("book_claims").select("*").eq("writer_id", uid).order("created_at", { ascending: false });
    setClaims(data || []);
  };
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: p } = await supabase.from("profiles").select("id, full_name, is_approved").eq("id", user.id).single();
      setMe(p); setQ(p?.full_name || ""); loadClaims(user.id);
    })();
  }, []);

  const search = async () => {
    const term = q.trim();
    if (term.length < 2) return;
    setBusy(true); setMsg("");
    const { data } = await supabase.from("public_books").select("id, isbn, title, author, cover_url").or(`author.ilike.%${term.replace(/[%,]/g, " ")}%,title.ilike.%${term.replace(/[%,]/g, " ")}%`).limit(120);
    const seen = new Set(); const out = [];
    (data || []).forEach((b) => { const k = b.isbn || `${(b.title || "").toLowerCase()}|${(b.author || "").toLowerCase()}`; if (!seen.has(k)) { seen.add(k); out.push(b); } });
    setResults(out); setBusy(false);
    if (!out.length) setMsg("No books found. Readers have not added this book yet.");
  };

  const claim = async (b) => {
    const { error } = await supabase.from("book_claims").insert({ writer_id: me.id, isbn: b.isbn || null, title: b.title, author: b.author, cover_url: b.cover_url });
    if (error) setMsg(error.code === "23505" ? "You already claimed this book." : "Could not claim: " + error.message);
    else { setMsg("Claim sent. You will see this book's numbers once it is approved."); loadClaims(me.id); }
  };
  const withdraw = async (id) => { await supabase.from("book_claims").delete().eq("id", id); loadClaims(me.id); };

  const isClaimed = (b) => claims.some((c) => (b.isbn && c.isbn === b.isbn) || (!b.isbn && c.title.toLowerCase() === (b.title || "").toLowerCase()));

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl text-forest-900 mb-5">Claim your books</h1>
      <WriterNav active="/writer/claims" />
      {me && !me.is_approved && <p className="mb-6 bg-gold-100 text-gold-800 rounded-lg p-3 text-sm">You can claim books once your writer account is approved.</p>}
      <p className="text-forest-700 mb-3">Search for your name or a title. Claim a book to see how many readers' shelves hold it. We check each claim before it goes live.</p>
      <div className="flex gap-2 mb-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} placeholder="Your name or a book title" className="flex-1 border border-peach-200 rounded-lg px-3 py-2 bg-white" />
        <button onClick={search} disabled={busy} className="bg-forest-900 text-peach-50 px-5 py-2 rounded-lg">{busy ? "..." : "Search"}</button>
      </div>
      {msg && <p className="text-sm text-forest-700 mb-3">{msg}</p>}
      <div className="grid sm:grid-cols-2 gap-3 mb-10">
        {results.map((b) => (
          <div key={b.id} className="bg-white rounded-xl border border-peach-200 p-3 flex gap-3 items-center">
            {b.cover_url ? <img src={b.cover_url} alt="" className="w-12 h-16 object-cover rounded" /> : <div className="w-12 h-16 rounded bg-peach-200" />}
            <div className="flex-1 min-w-0"><p className="font-medium text-forest-900 truncate">{b.title}</p><p className="text-xs text-forest-600 truncate">{b.author}</p></div>
            {isClaimed(b) ? <span className="text-xs text-forest-600">Claimed</span> : <button onClick={() => claim(b)} disabled={!me?.is_approved} className="text-sm bg-gold-400 text-forest-900 font-semibold px-3 py-1.5 rounded-lg hover:bg-gold-300 disabled:opacity-50">This is my book</button>}
          </div>
        ))}
      </div>
      <h2 className="font-display text-2xl text-forest-900 mb-3">Your claims</h2>
      {claims.length === 0 ? <p className="text-forest-600">None yet.</p> : (
        <div className="space-y-2">
          {claims.map((c) => (
            <div key={c.id} className="bg-white rounded-xl border border-peach-200 p-3 flex justify-between items-center">
              <span className="text-forest-900">{c.title}</span>
              <span className="flex items-center gap-3 text-sm">
                <span className={c.status === "approved" ? "text-forest-600" : c.status === "rejected" ? "text-red-600" : "text-gold-700"}>{c.status === "pending" ? "Waiting for approval" : c.status === "approved" ? "Approved" : "Not approved"}</span>
                {c.status === "pending" && <button onClick={() => withdraw(c.id)} className="text-gray-500 underline">Withdraw</button>}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
