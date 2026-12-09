import Link from "next/link";
import DemoCover from "../../components/DemoCover";

export const metadata = {
  title: "A sample shelf | MyBookSelf",
  description: "See what a MyBookSelf library looks like: your books, what you have read, and what to read next.",
};

const BOOKS = [
  ["9780062316110", "Sapiens", "Yuval Noah Harari", "finished"],
  ["9780735211292", "Atomic Habits", "James Clear", "finished"],
  ["9780062315007", "The Alchemist", "Paulo Coelho", "finished"],
  ["9780451524935", "1984", "George Orwell", "finished"],
  ["9781416562603", "The White Tiger", "Aravind Adiga", "reading"],
  ["9780812979657", "The God of Small Things", "Arundhati Roy", "reading"],
  ["9780812976533", "Midnight's Children", "Salman Rushdie", "to read"],
  ["9780143130727", "Ikigai", "Héctor García", "to read"],
  ["9781612680194", "Rich Dad Poor Dad", "Robert Kiyosaki", "to read"],
  ["9788173711466", "Wings of Fire", "A. P. J. Abdul Kalam", "finished"],
];
const BADGE = { finished: "bg-forest-900 text-peach-50", reading: "bg-gold-400 text-forest-900", "to read": "bg-peach-200 text-forest-800" };

export default function Demo() {
  const count = (s) => BOOKS.filter((b) => b[3] === s).length;
  const next = BOOKS[6];
  return (
    <div className="min-h-screen bg-peach-50">
      <section className="bg-forest-900 text-peach-100">
        <div className="max-w-5xl mx-auto px-4 py-12 md:py-16">
          <p className="text-gold-300 text-sm">Sample shelf. These are example books, not a real account.</p>
          <h1 className="font-display text-4xl md:text-5xl text-peach-50 mt-2">This is what your shelf looks like</h1>
          <p className="text-peach-200 mt-4 max-w-xl text-lg">Every book you own in one place, with what you have finished, what you are reading, and what is waiting.</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-8 max-w-2xl">
            {[[BOOKS.length, "on the shelf"], [count("finished"), "finished"], [count("reading"), "reading now"], [count("to read"), "still to read"]].map(([n, l]) => (
              <div key={l} className="bg-forest-800 rounded-xl py-3 text-center">
                <div className="font-display text-3xl text-gold-300">{n}</div>
                <div className="text-xs text-peach-200">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 py-10 space-y-10">
        <section>
          <h2 className="font-display text-2xl text-forest-900 mb-4">Your books</h2>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-4">
            {BOOKS.map(([isbn, title, author, status]) => (
              <div key={isbn}>
                <div className="aspect-[2/3] rounded-md overflow-hidden bg-peach-200 shadow-[3px_3px_0_rgba(18,53,36,.18)]"><DemoCover isbn={isbn} title={title} /></div>
                <p className="text-xs font-medium text-forest-900 mt-2 line-clamp-2">{title}</p>
                <p className="text-[11px] text-forest-600 truncate">{author}</p>
                <span className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full ${BADGE[status]}`}>{status}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="grid md:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-peach-200 p-6">
            <h2 className="font-display text-2xl text-forest-900">Your next book</h2>
            <p className="text-sm text-forest-600 mb-4">Picked from books you already own and have not read.</p>
            <div className="flex gap-4">
              <div className="w-20 aspect-[2/3] rounded overflow-hidden shrink-0 shadow-[3px_3px_0_rgba(18,53,36,.18)]"><DemoCover isbn={next[0]} title={next[1]} /></div>
              <div><p className="font-semibold text-forest-900">{next[1]}</p><p className="text-sm text-forest-700">{next[2]}</p><p className="text-sm text-forest-600 mt-2">You finished two Indian authors this year. This one fits next.</p></div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-peach-200 p-6">
            <h2 className="font-display text-2xl text-forest-900">Shelf health</h2>
            <p className="text-sm text-forest-600 mb-4">How much of your shelf you have actually read.</p>
            <div className="h-3 rounded-full bg-peach-200 overflow-hidden"><div className="h-full bg-gold-400" style={{ width: `${(count("finished") / BOOKS.length) * 100}%` }} /></div>
            <p className="text-sm text-forest-800 mt-3">{count("finished")} of {BOOKS.length} books finished. {count("to read")} are waiting for you.</p>
          </div>
        </section>

        <section className="rounded-2xl bg-peach-200 p-8 text-center">
          <h2 className="font-display text-3xl text-forest-900">Build your own in a few minutes</h2>
          <p className="text-forest-700 mt-2 mb-6">Scan a barcode or type a title. It is free, and your shelf stays private unless you share it.</p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link href="/auth/signup" className="bg-forest-900 text-peach-50 px-7 py-3 rounded-lg font-semibold hover:bg-forest-800 transition">Create my shelf</Link>
            <Link href="/" className="border border-forest-900 text-forest-900 px-7 py-3 rounded-lg font-semibold hover:bg-peach-100 transition">Back to home</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
