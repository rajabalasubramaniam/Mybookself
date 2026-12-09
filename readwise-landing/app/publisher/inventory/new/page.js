"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../../../lib/supabase/client";
import TitleForm from "../../../../components/TitleForm";
import PublisherNav from "../../../../components/PublisherNav";

export default function NewTitle() {
  const router = useRouter();
  const supabase = createClient();
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const save = async (v) => {
    setSaving(true); setErr("");
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("publisher_titles").insert({ ...v, publisher_id: user.id });
    setSaving(false);
    if (error) setErr(error.code === "23505" ? "This title is already in your catalogue." : error.message);
    else router.push("/publisher/inventory");
  };
  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <PublisherNav active="/publisher/inventory" />
      <Link href="/publisher/inventory" className="text-forest-700 hover:underline">← Catalogue</Link>
      <h1 className="font-display text-3xl text-forest-900 my-4">Add a title</h1>
      {err && <p className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg">{err}</p>}
      <TitleForm onSave={save} saving={saving} submitLabel="Add to catalogue" />
    </div>
  );
}
