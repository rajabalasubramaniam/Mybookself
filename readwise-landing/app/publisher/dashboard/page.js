"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/client";
import PublisherNav from "../../../components/PublisherNav";

export default function PublisherDashboard() {
  const supabase = createClient();
  const [s, setS] = useState(null);
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [{ data: prof }, { data: titles }, { data: enq }, { data: sh }] = await Promise.all([
        supabase.from("profiles").select("id, full_name, is_approved").eq("id", user.id).single(),
        supabase.from("publisher_titles").select("*").eq("publisher_id", user.id),
        supabase.from("publisher_enquiries").select("id, status").eq("publisher_id", user.id),
        supabase.rpc("publisher_title_shelves"),
      ]);
      setS({ prof, titles: titles || [], newEnq: (enq || []).filter((e) => e.status === "new").length, top: [...(sh || [])].filter((x) => x.shelves > 0).sort((a, b) => b.shelves - a.shelves).slice(0, 5), shelves: (sh || []).reduce((a, x) => a + x.shelves, 0), finished: (sh || []).reduce((a, x) => a + x.finished, 0) });
    })();
  }, []);
  if (!s) return <div className="p-6">Loading...</div>;
  const copies = s.titles.reduce((a, i) => a + (i.quantity || 0), 0);
  const low = s.titles.filter((i) => (i.quantity || 0) <= 5).sort((a, b) => (a.quantity || 0) - (b.quantity || 0));
  const cards = [[s.titles.length, "titles listed"], [copies, "copies in stock"], [s.shelves, "reader shelves hold your titles"], [s.finished, "times finished"], [low.length, "low or out of stock"], [s.newEnq, "new enquiries"]];
  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl text-forest-900 mb-1">Publisher dashboard</h1>
      <p className="text-forest-700 mb-5">{s.prof?.full_name}</p>
      <PublisherNav active="/publisher/dashboard" />
      {s.prof && !s.prof.is_approved && <p className="mb-6 bg-gold-100 text-gold-800 rounded-lg p-3 text-sm">Your account is waiting for approval. Your catalogue goes public once approved.</p>}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-8">
        {cards.map(([n, l]) => (
          <div key={l} className="bg-white rounded-2xl border border-peach-200 p-4 text-center">
            <div className="font-display text-3xl text-forest-900">{n}</div>
            <div className="text-xs text-forest-600 mt-1">{l}</div>
          </div>
        ))}
      </div>
      <p className="text-xs text-forest-600 -mt-5 mb-6">Shelf counts match your ISBNs against readers' books. Titles without an ISBN are not counted.</p>
      {s.newEnq > 0 && <Link href="/publisher/enquiries" className="block mb-8 bg-gold-100 text-gold-800 rounded-lg p-3">You have {s.newEnq} new {s.newEnq === 1 ? "enquiry" : "enquiries"}. Open your inbox.</Link>}
      <div className="flex flex-wrap gap-2 mb-8">
        <Link href="/publisher/inventory/new" className="bg-gold-400 text-forest-900 font-semibold px-4 py-2 rounded-lg hover:bg-gold-300">Add a title</Link>
        <Link href="/publisher/upload" className="border border-forest-900 text-forest-900 px-4 py-2 rounded-lg hover:bg-peach-100">Bulk upload</Link>
        <Link href="/publisher/events" className="border border-forest-900 text-forest-900 px-4 py-2 rounded-lg hover:bg-peach-100">Submit an event</Link>
        <Link href={`/profile/${s.prof?.id}`} className="border border-forest-900 text-forest-900 px-4 py-2 rounded-lg hover:bg-peach-100">View my public page</Link>
      </div>
      <h2 className="font-display text-2xl text-forest-900 mb-3">Recently updated titles</h2>
      {s.titles.length === 0 ? <p className="bg-white rounded-2xl border border-peach-200 p-6 text-forest-700 mb-8">No titles yet.</p> : (
        <div className="space-y-2 mb-8">
          {[...s.titles].sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at)).slice(0, 6).map((t) => (
            <Link key={t.id} href={`/publisher/inventory/${t.id}/edit`} className="bg-white rounded-xl border border-peach-200 p-3 flex justify-between gap-3 hover:border-gold-400">
              <span className="text-forest-900">{t.title}</span>
              <span className="text-forest-700 text-sm">{t.price ? `₹${t.price}` : "No price"}, {t.quantity || 0} in stock, {new Date(t.updated_at || t.created_at).toLocaleDateString("en-IN")}</span>
            </Link>
          ))}
          <Link href="/publisher/inventory" className="text-sm underline text-forest-800">See the full catalogue ({s.titles.length})</Link>
        </div>
      )}
      <h2 className="font-display text-2xl text-forest-900 mb-3">Most held on reader shelves</h2>
      {s.top.length === 0 ? <p className="bg-white rounded-2xl border border-peach-200 p-6 text-forest-700 mb-8">No reader holds your titles yet. Add ISBNs so we can match them.</p> : (
        <div className="space-y-2 mb-8">
          {s.top.map((x, i) => {
            const t = s.titles.find((t) => t.id === x.title_id);
            return (
              <div key={x.title_id} className="bg-white rounded-xl border border-peach-200 p-3 flex justify-between gap-3">
                <span className="text-forest-900"><span className="text-forest-500 mr-2">{i + 1}.</span>{t?.title}</span>
                <span className="text-forest-700 text-sm">{x.shelves} {x.shelves === 1 ? "shelf" : "shelves"}, {x.reading} reading, {x.finished} finished</span>
              </div>
            );
          })}
        </div>
      )}
      <h2 className="font-display text-2xl text-forest-900 mb-3">Low stock</h2>
      {low.length === 0 ? <p className="bg-white rounded-2xl border border-peach-200 p-6 text-forest-700">Every title has more than 5 copies.</p> : (
        <div className="space-y-2">
          {low.map((i) => (
            <div key={i.id} className="bg-white rounded-xl border border-peach-200 p-3 flex justify-between">
              <span className="text-forest-900">{i.title}</span>
              <span className={(i.quantity || 0) === 0 ? "text-red-600" : "text-gold-700"}>{(i.quantity || 0) === 0 ? "Out of stock" : `${i.quantity} left`}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
