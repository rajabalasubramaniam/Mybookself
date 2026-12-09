import crypto from 'crypto'
import { supabaseAdmin } from './supabase/supabaseAdmin'

export const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex')

export async function getSecret() {
  const { data } = await supabaseAdmin.from('pledge_secret').select('secret').eq('id', 1).maybeSingle()
  return data?.secret || null
}

// The puzzle is derived from the secret, so the server remembers nothing.
export function buildPuzzle(secret, ts, nonce) {
  const seed = Buffer.from(hmac(secret, `seed:${ts}.${nonce}`), 'hex')
  const widths = [16, 24, 32, 40, 48]
  for (let i = widths.length - 1; i > 0; i--) { const j = seed[i] % (i + 1); [widths[i], widths[j]] = [widths[j], widths[i]] }
  const hues = [150, 42, 18, 160, 30, 200, 340]
  const spines = widths.map((w, i) => ({ id: i, w, h: 120 + (seed[8 + i] % 5) * 10, hue: hues[seed[16 + i] % hues.length] }))
  const thinFirst = seed[24] % 2 === 0
  const answer = [...spines].sort((a, b) => (thinFirst ? a.w - b.w : b.w - a.w)).map((s) => s.id)
  return { spines, thinFirst, answer }
}
