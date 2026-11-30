import { useState, type ReactNode } from 'react'
import { t } from '../lib/i18n'

export default function FinancialConfirmation({ children, busy, onConfirm, onCancel }: {
  children: ReactNode
  busy: boolean
  onConfirm: (code: string) => void
  onCancel: () => void
}) {
  const [code, setCode] = useState('')
  const label = t('Введите новый код TOTP')
  return <form aria-label={label} className="rounded-xl border border-[#E8E2D5] dark:border-dark-border p-4 space-y-3"
    onSubmit={event => { event.preventDefault(); if (/^\d{6}$/.test(code)) { onConfirm(code); setCode('') } }}>
    {children}
    <label className="block">
      {label}
      <input aria-label={label} inputMode="numeric" type="password" autoComplete="off"
        value={code} onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
        className="mt-1 block w-full rounded-xl border border-[#E8E2D5] dark:border-dark-border dark:bg-dark-accent p-2" />
    </label>
    <div className="flex gap-3">
      <button disabled={busy || code.length !== 6} className="rounded-xl bg-[#1B2A4A] dark:bg-gold text-white dark:text-[#1B2A4A] px-4 py-2 disabled:opacity-50">{t('Подтвердить изменение')}</button>
      <button type="button" disabled={busy} onClick={onCancel} className="px-2">{t('Отмена')}</button>
    </div>
  </form>
}
