export type AuthFailure = { status?: number; code?: string }

export function authFailure(error: AuthFailure | null | undefined) {
  if (error?.status === 429 || error?.code === 'over_request_rate_limit' || error?.code === 'over_email_send_rate_limit') return 'rate-limited'
  if (error?.code === 'captcha_failed') return 'captcha'
  if (error?.code === 'weak_password' || error?.code === 'same_password') return 'weak-password'
  if (error?.code === 'reauthentication_needed' || error?.code === 'reauthentication_not_valid' || error?.code === 'reauth_nonce_missing') return 'reauthentication'
  if (error?.code === 'invalid_credentials' || error?.code === 'current_password_required' || error?.code === 'current_password_mismatch' || error?.code === 'current_password_invalid') return 'credentials'
  return 'other'
}

export function recoveryToken(fragment: string) {
  const values = new URLSearchParams(fragment.replace(/^#/, '')).getAll('recovery_token')
  return values.length === 1 && /^[a-f0-9]{56}$/i.test(values[0]) ? values[0] : null
}
