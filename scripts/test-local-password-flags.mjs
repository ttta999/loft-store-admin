import { createClient, AuthClient } from '@supabase/supabase-js'
import { execFileSync } from 'node:child_process'
import { createHmac, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const fixtures = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
const owner = createClient('http://127.0.0.1:56421', process.env.LOCAL_OWNER_KEY, { auth: fixtures })
const strict = () => new AuthClient({ url: 'http://127.0.0.1:56590', ...fixtures })
const user = strict()
const password = () => 'StrictFixture4!' + randomUUID()
const email = 'strict-s222-' + randomUUID() + '@example.test'
const original = password(), changed = password(), recovered = password()
const sql = input => execFileSync('docker',['exec','-i','supabase_db_loft-security-keys','psql','-X','-qAt','-v','ON_ERROR_STOP=1','-U','postgres'],{input,encoding:'utf8',stdio:['pipe','pipe','pipe']}).trim()
function ok(result) {
  if (result.error) {
    const code = String(result.error.code ?? result.error.status ?? 'unknown')
    throw new Error(/^[a-z0-9_]+$/.test(code) ? code : 'unexpected API response')
  }
  return result.data
}
function totp(secret) {
  const b32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const bits=secret.replace(/=+$/,'').split('').map(v=>b32.indexOf(v).toString(2).padStart(5,'0')).join('')
  const key=Buffer.from((bits.match(/.{8}/g)??[]).map(v=>parseInt(v,2)))
  const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30_000)))
  const h=createHmac('sha1',key).update(counter).digest()
  return String((h.readUInt32BE(h.at(-1)&15)&0x7fffffff)%1_000_000).padStart(6,'0')
}
let userId, step='setup'
try {
  sql("insert into private.store_registration_invites(email_hash,expires_at) values(encode(extensions.digest('"+ email +"','sha256'),'hex'),now()+interval '10 minutes');")
  userId=ok(await owner.auth.admin.createUser({ email, password:original,email_confirm:true })).user.id
  ok(await user.signInWithPassword({email,password:original}))
  const f=ok(await user.mfa.enroll({factorType:'totp',friendlyName:'Synthetic strict flags'}))
  ok(await user.mfa.challengeAndVerify({factorId:f.id,code:totp(f.totp.secret)}))
  step='current password enforcement'
  const missing=(await user.updateUser({password:changed})).error
  const wrong=(await user.updateUser({current_password:password(),password:changed})).error
  console.log('Missing/wrong current-password codes:',missing?.code??'none',wrong?.code??'none')
  assert.equal(missing?.code,'current_password_required')
  assert.match(wrong?.code??'',/^current_password_(?:invalid|mismatch)$/)
  step='require reauthentication on a synthetic old session'
  sql("update auth.sessions set created_at=now()-interval '25 hours' where user_id='"+userId+"';")
  assert.equal((await user.updateUser({current_password:original,password:changed})).error?.code,'reauthentication_needed')
  ok(await user.reauthenticate())
  const nonce=(await readFile(process.env.LOCAL_MAIL_CAPTURE,'utf8')).trim()
  assert.match(nonce,/^[0-9]{8}$/)
  step='reject bad nonce and accept local SMTP nonce with current password'
  assert.equal((await user.updateUser({current_password:original,password:changed,nonce:'invalid'})).error?.code,'reauthentication_not_valid')
  ok(await user.updateUser({current_password:original,password:changed,nonce}))
  step='recovery requires AAL2 and skips current password'
  const {properties}=ok(await owner.auth.admin.generateLink({type:'recovery',email}))
  const recovery=strict()
  ok(await recovery.verifyOtp({type:'recovery',token_hash:properties.hashed_token}))
  assert.equal((await recovery.updateUser({password:recovered})).error?.code,'insufficient_aal')
  ok(await recovery.mfa.challengeAndVerify({factorId:f.id,code:totp(f.totp.secret)}))
  ok(await recovery.updateUser({password:recovered}))
  ok(await recovery.signOut({scope:'global'}))
  console.log('PASS both Password Security flags, synthetic SMTP nonce and AAL2 recovery without old password')
} catch(error) {
  console.error('FAIL local strict Auth at ' + step)
  if (error instanceof Error && /^[a-z0-9_]+$/.test(error.message)) console.error('API code: ' + error.message)
  process.exitCode=1
} finally {
  if(userId) await owner.auth.admin.deleteUser(userId)
  sql("delete from private.store_registration_invites where email_hash=encode(extensions.digest('"+email+"','sha256'),'hex');")
}
