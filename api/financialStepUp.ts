import { createHmac } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import type { VercelRequest, VercelResponse } from '../server/types.ts'

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
type Actor = { actor: string; session: string; factor: string }

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if ((process.env.VERCEL || process.env.VERCEL_ENV || process.env.VERCEL_URL)
      && (process.env.VERCEL_ENV !== 'production' || process.env.VERCEL_GIT_COMMIT_REF !== 'main')) {
    return res.status(503).json({ error: 'unavailable' })
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' })
  if (!req.headers['content-type']?.includes('application/json')) return res.status(415).json({ error: 'input' })
  const authorization = req.headers.authorization
  if (typeof authorization !== 'string' || !/^Bearer [\w.-]+$/.test(authorization)) return res.status(401).json({ error: 'session' })
  const { operation, value, version, requestId, code } = req.body ?? {}
  if (!['cards', 'rate', 'rate_restore'].includes(operation) || !Number.isSafeInteger(version) || version < 1 ||
      typeof requestId !== 'string' || !uuid.test(requestId) || typeof code !== 'string' || !/^\d{6}$/.test(code) ||
      !value || typeof value !== 'object' || JSON.stringify(value).length > 3000) {
    return res.status(400).json({ error: 'input' })
  }
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const proofKey = process.env.LOFT_FINANCE_PROOF_KEY
  if (!url || !key || !serviceKey || !proofKey || !/^[a-f0-9]{64}$/i.test(proofKey)) return res.status(503).json({ error: 'unavailable' })
  const auth = { persistSession: false, autoRefreshToken: false }
  try {
    const db = createClient(url, key, { global: { headers: { Authorization: authorization } }, auth })
    const { data: actor, error } = await db.rpc('store_financial_actor') as { data: Actor | null; error: unknown }
    if (error || !actor || !uuid.test(actor.factor)) return res.status(403).json({ error: 'session' })
    const service = createClient(url, serviceKey, { auth })
    const { data: allowed, error: limitError } = await service.rpc('store_rate_limit',
      { p_user: actor.actor, p_action: 'financial-step-up', p_limit: 6, p_seconds: 300 })
    if (limitError || !allowed) return res.status(429).json({ error: 'limit' })

    const fingerprint = createHmac('sha256', Buffer.from(proofKey, 'hex')).update(actor.factor + ':' + code).digest('hex')
    const attempt = await service.rpc('store_begin_financial_totp', {
      p_actor: actor.actor, p_session: actor.session, p_factor: actor.factor, p_fingerprint: fingerprint,
    })
    if (attempt.error) return res.status(503).json({ error: 'unavailable' })
    if (!attempt.data) return res.status(409).json({ error: 'verification' })

    try {
      const headers = { Authorization: authorization, apikey: key, 'Content-Type': 'application/json' }
      const factor = new URL('/auth/v1/factors/' + actor.factor + '/', url)
      const challenge = await fetch(new URL('challenge', factor), {
        method: 'POST', headers, body: '{}', redirect: 'error', signal: AbortSignal.timeout(6000),
      })
      if (!challenge.ok) return res.status(challenge.status === 429 ? 429 : 403).json({ error: 'verification' })
      const { id } = await challenge.json()
      if (typeof id !== 'string' || !uuid.test(id)) return res.status(503).json({ error: 'unavailable' })
      const verified = await fetch(new URL('verify', factor), {
        method: 'POST', headers, body: JSON.stringify({ challenge_id: id, code }), redirect: 'error', signal: AbortSignal.timeout(6000),
      })
      if (!verified.ok) return res.status(verified.status === 429 ? 429 : 403).json({ error: 'verification' })
      const { access_token, refresh_token } = await verified.json()
      if (typeof access_token !== 'string' || typeof refresh_token !== 'string') return res.status(503).json({ error: 'unavailable' })

      const upgraded = createClient(url, key, { global: { headers: { Authorization: 'Bearer ' + access_token } }, auth })
      const after = await upgraded.rpc('store_financial_actor')
      if (after.error || after.data?.actor !== actor.actor || after.data?.session !== actor.session || after.data?.factor !== actor.factor) {
        return res.status(403).json({ error: 'session' })
      }
      const grant = await service.rpc('store_issue_financial_grant', {
        p_actor: actor.actor, p_session: actor.session, p_factor: actor.factor, p_challenge: id, p_attempt: attempt.data,
        p_kind: operation, p_expected: version, p_value: value, p_request: requestId,
      })
      // Hand back rotated tokens even when the grant fails, so a normal financial
      // validation error does not strand the browser on an invalid refresh token.
      return res.json({ grant: grant.error ? null : grant.data, access_token, refresh_token })
    } finally {
      // Keep the keyed fingerprint until its TTL, even if the network outcome is
      // unknown. Release only the session lease for a different fresh code.
      try {
        await service.rpc('store_finish_financial_totp', { p_attempt: attempt.data, p_session: actor.session })
      } catch { /* A thirty-second lease expires independently. */ }
    }
  } catch {
    return res.status(503).json({ error: 'unavailable' })
  }
}
