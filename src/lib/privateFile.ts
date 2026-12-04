import { useEffect, useState } from 'react'
import { isAdminSessionCurrent, onAdminSessionInvalidated, supabase } from './supabase'

export type PrivateFileRef =
  | { kind: 'receipt' | 'refund' | 'request' | 'campaign'; id: string | number }
  | { kind: 'order-photo'; id: string | number; item: number }

export function usePrivateFile(file: PrivateFileRef | null, revision?: string | null, local?: File | null) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ key: string; local: File | null | undefined; url: string | null } | null>(null)
  const kind = file?.kind
  const id = file?.id
  const item = file?.kind === 'order-photo' ? file.item : undefined
  const key = JSON.stringify([kind, id, item, revision, attempt])
  const enabled = Boolean(local || (kind && id != null))
  useEffect(() => {
    if (!local && (!kind || id == null)) return
    const controller = new AbortController()
    let objectUrl: string | undefined
    const reset = () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
    const fail = () => { if (!controller.signal.aborted) setResult({ key, local, url: null }) }
    const timeout = setTimeout(() => { fail(); reset() }, 20_000)
    const unsubscribe = onAdminSessionInvalidated(() => { clearTimeout(timeout); fail(); reset() })
    const source = local ? Promise.resolve(local)
      : kind && id != null ? fetchPrivateFile({ kind, id, item }, controller.signal) : Promise.reject(new Error('File unavailable'))
    void source.then(blob => {
      if (controller.signal.aborted) return
      if (!isAdminSessionCurrent()) { fail(); return }
      objectUrl = URL.createObjectURL(blob)
      setResult({ key, local, url: objectUrl })
    }).catch(fail).finally(() => clearTimeout(timeout))
    return () => { clearTimeout(timeout); unsubscribe(); reset() }
  }, [kind, id, item, key, local])
  const current = result?.key === key && result.local === local ? result : null
  return {
    url: current?.url ?? null,
    status: !enabled ? 'idle' : !current ? 'loading' : current.url ? 'ready' : 'error',
    retry: () => setAttempt(value => value + 1),
    imageError: () => setResult({ key, local, url: null }),
  } as const

}

export async function fetchPrivateFile(
  file: { kind: PrivateFileRef['kind']; id: string | number; item?: number },
  signal?: AbortSignal,
) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session || !isAdminSessionCurrent()) throw new Error('Session required')
  const search = new URLSearchParams({ kind: file.kind, id: String(file.id) })
  if (file.item !== undefined) search.set('item', String(file.item))
  const response = await fetch('/api/privateFile?' + search, {
    headers: { Authorization: 'Bearer ' + session.access_token },
    cache: 'no-store',
    redirect: 'error',
    signal,
  })
  if (!response.ok) throw new Error('File unavailable')
  return response.blob()
}
