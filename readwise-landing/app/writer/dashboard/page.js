"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/client";
import WriterNav from "../../../components/WriterNav";
import ReviewInbox from "../../../components/ReviewInbox";

export default function WriterDashboard() {
  const supabase = createClient();
  const [state, setState] = useState({ loading: true });

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [{ data: prof }, { data: stats }, { data: fol }, { data: myBooks }, { data: pend }] = await Promise.all([
        supabase.from("profiles").select("id, full_name, is_approved").eq("id", user.id).single(),
        supabase.rpc("writer_dashboard_stats"),
        supabase.from("public_writer_followers").select("followers").eq("writer_id", user.id).maybeSingle(),
        supabase.from("writer_books").select("id").eq("writer_id", user.id),
        supabase.from("book_claims").select("id").eq("writer_id", user.id).eq("status", "pending"),
      ]);
      const claimed = stats || [];
      // reviews on claimed books
      const isbns = claimed.map((c) => c.isbn).filter(Boolean);
      let reviews = [];
      if (isbns.length) {
        const { data: copies } = await supabase.from("public_books").select("id, isbn, title").in("isbn", isbns);
        const ids = (copies || []).map((c) => c.id);
        const titleOf = Object.fromEntries((copies || []).map((c) => [c.id, c.title]));
        if (ids.length) {
          const { data: rv } = await supabase.from("user_reviews").select("*").in("book_id", ids).eq("is_approved", true).order("created_at", { ascending: false }).limit(10);
          reviews = (rv || []).map((r) => ({ ...r, title: titleOf[r.book_id] }));
        }
      }
      setState({ loading: false, prof, claimed, followers: fol?.followers || 0, listed: (myBooks || []).length, pending: (pend || []).length, reviews });
    })();
  }, []);

  if (state.loading) return <div className="p-6">Loading...</div>;
  const { prof, claimed, followers, listed, pending, reviews } = state;
  const shelves = claimed.reduce((a, c) => a + c.shelves, 0);
  const finished = claimed.reduce((a, c) => a + c.finished, 0);
  const cards = [[followers, "followers"], [shelves, "shelves hold your books"], [finished, "times finished"], [listed, "books listed"]];

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl text-forest-900 mb-1">Writer dashboard</h1>
      <p className="text-forest-700 mb-5">{prof?.full_name}</p>
      <WriterNav active="/writer/dashboard" />

      {prof && !prof.is_approved && <p className="mb-6 bg-gold-100 text-gold-800 rounded-lg p-3 text-sm">Your account is waiting for approval. Numbers and public pages start once you are approved.</p>}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {cards.map(([n, l]) => (
          <div key={l} className="bg-white rounded-2xl border border-peach-200 p-4 text-center">
            <div className="font-display text-3xl text-forest-900">{n}</div>
            <div className="text-xs text-forest-600 mt-1">{l}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        <Link href="/writer/books/new" className="bg-gold-400 text-forest-900 font-semibold px-4 py-2 rounded-lg hover:bg-gold-300">List a book</Link>
        <Link href="/writer/claims" className="border border-forest-900 text-forest-900 px-4 py-2 rounded-lg hover:bg-peach-100">Claim a book</Link>
        <Link href="/writer/events" className="border border-forest-900 text-forest-900 px-4 py-2 rounded-lg hover:bg-peach-100">Submit an event</Link>
        <Link href={`/profile/${prof?.id}`} className="border border-forest-900 text-forest-900 px-4 py-2 rounded-lg hover:bg-peach-100">View my public page</Link>
      </div>
      <h2 className="font-display text-2xl text-forest-900 mb-3">Your books on readers' shelves</h2>
      {claimed.length === 0 ? (
        <div className="bg-white rounded-2xl border border-peach-200 p-8 text-center">
          <p className="text-forest-700 mb-4">{pending ? `${pending} claim${pending === 1 ? "" : "s"} waiting for approval.` : "No claimed books yet. Claim a book that readers already own to see how many shelves hold it."}</p>
          <Link href="/writer/claims" className="bg-gold-400 text-forest-900 font-semibold px-5 py-2.5 rounded-lg hover:bg-gold-300">Claim your books</Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3 mb-8">
          {claimed.map((c) => (
            <div key={c.claim_id} className="bg-white rounded-2xl border border-peach-200 p-4 flex gap-4">
              {c.cover_url ? <img src={c.cover_url} alt="" className="w-16 h-24 object-cover rounded" /> : <div className="w-16 h-24 rounded bg-peach-200" />}
              <div>
                <h3 className="font-semibold text-forest-900">{c.title}</h3>
                <p className="text-sm text-forest-700 mt-1">{c.shelves} {c.shelves === 1 ? "shelf" : "shelves"}</p>
                <p className="text-xs text-forest-600">{c.reading} reading now, {c.finished} finished</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 className="font-display text-2xl text-forest-900 mb-3">Reader reviews</h2>
      <ReviewInbox isbns={[...new Set(claimed.map((c) => c.isbn).filter(Boolean))]} />
    </div>
  );
}
