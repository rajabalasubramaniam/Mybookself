import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { getSecret, hmac, buildPuzzle } from '../../../lib/shelfPledge'

export const dynamic = 'force-dynamic'

export async function GET() {
  const secret = await getSecret()
  if (!secret) return NextResponse.json({ error: 'Not ready' }, { status: 503 })
  const ts = Date.now()
  const nonce = crypto.randomBytes(8).toString('hex')
  const sig = hmac(secret, `c:${ts}.${nonce}`)
  const { spines, thinFirst } = buildPuzzle(secret, ts, nonce)
  return NextResponse.json({ ts, nonce, sig, thinFirst, spines })
}

export async function POST(req) {
  const secret = await getSecret()
  if (!secret) return NextResponse.json({ error: 'Not ready' }, { status: 503 })
  let b; try { b = await req.json() } catch { return NextResponse.json({ ok: false }, { status: 400 }) }
  const { ts, nonce, sig, order } = b || {}
  if (!ts || typeof nonce !== 'string' || !/^[0-9a-f]{16}$/.test(nonce) || !Array.isArray(order)) return NextResponse.json({ ok: false }, { status: 400 })
  if (hmac(secret, `c:${ts}.${nonce}`) !== sig) return NextResponse.json({ ok: false }, { status: 400 })
  const age = Date.now() - Number(ts)
  if (age < 2500) return NextResponse.json({ ok: false, reason: 'fast' }, { status: 429 })   // too quick for a person
  if (age > 15 * 60 * 1000) return NextResponse.json({ ok: false, reason: 'expired' }, { status: 410 })
  const { answer } = buildPuzzle(secret, Number(ts), nonce)
  if (order.length !== answer.length || order.some((v, i) => v !== answer[i])) return NextResponse.json({ ok: false, reason: 'wrong' }, { status: 200 })
  // The token is issued at solve time, so the signup must follow within 20 minutes
  const t = Date.now()
  const token = `${t}.${nonce}.${hmac(secret, `ok:${t}.${nonce}`)}`
  return NextResponse.json({ ok: true, token })
}
