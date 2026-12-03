import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { authFailure, recoveryToken } from '../src/lib/authFeedback.ts'

test('Auth errors distinguish rate limits, CAPTCHA and password-change errors', () => {
  assert.equal(authFailure({ status: 429 }), 'rate-limited')
  assert.equal(authFailure({ code: 'over_email_send_rate_limit' }), 'rate-limited')
  assert.equal(authFailure({ code: 'captcha_failed' }), 'captcha')
  assert.equal(authFailure({ code: 'weak_password' }), 'weak-password')
  assert.equal(authFailure({ code: 'reauthentication_needed' }), 'reauthentication')
  assert.equal(authFailure({ code: 'current_password_mismatch' }), 'credentials')
  assert.equal(authFailure({ code: 'current_password_invalid' }), 'credentials')
})

test('reset links accept exactly one GoTrue recovery hash from the URL fragment', () => {
  const valid = 'a'.repeat(56)
  assert.equal(recoveryToken('#recovery_token=' + valid), valid)
  assert.equal(recoveryToken('#recovery_token=' + valid + '&recovery_token=' + valid), null)
  assert.equal(recoveryToken('#access_token=' + valid), null)
  assert.equal(recoveryToken('#recovery_token=https://example.test/'), null)
})

test('all mail templates are bilingual and contain no external resources or scripts', async () => {
  const root = new URL('../docs/auth-email/', import.meta.url)
  const files = (await readdir(root)).filter(file => file.endsWith('.html'))
  assert.equal(files.length, 13)
  for (const file of files) {
    const body = await readFile(new URL(file, root), 'utf8')
    assert.match(body, /lang="ru"/)
    assert.match(body, /lang="uz-Latn"/)
    assert.doesNotMatch(body, /<(?:script|img|iframe|link)\b|https?:\/\//i)
    if (file === 'recovery.html') assert.match(body, /{{ \.SiteURL }}\/auth\/reset#recovery_token={{ \.TokenHash }}/)
    if (file.endsWith('changed.html')) assert.doesNotMatch(body, /\{\{/)
  }
})
