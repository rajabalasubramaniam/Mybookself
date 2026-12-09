"use client";
import { useState } from "react";
import { searchBooksByISBN } from "../lib/bookSearch";
import { tryOpenLibraryCover } from "../lib/coverFetch";
import { GENRES } from "../lib/genreGuess";
import CoverUpload from "./CoverUpload";

export const TAGS = [["regular", "Regular"], ["new_release", "New release"], ["old_stock", "Old stock"], ["rare", "Rare book"], ["preorder", "Pre-booking"], ["offer", "Offer"]];

export default function TitleForm({ initial, onSave, saving, submitLabel = "Save" }) {
  const [f, setF] = useState({ title: "", author: "", isbn: "", genre: "", description: "", cover_url: "", price: "", quantity: "", tag: "regular", offer_price: "", offer_ends: "", ...initial });
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const input = "w-full px-4 py-2 border rounded-lg bg-white";

  const fetchDetails = async () => {
    if (!f.isbn.trim()) return setNote("Type an ISBN first.");
    setBusy(true); setNote("");
    try {
      const r = await searchBooksByISBN(f.isbn.replace(/[^0-9Xx]/g, ""));
      setF((p) => ({ ...p, title: p.title || r.title || "", author: p.author || r.author || "", genre: p.genre || r.genre || "", description: p.description || r.description || "", cover_url: p.cover_url || r.cover_url || "" }));
      setNote(r.cover_url ? "Details and cover found. Check them and save." : "Details found, but no cover. Upload one below.");
    } catch (e) {
      const url = await tryOpenLibraryCover(f.isbn);
      if (url) { set("cover_url", url); setNote("Only a cover was found. Type the other details."); }
      else setNote("Nothing found online for this ISBN. Type the details and upload a cover.");
    }
    setBusy(false);
  };
  const findCover = async () => {
    setBusy(true); setNote("");
    const url = await tryOpenLibraryCover(f.isbn);
    if (url) { set("cover_url", url); setNote("Cover found. You can still replace it."); } else setNote("No cover found for this ISBN. Upload one below.");
    setBusy(false);
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave({ ...f, price: f.price === "" ? null : parseFloat(f.price), quantity: parseInt(f.quantity) || 0, isbn: f.isbn.replace(/[^0-9Xx]/g, "") || null, title: f.title.trim(), author: f.author.trim() || null, genre: f.genre || null, description: f.description.trim() || null, cover_url: f.cover_url || null, offer_price: f.offer_price === "" || f.offer_price == null ? null : parseFloat(f.offer_price), offer_ends: f.offer_price === "" || f.offer_price == null ? null : (f.offer_ends || null) }); }} className="space-y-4">
      <div>
        <label className="block text-gray-700 mb-2">ISBN (optional)</label>
        <div className="flex gap-2 flex-wrap">
          <input value={f.isbn} onChange={(e) => set("isbn", e.target.value)} className={`${input} flex-1 min-w-[160px]`} placeholder="978..." />
          <button type="button" onClick={fetchDetails} disabled={busy} className="bg-forest-900 text-peach-50 px-4 py-2 rounded-lg text-sm">{busy ? "..." : "Fetch details"}</button>
          <button type="button" onClick={findCover} disabled={busy} className="border border-forest-900 text-forest-900 px-4 py-2 rounded-lg text-sm">Find cover</button>
        </div>
        {note && <p className="text-sm text-forest-700 mt-2">{note}</p>}
      </div>
      <div><label className="block text-gray-700 mb-2">Title</label><input required value={f.title} onChange={(e) => set("title", e.target.value)} className={input} /></div>
      <div><label className="block text-gray-700 mb-2">Author</label><input value={f.author} onChange={(e) => set("author", e.target.value)} className={input} /></div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label className="block text-gray-700 mb-2">Genre</label>
          <select value={f.genre || ""} onChange={(e) => set("genre", e.target.value)} className={input}><option value="">Not set</option>{GENRES.map((g) => <option key={g} value={g}>{g}</option>)}</select></div>
        <div><label className="block text-gray-700 mb-2">Label</label>
          <select value={f.tag} onChange={(e) => set("tag", e.target.value)} className={input}>{TAGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
        <div><label className="block text-gray-700 mb-2">Price (₹)</label><input type="number" min="0" step="0.01" value={f.price ?? ""} onChange={(e) => set("price", e.target.value)} className={input} /></div>
        <div><label className="block text-gray-700 mb-2">Copies in stock</label><input type="number" min="0" value={f.quantity} onChange={(e) => set("quantity", e.target.value)} className={input} /></div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label className="block text-gray-700 mb-2">Offer price (₹, optional)</label><input type="number" min="0" step="0.01" value={f.offer_price ?? ""} onChange={(e) => set("offer_price", e.target.value)} className={input} placeholder="Leave empty for no offer" /></div>
        <div><label className="block text-gray-700 mb-2">Offer ends on</label><input type="date" value={f.offer_ends || ""} onChange={(e) => set("offer_ends", e.target.value)} className={input} disabled={f.offer_price === "" || f.offer_price == null} /></div>
      </div>
      <div><label className="block text-gray-700 mb-2">About the book</label><textarea rows="3" value={f.description || ""} onChange={(e) => set("description", e.target.value)} className={input} /></div>
      <CoverUpload id="title-cover" value={f.cover_url} onChange={(url) => set("cover_url", url)} />
      <button disabled={saving} className="bg-forest-900 text-peach-50 px-6 py-3 rounded-lg hover:bg-forest-800 disabled:opacity-50">{saving ? "Saving..." : submitLabel}</button>
    </form>
  );
}
