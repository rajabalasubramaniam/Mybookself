"use client";
import { useEffect, useState } from "react";
import { createClient } from "../lib/supabase/client";

export default function PaymentBox({ requestId }) {
  const supabase = createClient();
  const [p, setP] = useState(null);
  useEffect(() => { supabase.rpc("print_payment_info", { rid: requestId }).then(({ data }) => setP(data?.[0] || false)); }, [requestId]);
  if (p === null) return <p className="text-sm text-forest-600">Loading payment details...</p>;
  if (!p) return <p className="text-sm text-forest-700">The seller will contact you with payment details.</p>;
  return (
    <div className="rounded-xl bg-peach-50 border border-peach-200 p-4 text-sm text-forest-900">
      <p className="mb-2">Pay <b>{p.seller_name}</b> directly. The price is ₹{p.price} per copy.</p>
      {p.upi_id && <p>UPI ID: <b className="select-all">{p.upi_id}</b></p>}
      {p.qr_url && <img src={p.qr_url} alt="Payment QR" className="w-44 h-44 object-contain bg-white rounded-lg mt-2 border border-peach-200" />}
      <p className="text-xs text-forest-600 mt-3">The payment is between you and the seller. MyBookSelf does not hold your money and cannot refund it.</p>
    </div>
  );
}
