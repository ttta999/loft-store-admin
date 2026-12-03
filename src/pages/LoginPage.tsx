import TurnstileField from '../components/TurnstileField'
import { recoveryEnabled, turnstileSiteKey } from '../lib/adminAuthConfig'
import AdminLanguagePicker from '../components/AdminLanguagePicker'
import {t,tx,uiError,useAdminLanguage} from '../lib/i18n'
import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login, logout, verifySecondFactor } from '../lib/auth'
import type { MfaStep } from '../lib/auth'
import { Lock, Mail, Store, Eye, EyeOff, Save, Check } from 'lucide-react'
import { toast } from 'sonner'

interface LoginPageProps {
  onLogin: () => void
}

// ✅ Ключ кеша для запомненного email
const REMEMBER_EMAIL_KEY = 'loft_admin_remembered_email'

export default function LoginPage({ onLogin }: LoginPageProps) {
 useAdminLanguage()

  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberEmail, setRememberEmail] = useState(true)
  const [loading, setLoading] = useState(false)
  const [mfa, setMfa] = useState<MfaStep | null>(null)
  const [code, setCode] = useState('')
  const [captcha, setCaptcha] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const submitting = useRef(false)

  useEffect(() => {
    try {
      const result = sessionStorage.getItem('loft-password-change-result')
      sessionStorage.removeItem('loft-password-change-result')
      if (result === 'confirmed') toast.success(t('Пароль сохранён. Войдите заново с кодом TOTP.'))
      if (result === 'review') toast.warning(t('Пароль сохранён. Серверный отзыв всех сессий не подтверждён. Свяжитесь с владельцем.'))
    } catch { /* Storage is optional. */ }
  }, [])

  // ✅ КЕШ: восстанавливаем запомненный email при открытии страницы
  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_EMAIL_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed.email) setEmail(parsed.email)
        if (typeof parsed.remember === 'boolean') setRememberEmail(parsed.remember)
      }
    } catch (error) {
      // Кеш повреждён — игнорируем
      localStorage.removeItem(REMEMBER_EMAIL_KEY)
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting.current || (!mfa && turnstileSiteKey && !captcha)) return
    submitting.current = true
    const usingPassword = !mfa
    if (usingPassword) setCaptcha(null)
    setLoading(true)

    try {
      const result = mfa ? (await verifySecondFactor(mfa.factorId, code), { success: true } as const) : await login(email, password, captcha ?? undefined)
      if (result.success && 'mfa' in result && result.mfa) {
        setPassword('')
        setMfa(result.mfa)
        setCode('')
        return
      }

      if (result.success) {
        // ✅ КЕШ: сохраняем или очищаем запомненный email
        try {
          if (rememberEmail) {
            localStorage.setItem(
              REMEMBER_EMAIL_KEY,
              JSON.stringify({ email: email.trim(), remember: true })
            )
          } else {
            localStorage.removeItem(REMEMBER_EMAIL_KEY)
          }
        } catch (error) {
          // localStorage недоступен — не критично
        }

        toast.success(tx(t("Успешный вход!")))
        onLogin()
        navigate('/')
      } else {
        toast.error(uiError(result.error || 'Неверный email или пароль'))
      }
    } catch (error) {
      toast.error(uiError(mfa && error instanceof Error ? error.message : 'Ошибка при входе'))
    } finally {
      submitting.current = false
      if (usingPassword) setAttempt(value => value + 1)
      setLoading(false)
    }
  }

  // ✅ Имя из email для динамического приветствия в шапке формы
  const emailName = email.trim() ? email.trim().split('@')[0] : ''

  return (
    <div className="min-h-screen bg-[#F5F1E8] dark:bg-dark-bg flex items-center justify-center p-4">

      <div className="w-full max-w-md">
        {/* ✅ Шапка-карточка: лого + название (как шапка заказа) */}
        <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl p-4 border border-[#E8E2D5] dark:border-dark-border mb-3 flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-[#1B2A4A] dark:bg-gold flex items-center justify-center flex-shrink-0">
            <Store size={22} className="text-white dark:text-[#1B2A4A]" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[#1B2A4A] dark:text-white truncate">
              LOFT Admin
            </h1>
            <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5 truncate">
              {t("Панель управления магазином")}</p>
          </div>
        </div>

        {/* ✅ Карточка формы со строками-иконками */}
        <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border overflow-hidden">
          {/* ✅ Приветствие: динамическое — с именем из email, когда он введён */}
          <div className="p-5 border-b border-[#E8E2D5] dark:border-dark-border">
            <h2 className="text-lg font-bold text-[#1B2A4A] dark:text-white">
              {emailName?t("Добро пожаловать, {0}! ",[emailName]):t("Добро пожаловать! ")}
            </h2>
            <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">
              {mfa?t("Подтвердите вход одноразовым кодом"):emailName?t("Рады видеть вас снова — введите пароль для входа"):t("Войдите для доступа к панели управления")}
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            {mfa ? (
              <div className="p-5 space-y-4">
                <p className="text-sm text-[#1B2A4A] dark:text-white">
                  {t("Введите шестизначный код из приложения-аутентификатора.")}
                </p>
                <div className="flex items-center gap-3 p-3.5 border border-[#E8E2D5] dark:border-dark-border rounded-xl">
                  <Lock size={16} className="text-[#1B2A4A] dark:text-white" />
                  <input
                    type="text" inputMode="numeric" autoComplete="one-time-code" aria-label={t("Код двухфакторного входа")}
                    value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000" maxLength={6} pattern="[0-9]{6}" required autoFocus
                    className="w-full bg-transparent text-sm font-medium text-[#1B2A4A] dark:text-white focus:outline-none tracking-widest"
                  />
                </div>
                <button type="button" disabled={loading} onClick={async () => {
                  await logout(); setMfa(null); setCode(''); setPassword('')
                }} className="text-xs text-[#8A8275] dark:text-gray-300 hover:underline">
                  {t("Вернуться к входу")}</button>
              </div>
            ) : (
            <div className="divide-y divide-[#E8E2D5] dark:divide-dark-border">
              {/* ✅ Строка Email */}
              <div className="flex items-center gap-3 p-3.5">
                <div className="w-9 h-9 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
                  <Mail size={16} className="text-[#1B2A4A] dark:text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="text-xs text-[#8A8275] dark:text-gray-300 block mb-0.5">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@loft-store.uz"
                    className="w-full bg-transparent text-sm font-medium text-[#1B2A4A] dark:text-white focus:outline-none placeholder:text-[#8A8275] dark:placeholder:text-gray-500"
                    required
                  />
                </div>
              </div>

              {/* ✅ Строка Пароль */}
              <div className="flex items-center gap-3 p-3.5">
                <div className="w-9 h-9 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
                  <Lock size={16} className="text-[#1B2A4A] dark:text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="text-xs text-[#8A8275] dark:text-gray-300 block mb-0.5">
                    {t("Пароль")}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="flex-1 bg-transparent text-sm font-medium text-[#1B2A4A] dark:text-white focus:outline-none placeholder:text-[#8A8275] dark:placeholder:text-gray-500"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      title={showPassword?t("Скрыть пароль"):t("Показать пароль")}
                      className="p-1.5 rounded-lg text-[#8A8275] dark:text-gray-300 hover:bg-[#F5F1E8] dark:hover:bg-dark-accent transition-colors flex-shrink-0"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </div>

              {/* ✅ Строка «Запомнить email» (кеш) */}
              <button
                type="button"
                onClick={() => setRememberEmail(!rememberEmail)}
                className="flex items-center gap-3 p-3.5 w-full text-left hover:bg-[#F5F1E8] dark:hover:bg-dark-accent transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
                  <Save size={16} className="text-[#1B2A4A] dark:text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#1B2A4A] dark:text-white">
                    {t("Запомнить email")}</p>
                  <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">
                    {t("В следующий раз email подставится автоматически")}</p>
                </div>
                {/* Тумблер-кружок */}
                <span
                  className={`w-6 h-6 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors ${
                    rememberEmail
                      ? 'bg-[#1B2A4A] dark:bg-gold border-[#1B2A4A] dark:border-gold'
                      : 'bg-white dark:bg-dark-accent border-[#E8E2D5] dark:border-dark-border'
                  }`}
                >
                  {rememberEmail && (
                    <Check size={14} className="text-white dark:text-[#1B2A4A]" />
                  )}
                </span>
              </button>
            </div>

            )}

            {!mfa && (turnstileSiteKey || recoveryEnabled) && <div className="px-4 pb-3 space-y-3">
              <TurnstileField action="admin-login" attempt={attempt} onToken={setCaptcha} />
              {recoveryEnabled && <Link to="/auth/recover" className="text-sm text-[#1B2A4A] dark:text-gold underline">{t('Забыли пароль?')}</Link>}
            </div>}
            {/* ✅ Кнопка входа */}
            <div className="p-3 border-t border-[#E8E2D5] dark:border-dark-border bg-[#F5F1E8]/60 dark:bg-dark-accent/40">
              <button
                type="submit"
                disabled={loading || (!mfa && Boolean(turnstileSiteKey) && !captcha)}
                className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors ${
                  loading
                    ? 'bg-[#E8E2D5] dark:bg-dark-accent text-[#8A8275] dark:text-gray-500 cursor-not-allowed'
                    : 'bg-[#1B2A4A] dark:bg-gold text-white dark:text-[#1B2A4A] hover:bg-[#142038] dark:hover:bg-[#d6b57e]'
                }`}
              >
                <Lock size={16} />
                {mfa?(loading?t("Проверка..."):t("Подтвердить вход")):(loading?t("Вход..."):t("Войти"))}
              </button>
            </div>
          </form><div className="mt-4"><AdminLanguagePicker/></div>
        </div>
      </div>
    </div>
  )
}
