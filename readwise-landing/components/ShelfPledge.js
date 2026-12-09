"use client";
import { useEffect, useState, useCallback } from "react";

// MyBookSelf's own human check: put the book spines on the shelf in order.
export default function ShelfPledge({ onToken }) {
  const [c, setC] = useState(null);
  const [picked, setPicked] = useState([]);
  const [state, setState] = useState("loading"); // loading | play | checking | done | error
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setState("loading"); setPicked([]); onToken(null);
    try {
      const r = await fetch("/api/shelf-pledge", { cache: "no-store" });
      if (!r.ok) throw new Error();
      setC(await r.json()); setState("play");
    } catch { setState("error"); setMsg("The puzzle could not load. Please refresh the page."); }
  }, [onToken]);
  useEffect(() => { load(); }, []);

  const pick = async (id) => {
    if (state !== "play" || picked.includes(id)) return;
    const next = [...picked, id];
    setPicked(next);
    if (next.length < c.spines.length) return;
    setState("checking");
    const r = await fetch("/api/shelf-pledge", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ts: c.ts, nonce: c.nonce, sig: c.sig, order: next }) });
    const j = await r.json().catch(() => ({}));
    if (j.ok) { setState("done"); onToken(j.token); }
    else if (j.reason === "fast") { setMsg("That was quick. Please try again."); setTimeout(load, 1200); setState("error"); }
    else { setMsg("Not quite right. Here is a new shelf."); setTimeout(load, 900); setState("error"); }
  };

  if (state === "loading" && !c) return <p className="text-sm text-forest-700">Loading the shelf puzzle...</p>;
  return (
    <div className="rounded-xl border border-peach-200 bg-peach-50 p-4">
      <p className="text-sm font-medium text-forest-900">
        {state === "done" ? "Shelf arranged. You are all set." : `Tap the books in order, from ${c?.thinFirst ? "thinnest to thickest" : "thickest to thinnest"}.`}
      </p>
      <div className="flex items-end gap-2 mt-3 h-40 border-b-4 border-forest-900/70 px-2" role="group" aria-label="Book spines">
        {c?.spines.map((s) => {
          const n = picked.indexOf(s.id);
          return (
            <button key={s.id} type="button" onClick={() => pick(s.id)} disabled={state !== "play" || n >= 0}
              aria-label={`Book ${s.w < 28 ? "thin" : s.w < 44 ? "medium" : "thick"}${n >= 0 ? `, picked number ${n + 1}` : ""}`}
              style={{ width: s.w, height: s.h, background: `hsl(${s.hue} 40% ${n >= 0 ? 70 : 32}%)` }}
              className="rounded-t-sm flex items-start justify-center pt-2 text-white font-semibold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-gold-400">
              {n >= 0 ? n + 1 : ""}
            </button>
          );
        })}
      </div>
      {(state === "error") && <p className="text-sm text-red-700 mt-2" role="alert">{msg}</p>}
      {state === "play" && picked.length > 0 && <button type="button" onClick={() => setPicked([])} className="text-xs underline text-forest-700 mt-2">Start again</button>}
    </div>
  );
}
