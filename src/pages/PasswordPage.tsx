import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Lock } from 'lucide-react'
import AdminLanguagePicker from '../components/AdminLanguagePicker'
import TurnstileField from '../components/TurnstileField'
import { t, uiError, useAdminLanguage } from '../lib/i18n'
import { authFailure, recoveryToken } from '../lib/authFeedback'
import { minimumPasswordLength, turnstileSiteKey } from '../lib/adminAuthConfig'
import {
  changeAdminPassword, createRecoveryClient, requestPasswordRecovery,
  resetRecoveredPassword, sendPasswordChangeCode,
} from '../lib/passwordAuth'

const field = 'w-full rounded-xl border border-[#E8E2D5] dark:border-dark-border bg-transparent px-3 py-2.5 text-[#1B2A4A] dark:text-white'
const primary = 'w-full rounded-xl bg-[#1B2A4A] dark:bg-gold text-white dark:text-[#1B2A4A] py-3 font-bold transition-colors disabled:opacity-50'

function Panel({ title, children, back = '/login' }: { title: string; children: ReactNode; back?: string }) {
  useAdminLanguage()
  return <main className="min-h-screen bg-[#F5F1E8] dark:bg-dark-bg flex items-center justify-center p-4">
    <section className="w-full min-w-0 max-w-md rounded-2xl bg-[#FBF9F4] dark:bg-dark-card border border-[#E8E2D5] dark:border-dark-border p-5 space-y-4 text-[#1B2A4A] dark:text-white">
      <div className="flex items-center gap-3">
        <span className="w-10 h-10 shrink-0 rounded-full bg-[#1B2A4A] dark:bg-gold text-white dark:text-[#1B2A4A] grid place-items-center"><Lock size={18}/></span>
        <div><p className="text-xs font-semibold text-[#6D6457] dark:text-gray-300">LOFT Admin</p><h1 className="text-xl font-bold">{title}</h1></div>
      </div>
      {children}
      <Link to={back} className="text-sm underline">{t('Назад')}</Link>
      <AdminLanguagePicker />
    </section>
  </main>
}

function PasswordFeedback({ error }: { error: ReturnType<typeof authFailure> | null }) {
  if (!error) return null
  const message = {
    'rate-limited': 'Слишком много попыток. Попробуйте позже.',
    'weak-password': 'Используйте не менее 14 символов, заглавные и строчные буквы, цифры и спецсимволы.',
    'reauthentication': 'Подтвердите смену пароля кодом из письма.',
    'credentials': 'Проверьте текущий пароль.',
    'captcha': 'Повторите проверку безопасности',
    'other': 'Не удалось сохранить пароль. Попробуйте снова.',
  } as const
  return <p role="alert" className="text-sm text-red-700 dark:text-red-300">{t(message[error])}</p>
}

function RevocationResult({ confirmed }: { confirmed: boolean }) {
  return <p role="status" className="text-sm">{t(confirmed
    ? 'Пароль сохранён. Войдите заново с кодом TOTP.'
    : 'Пароль сохранён. Серверный отзыв всех сессий не подтверждён. Свяжитесь с владельцем.')}</p>
}

export function RequestPasswordPage() {
  useAdminLanguage()
  const [email, setEmail] = useState('')
  const [captcha, setCaptcha] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const sending = useRef(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sending.current || sent || (turnstileSiteKey && !captcha)) return
    sending.current = true
    setBusy(true)
    setCaptcha(null)
    try { await requestPasswordRecovery(email, captcha ?? undefined) }
    catch { /* Keep the same public result for all addresses. */ }
    finally { setEmail(''); setSent(true); setBusy(false); sending.current = false }
  }
  return <Panel title={t('Восстановление пароля')}>
    {sent ? <p role="status" className="text-sm">{t('Если восстановление доступно для этого адреса, придёт письмо. При повторном запросе подождите перед новой попыткой.')}</p>
      : <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm">Email<input className={field} type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} /></label>
        <TurnstileField action="admin-recovery" attempt={0} onToken={setCaptcha} />
        <button className={primary} disabled={busy || Boolean(turnstileSiteKey && !captcha)}>{t('Отправить ссылку')}</button>
      </form>}
  </Panel>
}

export function ResetPasswordPage() {
  useAdminLanguage()
  const [client] = useState(createRecoveryClient)
  const [token, setToken] = useState(() => recoveryToken(window.location.hash))
  const [verified, setVerified] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [unusable, setUnusable] = useState(!token)
  const [result, setResult] = useState<boolean | null>(null)
  const [error, setError] = useState<ReturnType<typeof authFailure> | null>(null)
  const submitting = useRef(false)
  useEffect(() => {
    if (window.location.hash) history.replaceState(history.state, '', window.location.pathname)
  }, [])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current || (!verified && !token)) return
    const fields = new FormData(event.currentTarget)
    const password = fields.get('password')?.toString() ?? ''
    if (password.length < minimumPasswordLength) return
    setError(null)
    setNotice('')
    setBusy(true)
    submitting.current = true
    try {
      if (!verified && token) {
        const { error: verifyError } = await client.auth.verifyOtp({ type: 'recovery', token_hash: token })
        if (verifyError) {
          if (verifyError.status === 429) setError('rate-limited')
          else { setToken(null); setUnusable(true) }
          return
        }
        setVerified(true)
        setToken(null)
      }
      const updated = await resetRecoveredPassword(client, password, String(fields.get('totp') ?? ''))
      if ('error' in updated) setError(updated.error)
      else setResult(updated.revoked)
    } catch (reason) { setNotice(uiError(reason)) }
    finally { setBusy(false); submitting.current = false }
  }
  return <Panel title={t('Новый пароль')}>
    {result !== null ? <RevocationResult confirmed={result} />
      : unusable ? <p role="alert" className="text-sm">{t('Ссылка недействительна или истекла.')} <Link className="underline" to="/auth/recover">{t('Запросить новую ссылку')}</Link></p>
      : <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm">{t('Новый пароль')}<input name="password" className={field} type="password" autoComplete="new-password" minLength={minimumPasswordLength} required /></label>
        <label className="block text-sm">{t('Код двухфакторного входа')}<input name="totp" className={field} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required /></label>
        <PasswordFeedback error={error} />
        {notice && <p role="alert" className="text-sm">{notice}</p>}
        <button className={primary} disabled={busy}>{t('Сохранить пароль')}</button>
      </form>}
  </Panel>
}

export function ChangePasswordPage() {
  useAdminLanguage()
  const [busy, setBusy] = useState(false)
  const [needNonce, setNeedNonce] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState<ReturnType<typeof authFailure> | null>(null)
  const submitting = useRef(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    submitting.current = true
    setBusy(true)
    setError(null)
    setNotice('')
    const data = new FormData(event.currentTarget)
    const password = data.get('password')?.toString() ?? ''
    try {
      const updated = await changeAdminPassword(
        String(data.get('current') ?? ''), password, String(data.get('totp') ?? ''), data.get('nonce')?.toString(),
      )
      if ('error' in updated) {
        if (updated.error === 'reauthentication') setNeedNonce(true)
        setError(updated.error)
      } else showPasswordChangeResult(updated.revoked)
    } catch (reason) { setNotice(uiError(reason)) }
    finally { setBusy(false); submitting.current = false }
  }
  function showPasswordChangeResult(revoked: boolean) {
    // Successful global logout may unmount this protected route before it can render a result.
    try { sessionStorage.setItem('loft-password-change-result', revoked ? 'confirmed' : 'review') } catch { /* Storage is optional. */ }
    window.location.replace('/login')
  }
  async function sendCode() {
    if (submitting.current) return
    submitting.current = true
    setBusy(true)
    setError(null)
    setNotice('')
    try {
      const failure = await sendPasswordChangeCode()
      if (failure) setError(failure)
      else setNotice(t('Код отправлен. Проверьте почту.'))
    } catch { setError('other') }
    finally { setBusy(false); submitting.current = false }
  }
  return <Panel title={t('Смена пароля')} back="/settings">
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm">{t('Текущий пароль')}<input name="current" type="password" autoComplete="current-password" className={field} required /></label>
      <label className="block text-sm">{t('Новый пароль')}<input name="password" type="password" autoComplete="new-password" className={field} minLength={minimumPasswordLength} required /></label>
      <label className="block text-sm">{t('Код двухфакторного входа')}<input name="totp" className={field} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required /></label>
      {needNonce && <div className="space-y-2">
        <button type="button" className="text-sm underline" onClick={sendCode} disabled={busy}>{t('Отправить код подтверждения')}</button>
        <label className="block text-sm">{t('Код из письма')}<input name="nonce" className={field} autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{8}" required /></label>
      </div>}
      <PasswordFeedback error={error} />
      {notice && <p role="status" className="text-sm">{notice}</p>}
      <button className={primary} disabled={busy}>{t('Сохранить пароль')}</button>
    </form>
  </Panel>
}
