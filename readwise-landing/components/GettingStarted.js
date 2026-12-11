"use client";
import Link from "next/link";
import { readerType } from "../lib/readerType";

// Shows a new reader the first three steps, and the reader type card once there is a shelf.
export function GettingStarted({ books }) {
  const n = books.length;
  if (n >= 5) return null;
  const started = books.some((b) => ["currently_reading", "finished"].includes(b.reading_status));
  const steps = [
    [n >= 1, "Add your first book", "Scan its barcode, search by title, or type it in.", "/books/add", "Add a book"],
    [started, "Mark one as reading", "Open your shelf and set a status. Your habits start from here.", "/books", "Open my shelf"],
    [n >= 5, "Add 5 books to reveal your reader type", `${Math.min(n, 5)} of 5 added.`, "/books/add", "Add more"],
  ];
  const next = steps.findIndex((s) => !s[0]);
  return (
    <div className="bg-white rounded-xl shadow p-6 mb-8 border-l-4 border-gold-400">
      <h2 className="text-xl font-bold text-blue-900 mb-1">Welcome. Three steps to your reading profile</h2>
      <p className="text-gray-600 text-sm mb-4">It takes about five minutes.</p>
      <ol className="space-y-3">
        {steps.map(([ok, t, d, href, cta], i) => (
          <li key={t} className="flex items-start gap-3">
            <span className={`mt-0.5 w-6 h-6 rounded-full text-xs flex items-center justify-center shrink-0 ${ok ? "bg-forest-900 text-peach-50" : "border border-gray-300 text-gray-500"}`}>{ok ? "✓" : i + 1}</span>
            <div className="min-w-0">
              <p className={ok ? "text-gray-500 line-through" : "font-semibold text-gray-900"}>{t}</p>
              {!ok && <p className="text-sm text-gray-600">{d}</p>}
              {i === next && <Link href={href} className="inline-block mt-2 bg-gold-400 text-forest-900 font-semibold text-sm px-4 py-1.5 rounded-lg hover:bg-gold-300">{cta}</Link>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function ReaderTypeCard({ books }) {
  const t = readerType(books);
  const left = Math.max(0, 5 - books.length);
  return (
    <div className="bg-white rounded-xl shadow p-5">
      <h2 className="text-lg font-bold text-blue-900">Your reader type</h2>
      {left > 0 ? (
        <p className="text-gray-600 mt-2 text-sm">Add {left} more {left === 1 ? "book" : "books"} to reveal it.</p>
      ) : (
        <>
          <p className="font-display text-3xl text-forest-900 mt-2">{t.name}</p>
          <p className="text-gray-600 text-sm mt-1">{t.note}</p>
          <p className="text-xs text-gray-500 mt-3">It changes as your shelf grows.</p>
        </>
      )}
    </div>
  );
}
