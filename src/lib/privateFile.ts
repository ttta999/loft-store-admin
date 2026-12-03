import { useEffect, useState } from 'react'
import { isAdminSessionCurrent, onAdminSessionInvalidated, supabase } from './supabase'

export type PrivateFileRef =
  | { kind: 'receipt' | 'refund' | 'request' | 'campaign'; id: string | number }
  | { kind: 'order-photo'; id: string | number; item: number }

export function usePrivateFile(file: PrivateFileRef | null, revision?: string | null, local?: File | null) {
  const [loaded, setLoaded] = useState<{ key: string; local: File | null | undefined; url: string } | null>(null)
  const kind = file?.kind
  const id = file?.id
  const item = file?.kind === 'order-photo' ? file.item : undefined
  const key = JSON.stringify([kind, id, item, revision])
  useEffect(() => {
    const controller = new AbortController()
    let objectUrl: string | undefined
    const reset = () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
    const unsubscribe = onAdminSessionInvalidated(() => { reset(); setLoaded(null) })
    setLoaded(null)
    const source = local ? Promise.resolve(local)
      : kind && id != null ? fetchPrivateFile({ kind, id, item }, controller.signal) : null
    void source?.then(blob => {
      if (!controller.signal.aborted && isAdminSessionCurrent()) {
        objectUrl = URL.createObjectURL(blob)
        setLoaded({ key, local, url: objectUrl })
      }
    }).catch(() => {})
    return () => { unsubscribe(); reset() }
  }, [kind, id, item, key, local])
  return loaded?.key === key && loaded.local === local ? loaded.url : null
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
