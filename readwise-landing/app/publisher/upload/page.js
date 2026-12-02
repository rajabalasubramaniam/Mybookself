"use client";
import { useState } from "react";
import { createClient } from "../../../lib/supabase/client";
import PublisherNav from "../../../components/PublisherNav";

function parseCSV(text) {
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
    else cur += c;
  }
  if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim() !== ""));
}
const TEMPLATE = "title,author,isbn,price,quantity\nSample Book,Sample Author,9780000000002,299,20\n";

export default function BulkUpload() {
  const supabase = createClient();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);

  const onFile = async (e) => {
    setError(""); setReport(null);
    const f = e.target.files?.[0]; if (!f) return;
    const rows = parseCSV(await f.text());
    if (rows.length < 2) { setError("The file has no rows."); return; }
    const head = rows[0].map((h) => h.trim().toLowerCase());
    const idx = (n) => head.indexOf(n);
    if (idx("title") < 0 || idx("quantity") < 0) { setError("The first row must have the columns: title, author, isbn, price, quantity."); return; }
    const out = rows.slice(1, 201).map((r) => ({
      title: (r[idx("title")] || "").trim(), author: idx("author") >= 0 ? (r[idx("author")] || "").trim() : "",
      isbn: idx("isbn") >= 0 ? (r[idx("isbn")] || "").replace(/[^0-9Xx]/g, "") : "",
      price: idx("price") >= 0 && r[idx("price")] ? parseFloat(r[idx("price")]) : null,
      quantity: parseInt(r[idx("quantity")]) || 0,
    })).filter((x) => x.title);
    if (rows.length > 201) setError("Only the first 200 rows are used. Upload the rest in a second file.");
    setItems(out); e.target.value = "";
  };

  const importAll = async () => {
    setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { data: existing } = await supabase.from("publisher_inventory").select("book_id").eq("publisher_id", user.id);
    const have = new Set((existing || []).map((x) => x.book_id));
    let added = 0, skipped = 0, failed = 0;
    for (const it of items) {
      try {
        let bookId = null;
        if (it.isbn) { const { data } = await supabase.from("public_books").select("id").eq("isbn", it.isbn).limit(1); bookId = data?.[0]?.id || null; }
        if (!bookId) { const { data } = await supabase.from("public_books").select("id").ilike("title", it.title).ilike("author", it.author || "%").limit(1); bookId = data?.[0]?.id || null; }
        if (!bookId) {
          const { data: nb, error: e1 } = await supabase.from("books").insert({ title: it.title, author: it.author || null, isbn: it.isbn || null, user_id: user.id, status: "unread", reading_status: "queue" }).select("id").single();
          if (e1) { failed++; continue; }
          bookId = nb.id;
        }
        if (have.has(bookId)) { skipped++; continue; }
        const { error: e2 } = await supabase.from("publisher_inventory").insert({ publisher_id: user.id, book_id: bookId, quantity: it.quantity, price: it.price });
        if (e2) failed++; else { added++; have.add(bookId); }
      } catch (err) { failed++; }
    }
    setBusy(false); setReport({ added, skipped, failed }); setItems([]);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl text-forest-900 mb-5">Bulk upload</h1>
      <PublisherNav active="/publisher/upload" />
      <p className="text-forest-700 mb-3">Add many titles at once from a CSV file (save your spreadsheet as CSV). Columns: <b>title, author, isbn, price, quantity</b>. Up to 200 rows at a time. Titles already in your catalogue are skipped.</p>
      <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`} download="catalogue_template.csv" className="text-forest-800 underline text-sm">Download a template</a>
      <div className="mt-4">
        <label htmlFor="csv" className="inline-block cursor-pointer bg-forest-900 text-peach-50 px-5 py-2.5 rounded-lg hover:bg-forest-800">Choose CSV file</label>
        <input id="csv" type="file" accept=".csv,text/csv" onChange={onFile} className="sr-only" />
      </div>
      {error && <p className="text-sm text-red-600 mt-3">{error}</p>}
      {report && <p className="mt-4 bg-forest-100 text-forest-900 rounded-lg p-3">Done: {report.added} added, {report.skipped} already in your catalogue, {report.failed} could not be added.</p>}
      {items.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-forest-900 font-medium">{items.length} rows ready. Check them, then import.</p>
          <div className="bg-white rounded-xl border border-peach-200 overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-peach-100 text-left"><tr><th className="p-2">Title</th><th className="p-2">Author</th><th className="p-2">ISBN</th><th className="p-2">Price</th><th className="p-2">Qty</th></tr></thead>
              <tbody>{items.map((it, i) => <tr key={i} className="border-t border-peach-200"><td className="p-2">{it.title}</td><td className="p-2">{it.author}</td><td className="p-2">{it.isbn}</td><td className="p-2">{it.price ?? ""}</td><td className="p-2">{it.quantity}</td></tr>)}</tbody>
            </table>
          </div>
          <button onClick={importAll} disabled={busy} className="mt-4 bg-gold-400 text-forest-900 font-semibold px-6 py-2.5 rounded-lg hover:bg-gold-300 disabled:opacity-50">{busy ? "Importing..." : `Import ${items.length} titles`}</button>
        </div>
      )}
    </div>
  );
}
