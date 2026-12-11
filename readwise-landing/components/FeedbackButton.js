"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "../lib/supabase/client";

export default function FeedbackButton() {
  const supabase = createClient();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState("problem");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setUser(data.user || null)); }, [pathname]);
  if (!user || pathname?.startsWith("/admin") || pathname?.startsWith("/auth")) return null;

  const send = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await supabase.from("feedback").insert({ user_id: user.id, kind, message: msg.trim(), page: pathname, device: (navigator.userAgent || "").slice(0, 280) + ` | ${window.innerWidth}x${window.innerHeight}` });
    setBusy(false);
    if (error) setErr(error.message.includes("several") ? error.message : "Could not send. Write at least 5 characters and try again.");
    else { setDone(true); setMsg(""); }
  };
  return (
    <>
      <button onClick={() => { setOpen(true); setDone(false); setErr(""); }} className="fixed bottom-4 left-4 z-40 bg-forest-900 text-peach-50 text-sm font-semibold px-4 py-2 rounded-full shadow-lg hover:bg-forest-800 focus:outline-none focus:ring-2 focus:ring-gold-400">Feedback</button>
      {open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md text-forest-900" onClick={(e) => e.stopPropagation()}>
            {done ? (
              <>
                <h3 className="font-display text-2xl mb-2">Thank you</h3>
                <p className="text-forest-700 mb-4">We read every message. It helps us fix things for everyone.</p>
                <button onClick={() => setOpen(false)} className="bg-forest-900 text-peach-50 px-5 py-2 rounded-lg">Close</button>
              </>
            ) : (
              <form onSubmit={send} className="space-y-3">
                <h3 className="font-display text-2xl">Tell us</h3>
                <div className="flex gap-2" role="group" aria-label="Type of message">
                  {[["problem", "Something is wrong"], ["idea", "I have an idea"]].map(([k, l]) => (
                    <button type="button" key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={`px-3 py-1.5 rounded-full text-sm border ${kind === k ? "bg-gold-400 border-gold-400 text-forest-900 font-semibold" : "border-peach-200 text-forest-800"}`}>{l}</button>
                  ))}
                </div>
                <textarea required rows="4" maxLength={1500} value={msg} onChange={(e) => setMsg(e.target.value)} className="w-full border border-peach-200 rounded-lg px-3 py-2" placeholder={kind === "problem" ? "What did you try, and what happened?" : "What would make MyBookSelf better for you?"} />
                <p className="text-xs text-forest-600">We also save the page you are on and your device type, to help us find the problem.</p>
                {err && <p className="text-sm text-red-600">{err}</p>}
                <div className="flex gap-2">
                  <button disabled={busy || msg.trim().length < 5} className="bg-forest-900 text-peach-50 px-5 py-2 rounded-lg disabled:opacity-50">{busy ? "Sending..." : "Send"}</button>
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
