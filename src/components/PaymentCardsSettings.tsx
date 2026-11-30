import {t,tx,uiError,useAdminLanguage} from '../lib/i18n'
import { useEffect, useState } from 'react'
import { CreditCard, Save } from 'lucide-react'
import { toast } from 'sonner'
import { financialError, readFinancial, saveFinancial, type FinancialChange } from '../lib/financialSettings'
import FinancialConfirmation from './FinancialConfirmation'
import FinancialHistory from './FinancialHistory'
import { dataCache } from '../lib/resourceCache'
import { parsePaymentCards, formatCardNumber, type PaymentCards, type PaymentCurrency } from '../lib/paymentCards'

export default function PaymentCardsSettings() {
 useAdminLanguage()

  const [cards, setCards] = useState<PaymentCards | null>(() => dataCache.get('admin:payment-cards'))
  const [dirty,setDirty]=useState(false)
  const [enabled, setEnabled] = useState(false)
  const [version, setVersion] = useState(0)
  const [pending, setPending] = useState<FinancialChange | null>(null)
  const [failed, setFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const load = async () => {
    setFailed(false)
    try {
      const revision = await readFinancial('cards')
      const value = parsePaymentCards(revision.value)
      setVersion(revision.version)
      setEnabled(revision.enabled)
      setCards(value)
      setDirty(false)
    } catch { setFailed(true) }
  }
  useEffect(() => { void load() }, [])
  const update = (currency: PaymentCurrency, field: 'number' | 'holder', value: string) => {
    setDirty(true)
    setCards(previous => previous ? { ...previous, [currency]: { ...previous[currency], [field]: value } } : previous)
  }
  const prepare = () => {
    try {
      setPending({ operation: 'cards', value: parsePaymentCards(cards), version, requestId: crypto.randomUUID(), reason: 'payment_details_change' })
    } catch { toast.error(uiError('Введите 16 цифр карты и имя получателя для каждой валюты')) }
  }
  const save = async (code: string) => {
    if (!pending) return
    setSaving(true)
    try {
      const revision = await saveFinancial(pending, code)
      const saved = parsePaymentCards(revision.value)
      dataCache.set('admin:payment-cards', saved, 60_000)
      setCards(saved)
      setVersion(revision.version)
      setDirty(false)
      setPending(null)
      toast.success(tx(t("Платёжные реквизиты сохранены")))
    } catch (error) { toast.error(financialError(error)) }
    finally { setSaving(false) }
  }
  return <section data-loft-dirty={dirty} aria-label={t("Платёжные карты")} className="lg:col-span-2 bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border overflow-hidden">
    <div className="flex items-center gap-3 p-5 border-b border-[#E8E2D5] dark:border-dark-border">
      <CreditCard size={20} className="text-[#1B2A4A] dark:text-gold" />
      <h2 className="text-lg font-bold text-[#1B2A4A] dark:text-white">{t("Платёжные карты")}</h2>
    </div>
    <div className="p-5 space-y-4">
      <p className="text-sm text-[#8A8275] dark:text-gray-300">{t("Реквизиты для перевода при оплате заказа в приложении.")}</p>
      {cards ? <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{(['UZS', 'USD'] as const).map(currency => <fieldset key={currency} disabled={saving || !!pending} className="space-y-3">
        <legend className="font-bold text-[#1B2A4A] dark:text-white">{currency === 'UZS'?t("Карта для оплаты в сумах"):t("Карта для оплаты в долларах")}</legend>
        <label className="block text-sm text-[#8A8275] dark:text-gray-300">{t("Номер карты")}{' '}{currency}
          <input aria-label={t("Номер карты {0}",[currency])} inputMode="numeric" autoComplete="off" value={formatCardNumber(cards[currency].number)} onChange={event => update(currency, 'number', event.target.value.replace(/\D/g, '').slice(0, 16))} className="mt-1 w-full p-3 rounded-xl border border-[#E8E2D5] dark:border-dark-border bg-white dark:bg-dark-accent text-base text-[#1B2A4A] dark:text-white" />
        </label>
        <label className="block text-sm text-[#8A8275] dark:text-gray-300">{t("Получатель")}{' '}{currency}
          <input aria-label={t("Получатель {0}",[currency])} value={cards[currency].holder} maxLength={100} onChange={event => update(currency, 'holder', event.target.value)} className="mt-1 w-full p-3 rounded-xl border border-[#E8E2D5] dark:border-dark-border bg-white dark:bg-dark-accent text-base text-[#1B2A4A] dark:text-white" />
        </label>
      </fieldset>)}</div> : <p className="text-sm text-[#8A8275] dark:text-gray-300">{failed?t("Не удалось загрузить реквизиты"):t("Загрузка реквизитов…")}</p>}
      {failed && <button onClick={() => void load()} className="font-bold text-[#1B2A4A] dark:text-gold">{t("Повторить загрузку")}</button>}
      <button onClick={prepare} disabled={!cards || !enabled || saving || !!pending} className="flex items-center justify-center gap-2 px-4 py-3 bg-[#1B2A4A] dark:bg-gold text-white dark:text-[#1B2A4A] rounded-xl font-bold disabled:opacity-50"><Save size={16} />{saving?t("Сохранение…"):t("Сохранить реквизиты")}</button>
      {cards && !enabled && <p role="status">{t('Изменение временно заблокировано.')}</p>}
      {pending && cards && <FinancialConfirmation busy={saving} onConfirm={code => void save(code)} onCancel={() => setPending(null)}>
        <p>{t('Проверьте новые реквизиты перед подтверждением.')}</p>
        {(['UZS','USD'] as const).map(currency => <p key={currency}>{currency} · •••• {cards[currency].number.slice(-4)} · {cards[currency].holder}</p>)}
      </FinancialConfirmation>}
      <FinancialHistory />
    </div>
  </section>
}
