import { adminSessionLimitsEnabled } from './adminAuthConfig'
import { authFailure } from './authFeedback'
import { currentAdminSessionId, detachAdminSession, isAdminSessionCurrent, prepareAdminLogin, supabase } from './supabase'

export interface MfaStep {
  factorId: string
}

type LoginResult = { success: true; mfa?: MfaStep } | { success: false; error: string }

async function beginTrackedSession() {
  if (!adminSessionLimitsEnabled) return
  const { data, error } = await supabase.rpc('store_admin_begin_session')
  if (error || data !== true) throw new Error('Войдите заново, чтобы открыть административную сессию.')
}

async function prepareSecondFactor(): Promise<MfaStep | undefined> {
  const { data: state, error: stateError } = await supabase.rpc('store_admin_auth_state')
  if (stateError || state?.isAdmin !== true) {
    await supabase.auth.signOut()
    throw new Error('Нет доступа к админке')
  }
  const { data: factors, error: factorError } = await supabase.auth.mfa.listFactors()
  if (factorError) throw new Error('Не удалось проверить второй фактор. Повторите вход.')
  const verified = factors.totp.find(factor => factor.status === 'verified')
  const { data: assurance, error: assuranceError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  if (assuranceError) throw new Error('Не удалось проверить второй фактор. Повторите вход.')
  const approved = state.factorId
    ? factors.totp.find(factor => factor.id === state.factorId && factor.status === 'verified')
    : verified
  if (!approved) {
    await logout()
    throw new Error('Нет доступа к админке')
  }
  if (assurance.currentLevel === 'aal2') {
    await beginTrackedSession()
    const { data: allowed, error } = await supabase.rpc('store_is_admin')
    if (!error && allowed === true) return undefined
  }
  return { factorId: approved.id }
}

export const login = async (email: string, password: string, captchaToken?: string): Promise<LoginResult> => {
  try {
    prepareAdminLogin()
    const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken } })
    if (authFailure(error) === 'rate-limited') return { success: false, error: 'Слишком много попыток. Попробуйте позже.' }
    if (authFailure(error) === 'captcha') return { success: false, error: 'Повторите проверку безопасности' }
    if (error || !isAdminSessionCurrent()) return { success: false, error: 'Неверный email или пароль' }
    const mfa = await prepareSecondFactor()
    if (mfa) return { success: true, mfa }
    const { data: allowed, error: roleError } = await supabase.rpc('store_is_admin')
    if (roleError || allowed !== true) throw new Error('Нет доступа к админке')
    return { success: true }
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Неверный email или пароль' }
  }
}

export const verifySecondFactor = async (factorId: string, code: string) => {
  if (!/^\d{6}$/.test(code)) throw new Error('Введите шестизначный код из приложения-аутентификатора')
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code })
  if (authFailure(error) === 'rate-limited') throw new Error('Слишком много попыток. Попробуйте позже.')
  if (error) throw new Error('Код не подошёл. Проверьте код и попробуйте ещё раз.')
  await beginTrackedSession()
  const { data: admin, error: roleError } = await supabase.rpc('store_is_admin')
  if (roleError || admin !== true) throw new Error('Нет доступа к админке')
}

type PendingRevocation = { token: string; attempt?: Promise<{ success: boolean }> }
let pendingRevocation: PendingRevocation | null = null
export const canRetryLogout = () => pendingRevocation !== null

export const retryLogout = () => {
  const pending = pendingRevocation
  if (!pending) return Promise.resolve({ success: false })
  if (pending.attempt) return pending.attempt
  pending.attempt = Promise.resolve().then(async () => {
    try {
      const { error } = await supabase.auth.admin.signOut(pending.token, 'local')
      if ((!error || error.status === 401) && pendingRevocation === pending) pendingRevocation = null
      return { success: !error }
    } catch {
      return { success: false }
    } finally {
      delete pending.attempt
    }
  })
  return pending.attempt
}

export const logout = () => {
  if (!isAdminSessionCurrent()) return retryLogout()
  const token = detachAdminSession()
  pendingRevocation = token ? { token } : null
  try { localStorage.removeItem('adminLoggedIn') } catch { /* Storage can be disabled. */ }
  return retryLogout()
}

export const getCurrentUser = async () => {
  try {
    if (!isAdminSessionCurrent()) return null
    const sessionId = currentAdminSessionId()
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error || !user) return null
    const { data: admin, error: roleError } = await supabase.rpc('store_is_admin')
    if (adminSessionLimitsEnabled && !roleError && admin === false && sessionId && currentAdminSessionId() === sessionId) {
      detachAdminSession()
    }
    return isAdminSessionCurrent() && !roleError && admin === true ? user : null
  } catch { return null }
}

export const requireAuth = async () => {
  const user = await getCurrentUser()
  if (!user) throw new Error('Требуется авторизация')
  return user
}
