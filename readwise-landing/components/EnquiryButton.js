"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase/client";

export default function EnquiryButton({ publisherId, bookId = null, bookTitle = null, label = "Send enquiry", className = "" }) {
  const supabase = createClient();
  const [user, setUser] = useState(undefined);
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState("");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => { supabase.auth.getUser().then(({ data }) => setUser(data.user || null)); }, []);
  if (user === undefined) return null;
  if (user && user.id === publisherId) return null;
  if (!user) return <Link href="/auth/login" className={className || "text-sm underline"}>Log in to send an enquiry</Link>;

  const send = async () => {
    setBusy(true); setErr("");
    const { error } = await supabase.from("publisher_enquiries").insert({
      publisher_id: publisherId, sender_id: user.id, book_id: bookId, book_title: bookTitle,
      quantity: qty ? parseInt(qty) : null, message: message.trim(), share_contact: contact.trim() || null,
    });
    setBusy(false);
    if (error) setErr(error.message.includes("recently") ? error.message : "Could not send. Check the message is at least 3 characters.");
    else setDone(true);
  };

  return (
    <>
      <button onClick={() => { setOpen(true); setDone(false); }} className={className || "bg-gold-400 text-forest-900 font-semibold px-4 py-2 rounded-lg hover:bg-gold-300 text-sm"}>{label}</button>
      {open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto text-forest-900" onClick={(e) => e.stopPropagation()}>
            {done ? (
              <>
                <h3 className="font-display text-2xl mb-2">Enquiry sent</h3>
                <p className="text-forest-700 mb-4">The publisher will see it in their inbox. They reply using the contact you shared, so keep an eye on it.</p>
                <button onClick={() => setOpen(false)} className="bg-forest-900 text-peach-50 px-5 py-2 rounded-lg">Close</button>
              </>
            ) : (
              <>
                <h3 className="font-display text-2xl mb-1">Send an enquiry</h3>
                {bookTitle && <p className="text-sm text-forest-700 mb-3">About: {bookTitle}</p>}
                <label className="block text-sm mb-1">Copies wanted (optional)</label>
                <input type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} className="w-full border border-peach-200 rounded-lg px-3 py-2 mb-3" />
                <label className="block text-sm mb-1">Message</label>
                <textarea rows="4" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} className="w-full border border-peach-200 rounded-lg px-3 py-2 mb-3" placeholder="What would you like to know or order?" />
                <label className="block text-sm mb-1">Your phone or email, so they can reply</label>
                <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={200} className="w-full border border-peach-200 rounded-lg px-3 py-2 mb-3" />
                {err && <p className="text-sm text-red-600 mb-2">{err}</p>}
                <div className="flex gap-2">
                  <button onClick={send} disabled={busy || message.trim().length < 3} className="bg-forest-900 text-peach-50 px-5 py-2 rounded-lg disabled:opacity-50">{busy ? "Sending..." : "Send"}</button>
                  <button onClick={() => setOpen(false)} className="border border-peach-200 px-5 py-2 rounded-lg">Cancel</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
