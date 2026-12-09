"use client";
import { useState } from "react";
export default function DemoCover({ isbn, title }) {
  const [bad, setBad] = useState(false);
  if (bad) return <div className="w-full h-full flex items-center justify-center p-1 text-center text-[11px] text-forest-700 bg-peach-200">{title}</div>;
  return <img src={`https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`} alt={title} loading="lazy" onError={() => setBad(true)} className="w-full h-full object-cover" />;
}
