"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/client";
import PublisherNav from "../../../components/PublisherNav";
import { TAGS } from "../../../components/TitleForm";
import { tryOpenLibraryCover } from "../../../lib/coverFetch";

export default function Catalogue() {
  const supabase = createClient();
  const [items, setItems] = useState(null);
  const [shelves, setShelves] = useState({});
  const [progress, setProgress] = useState("");

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [{ data }, { data: sh }] = await Promise.all([
      supabase.from("publisher_titles").select("*").eq("publisher_id", user.id).order("created_at", { ascending: false }),
      supabase.rpc("publisher_title_shelves"),
    ]);
    setItems(data || []);
    setShelves(Object.fromEntries((sh || []).map((x) => [x.title_id, x])));
  };
  useEffect(() => { load(); }, []);

  const remove = async (id) => { if (!confirm("Delete this title?")) return; await supabase.from("publisher_titles").delete().eq("id", id); load(); };

  const fillCovers = async () => {
    const todo = items.filter((i) => !i.cover_url && i.isbn);
    let found = 0;
    for (let n = 0; n < todo.length; n++) {
      setProgress(`Looking for covers: ${n + 1} of ${todo.length}`);
      const url = await tryOpenLibraryCover(todo[n].isbn);
      if (url) { await supabase.from("publisher_titles").update({ cover_url: url }).eq("id", todo[n].id); found++; }
    }
    setProgress(`Done. ${found} of ${todo.length} covers found. Add the others by hand with Edit.`);
    load();
  };

  if (!items) return <div className="p-6">Loading...</div>;
  const missing = items.filter((i) => !i.cover_url).length;
  const tagLabel = Object.fromEntries(TAGS);
  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-5 flex-wrap gap-3">
        <h1 className="font-display text-3xl text-forest-900">Catalogue</h1>
        <Link href="/publisher/inventory/new" className="bg-forest-900 text-peach-50 px-4 py-2 rounded-lg hover:bg-forest-800">Add a title</Link>
      </div>
      <PublisherNav active="/publisher/inventory" />
      {missing > 0 && (
        <div className="mb-5 bg-gold-100 text-gold-800 rounded-lg p-3 text-sm flex flex-wrap items-center gap-3">
          <span>{missing} {missing === 1 ? "title has" : "titles have"} no cover.</span>
          <button onClick={fillCovers} className="underline font-medium">Find covers by ISBN</button>
          {progress && <span>{progress}</span>}
        </div>
      )}
      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-peach-200 p-8 text-center text-forest-700">
          No titles yet. <Link href="/publisher/inventory/new" className="underline">Add one</Link> or <Link href="/publisher/upload" className="underline">upload a CSV</Link>.
        </div>
      ) : (
        <div className="grid gap-3">
          {items.map((t) => {
            const s = shelves[t.id];
            return (
              <div key={t.id} className="bg-white rounded-2xl border border-peach-200 p-4 flex gap-4">
                {t.cover_url ? <img src={t.cover_url} alt="" className="w-16 h-24 object-cover rounded shrink-0" /> : <Link href={`/publisher/inventory/${t.id}/edit`} className="w-16 h-24 rounded bg-peach-200 text-[11px] text-forest-700 flex items-center justify-center text-center p-1 shrink-0">Add cover</Link>}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-forest-900">{t.title}</h3>
                  <p className="text-sm text-forest-700">{t.author || "Unknown author"}{t.isbn ? ` · ${t.isbn}` : ""}</p>
                  <p className="text-sm text-forest-800 mt-1">{t.price != null ? `₹${t.price}` : "No price"} · {t.quantity} in stock{t.tag !== "regular" ? ` · ${tagLabel[t.tag]}` : ""}</p>
                  {t.isbn && <p className="text-xs text-forest-600 mt-1">{s ? `${s.shelves} reader ${s.shelves === 1 ? "shelf holds" : "shelves hold"} this, ${s.finished} finished` : ""}</p>}
                  <div className="flex gap-4 mt-2 text-sm">
                    <Link href={`/publisher/inventory/${t.id}/edit`} className="text-forest-800 underline">Edit</Link>
                    <button onClick={() => remove(t.id)} className="text-red-600">Delete</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
