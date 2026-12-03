export const privateFileBuckets = {
  receipt: 'payment-screenshots',
  refund: 'refund-proofs',
  request: 'china-requests',
  'order-photo': 'china-requests',
  campaign: 'campaign-media',
} as const

export type FileKind = keyof typeof privateFileBuckets
export const isFileKind = (value: unknown): value is FileKind =>
  typeof value === 'string' && Object.hasOwn(privateFileBuckets, value)

export function storageObject(reference: string, root: URL, kind: FileKind) {
  const bucket = privateFileBuckets[kind]
  const marker = `private:${bucket}/`
  let path: string
  if (reference.startsWith(marker)) {
    path = reference.slice(marker.length)
  } else {
    const prefix = `${root.origin}/storage/v1/object/public/${bucket}/`
    if (!reference.startsWith(prefix)) return null
    const encoded = reference.slice(prefix.length)
    if (/[?#]/.test(encoded) || /%2f/i.test(encoded)) return null
    try { path = decodeURIComponent(encoded) } catch { return null }
  }
  if (path.length > 1024 || !path.split('/').every(part =>
    /^[\p{L}\p{N}_.(),@ +-]+$/u.test(part) && part !== '.' && part !== '..')) return null
  return new URL(`/storage/v1/object/authenticated/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`, root)
}

export function acceptsPrivateFile(kind: FileKind, mime: string, length: number) {
  const supported = ['image/jpeg', 'image/png', 'image/webp'].includes(mime) ||
    (kind === 'refund' && mime === 'application/pdf')
  return supported && Number.isSafeInteger(length) && length > 0 &&
    length <= (kind === 'refund' ? 8 : 2) * 1024 * 1024
}

export function matchesFileHeader(mime: string, prefix: Buffer) {
  if (mime === 'image/jpeg') return prefix.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
  if (mime === 'image/png') return prefix.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
  if (mime === 'image/webp') return prefix.toString('latin1', 0, 4) === 'RIFF' && prefix.toString('latin1', 8, 12) === 'WEBP'
  return mime === 'application/pdf' && prefix.toString('latin1', 0, 5) === '%PDF-'
}
