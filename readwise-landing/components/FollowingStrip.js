"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase/client";

export default function FollowingStrip() {
  const supabase = createClient();
  const [items, setItems] = useState(null);
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: f } = await supabase.from("writer_follows").select("writer_id").eq("reader_id", user.id);
      const ids = (f || []).map((x) => x.writer_id);
      if (!ids.length) { setItems([]); return; }
      const [{ data: ws }, { data: bs }] = await Promise.all([
        supabase.from("public_profiles").select("id, full_name").in("id", ids),
        supabase.from("public_writer_books").select("id, writer_id, title, cover_url, created_at").in("writer_id", ids).order("created_at", { ascending: false }),
      ]);
      setItems((ws || []).map((w) => ({ ...w, latest: (bs || []).find((b) => b.writer_id === w.id) })));
    })();
  }, []);
  if (!items || items.length === 0) return null;
  return (
    <div className="bg-white rounded-xl shadow p-5 mb-8">
      <h2 className="text-lg font-bold text-blue-900 mb-3">Writers you follow</h2>
      <div className="grid sm:grid-cols-2 gap-3">
        {items.map((w) => (
          <Link key={w.id} href={`/profile/${w.id}`} className="flex gap-3 items-center border border-peach-200 rounded-lg p-3 hover:border-gold-400 transition">
            {w.latest?.cover_url ? <img src={w.latest.cover_url} alt="" className="w-10 h-14 object-cover rounded" /> : <div className="w-10 h-14 rounded bg-peach-200" />}
            <div className="min-w-0">
              <p className="font-semibold text-forest-900 truncate">{w.full_name}</p>
              <p className="text-xs text-forest-600 truncate">{w.latest ? `Latest: ${w.latest.title}` : "No books listed yet"}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
