"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/client";

function parseCSV(text) {
  text = text.replace(/^﻿/, "");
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
const TEMPLATE = "title,author,isbn,genre,shelf,status,pages\nThe Alchemist,Paulo Coelho,9780062315007,Fiction,Home,finished,208\nWings of Fire,A. P. J. Abdul Kalam,,Biography,Office,to read,\n";
const MAX = 300;

// status words from our template, Goodreads and plain lists
function mapStatus(v) {
  const s = (v || "").toLowerCase().trim();
  if (["finished", "read", "done", "completed"].includes(s)) return ["finished", "finished"];
  if (["reading", "currently reading", "currently-reading", "currently_reading"].includes(s)) return ["reading", "currently_reading"];
  return ["unread", "queue"];
}

export default function ImportBooks() {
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
    const col = (...names) => { for (const n of names) { const i = head.indexOf(n); if (i >= 0) return i; } return -1; };
    const ti = col("title"), ai = col("author"), ii = col("isbn13", "isbn"), gi = col("genre"), si = col("shelf", "shelf location", "location"), sti = col("status", "exclusive shelf", "reading status"), pi = col("pages", "number of pages", "total pages");
    if (ti < 0) { setError("The first row must have a column named title. Download the template to see the format."); return; }
    const get = (r, i) => (i >= 0 ? (r[i] || "").trim() : "");
    const out = rows.slice(1, MAX + 1).map((r) => ({
      title: get(r, ti), author: get(r, ai), isbn: get(r, ii).replace(/[^0-9Xx]/g, ""), genre: get(r, gi), shelf: get(r, si),
      status: mapStatus(get(r, sti)), pages: parseInt(get(r, pi)) || 0,
    })).filter((x) => x.title);
    if (rows.length > MAX + 1) setError(`Only the first ${MAX} rows are used. Upload the rest in a second file.`);
    setItems(out); e.target.value = "";
  };

  const importAll = async () => {
    setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { data: own } = await supabase.from("books").select("isbn, title, author").eq("user_id", user.id).limit(5000);
    const isbnSet = new Set((own || []).map((x) => x.isbn).filter(Boolean));
    const nameSet = new Set((own || []).map((x) => `${(x.title || "").toLowerCase()}|${(x.author || "").toLowerCase()}`));
    let skipped = 0, added = 0, failed = 0;
    const now = new Date().toISOString();
    const toAdd = [];
    for (const it of items) {
      const key = `${it.title.toLowerCase()}|${it.author.toLowerCase()}`;
      if ((it.isbn && isbnSet.has(it.isbn)) || nameSet.has(key)) { skipped++; continue; }
      if (it.isbn) isbnSet.add(it.isbn); nameSet.add(key);
      toAdd.push({ user_id: user.id, title: it.title, author: it.author || null, isbn: it.isbn || null, genre: it.genre || null, shelf_location: it.shelf || null, total_pages: it.pages, status: it.status[0], reading_status: it.status[1], current_page: 0, created_at: now, updated_at: now });
    }
    for (let i = 0; i < toAdd.length; i += 50) {
      const chunk = toAdd.slice(i, i + 50);
      const { error } = await supabase.from("books").insert(chunk);
      if (error) failed += chunk.length; else added += chunk.length;
    }
    setBusy(false); setReport({ added, skipped, failed }); setItems([]);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link href="/books/add" className="text-blue-900 hover:underline">← Add books</Link>
      <h1 className="font-display text-3xl text-forest-900 my-4">Import many books from a file</h1>
      <p className="text-gray-700 mb-3">For big collections. Save your spreadsheet as <b>CSV</b>, with a first row of column names. Only <b>title</b> is required. Other columns: <b>author, isbn, genre, shelf, status, pages</b>. Status can be <i>to read</i>, <i>reading</i> or <i>finished</i>. A Goodreads export works too. Up to {MAX} rows at a time. Books you already have are skipped.</p>
      <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`} download="mybookself_import_template.csv" className="text-blue-900 underline text-sm">Download a template</a>
      <div className="mt-4">
        <label htmlFor="csv" className="inline-block cursor-pointer bg-forest-900 text-peach-50 px-5 py-2.5 rounded-lg hover:bg-forest-800">Choose CSV file</label>
        <input id="csv" type="file" accept=".csv,text/csv" onChange={onFile} className="sr-only" />
      </div>
      <p className="text-xs text-gray-600 mt-2">Covers are not in the file. Open a book on your shelf to add its cover.</p>
      {error && <p className="text-sm text-red-600 mt-3">{error}</p>}
      {report && <p className="mt-4 bg-forest-100 text-forest-900 rounded-lg p-3">Done: {report.added} added, {report.skipped} already on your shelf, {report.failed} could not be added. <Link href="/books" className="underline">Open my shelf</Link></p>}
      {items.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 font-medium">{items.length} books ready. Check them, then import.</p>
          <div className="bg-white rounded-xl border border-peach-200 overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-peach-100 text-left"><tr><th className="p-2">Title</th><th className="p-2">Author</th><th className="p-2">ISBN</th><th className="p-2">Shelf</th><th className="p-2">Status</th></tr></thead>
              <tbody>{items.map((it, i) => <tr key={i} className="border-t border-peach-200"><td className="p-2">{it.title}</td><td className="p-2">{it.author}</td><td className="p-2">{it.isbn}</td><td className="p-2">{it.shelf}</td><td className="p-2">{it.status[0] === "finished" ? "finished" : it.status[0] === "reading" ? "reading" : "to read"}</td></tr>)}</tbody>
            </table>
          </div>
          <button onClick={importAll} disabled={busy} className="mt-4 bg-gold-400 text-forest-900 font-semibold px-6 py-2.5 rounded-lg hover:bg-gold-300 disabled:opacity-50">{busy ? "Importing..." : `Import ${items.length} books`}</button>
        </div>
      )}
    </div>
  );
}
