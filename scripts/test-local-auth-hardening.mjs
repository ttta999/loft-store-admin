import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHmac, randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const url = new URL(process.env.LOFT_LOCAL_API_URL ?? '')
const publishable = process.env.LOFT_LOCAL_PUBLISHABLE_KEY
const secret = process.env.LOFT_LOCAL_SECRET_KEY
const dbContainer = process.env.LOFT_LOCAL_PG_CONTAINER ?? ''
if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port || url.username || url.password ||
    !publishable?.startsWith('sb_publishable_') || !secret?.startsWith('sb_secret_') ||
    !/^supabase_db_loft-(?:security-keys|auth-hardening-test)$/.test(dbContainer)) {
  throw new Error('Use an isolated, named loopback Supabase sandbox and local API keys')
}
const client = key => createClient(url.origin, key, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})
const sql = statement => execFileSync('docker', [
  'exec', '-i', dbContainer, 'psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres',
], { input: statement, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim()
const owner = client(secret)
const admin = client(publishable)
const recovery = client(publishable)
const email = 's222-' + randomUUID() + '@example.test'
const oldPassword = 'FixtureA9!' + randomUUID()
const newPassword = 'FixtureB7!' + randomUUID()
const nextPassword = 'FixtureC6!' + randomUUID()
let userId
let createdBucket = false
const bucket = 'auth-fixture-' + randomUUID()
let step = 'initialize'

function totp(secret) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const bits = secret.replace(/=+$/, '').split('').map(char => alphabet.indexOf(char).toString(2).padStart(5, '0')).join('')
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map(binary => Number.parseInt(binary, 2)))
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)))
  const hash = createHmac('sha1', key).update(counter).digest()
  return String((hash.readUInt32BE(hash.at(-1) & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}
function value(result) {
  if (result.error) {
    const code = String(result.error.code ?? result.error.status ?? 'unknown')
    throw new Error(/^[a-z0-9_]+$/.test(code) ? code : 'unexpected API response')
  }
  return result.data
}

try {
  step = 'register isolated synthetic account'
  sql("insert into private.store_registration_invites(email_hash,expires_at) values(encode(extensions.digest('" + email + "','sha256'),'hex'),now()+interval '10 minutes');")
  userId = value(await owner.auth.admin.createUser({ email, password: oldPassword, email_confirm: true })).user.id
  assert.match(userId, /^[a-f0-9-]{36}$/)
  step = 'sign in with password and verify AAL1 is denied'
  value(await admin.auth.signInWithPassword({ email, password: oldPassword }))
  assert.equal(value(await admin.rpc('store_is_admin')), false)
  step = 'approve the verified TOTP by the Owner procedure'
  const factor = value(await admin.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Local Security 2.2.2' }))
  assert.match(factor.id, /^[a-f0-9-]{36}$/)
  value(await admin.auth.mfa.challengeAndVerify({ factorId: factor.id, code: totp(factor.totp.secret) }))
  assert.equal(value(await admin.rpc('store_is_admin')), false)
  sql("select private.store_activate_admin('" + userId + "', private.store_approve_admin('" + userId + "','" + factor.id + "'));")
  assert.equal(value(await admin.rpc('store_is_admin')), true)
  step = 'recover using a real Auth token without sending mail'
  const link = value(await owner.auth.admin.generateLink({ type: 'recovery', email }))
  const hash = link.properties.hashed_token
  assert.match(hash, /^[a-f0-9]{56}$/)
  value(await recovery.auth.verifyOtp({ type: 'recovery', token_hash: hash }))
  assert.equal(value(await recovery.rpc('store_is_admin')), false)
  assert.ok((await recovery.auth.updateUser({ password: newPassword })).error)
  assert.ok((await client(publishable).auth.verifyOtp({ type: 'recovery', token_hash: hash })).error)
  step = 'deny private Storage at AAL1'
  value(await owner.storage.createBucket(bucket, { public: false }))
  createdBucket = true
  const blob = new Uint8Array([79, 75])
  value(await owner.storage.from(bucket).upload('synthetic-check.txt', blob, { contentType: 'text/plain' }))
  assert.ok((await recovery.storage.from(bucket).download('synthetic-check.txt')).error)
  step = 'pass approved TOTP and password policy'
  const state = value(await recovery.rpc('store_admin_auth_state'))
  assert.equal(state.factorId, factor.id)
  value(await recovery.auth.mfa.challengeAndVerify({ factorId: state.factorId, code: totp(factor.totp.secret) }))
  assert.equal(value(await recovery.rpc('store_is_admin')), true)
  assert.ok((await recovery.auth.updateUser({ password: 'short' })).error)
  value(await recovery.auth.updateUser({ password: newPassword }))
  value(await recovery.auth.signOut({ scope: 'global' }))
  const stale = await admin.rpc('store_is_admin')
  assert.ok(stale.error || stale.data === false)
  step = 'reopen a new Admin session using the changed password'
  assert.ok((await admin.auth.signInWithPassword({ email, password: oldPassword })).error)
  value(await admin.auth.signInWithPassword({ email, password: newPassword }))
  assert.equal(value(await admin.rpc('store_is_admin')), false)
  value(await admin.auth.mfa.challengeAndVerify({ factorId: factor.id, code: totp(factor.totp.secret) }))
  value(await admin.auth.updateUser({ current_password: newPassword, password: nextPassword }))
  assert.equal(value(await admin.rpc('store_is_admin')), true)
  step = 'keep Realtime and Admin authorization after a token refresh'
  const channel = admin.channel('auth-hardening-private-test-' + randomUUID())
  const subscribed = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('realtime_subscribe_timeout')), 8_000)
    channel.subscribe(status => {
      if (status === 'SUBSCRIBED') { clearTimeout(timer); resolve() }
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') { clearTimeout(timer); reject(new Error('realtime_subscribe_failed')) }
    })
  })
  try {
    await subscribed
    const refreshed = value(await admin.auth.refreshSession())
    await admin.realtime.setAuth(refreshed.session.access_token)
    assert.equal(value(await admin.rpc('store_is_admin')), true)
  } finally { await admin.removeChannel(channel); admin.realtime.disconnect() }
  console.log('PASS Auth signup guard, approved TOTP, AAL1/AAL2, one-time recovery, weak password, global revocation and private Storage denial and authenticated Realtime refresh')
} catch (error) {
  console.error('FAIL local Auth at step: ' + step)
  if (error instanceof Error && /^[a-z0-9_]+$/.test(error.message)) console.error('API code: ' + error.message)
  process.exitCode = 1
} finally {
  if (createdBucket) {
    const store = owner.storage.from(bucket)
    await store.remove(['synthetic-check.txt'])
    await owner.storage.deleteBucket(bucket)
  }
  if (userId) {
    sql("delete from private.store_admins where user_id='" + userId + "'; delete from private.store_admin_access_events where user_id='" + userId + "';")
    await owner.auth.admin.deleteUser(userId)
  }
  sql("delete from private.store_registration_invites where email_hash=encode(extensions.digest('" + email + "','sha256'),'hex');")
}
