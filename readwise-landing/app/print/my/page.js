"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/client";
import PaymentBox from "../../../components/PaymentBox";
import { PRINT_STATUS } from "../../../components/PrintSeller";

function Tracker({ r }) {
  const order = ["new", "confirmed", "paid", "shipped", "done"];
  const at = order.indexOf(r.status);
  const steps = [
    ["Ordered", true],
    ["Seller confirmed", at >= 1],
    ["You sent money", !!r.reader_paid_at],
    ["Seller received money", at >= 2],
    ["Shipped", at >= 3],
    ["You received it", !!r.received_at || r.status === "done"],
  ];
  return (
    <ol className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
      {steps.map(([l, ok]) => (
        <li key={l} className={`text-xs rounded-lg px-2 py-1.5 border ${ok ? "bg-forest-900 text-peach-50 border-forest-900" : "bg-white text-forest-600 border-peach-200"}`}>{ok ? "✓ " : ""}{l}</li>
      ))}
    </ol>
  );
}

export default function MyPrintRequests() {
  const supabase = createClient();
  const [rows, setRows] = useState(null);
  const [user, setUser] = useState(null);
  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUser(user);
    if (!user) { setRows([]); return; }
    const { data } = await supabase.from("print_requests").select("*").eq("reader_id", user.id).order("created_at", { ascending: false });
    setRows(data || []);
  };
  useEffect(() => { load(); }, []);
  const mark = async (id, field) => { await supabase.from("print_requests").update({ [field]: new Date().toISOString() }).eq("id", id); load(); };
  const cancel = async (id) => { await supabase.from("print_requests").update({ status: "cancelled" }).eq("id", id); load(); };
  if (!rows) return <div className="p-6">Loading...</div>;
  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl text-forest-900 mb-1">My print requests</h1>
      <p className="text-forest-700 mb-6"><Link href="/print" className="underline">Browse print on demand</Link></p>
      {!user && <p className="bg-white rounded-2xl border border-peach-200 p-6"><Link href="/auth/login" className="underline">Log in</Link> to see your requests.</p>}
      {user && rows.length === 0 && <p className="bg-white rounded-2xl border border-peach-200 p-6 text-forest-700">No requests yet.</p>}
      <div className="space-y-3">
        {rows.map((r) => (
          <article key={r.id} className="bg-white rounded-2xl border border-peach-200 p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <p className="font-semibold text-forest-900">{r.copies} x {r.title}</p>
              <span className="text-sm text-gold-700 font-medium">{PRINT_STATUS[r.status]}</span>
            </div>
            <p className="text-xs text-forest-600 mb-3">{new Date(r.created_at).toLocaleString("en-IN")}</p>
            {r.status !== "cancelled" && <Tracker r={r} />}
            {!["done", "cancelled"].includes(r.status) && !r.reader_paid_at && <PaymentBox requestId={r.id} />}
            {!["done", "cancelled"].includes(r.status) && !r.reader_paid_at && <button onClick={() => mark(r.id, "reader_paid_at")} className="mt-3 bg-gold-400 text-forest-900 font-semibold px-4 py-2 rounded-lg text-sm hover:bg-gold-300">I have sent the money</button>}
            {["shipped", "done"].includes(r.status) && !r.received_at && <button onClick={() => mark(r.id, "received_at")} className="mt-3 bg-forest-900 text-peach-50 font-semibold px-4 py-2 rounded-lg text-sm">I received the book</button>}
            {r.status === "new" && <button onClick={() => cancel(r.id)} className="text-sm underline text-red-600 mt-3">Cancel this request</button>}
          </article>
        ))}
      </div>
    </div>
  );
}
