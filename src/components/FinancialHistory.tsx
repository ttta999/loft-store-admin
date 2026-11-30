import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { getAdminLocale, t, type UiKey } from '../lib/i18n'

interface Entry {
  id: number
  actor_id: string
  operation: string
  previous_version: number
  new_version: number
  previous_value: Record<string, unknown>
  new_value: Record<string, unknown>
  happened_at: string
  reason: string | null
}

const operationLabels: Readonly<Record<string, UiKey>> = {
  cards: 'Изменение реквизитов', rate: 'Изменение курса', rate_restore: 'Восстановление курса',
  sale: 'Изменение режима скидок', delivery: 'Изменение доставки',
}
const reasonLabels: Readonly<Record<string, UiKey>> = {
  rate_policy_exception: 'Изменение вне обычного диапазона или смена источника',
}
export default function FinancialHistory({ onRestoreRate }: { onRestoreRate?: (version: number) => void }) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [hasMore, setHasMore] = useState(false)

  async function load(before?: number) {
    setBusy(true)
    setFailed(false)
    try {
      const { data, error } = await supabase.rpc('store_financial_history', { p_before: before ?? null })
      if (error || !Array.isArray(data)) throw error
      setEntries(previous => before ? [...previous, ...data] : data)
      setHasMore(data.length === 25)
    } catch { setFailed(true) }
    finally { setBusy(false) }
  }

  return <div className="space-y-2">
    <button type="button" aria-expanded={open} className="font-bold underline" onClick={() => {
      setOpen(!open)
      if (!open) void load()
    }}>{t('История финансовых изменений')}</button>
    {open && <div className="text-sm space-y-2">
      {failed && <p role="status">{t('Ошибка загрузки настроек')}</p>}
      {!failed && !busy && !entries.length && <p>{t('Изменений пока нет')}</p>}
      <ul className="space-y-2">{entries.map(entry => <li key={entry.id} className="rounded-xl border border-[#E8E2D5] dark:border-dark-border p-3 break-words">
        <div>{new Date(entry.happened_at).toLocaleString(getAdminLocale())} · {operationLabels[entry.operation] ? t(operationLabels[entry.operation]) : entry.operation} · {entry.actor_id}</div>
        <div>v{entry.previous_version} → v{entry.new_version}</div>
        <div>{JSON.stringify(entry.previous_value)} → {JSON.stringify(entry.new_value)}</div>
        {entry.reason && reasonLabels[entry.reason] && <div>{t(reasonLabels[entry.reason])}</div>}
        {onRestoreRate && (entry.operation === 'rate' || entry.operation === 'rate_restore') && <button type="button" className="underline" onClick={() => onRestoreRate(entry.previous_version)}>{t('Восстановить версию курса')}</button>}
      </li>)}</ul>
      {hasMore && <button type="button" disabled={busy} onClick={() => void load(entries.at(-1)?.id)}>{t('Показать ещё')}</button>}
    </div>}
  </div>
}
