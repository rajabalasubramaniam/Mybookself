import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { readerType } from '../../../lib/readerType'
import FollowButton from '../../../components/FollowButton'
import EnquiryButton from '../../../components/EnquiryButton'

export default async function PublicProfilePage({ params }) {
  const cookieStore = cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(name) { return cookieStore.get(name)?.value },
      },
    }
  )

  const userId = params.id

  // 1. Fetch base profile
  const { data: profile, error } = await supabase
    .from('public_profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error || !profile) {
    notFound()
  }

  // 2. Fetch role-specific data
  let roleData = {}
  if (profile.role === 'writer') {
    const { data } = await supabase
      .from('writer_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    roleData = data || {}
  } else if (profile.role === 'publisher') {
    const { data } = await supabase
      .from('publisher_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    roleData = data || {}
  }

  // 3. Library: only when the owner has made it public (no private notes are exposed)
  let library = []
  if (profile.library_public) {
    const { data } = await supabase
      .from('public_libraries')
      .select('id, title, author, cover_url, genre, status, reading_status')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(60)
    library = data || []
  }

  // Writer books / publisher catalogue (approved accounts only, via public views)
  let writerBooks = []
  let claimed = []
  let followers = 0
  let catalog = []
  let pubEvents = []
  if (profile.role === 'writer') {
    const { data } = await supabase.from('public_writer_books').select('*').eq('writer_id', userId).order('created_at', { ascending: false })
    writerBooks = data || []
    const { data: cb } = await supabase.rpc('public_claimed_books', { w: userId })
    claimed = cb || []
    const { data: fo } = await supabase.from('public_writer_followers').select('followers').eq('writer_id', userId).maybeSingle()
    followers = fo?.followers || 0
  } else if (profile.role === 'publisher') {
    const { data } = await supabase.from('public_publisher_titles').select('*').eq('publisher_id', userId).order('created_at', { ascending: false })
    const { data: sh } = await supabase.rpc('public_title_shelves', { pid: userId })
    const shelfMap = Object.fromEntries((sh || []).map((x) => [x.title_id, x.shelves]))
    catalog = (data || []).map((c) => ({ ...c, shelves: shelfMap[c.id] || 0, book: { title: c.title, author: c.author, cover_url: c.cover_url } }))
    const { data: ev } = await supabase.from('events').select('id, title, start_date, location, is_virtual, image_url').eq('created_by', userId).eq('is_published', true).gte('start_date', new Date().toISOString()).order('start_date', { ascending: true }).limit(10)
    pubEvents = ev || []
  }

  const finished = library.filter((b) => b.reading_status === 'finished').length
  const reading = library.filter((b) => b.reading_status === 'currently_reading')
  const type = profile.library_public && library.length ? readerType(library) : null
  const pct = library.length ? Math.round((finished / library.length) * 100) : 0
  const initial = (profile.full_name || 'U').charAt(0).toUpperCase()

  return (
    <div className="min-h-screen bg-peach-50">
      {/* Banner */}
      <div className="bg-forest-900 text-peach-100">
        <div className="max-w-4xl mx-auto px-4 py-10 flex items-center gap-5">
          {roleData?.logo_url ? <img src={roleData.logo_url} alt="" className="w-20 h-20 rounded-full object-cover shrink-0 border-2 border-gold-400" /> : <div className="w-20 h-20 rounded-full bg-gold-400 text-forest-900 font-display text-4xl flex items-center justify-center shrink-0">{initial}</div>}
          <div className="min-w-0">
            <h1 className="font-display text-3xl md:text-4xl text-peach-50 truncate">{profile.full_name}</h1>
            <p className="text-peach-200">@{profile.username}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              <span className="text-xs bg-forest-800 text-peach-200 px-3 py-1 rounded-full capitalize">{profile.role}</span>
              {type && <span className="text-xs bg-gold-400 text-forest-900 font-semibold px-3 py-1 rounded-full">{type.name}</span>}
            </div>
            {profile.role === 'publisher' && <div className="mt-3"><EnquiryButton publisherId={profile.id} label="Contact publisher" /></div>}
            {profile.role === 'writer' && <div className="mt-3"><FollowButton writerId={profile.id} initialFollowers={followers} /></div>}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {type && (
          <div className="grid grid-cols-3 gap-3 text-center">
            {[[library.length, 'on the shelf'], [finished, 'finished'], [`${pct}%`, 'read']].map(([n, l]) => (
              <div key={l} className="bg-white rounded-2xl border border-peach-200 py-4">
                <div className="font-display text-3xl text-forest-900">{n}</div>
                <div className="text-xs text-forest-600">{l}</div>
              </div>
            ))}
          </div>
        )}
        {type && <p className="text-forest-700">{type.note}</p>}

        {profile.role === 'writer' && (
          <div className="bg-white rounded-2xl border border-peach-200 p-6">
            <h2 className="font-display text-2xl text-forest-900 mb-3">About the writer</h2>
            {roleData.bio && <p className="text-forest-900 whitespace-pre-wrap leading-relaxed">{roleData.bio}</p>}
            {roleData.website && <p className="mt-2">Website: <a href={roleData.website} target="_blank" rel="noopener noreferrer" className="text-gold-700 hover:underline">{roleData.website}</a></p>}
            {roleData.social_links?.twitter && <p className="mt-1">Twitter: {roleData.social_links.twitter}</p>}
          </div>
        )}

        {profile.role === 'publisher' && (
          <div className="bg-white rounded-2xl border border-peach-200 p-6">
            <h2 className="font-display text-2xl text-forest-900 mb-3">{roleData.company_name || 'Publisher'}</h2>
            {roleData.description && <p className="text-forest-900 leading-relaxed">{roleData.description}</p>}
            {roleData.website && <p className="mt-2">Website: <a href={roleData.website} target="_blank" rel="noopener noreferrer" className="text-gold-700 hover:underline">{roleData.website}</a></p>}
            {roleData.address && <p className="mt-1">{roleData.address}</p>}
            {roleData.contact_email && <p className="mt-1">{roleData.contact_email}</p>}
            {roleData.founded_year && <p className="mt-1 text-forest-700">Founded {roleData.founded_year}</p>}
            {roleData.history && <><h3 className="font-semibold text-forest-900 mt-5 mb-1">Our history</h3><p className="text-forest-900 whitespace-pre-wrap leading-relaxed">{roleData.history}</p></>}
            {roleData.achievements && <><h3 className="font-semibold text-forest-900 mt-5 mb-1">Achievements</h3><ul className="list-disc ml-5 text-forest-900">{roleData.achievements.split('\n').filter(Boolean).map((a, i) => <li key={i}>{a}</li>)}</ul></>}
          </div>
        )}

        {writerBooks.length > 0 && (
          <div>
            <h2 className="font-display text-2xl text-forest-900 mb-3">Books by {profile.full_name}</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {writerBooks.map((b) => (
                <div key={b.id} className="bg-white rounded-2xl border border-peach-200 p-4 flex gap-4">
                  {b.cover_url ? <img src={b.cover_url} alt="" className="w-20 h-28 object-cover rounded shadow-[3px_3px_0_rgba(18,53,36,.18)]" /> : <div className="w-20 h-28 rounded bg-peach-200" />}
                  <div className="min-w-0">
                    <h3 className="font-semibold text-forest-900">{b.title}</h3>
                    {b.price && <p className="text-gold-700 font-medium">₹{b.price}</p>}
                    {b.description && <p className="text-sm text-forest-700 mt-1 line-clamp-4">{b.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {claimed.length > 0 && (
          <div>
            <h2 className="font-display text-2xl text-forest-900 mb-3">On readers' shelves</h2>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-4">
              {claimed.map((c, i) => (
                <div key={i}>
                  <div className="aspect-[2/3] rounded-md overflow-hidden bg-peach-200 shadow-[3px_3px_0_rgba(18,53,36,.18)]">
                    {c.cover_url ? <img src={c.cover_url} alt={c.title} className="w-full h-full object-cover" loading="lazy" /> : <div className="w-full h-full flex items-center justify-center p-1 text-center text-[11px] text-forest-700">{c.title}</div>}
                  </div>
                  <p className="text-xs mt-1 text-forest-900 line-clamp-2">{c.title}</p>
                  <p className="text-xs text-forest-700">{c.shelves} {c.shelves === 1 ? 'shelf' : 'shelves'}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {pubEvents.length > 0 && (
          <div>
            <h2 className="font-display text-2xl text-forest-900 mb-3">Upcoming events</h2>
            <div className="flex gap-3 overflow-x-auto snap-x pb-2">
              {pubEvents.map((e) => {
                const d = new Date(e.start_date)
                return (
                  <Link key={e.id} href={`/events/${e.id}`} className="snap-start shrink-0 w-64 bg-white rounded-2xl border border-peach-200 overflow-hidden hover:border-gold-400 transition">
                    {e.image_url && <img src={e.image_url} alt="" className="w-full h-28 object-cover" loading="lazy" />}
                    <div className="p-3">
                      <p className="text-xs text-gold-700 font-semibold">{d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                      <p className="font-semibold text-forest-900 line-clamp-2">{e.title}</p>
                      <p className="text-xs text-forest-700">{e.is_virtual ? 'Online' : e.location || 'Venue to be announced'}</p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        )}

        {catalog.length > 0 && (() => {
          const sections = [
            ['Offers', catalog.filter((c) => c.offer_price != null || c.tag === 'offer')],
            ['New releases', catalog.filter((c) => c.tag === 'new_release')],
            ['Rare books', catalog.filter((c) => c.tag === 'rare')],
            ['Old stock', catalog.filter((c) => c.tag === 'old_stock')],
            ['Pre-booking', catalog.filter((c) => c.tag === 'preorder')],
          ].filter(([, l]) => l.length > 0)
          const Card = ({ c }) => (
            <div key={c.id}>
              <div className="aspect-[2/3] rounded-md overflow-hidden bg-peach-200 shadow-[3px_3px_0_rgba(18,53,36,.18)]">
                {c.book.cover_url ? <img src={c.book.cover_url} alt={c.book.title} className="w-full h-full object-cover" loading="lazy" /> : <div className="w-full h-full flex items-center justify-center p-1 text-center text-[11px] text-forest-700">{c.book.title}</div>}
              </div>
              <p className="text-xs mt-1 text-forest-900 line-clamp-2">{c.book.title}</p>
              <p className="text-xs text-forest-700">
                {c.offer_price != null ? <><span className="font-semibold text-gold-700">₹{c.offer_price}</span> <span className="line-through text-forest-500">{c.price ? `₹${c.price}` : ''}</span></> : (c.price ? `₹${c.price}` : '')}
              </p>
              {c.offer_price != null && c.offer_ends && <p className="text-[11px] text-gold-700">Offer until {new Date(c.offer_ends).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>}
              <p className="text-xs"><span className={c.in_stock ? 'text-forest-500' : 'text-red-600'}>{c.in_stock ? `${c.quantity} in stock` : 'Out of stock'}</span></p>
              {c.shelves > 0 && <p className="text-[11px] text-forest-600">On {c.shelves} reader {c.shelves === 1 ? 'shelf' : 'shelves'}</p>}
              <div className="mt-1"><EnquiryButton publisherId={profile.id} bookId={c.id} bookTitle={c.title} label="Enquire" className="text-xs underline text-forest-800" /></div>
            </div>
          )
          const grid = 'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4'
          return (
            <>
              {sections.map(([name, list]) => (
                <div key={name}>
                  <h2 className="font-display text-2xl text-forest-900 mb-3">{name}</h2>
                  <div className={grid}>{list.map((c) => <Card key={c.id} c={c} />)}</div>
                </div>
              ))}
              <div>
                <h2 className="font-display text-2xl text-forest-900 mb-3">Full catalogue</h2>
                <div className={grid}>{catalog.map((c) => <Card key={c.id} c={c} />)}</div>
              </div>
            </>
          )
        })()}

        {profile.role === 'reader' && !profile.library_public && (
          <div className="bg-white rounded-2xl border border-peach-200 p-6 text-forest-700">
            {profile.full_name} keeps their shelf private.{profile.books_read ? ` ${profile.books_read} books read.` : ''}
          </div>
        )}

        {reading.length > 0 && (
          <div>
            <h2 className="font-display text-2xl text-forest-900 mb-3">Reading now</h2>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {reading.map((b) => (
                <div key={b.id} className="w-24 shrink-0">
                  <div className="aspect-[2/3] rounded-md overflow-hidden bg-peach-200 shadow-[3px_3px_0_rgba(18,53,36,.18)]">
                    {b.cover_url && <img src={b.cover_url} alt={b.title} className="w-full h-full object-cover" />}
                  </div>
                  <p className="text-xs mt-1 line-clamp-2 text-forest-900">{b.title}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {profile.library_public && (
          <div>
            <h2 className="font-display text-2xl text-forest-900 mb-3">Shelf</h2>
            {library.length === 0 ? (
              <p className="text-forest-700">No books on this shelf yet.</p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-4">
                {library.map((b) => (
                  <div key={b.id}>
                    <div className="aspect-[2/3] rounded-md overflow-hidden bg-peach-200 shadow-[3px_3px_0_rgba(18,53,36,.18)]">
                      {b.cover_url ? <img src={b.cover_url} alt={b.title} className="w-full h-full object-cover" loading="lazy" /> : <div className="w-full h-full flex items-center justify-center p-1 text-center text-[11px] text-forest-700">{b.title}</div>}
                    </div>
                    <p className="text-[11px] mt-1 text-forest-900 line-clamp-2">{b.title}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <Link href="/" className="inline-block text-forest-700 hover:underline">← Back to home</Link>
      </div>
    </div>
  )
}
