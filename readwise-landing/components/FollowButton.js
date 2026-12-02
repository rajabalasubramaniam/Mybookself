"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase/client";

export default function FollowButton({ writerId, initialFollowers = 0 }) {
  const supabase = createClient();
  const [user, setUser] = useState(undefined);
  const [following, setFollowing] = useState(false);
  const [count, setCount] = useState(initialFollowers);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user || null);
      if (user && user.id !== writerId) {
        const { data } = await supabase.from("writer_follows").select("writer_id").eq("reader_id", user.id).eq("writer_id", writerId).maybeSingle();
        setFollowing(!!data);
      }
    })();
  }, [writerId]);

  if (user === undefined) return null;
  if (user && user.id === writerId) return <span className="text-sm text-peach-200">{count} {count === 1 ? "follower" : "followers"}</span>;
  if (!user) return <Link href="/auth/login" className="text-sm bg-gold-400 text-forest-900 font-semibold px-4 py-1.5 rounded-lg hover:bg-gold-300">Log in to follow</Link>;

  const toggle = async () => {
    setBusy(true);
    if (following) {
      await supabase.from("writer_follows").delete().eq("reader_id", user.id).eq("writer_id", writerId);
      setFollowing(false); setCount((c) => Math.max(0, c - 1));
    } else {
      const { error } = await supabase.from("writer_follows").insert({ reader_id: user.id, writer_id: writerId });
      if (!error) { setFollowing(true); setCount((c) => c + 1); }
    }
    setBusy(false);
  };
  return (
    <div className="flex items-center gap-3">
      <button onClick={toggle} disabled={busy} className={`text-sm font-semibold px-4 py-1.5 rounded-lg transition ${following ? "border border-peach-200 text-peach-100 hover:bg-forest-800" : "bg-gold-400 text-forest-900 hover:bg-gold-300"}`}>{following ? "Following" : "Follow"}</button>
      <span className="text-sm text-peach-200">{count} {count === 1 ? "follower" : "followers"}</span>
    </div>
  );
}
