"use client";
import { useState } from "react";
import { createClient } from "../lib/supabase/client";

async function shrink(file, max = 600) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { bmp = await createImageBitmap(file); }
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Could not read the image"))), "image/jpeg", 0.88));
}

// Square-ish logo or photo: choose from gallery or take a photo.
export default function ImageUpload({ label, value, onChange, id = "img", round = false }) {
  const supabase = createClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const handle = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setBusy(true); setError(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const blob = await shrink(file);
      const path = `${user.id}/img-${Date.now()}.jpg`;
      const { error: upErr } = await supabase.storage.from("book-covers").upload(path, blob, { contentType: "image/jpeg" });
      if (upErr) throw upErr;
      onChange(supabase.storage.from("book-covers").getPublicUrl(path).data.publicUrl);
    } catch (err) { setError(err.message || "Upload failed"); }
    finally { setBusy(false); e.target.value = ""; }
  };
  return (
    <div>
      <label className="block text-gray-700 mb-2">{label}</label>
      <div className="flex items-center gap-4">
        {value ? <img src={value} alt="" className={`w-20 h-20 object-cover border ${round ? "rounded-full" : "rounded-lg"}`} /> : <div className={`w-20 h-20 bg-gray-100 border border-dashed flex items-center justify-center text-xs text-gray-400 ${round ? "rounded-full" : "rounded-lg"}`}>None</div>}
        <div className="flex flex-wrap gap-2 items-center">
          {busy ? <span className="text-sm text-gray-500">Uploading...</span> : (
            <>
              <label htmlFor={`${id}-g`} className="cursor-pointer bg-forest-900 text-peach-50 px-4 py-2 rounded-lg text-sm hover:bg-forest-800">{value ? "Replace" : "Choose from gallery"}</label>
              <label htmlFor={`${id}-c`} className="cursor-pointer border border-forest-900 text-forest-900 px-4 py-2 rounded-lg text-sm">Take photo</label>
              {value && <button type="button" onClick={() => onChange("")} className="text-sm text-gray-500 underline">Remove</button>}
            </>
          )}
          <input id={`${id}-g`} type="file" accept="image/*" onChange={handle} className="sr-only" />
          <input id={`${id}-c`} type="file" accept="image/*" capture="environment" onChange={handle} className="sr-only" />
        </div>
      </div>
      {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
    </div>
  );
}
