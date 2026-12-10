import WatchButton from '../../../components/WatchButton'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { serverSupabase } from '../../../lib/publicSupabase'

async function loadBook(id) {
  const supabase = serverSupabase()
  const { data: book } = await supabase.from('public_books').select('id, isbn, title, author, cover_url, genre, total_pages').eq('id', id).maybeSingle()
  return { supabase, book }
}

export async function generateMetadata({ params }) {
  const { book } = await loadBook(params.id)
  if (!book) return { title: 'Book | MyBookSelf' }
  const title = `${book.title}${book.author ? ' by ' + book.author : ''} | MyBookSelf`
  return {
    title,
    description: `See ${book.title} on MyBookSelf and add it to your own shelf.`,
    openGraph: { title, images: book.cover_url ? [book.cover_url] : [] },
  }
}

export default async function BookPublicPage({ params }) {
  const { supabase, book } = await loadBook(params.id)
  if (!book) notFound()

  // Other readers' copies of the same book (same ISBN, or same title and author)
  let copies = [book]
  if (book.isbn) {
    const { data } = await supabase.from('public_books').select('id').eq('isbn', book.isbn)
    if (data?.length) copies = data
  } else if (book.author) {
    const { data } = await supabase.from('public_books').select('id').eq('title', book.title).eq('author', book.author)
    if (data?.length) copies = data
  }
  const ids = copies.map((c) => c.id)

  const [{ data: reviews }, { data: offers }] = await Promise.all([
    supabase.from('user_reviews').select('*').in('book_id', ids).eq('is_approved', true).order('created_at', { ascending: false }).limit(10),
    book.isbn ? supabase.from('public_publisher_titles').select('id, publisher_id, price, offer_price, offer_ends, in_stock, quantity').eq('isbn', book.isbn) : Promise.resolve({ data: [] }),
  ])
  const list = reviews || []
  const { data: { user: viewer } } = await supabase.auth.getUser()
  let viewerRole = null
  if (viewer) { const { data: vp } = await supabase.from('profiles').select('role').eq('id', viewer.id).maybeSingle(); viewerRole = vp?.role }
  const showOffers = viewerRole !== 'publisher'
  const priceOf = (o) => (o.offer_price != null ? Number(o.offer_price) : o.price != null ? Number(o.price) : Infinity)
  const sortedOffers = [...(offers || [])].sort((a, b) => (b.in_stock - a.in_stock) || (priceOf(a) - priceOf(b)))
  const { data: replies } = list.length ? await supabase.from('review_replies').select('review_id, body, responder_id').in('review_id', list.map((r) => r.id)) : { data: [] }
  const avg = list.length ? (list.reduce((a, r) => a + (r.rating || 0), 0) / list.length).toFixed(1) : null

  const uIds = [...new Set([...list.map((r) => r.user_id), ...(offers || []).map((o) => o.publisher_id), ...(replies || []).map((x) => x.responder_id)])]
  const { data: people } = uIds.length ? await supabase.from('public_profiles').select('id, full_name').in('id', uIds) : { data: [] }
  const pm = Object.fromEntries((people || []).map((p) => [p.id, p]))

  return (
    <div className="min-h-screen bg-peach-50 py-10">
      <div className="max-w-4xl mx-auto px-4">
        <Link href="/" className="text-forest-700 hover:underline">← Home</Link>
        <div className="mt-6 grid md:grid-cols-[220px_1fr] gap-8">
          <div className="aspect-[2/3] rounded-md overflow-hidden bg-peach-200 shadow-[5px_5px_0_rgba(18,53,36,.2)] max-w-[220px]">
            {book.cover_url ? <img src={book.cover_url} alt={book.title} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center p-3 text-center text-forest-700">{book.title}</div>}
          </div>
          <div>
            <h1 className="font-display text-4xl text-forest-900">{book.title}</h1>
            {book.isbn && <div className="mt-3"><WatchButton isbn={book.isbn} bookId={book.id} title={book.title} /></div>}
            {book.author && <p className="text-lg text-forest-700 mt-1">{book.author.trim()}</p>}
            <p className="text-sm text-forest-600 mt-3">
              {[book.genre, book.total_pages ? `${book.total_pages} pages` : null].filter(Boolean).join(' · ')}
            </p>
            <p className="text-forest-900 mt-4">On {copies.length} {copies.length === 1 ? 'shelf' : 'shelves'} here{avg ? ` · ${avg} out of 5 from ${list.length} ${list.length === 1 ? 'review' : 'reviews'}` : ''}</p>
            <div className="flex flex-wrap gap-3 mt-6">
              <Link href="/books/add" className="bg-gold-400 text-forest-900 font-semibold px-6 py-3 rounded-lg hover:bg-gold-300 transition">Add to my shelf</Link>
              <Link href="/auth/signup" className="border border-forest-900 text-forest-900 px-6 py-3 rounded-lg hover:bg-peach-100 transition">Create a free account</Link>
            </div>
          </div>
        </div>

        {showOffers && sortedOffers.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-2xl text-forest-900 mb-3">Where to buy</h2>
            <p className="text-sm text-forest-600 mb-3">Prices set by each publisher, cheapest first.</p>
            <div className="space-y-2">
              {sortedOffers.map((o, i) => (
                <Link key={o.id} href={`/profile/${o.publisher_id}`} className="flex justify-between bg-white rounded-xl border border-peach-200 p-4 hover:border-gold-400 transition">
                  <span className="font-medium text-forest-900">{pm[o.publisher_id]?.full_name || 'Publisher'}{i === 0 && o.in_stock && sortedOffers.length > 1 && <span className="ml-2 text-xs bg-gold-400 text-forest-900 px-2 py-0.5 rounded-full">Lowest price</span>}</span>
                  <span className="text-forest-700">{o.offer_price != null ? <><span className="font-semibold text-gold-700">₹{o.offer_price}</span> <span className="line-through text-forest-500">{o.price ? `₹${o.price}` : ''}</span></> : (o.price ? `₹${o.price}` : '')} <span className={o.in_stock ? 'text-forest-500' : 'text-red-600'}>{o.in_stock ? `${o.quantity ?? ''} in stock` : 'Out of stock'}</span></span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="mt-10">
          <h2 className="font-display text-2xl text-forest-900 mb-3">Reader reviews</h2>
          {list.length === 0 ? (
            <p className="bg-white rounded-xl border border-peach-200 p-6 text-forest-700">No reviews yet. Finish this book and write the first one.</p>
          ) : (
            <div className="space-y-3">
              {list.map((r) => (
                <article key={r.id} className="bg-white rounded-xl border border-peach-200 p-4">
                  <p className="text-gold-500 leading-none" aria-label={`${r.rating} out of 5`}>{'★'.repeat(r.rating)}<span className="text-peach-300">{'★'.repeat(5 - r.rating)}</span></p>
                  <p className="text-forest-900 mt-2">{r.review_text}</p>
                  <p className="text-xs text-forest-600 mt-2">{pm[r.user_id]?.full_name || 'A reader'} on {new Date(r.created_at).toLocaleDateString('en-IN')}</p>
                  {(replies || []).filter((x) => x.review_id === r.id).map((x, i) => (
                    <div key={i} className="mt-3 ml-4 pl-3 border-l-2 border-gold-400">
                      <p className="text-xs text-forest-600">Reply from {pm[x.responder_id]?.full_name || 'the publisher'}</p>
                      <p className="text-forest-900 text-sm">{x.body}</p>
                    </div>
                  ))}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
