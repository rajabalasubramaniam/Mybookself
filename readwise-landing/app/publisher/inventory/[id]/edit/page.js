"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../../../../lib/supabase/client";
import TitleForm from "../../../../../components/TitleForm";
import PublisherNav from "../../../../../components/PublisherNav";

export default function EditTitle({ params }) {
  const router = useRouter();
  const supabase = createClient();
  const [item, setItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    supabase.from("publisher_titles").select("*").eq("id", params.id).maybeSingle().then(({ data }) => setItem(data || false));
  }, []);
  const save = async (v) => {
    setSaving(true); setErr("");
    const { error } = await supabase.from("publisher_titles").update({ ...v, updated_at: new Date().toISOString() }).eq("id", params.id);
    setSaving(false);
    if (error) setErr(error.code === "23505" ? "Another title in your catalogue has this ISBN." : error.message);
    else router.push("/publisher/inventory");
  };
  if (item === null) return <div className="p-6">Loading...</div>;
  if (item === false) return <div className="p-6">Title not found.</div>;
  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <PublisherNav active="/publisher/inventory" />
      <Link href="/publisher/inventory" className="text-forest-700 hover:underline">← Catalogue</Link>
      <h1 className="font-display text-3xl text-forest-900 my-4">Edit title</h1>
      {err && <p className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg">{err}</p>}
      <TitleForm initial={{ ...item, price: item.price ?? "", quantity: item.quantity ?? 0, isbn: item.isbn || "", genre: item.genre || "", description: item.description || "", cover_url: item.cover_url || "", offer_price: item.offer_price ?? "", offer_ends: item.offer_ends || "" }} onSave={save} saving={saving} />
    </div>
  );
}
