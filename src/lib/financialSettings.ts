import { t } from './i18n'
import { isAdminSessionCurrent, supabase } from './supabase'

export type FinancialKind = 'cards' | 'rate' | 'sale' | 'delivery'
export type FinancialOperation = FinancialKind | 'rate_restore'
export interface FinancialRevision {
  version: number
  value: Record<string, unknown>
  updated_at: string
  enabled: boolean
}
export interface FinancialChange {
  operation: FinancialOperation
  value: object
  version: number
  requestId: string
  reason?: string
}

export async function readFinancial(kind: FinancialKind): Promise<FinancialRevision> {
  const { data, error } = await supabase.rpc('store_financial_read', { p_kind: kind })
  if (error || !data) throw error ?? new Error('Financial settings unavailable')
  return data
}

async function authorize(change: FinancialChange, code: string) {
  const session = (await supabase.auth.getSession()).data.session
  if (!session || !isAdminSessionCurrent()) throw new Error('session')
  let proof
  try {
    const response = await fetch('/api/financialStepUp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify({ ...change, code }),
      cache: 'no-store',
    })
    proof = await response.json()
    if (!response.ok) throw new Error(proof.error ?? 'unavailable')
  } catch (error) {
    if (error instanceof TypeError || error instanceof SyntaxError) {
      const current = (await supabase.auth.getSession()).data.session
      if (!isAdminSessionCurrent() || current?.refresh_token !== session.refresh_token) throw new Error('session')
      const recovered = await supabase.auth.refreshSession()
      if (recovered.error || !isAdminSessionCurrent() || recovered.data.session?.user.id !== session.user.id) throw new Error('session')
      // A recovered session cannot send the write without the missing grant.
      throw new Error('verification')
    }
    throw error
  }
  const current = (await supabase.auth.getSession()).data.session
  if (!isAdminSessionCurrent() || current?.user.id !== session.user.id || current?.refresh_token !== session.refresh_token) {
    throw new Error('session')
  }
  const { error } = await supabase.auth.setSession({ access_token: proof.access_token, refresh_token: proof.refresh_token })
  if (error || !isAdminSessionCurrent()) throw new Error('session')
  if (!proof.grant) throw new Error('unavailable')
  return proof.grant as string
}

export async function saveFinancial(change: FinancialChange, code?: string): Promise<FinancialRevision> {
  const grant = code ? await authorize(change, code) : null
  const kind = change.operation === 'rate_restore' ? 'rate' : change.operation
  try {
    const { data, error } = await supabase.rpc('store_financial_save', {
      p_kind: change.operation, p_expected: change.version, p_value: change.value,
      p_request: change.requestId, p_grant: grant, p_reason: change.reason ?? null,
    })
    if (error) throw error
    return data
  } catch (error) {
    if (!isAdminSessionCurrent()) throw error
    const result = await supabase.rpc('store_financial_result', { p_request: change.requestId })
    if (result.data?.entity === kind) return readFinancial(kind)
    throw error
  }
}

export function financialError(error: unknown) {
  const value = error as { code?: string; message?: string }
  if (value?.message === 'verification') return t('Неверный или просроченный код. Попробуйте новый код.')
  if (value?.code === '40001') return t('Финансовые настройки изменились. Обновите страницу.')
  if (value?.message === 'Fresh TOTP required') return t('Подтверждение истекло. Введите новый код.')
  if (value?.message === 'session' || value?.code === '42501') return t('Сессия или доступ закончились. Войдите снова.')
  if (value?.code === '55000') return t('Изменение временно заблокировано.')
  return t('Ошибка сохранения')
}
