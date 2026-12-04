import { createClient } from '@supabase/supabase-js'
import { detachAdminSession, supabase } from './supabase'
import { authFailure } from './authFeedback'
import { requireAuth } from './auth'

type PasswordUpdate = { error: ReturnType<typeof authFailure> } | { revoked: boolean }

async function verifyApprovedFactor(client: typeof supabase, totp: string, recovery = false) {
  if (!/^\d{6}$/.test(totp)) throw new Error('Введите шестизначный код из приложения-аутентификатора')
  const { data: state, error: stateError } = await client.rpc('store_admin_auth_state')
  if (stateError || state?.isAdmin !== true || typeof state.factorId !== 'string') throw new Error('Нет доступа к админке')
  const { error } = await client.auth.mfa.challengeAndVerify({ factorId: state.factorId, code: totp })
  if (authFailure(error) === 'rate-limited') throw new Error('Слишком много попыток. Попробуйте позже.')
  if (error) throw new Error('Код не подошёл. Проверьте код и попробуйте ещё раз.')
  if (recovery) {
    // Recovery may change this account in Auth after MFA, while the
    // Admin workspace admits only sessions started with a password.
    const { data, error: assuranceError } = await client.auth.mfa.getAuthenticatorAssuranceLevel()
    if (assuranceError || data?.currentLevel !== 'aal2') throw new Error('Нет доступа к админке')
  } else {
    const { data: allowed, error: checkError } = await client.rpc('store_is_admin')
    if (checkError || allowed !== true) throw new Error('Нет доступа к админке')
  }
}

export function createRecoveryClient() {
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY
  return createClient(import.meta.env.VITE_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'loft-recovery-' + crypto.randomUUID() },
  })
}

export async function requestPasswordRecovery(email: string, captchaToken?: string) {
  // Hosted responses can vary by address, including email-specific cooldowns.
  // Never expose those differences in the public recovery form.
  await createRecoveryClient().auth.resetPasswordForEmail(email.trim(), {
    captchaToken,
    redirectTo: new URL('/auth/reset', window.location.origin).href,
  })
}

export async function resetRecoveredPassword(client: ReturnType<typeof createRecoveryClient>, password: string, totp: string): Promise<PasswordUpdate> {
  await verifyApprovedFactor(client, totp, true)
  const { error } = await client.auth.updateUser({ password })
  if (error) return { error: authFailure(error) }
  const { error: signOutError } = await client.auth.signOut({ scope: 'global' })
  detachAdminSession()
  return { revoked: !signOutError }
}

export async function sendPasswordChangeCode() {
  await requireAuth()
  const { error } = await supabase.auth.reauthenticate()
  return error ? authFailure(error) : null
}

export async function changeAdminPassword(currentPassword: string, password: string, totp: string, nonce?: string): Promise<PasswordUpdate> {
  await requireAuth()
  await verifyApprovedFactor(supabase, totp)
  const { error } = await supabase.auth.updateUser({ current_password: currentPassword, password, nonce })
  if (error) return { error: authFailure(error) }
  const { error: signOutError } = await supabase.auth.signOut({ scope: 'global' })
  detachAdminSession()
  return { revoked: !signOutError }
}
