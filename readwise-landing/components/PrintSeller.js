"use client";
import { useEffect, useState } from "react";
import { createClient } from "../lib/supabase/client";
import ImageUpload from "./ImageUpload";
import CoverUpload from "./CoverUpload";

export const PRINT_STATUS = { new: "Ordered", confirmed: "Order confirmed", paid: "Money received", shipped: "Shipped", done: "Delivered", cancelled: "Cancelled" };
const blank = { title: "", author: "", isbn: "", description: "", cover_url: "", price: "", lead_days: "", max_copies: "", upi_id: "", qr_url: "" };

export default function PrintSeller({ Nav, active }) {
  const supabase = createClient();
  const [offers, setOffers] = useState(null);
  const [reqs, setReqs] = useState([]);
  const [f, setF] = useState(blank);
  const [editId, setEditId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const input = "w-full border border-peach-200 rounded-lg px-3 py-2 bg-white";

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [{ data: o }, { data: r }] = await Promise.all([
      supabase.from("print_offers").select("*").eq("seller_id", user.id).order("created_at", { ascending: false }),
      supabase.from("print_requests").select("*").eq("seller_id", user.id).order("created_at", { ascending: false }),
    ]);
    setOffers(o || []); setReqs(r || []);
  };
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault(); setBusy(true); setMsg("");
    if (!f.upi_id.trim() && !f.qr_url) { setMsg("Add a UPI ID or a payment QR, so readers know how to pay you."); setBusy(false); return; }
    const { data: { user } } = await supabase.auth.getUser();
    const row = { title: f.title.trim(), author: f.author.trim() || null, isbn: f.isbn.replace(/[^0-9Xx]/g, "") || null, description: f.description.trim() || null, cover_url: f.cover_url || null, price: parseFloat(f.price), lead_days: f.lead_days ? parseInt(f.lead_days) : null, max_copies: f.max_copies ? parseInt(f.max_copies) : null, upi_id: f.upi_id.trim() || null, qr_url: f.qr_url || null };
    const { error } = editId ? await supabase.from("print_offers").update(row).eq("id", editId) : await supabase.from("print_offers").insert({ ...row, seller_id: user.id });
    setBusy(false);
    if (error) setMsg("Could not save: " + error.message);
    else { setF(blank); setEditId(null); setMsg(editId ? "Saved." : "Listed. It shows on the Print on demand page once your account is approved."); load(); }
  };
  const edit = (o) => { setEditId(o.id); setF({ title: o.title, author: o.author || "", isbn: o.isbn || "", description: o.description || "", cover_url: o.cover_url || "", price: o.price, lead_days: o.lead_days || "", max_copies: o.max_copies || "", upi_id: o.upi_id || "", qr_url: o.qr_url || "" }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const toggle = async (o) => { await supabase.from("print_offers").update({ is_active: !o.is_active }).eq("id", o.id); load(); };
  const remove = async (o) => { if (confirm(`Delete "${o.title}"? Its requests are deleted too.`)) { await supabase.from("print_offers").delete().eq("id", o.id); load(); } };
  const setStatus = async (id, status) => { await supabase.from("print_requests").update({ status }).eq("id", id); load(); };

  if (!offers) return <div className="p-6">Loading...</div>;
  const open = reqs.filter((r) => !["done", "cancelled"].includes(r.status));
  const closed = reqs.filter((r) => ["done", "cancelled"].includes(r.status));

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl text-forest-900 mb-1">Print on demand</h1>
      <p className="text-forest-700 mb-5">Readers ask for a printed copy. They pay you directly and you send the book. MyBookSelf only passes on the request.</p>
      <Nav active={active} />

      <h2 className="font-display text-2xl text-forest-900 mb-3">Requests ({open.length} open)</h2>
      {open.length === 0 && <p className="bg-white rounded-2xl border border-peach-200 p-6 text-forest-700 mb-6">No open requests.</p>}
      <div className="space-y-3 mb-8">
        {open.map((r) => (
          <article key={r.id} className="bg-white rounded-2xl border border-peach-200 p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <p className="font-semibold text-forest-900">{r.copies} x {r.title}</p>
              <span className="text-xs text-forest-600">{new Date(r.created_at).toLocaleString("en-IN")}</span>
            </div>
            <p className="text-sm text-forest-800 mt-2"><b>{r.full_name}</b>, {r.phone}</p>
            <p className="text-sm text-forest-800 whitespace-pre-wrap">{r.address}</p>
            {r.note && <p className="text-sm text-forest-600 mt-1">Note: {r.note}</p>}
            <p className="text-sm mt-2 text-forest-800">
              {r.reader_paid_at ? <span className="text-forest-900">Reader says money was sent on {new Date(r.reader_paid_at).toLocaleDateString("en-IN")}. Check your account, then mark Money received.</span> : <span className="text-forest-600">Reader has not marked payment yet.</span>}
              {r.received_at && <span className="block text-forest-900">Reader confirmed the book arrived.</span>}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <label className="text-sm text-forest-700">Status</label>
              <select value={r.status} onChange={(e) => setStatus(r.id, e.target.value)} className="border border-peach-200 rounded-lg px-2 py-1 text-sm bg-white">
                {Object.entries(PRINT_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </article>
        ))}
      </div>
      {closed.length > 0 && <p className="text-sm text-forest-600 mb-8">{closed.length} finished or cancelled request{closed.length === 1 ? "" : "s"} kept for your records.</p>}

      <form onSubmit={save} className="bg-white rounded-2xl border border-peach-200 p-5 space-y-3 mb-8">
        <h2 className="font-display text-xl text-forest-900">{editId ? "Edit title" : "List a title for printing"}</h2>
        <input required placeholder="Book title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={input} />
        <div className="grid sm:grid-cols-2 gap-3">
          <input placeholder="Author" value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} className={input} />
          <input placeholder="ISBN (optional)" value={f.isbn} onChange={(e) => setF({ ...f, isbn: e.target.value })} className={input} />
          <input required type="number" min="0" step="0.01" placeholder="Price per copy (₹)" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} className={input} />
          <input type="number" min="1" max="120" placeholder="Days to print and send" value={f.lead_days} onChange={(e) => setF({ ...f, lead_days: e.target.value })} className={input} />
          <input type="number" min="1" placeholder="Copy limit for this print run (optional)" value={f.max_copies} onChange={(e) => setF({ ...f, max_copies: e.target.value })} className={input} />
        </div>
        <textarea rows="3" placeholder="About the book, paper, binding, size..." value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={input} maxLength={1500} />
        <CoverUpload id="po-cover" value={f.cover_url} onChange={(u) => setF((p) => ({ ...p, cover_url: u }))} />
        <div className="rounded-xl bg-peach-50 p-3 space-y-3">
          <p className="text-sm text-forest-800">How readers pay you. Only a reader who sends a request sees this.</p>
          <input placeholder="Your UPI ID, for example name@bank" value={f.upi_id} onChange={(e) => setF({ ...f, upi_id: e.target.value })} className={input} maxLength={100} />
          <ImageUpload id="po-qr" label="Payment QR (optional)" value={f.qr_url} onChange={(u) => setF((p) => ({ ...p, qr_url: u }))} />
        </div>
        {msg && <p className="text-sm text-forest-700">{msg}</p>}
        <div className="flex gap-2">
          <button disabled={busy} className="bg-forest-900 text-peach-50 px-5 py-2.5 rounded-lg disabled:opacity-50">{busy ? "Saving..." : editId ? "Save changes" : "List title"}</button>
          {editId && <button type="button" onClick={() => { setEditId(null); setF(blank); }} className="border border-peach-200 px-5 py-2.5 rounded-lg">Cancel</button>}
        </div>
      </form>

      <h2 className="font-display text-2xl text-forest-900 mb-3">Your print titles</h2>
      {offers.length === 0 ? <p className="text-forest-600">None yet.</p> : (
        <div className="space-y-2">
          {offers.map((o) => (
            <div key={o.id} className="bg-white rounded-xl border border-peach-200 p-3 flex flex-wrap justify-between items-center gap-3">
              <div><p className="font-medium text-forest-900">{o.title}</p><p className="text-xs text-forest-600">₹{o.price}{o.lead_days ? `, ${o.lead_days} days` : ""} · {o.is_active ? "Open for requests" : "Paused"}{o.max_copies ? ` · limit ${o.max_copies}` : ""}</p></div>
              <div className="flex gap-3 text-sm">
                <button onClick={() => edit(o)} className="underline text-forest-800">Edit</button>
                <button onClick={() => toggle(o)} className="underline text-forest-800">{o.is_active ? "Pause" : "Open"}</button>
                <button onClick={() => remove(o)} className="underline text-red-600">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
