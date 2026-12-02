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
      const [{ data: prof }, { data: inv }, { data: enq }] = await Promise.all([
        supabase.from("profiles").select("id, full_name, is_approved").eq("id", user.id).single(),
        supabase.from("publisher_inventory").select("*").eq("publisher_id", user.id),
        supabase.from("publisher_enquiries").select("id, status").eq("publisher_id", user.id),
      ]);
      const ids = (inv || []).map((i) => i.book_id);
      const { data: bs } = ids.length ? await supabase.from("public_books").select("id, title").in("id", ids) : { data: [] };
      const tm = Object.fromEntries((bs || []).map((b) => [b.id, b.title]));
      setS({ prof, inv: (inv || []).map((i) => ({ ...i, title: tm[i.book_id] || "Untitled" })), newEnq: (enq || []).filter((e) => e.status === "new").length, totalEnq: (enq || []).length });
    })();
  }, []);
  if (!s) return <div className="p-6">Loading...</div>;
  const copies = s.inv.reduce((a, i) => a + (i.quantity || 0), 0);
  const low = s.inv.filter((i) => (i.quantity || 0) <= 5).sort((a, b) => (a.quantity || 0) - (b.quantity || 0));
  const cards = [[s.inv.length, "titles listed"], [copies, "copies in stock"], [low.length, "low or out of stock"], [s.newEnq, "new enquiries"]];
  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl text-forest-900 mb-1">Publisher dashboard</h1>
      <p className="text-forest-700 mb-5">{s.prof?.full_name}</p>
      <PublisherNav active="/publisher/dashboard" />
      {s.prof && !s.prof.is_approved && <p className="mb-6 bg-gold-100 text-gold-800 rounded-lg p-3 text-sm">Your account is waiting for approval. Your catalogue goes public once approved.</p>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {cards.map(([n, l]) => (
          <div key={l} className="bg-white rounded-2xl border border-peach-200 p-4 text-center">
            <div className="font-display text-3xl text-forest-900">{n}</div>
            <div className="text-xs text-forest-600 mt-1">{l}</div>
          </div>
        ))}
      </div>
      {s.newEnq > 0 && <Link href="/publisher/enquiries" className="block mb-8 bg-gold-100 text-gold-800 rounded-lg p-3">You have {s.newEnq} new {s.newEnq === 1 ? "enquiry" : "enquiries"}. Open your inbox.</Link>}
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
