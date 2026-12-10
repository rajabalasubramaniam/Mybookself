"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase/client";
import PaymentBox from "./PaymentBox";

export default function PrintRequestButton({ offer }) {
  const supabase = createClient();
  const [user, setUser] = useState(undefined);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ copies: 1, full_name: "", phone: "", address: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(null);
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setUser(data.user || null)); }, []);
  if (user === undefined) return null;
  if (user && user.id === offer.seller_id) return <span className="text-xs text-forest-600">Your title</span>;
  if (!user) return <Link href="/auth/login" className="text-sm underline text-forest-800">Log in to request a copy</Link>;

  const send = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    const { data, error } = await supabase.from("print_requests").insert({ offer_id: offer.id, reader_id: user.id, copies: parseInt(f.copies) || 1, full_name: f.full_name.trim(), phone: f.phone.trim(), address: f.address.trim(), note: f.note.trim() || null }).select("id").single();
    setBusy(false);
    if (error) setErr(error.message.includes("several") || error.message.includes("not open") || error.message.includes("copies are left") ? error.message : "Could not send. Check your name, phone (6+ digits) and address (10+ characters).");
    else setSent(data.id);
  };
  const input = "w-full border border-peach-200 rounded-lg px-3 py-2";
  return (
    <>
      <button onClick={() => { setOpen(true); setSent(null); }} className="bg-gold-400 text-forest-900 font-semibold px-4 py-2 rounded-lg hover:bg-gold-300 text-sm">Request a copy</button>
      {open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto text-forest-900" onClick={(e) => e.stopPropagation()}>
            {sent ? (
              <>
                <h3 className="font-display text-2xl mb-2">Request sent</h3>
                <PaymentBox requestId={sent} />
                <div className="flex gap-2 mt-4">
                  <Link href="/print/my" className="bg-forest-900 text-peach-50 px-5 py-2 rounded-lg">My requests</Link>
                  <button onClick={() => setOpen(false)} className="border border-peach-200 px-5 py-2 rounded-lg">Close</button>
                </div>
              </>
            ) : (
              <form onSubmit={send} className="space-y-3">
                <h3 className="font-display text-2xl">Request {offer.title}</h3>
                <p className="text-sm text-forest-700">₹{offer.price} per copy. Your phone and address go only to the seller.</p>
                <input type="number" min="1" max={offer.max_copies ? Math.max(1, offer.max_copies - (offer.ordered_copies || 0)) : 500} required value={f.copies} onChange={(e) => setF({ ...f, copies: e.target.value })} className={input} aria-label="Copies" />
                <input required placeholder="Your name" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} className={input} maxLength={120} />
                <input required type="tel" placeholder="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className={input} maxLength={20} />
                <textarea required rows="3" placeholder="Delivery address with pin code" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} className={input} maxLength={500} />
                <input placeholder="Note to the seller (optional)" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} className={input} maxLength={500} />
                <p className="text-xs text-forest-600">You pay the seller directly. MyBookSelf does not take or hold any money, and is not part of the sale.</p>
                {err && <p className="text-sm text-red-600">{err}</p>}
                <div className="flex gap-2">
                  <button disabled={busy} className="bg-forest-900 text-peach-50 px-5 py-2 rounded-lg disabled:opacity-50">{busy ? "Sending..." : "Send request"}</button>
                  <button type="button" onClick={() => setOpen(false)} className="border border-peach-200 px-5 py-2 rounded-lg">Cancel</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
