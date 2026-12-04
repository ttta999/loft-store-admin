import { createClient } from '@supabase/supabase-js'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { pipeline } from 'node:stream/promises'
import { acceptsPrivateFile, isFileKind, matchesFileHeader, storageObject } from '../server/privateFile.ts'
import { supabaseServerConfig } from '../server/supabaseConfig.ts'

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Vercel-CDN-Cache-Control', 'private, no-store')
  res.setHeader('CDN-Cache-Control', 'private, no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox; frame-ancestors 'none'")

  const fail = (status: number) => {
    res.statusCode = status
    res.end()
  }
  if (req.method !== 'GET') return fail(405)
  const authorization = req.headers.authorization
  if (!authorization || !/^Bearer [A-Za-z0-9._-]+$/.test(authorization)) return fail(401)

  const query = new URL(req.url ?? '/', 'http://localhost').searchParams
  const kind = query.get('kind')
  const id = query.get('id')
  const item = query.get('item')
  if (!isFileKind(kind) || !id || !/^[0-9a-f-]{1,36}$/.test(id) ||
      (kind === 'order-photo' ? item === null || !/^\d{1,9}$/.test(item) : item !== null) ||
      [...query.keys()].some(key => !['kind', 'id', 'item'].includes(key) || query.getAll(key).length !== 1)) return fail(400)

  const { url, key, serviceKey } = supabaseServerConfig()
  if (!url || !key || !serviceKey) return fail(503)

  const controller = new AbortController()
  const abort = () => controller.abort()
  res.once('close', abort)
  let timer: ReturnType<typeof setTimeout> | undefined
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
  try {
    const db = createClient(url, key, {
      global: {
        headers: { Authorization: authorization },
        fetch: (input, init) => fetch(input, {
          ...init,
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000), ...(init?.signal ? [init.signal] : [])]),
        }),
      },
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data: { user }, error } = await db.auth.getUser(authorization.slice(7))
    if (error || !user) return fail(401)
    const resolve = () => db.rpc('store_admin_private_file', { p_kind: kind, p_id: id, p_item: item === null ? null : Number(item) })
      .abortSignal(controller.signal)
    const { data, error: roleError } = await resolve()
    if (roleError) return fail(roleError.code === '42501' ? 403 : 503)
    const root = new URL(url)
    const object = typeof data?.reference === 'string' ? storageObject(data.reference, root, kind) : null
    if (!object) return fail(404)

    const jwt = JSON.parse(Buffer.from(authorization.slice(7).split('.')[1], 'base64url').toString('utf8'))
    const deadline = Math.min(jwt.exp * 1000, data.expiresAt ? Date.parse(data.expiresAt) : Infinity, Date.now() + 60_000)
    if (!Number.isFinite(deadline) || deadline <= Date.now()) return fail(403)
    timer = setTimeout(abort, deadline - Date.now())
    const headers: Record<string, string> = { apikey: serviceKey, 'Accept-Encoding': 'identity' }
    if (!serviceKey.startsWith('sb_secret_')) headers.Authorization = `Bearer ${serviceKey}`
    const upstream = await fetch(object, { headers, cache: 'no-store', redirect: 'error', signal: controller.signal })
    if (!upstream.ok || !upstream.body) {
      await upstream.body?.cancel()
      return fail(upstream.status === 404 ? 404 : 503)
    }
    reader = upstream.body.getReader()
    const contentType = upstream.headers.get('content-type')?.split(';')[0].trim() ?? ''
    const length = Number(upstream.headers.get('content-length'))
    if (!acceptsPrivateFile(kind, contentType, length)) return fail(415)

    const currentReader = reader
    const chunks: Uint8Array[] = []
    let size = 0
    while (size < Math.min(12, length)) {
      const { done, value } = await currentReader.read()
      if (done) return fail(502)
      size += value.byteLength
      chunks.push(value)
    }
    if (size > length || !matchesFileHeader(contentType, Buffer.concat(chunks).subarray(0, 12))) return fail(415)

    const stillAllowed = async () => {
      const latest = await resolve()
      return !latest.error && latest.data?.reference === data.reference && Date.now() < deadline
    }
    if (!(await stillAllowed())) return fail(403)
    let checkAfter = Date.now() + 5000

    res.setHeader('Content-Type', contentType)
    res.setHeader('Content-Length', String(length))
    const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }[contentType]
    res.setHeader('Content-Disposition', `attachment; filename="loft-document.${extension}"`)
    async function* bytes() {
      for (const chunk of chunks) {
        if (controller.signal.aborted || Date.now() >= deadline) throw new Error('Transfer expired')
        yield chunk
      }
      while (true) {
        const { done, value } = await currentReader.read()
        if (done) break
        if (controller.signal.aborted || Date.now() >= deadline) throw new Error('Transfer expired')
        if (Date.now() >= checkAfter) {
          if (!(await stillAllowed())) throw new Error('Transfer no longer authorized')
          checkAfter = Date.now() + 5000
        }
        size += value.byteLength
        if (size > length) throw new Error('Unexpected response size')
        yield value
      }
      if (size !== length) throw new Error('Incomplete file')
    }
    await pipeline(bytes(), res, { signal: controller.signal })
  } catch {
    if (res.headersSent || res.destroyed) res.destroy()
    else fail(controller.signal.aborted ? 403 : 503)
  } finally {
    if (timer) clearTimeout(timer)
    res.off('close', abort)
    await reader?.cancel().catch(() => {})
  }
}
