"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase/client";

export default function WatchButton({ isbn, bookId, title }) {
  const supabase = createClient();
  const [user, setUser] = useState(undefined);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user || null);
      if (user) { const { data } = await supabase.from("book_watches").select("isbn").eq("reader_id", user.id).eq("isbn", isbn).maybeSingle(); setOn(!!data); }
    })();
  }, [isbn]);
  if (!isbn || user === undefined) return null;
  if (!user) return <Link href="/auth/login" className="text-sm underline text-forest-800">Log in to watch this book</Link>;
  const toggle = async () => {
    setBusy(true); setErr("");
    const { error } = on ? await supabase.from("book_watches").delete().eq("reader_id", user.id).eq("isbn", isbn)
      : await supabase.from("book_watches").insert({ reader_id: user.id, isbn, book_id: bookId, title });
    setBusy(false);
    if (error) setErr(error.message.includes("100") ? error.message : "Could not save. Try again.");
    else setOn(!on);
  };
  return (
    <div>
      <button onClick={toggle} disabled={busy} aria-pressed={on} className={`text-sm font-semibold px-4 py-1.5 rounded-lg border ${on ? "bg-forest-900 text-peach-50 border-forest-900" : "bg-white text-forest-900 border-forest-900 hover:bg-peach-100"}`}>
        {on ? "Watching. Tap to stop" : "Watch for offers"}
      </button>
      {err && <p className="text-xs text-red-600 mt-1">{err}</p>}
    </div>
  );
}
