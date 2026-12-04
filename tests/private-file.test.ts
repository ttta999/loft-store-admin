import assert from 'node:assert/strict'
import { test } from 'node:test'
import { acceptsPrivateFile, isFileKind, matchesFileHeader, storageObject } from '../server/privateFile.ts'

const root = new URL('https://storage.example.test')
test('object selection resolves only canonical paths in the bucket for the authorized record kind', () => {
  assert.equal(
    storageObject('private:china-requests/123/example photo.png', root, 'request')?.href,
    root.origin + '/storage/v1/object/authenticated/china-requests/123/example%20photo.png',
  )
  assert.equal(
    storageObject(root.origin + '/storage/v1/object/public/refund-proofs/7/proof.pdf', root, 'refund')?.href,
    root.origin + '/storage/v1/object/authenticated/refund-proofs/7/proof.pdf',
  )
  for (const untrusted of [
    'private:refund-proofs/123/photo.png',
    'private:china-requests/123/../photo.png',
    'private:china-requests/123//photo.png',
    root.origin + '/storage/v1/object/public/china-requests/123/%2e%2e/photo.png',
    root.origin + '/storage/v1/object/public/china-requests/123%2Fphoto.png',
    root.origin + '/storage/v1/object/public/china-requests/123/photo.png?v=3',
    root.origin + '/storage/v1/object/sign/china-requests/123/photo.png',
    'https://other.example.test/storage/v1/object/public/china-requests/123/photo.png',
  ]) assert.equal(storageObject(untrusted, root, 'request'), null)
  assert.equal(isFileKind('constructor'), false)
})

test('viewer enforces the existing per-bucket size and file types', () => {
  assert.equal(acceptsPrivateFile('refund', 'application/pdf', 8 * 1024 * 1024), true)
  assert.equal(acceptsPrivateFile('refund', 'application/pdf', 8 * 1024 * 1024 + 1), false)
  assert.equal(acceptsPrivateFile('receipt', 'image/jpeg', 2 * 1024 * 1024 + 1), false)
  assert.equal(acceptsPrivateFile('campaign', 'application/pdf', 50), false)
  assert.equal(acceptsPrivateFile('request', 'image/svg+xml', 50), false)
  assert.equal(acceptsPrivateFile('request', 'image/webp', 0), false)
  assert.equal(matchesFileHeader('image/png', Buffer.from('<html>')), false)
  assert.equal(matchesFileHeader('application/pdf', Buffer.from('%PDF-1.6')), true)
  assert.equal(matchesFileHeader('image/webp', Buffer.from('RIFF0000WEBP')), true)
})
