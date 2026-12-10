import Link from 'next/link'
import { serverSupabase } from '../../lib/publicSupabase'
import PrintRequestButton from '../../components/PrintRequestButton'

export const metadata = { title: 'Print on demand | MyBookSelf', description: 'Ask writers and publishers to print a copy for you. You pay the seller directly.' }
export const dynamic = 'force-dynamic'

export default async function PrintPage() {
  const supabase = serverSupabase()
  const { data: offers } = await supabase.from('public_print_offers').select('*').order('created_at', { ascending: false }).limit(60)
  const ids = [...new Set((offers || []).map((o) => o.seller_id))]
  const { data: people } = ids.length ? await supabase.from('public_profiles').select('id, full_name').in('id', ids) : { data: [] }
  const pm = Object.fromEntries((people || []).map((p) => [p.id, p.full_name]))
  return (
    <div className="min-h-screen bg-peach-50 py-10">
      <div className="max-w-5xl mx-auto px-4">
        <h1 className="font-display text-4xl text-forest-900 mb-2">Print on demand</h1>
        <p className="text-forest-700 mb-2 max-w-2xl">Writers and publishers print these books when you ask. Send a request with your address, then pay the seller directly.</p>
        <p className="text-sm text-forest-600 mb-8"><Link href="/print/my" className="underline">My requests</Link></p>
        {(offers || []).length === 0 && <p className="bg-white rounded-2xl border border-peach-200 p-8 text-center text-forest-700">No titles yet. Check back soon.</p>}
        <div className="grid sm:grid-cols-2 gap-4">
          {(offers || []).map((o) => (
            <article key={o.id} className="bg-white rounded-2xl border border-peach-200 p-4 flex gap-4">
              <div className="w-24 aspect-[2/3] rounded overflow-hidden bg-peach-200 shrink-0 shadow-[3px_3px_0_rgba(18,53,36,.18)]">
                {o.cover_url ? <img src={o.cover_url} alt={o.title} className="w-full h-full object-cover" loading="lazy" /> : <div className="w-full h-full flex items-center justify-center p-1 text-center text-[11px] text-forest-700">{o.title}</div>}
              </div>
              <div className="min-w-0">
                <h2 className="font-semibold text-forest-900">{o.title}</h2>
                {o.author && <p className="text-sm text-forest-700">{o.author}</p>}
                <p className="text-sm text-forest-800 mt-1">₹{o.price} per copy{o.lead_days ? `, ready in about ${o.lead_days} days` : ''}</p>
                <p className="text-sm text-gold-700 font-medium mt-1">
                  {o.max_copies ? (o.ordered_copies >= o.max_copies ? 'Fully booked' : `${o.ordered_copies} of ${o.max_copies} copies requested, ${o.max_copies - o.ordered_copies} left`) : (o.ordered_copies > 0 ? `${o.ordered_copies} ${o.ordered_copies === 1 ? 'copy' : 'copies'} requested by ${o.order_count} ${o.order_count === 1 ? 'reader' : 'readers'}` : 'Be the first to request')}
                </p>
                <p className="text-xs text-forest-600">Sold by <Link href={`/profile/${o.seller_id}`} className="underline">{pm[o.seller_id] || 'a seller'}</Link></p>
                {o.description && <p className="text-xs text-forest-600 mt-1 line-clamp-2">{o.description}</p>}
                <div className="mt-3">{o.max_copies && o.ordered_copies >= o.max_copies ? <span className="text-sm text-forest-600">No copies left</span> : <PrintRequestButton offer={o} />}</div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}
