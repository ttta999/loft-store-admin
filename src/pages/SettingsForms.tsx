import AdminHeaderActions from '../components/AdminPageHeader'
import {adminDateTime} from '../lib/adminDateTime'
import {useLocalTimeZone} from '../lib/useLocalTimeZone'
import AdminLanguagePicker from '../components/AdminLanguagePicker'
import {t,tx,uiError,getAdminLocale,useAdminLanguage} from '../lib/i18n'
import {ContentSkeleton} from '../components/PageSkeleton'
import { ClipboardList } from 'lucide-react'
import { CheckCircle2, CircleSlash } from 'lucide-react'
import { dataCache } from '../lib/resourceCache'
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { financialError, readFinancial, saveFinancial, type FinancialChange } from '../lib/financialSettings'
import FinancialConfirmation from '../components/FinancialConfirmation'
import FinancialHistory from '../components/FinancialHistory'
import { useTheme } from '../lib/theme'
import {
  Save,
  RefreshCw,
  DollarSign,
  Info,
  Tag,
  Truck,
  Sun,
  Moon,
  Monitor,
} from 'lucide-react'
import { toast } from 'sonner'

interface SettingsCacheData {
  exchangeRate: number
  saleMode: boolean
  deliveryPrice: number
  freeDeliveryThreshold: number // ✅ НОВОЕ
  lastUpdated: string
  updatedBy: string
  currentVersion: number
  timestamp: number
  enabled: boolean
  source: string
}

const getSettingsCache = (section:string, staleFor=0) => dataCache.get<SettingsCacheData>('admin:settings:utc:'+section,staleFor)
const setSettingsCache = (section:string,data: Omit<SettingsCacheData, 'timestamp'>) => dataCache.set('admin:settings:utc:'+section, { ...data, timestamp: Date.now() }, 60_000)
const invalidateSettingsCache = () => { dataCache.invalidate('admin:settings'); dataCache.invalidate('admin:payment-cards'); dataCache.invalidate('http:') }

function InfoToggle({ open, onClick, title }: { open: boolean; onClick: () => void; title: string }) {
 useAdminLanguage()
 useLocalTimeZone()

  return (
    <button
      onClick={onClick}
      title={tx(title)}
      className={`w-8 h-8 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors ${
        open
          ? 'bg-[#1B2A4A] dark:bg-gold border-[#1B2A4A] dark:border-gold text-white dark:text-[#1B2A4A]'
          : 'bg-[#F5F1E8] dark:bg-dark-accent border-[#E8E2D5] dark:border-dark-border text-[#8A8275] dark:text-gray-300 hover:text-[#1B2A4A] dark:hover:text-gold'
      }`}
    >
      <Info size={14} />
    </button>
  )
}

export default function SettingsForms({section,embedded=false}:{section:'theme'|'sale'|'delivery'|'prices';embedded?:boolean}) {
 useAdminLanguage()
 useLocalTimeZone()

  const [dirty,setDirty]=useState(false),[loadFailed,setLoadFailed]=useState(false)
  const { theme, setTheme } = useTheme()

  const [cached] = useState(()=>getSettingsCache(section,60000))
  const [exchangeRate, setExchangeRate] = useState<number>(cached?.exchangeRate ?? 0)
  const [loading, setLoading] = useState(section!=='theme'&&!cached)
  const [saving, setSaving] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<string>(cached?.lastUpdated ?? '')
  const [updatedBy, setUpdatedBy] = useState<string>(cached?.updatedBy ?? 'system')
  const [currentVersion, setCurrentVersion] = useState<number>(cached?.currentVersion ?? 0)
  const [enabled, setEnabled] = useState(cached?.enabled ?? false)
  const [rateSource, setRateSource] = useState(cached?.source ?? 'manual')
  const [quoteId, setQuoteId] = useState<string | null>(null)
  const [pendingRate, setPendingRate] = useState<FinancialChange | null>(null)

  const [saleMode, setSaleMode] = useState(cached?.saleMode ?? false)
  const [savingSaleMode, setSavingSaleMode] = useState(false)

  const [deliveryPrice, setDeliveryPrice] = useState<number>(cached?.deliveryPrice ?? 0)
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState<number>(cached?.freeDeliveryThreshold ?? 0) // ✅ НОВОЕ
  const [savingDelivery, setSavingDelivery] = useState(false)

  const [showThemeInfo, setShowThemeInfo] = useState(false)
  const [showSaleInfo, setShowSaleInfo] = useState(false)
  const [showDeliveryInfo, setShowDeliveryInfo] = useState(false)

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    setLoadFailed(false)
    const cached = getSettingsCache(section)
    if (cached) {
      setExchangeRate(cached.exchangeRate)
      setSaleMode(cached.saleMode)
      setDeliveryPrice(cached.deliveryPrice)
      setFreeDeliveryThreshold(cached.freeDeliveryThreshold || 0) // ✅ НОВОЕ
      setLastUpdated(cached.lastUpdated)
      setUpdatedBy(cached.updatedBy)
      setCurrentVersion(cached.currentVersion)
      setEnabled(cached.enabled)
      setRateSource(cached.source)
      setLoading(false)
      return
    }

    if(!getSettingsCache(section,60000))setLoading(true)
    try {
      if (section === 'theme') { setLoading(false); return }
      const revision = await readFinancial(section === 'prices' ? 'rate' : section)
      const value = revision.value
      const source = value.source === 'cbu' || value.source === 'fallback' ? value.source : 'manual'
      const rate = section === 'prices' ? Number(value.rate) : 0
      const sale = value.enabled === true
      const delivery = Number(value.price_usd ?? 0)
      const threshold = Number(value.threshold_usd ?? 0)
      const author = revision.version > 1 ? 'admin' : 'system'
      setExchangeRate(rate)
      setUpdatedBy(author)
      setCurrentVersion(revision.version)
      setLastUpdated(revision.updated_at)
      setSaleMode(sale)
      setDeliveryPrice(delivery)
      setFreeDeliveryThreshold(threshold)
      setEnabled(revision.enabled)
      setRateSource(source)
      setSettingsCache(section, { exchangeRate: rate, saleMode: sale, deliveryPrice: delivery, freeDeliveryThreshold: threshold,
        lastUpdated: revision.updated_at, updatedBy: author, currentVersion: revision.version, enabled: revision.enabled, source })
    } catch (error) {
      setLoadFailed(true)
      console.error('Ошибка загрузки настроек:', error)
      toast.error(uiError('Ошибка загрузки настроек'))
    }
    setLoading(false)
  }

  const applyRate = async (change: FinancialChange, code?: string) => {
    setSaving(true)
    try {
      const revision = await saveFinancial(change, code)
      const rate = Number(revision.value.rate)
      const source = String(revision.value.source ?? 'manual')
      setCurrentVersion(revision.version)
      setExchangeRate(rate)
      setRateSource(source)
      setUpdatedBy('admin')
      setLastUpdated(revision.updated_at)
      setSettingsCache(section, { exchangeRate: rate, saleMode, deliveryPrice, freeDeliveryThreshold, lastUpdated: revision.updated_at,
        updatedBy: 'admin', currentVersion: revision.version, enabled: revision.enabled, source })
      setPendingRate(null)
      setDirty(false)
      toast.success(t('Курс изменён.'))
    } catch (error) {
      if (!code && (error as {message?: string})?.message === 'Fresh TOTP required') setPendingRate(change)
      else toast.error(financialError(error))
    } finally { setSaving(false) }
  }

  const handleSave = () => {
    if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
      toast.error(t('Введите корректный курс'))
      return
    }
    void applyRate({ operation: 'rate', version: currentVersion, value: { rate: exchangeRate, source: rateSource, quote_id: quoteId },
      requestId: crypto.randomUUID(), reason: 'rate_change' })
  }

  const handleFetchFromAPI = async () => {
    setSaving(true)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('Требуется авторизация')
      const response = await fetch('/api/getExchangeRate?prepare=finance', { headers: { Authorization: `Bearer ${session.access_token}` } })
      const data = await response.json()
      if (data.success && data.rate) {
        setExchangeRate(data.rate)
        setRateSource(data.source === 'CBU.uz' ? 'cbu' : 'fallback')
        setQuoteId(data.quoteId ?? null)
        setDirty(true)
      toast.success(tx(t("Курс получен: {0} ({1})",[data.rate,data.source])))
      } else {
        toast.error(uiError(`Ошибка: ${data.error || 'Не удалось получить курс'}`))
      }
    } catch (error) {
      console.error('Ошибка получения курса:', error)
      toast.error(uiError('Ошибка получения курса'))
    }
    setSaving(false)
  }

  const handleToggleSaleMode = async () => {
    setSavingSaleMode(true)
    try {
      const revision = await saveFinancial({ operation: 'sale', version: currentVersion, value: { enabled: !saleMode }, requestId: crypto.randomUUID() })
      const sale = revision.value.enabled === true
      setSaleMode(sale)
      setCurrentVersion(revision.version)
      setSettingsCache(section, { exchangeRate, saleMode: sale, deliveryPrice, freeDeliveryThreshold,
        lastUpdated: revision.updated_at, updatedBy, currentVersion: revision.version, enabled: revision.enabled, source: rateSource })
      setDirty(false)
      toast.success(tx(sale?t(" Режим скидок ВКЛЮЧЁН"):t(" Режим скидок ВЫКЛЮЧЕН")))
    } catch (error) { toast.error(financialError(error)) }
    finally { setSavingSaleMode(false) }
  }

  const handleSaveDelivery = async () => {
    if (![deliveryPrice, freeDeliveryThreshold].every(value => Number.isFinite(value) && value >= 0 && Math.abs(value * 100 - Math.round(value * 100)) < 0.000001)) {
      toast.error(t('Введите неотрицательные суммы в долларах, не более двух знаков после точки'))
      return
    }
    setSavingDelivery(true)
    try {
      const revision = await saveFinancial({ operation: 'delivery', version: currentVersion,
        value: { price_usd: deliveryPrice, threshold_usd: freeDeliveryThreshold }, requestId: crypto.randomUUID() })
      setCurrentVersion(revision.version)
      setSettingsCache(section, { exchangeRate, saleMode, deliveryPrice, freeDeliveryThreshold, lastUpdated: revision.updated_at,
        updatedBy, currentVersion: revision.version, enabled: revision.enabled, source: rateSource })
      setDirty(false)
      toast.success(t("Настройки доставки сохранены "))
    } catch (error) { toast.error(financialError(error)) }
    finally { setSavingDelivery(false) }
  }

  const handleRefresh = () => {
    if(dirty&&!confirm(tx(t("Обновить настройки и отменить несохранённые изменения?"))))return
    setDirty(false)
    invalidateSettingsCache()
    loadSettings()
  }

  return (
    <div data-loft-dirty={dirty?'true':undefined} onChange={()=>{if(section!=='theme')setDirty(true)}} className={`${embedded?'':'min-h-screen'} bg-[#F5F1E8] dark:bg-dark-bg`}>

      {!embedded&&<AdminHeaderActions actions={<button onClick={handleRefresh} aria-label={t("Обновить настройки")} className="p-3 rounded-xl border border-[#E8E2D5] dark:border-dark-border"><RefreshCw size={16}/></button>}/>}

      <div data-loft-content className={`${embedded?'':'max-w-6xl mx-auto p-4 sm:p-6'} grid grid-cols-1 gap-4`}>
        {loading ? <ContentSkeleton kind="settings"/> : <>
        {loadFailed&&<p role="alert" className="p-4 rounded-2xl border border-[#E8E2D5] dark:border-dark-border text-[#9B3B3B] dark:text-red-300">{t("Ошибка загрузки настроек")} <button className="underline font-bold" onClick={()=>void loadSettings()}>{t("Повторить")}</button></p>}
        {/* ========== ТЕМА ОФОРМЛЕНИЯ ========== */}
        {section==='theme'&&<AdminLanguagePicker/>}
        {section==='theme'&&(<div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border overflow-hidden flex flex-col">
          <div className="flex items-center gap-3 p-5 border-b border-[#E8E2D5] dark:border-dark-border">
            <div className="w-11 h-11 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
              <Monitor size={20} className="text-[#1B2A4A] dark:text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-[#1B2A4A] dark:text-white">{t("Тема оформления")}</h2>
              <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">{t("Светлая, тёмная или системная — применяется ко всей админ-панели")}</p>
            </div>
            <InfoToggle open={showThemeInfo} onClick={() => setShowThemeInfo(v => !v)} title={t("О теме оформления")} />
          </div>
          {showThemeInfo && (
            <div className="px-5 pt-5">
              <div className="flex items-start gap-3 p-4 bg-[#1B2A4A]/5 dark:bg-gold/10 border border-[#1B2A4A]/10 dark:border-gold/20 rounded-xl">
                <div className="w-9 h-9 rounded-full bg-[#1B2A4A]/10 dark:bg-gold/20 flex items-center justify-center flex-shrink-0">
                  <Info size={16} className="text-[#1B2A4A] dark:text-gold" />
                </div>
                <p className="text-xs text-[#1B2A4A] dark:text-white leading-relaxed">{t("Системная тема переключается автоматически вместе с настройками операционной системы. Выбор сохраняется и действует после перезагрузки панели.")}</p>
              </div>
            </div>
          )}
          <div className="p-5 flex flex-col md:flex-row items-stretch md:items-center gap-4 mt-auto">
            <div className="grid grid-cols-3 gap-2 flex-1">
              <button onClick={() => setTheme('light')} className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${theme === 'light' ? 'bg-[#1B2A4A] text-white dark:bg-gold dark:text-[#1B2A4A]' : 'bg-[#F5F1E8] dark:bg-dark-accent text-[#8A8275] dark:text-gray-300 border border-[#E8E2D5] dark:border-dark-border hover:text-[#1B2A4A] dark:hover:text-gold'}`}>
                <Sun size={16} /> {' '}{t("Светлая")}</button>
              <button onClick={() => setTheme('dark')} className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${theme === 'dark' ? 'bg-[#1B2A4A] text-white dark:bg-gold dark:text-[#1B2A4A]' : 'bg-[#F5F1E8] dark:bg-dark-accent text-[#8A8275] dark:text-gray-300 border border-[#E8E2D5] dark:border-dark-border hover:text-[#1B2A4A] dark:hover:text-gold'}`}>
                <Moon size={16} /> {' '}{t("Тёмная")}</button>
              <button onClick={() => setTheme('system')} className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${theme === 'system' ? 'bg-[#1B2A4A] text-white dark:bg-gold dark:text-[#1B2A4A]' : 'bg-[#F5F1E8] dark:bg-dark-accent text-[#8A8275] dark:text-gray-300 border border-[#E8E2D5] dark:border-dark-border hover:text-[#1B2A4A] dark:hover:text-gold'}`}>
                <Monitor size={16} /> {' '}{t("Системная")}</button>
            </div>

          </div>
        </div>)}

        {/* ========== РЕЖИМ СКИДОК ========== */}
        {section==='sale'&&(<div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border overflow-hidden flex flex-col">
          <div className="flex items-center gap-3 p-5 border-b border-[#E8E2D5] dark:border-dark-border">
            <div className="w-11 h-11 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
              <Tag size={20} className="text-[#9B3B3B] dark:text-red-400" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-[#1B2A4A] dark:text-white">{t("Режим скидок")}</h2>
              <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">{t("Переключатель видимости скидок в приложении")}</p>
            </div>
            <InfoToggle open={showSaleInfo} onClick={() => setShowSaleInfo(v => !v)} title={t("О режиме скидок")} />
          </div>
          {showSaleInfo && (
            <div className="px-5 pt-5">
              <div className="flex items-start gap-3 p-4 bg-[#9B3B3B]/5 dark:bg-red-500/10 border border-[#9B3B3B]/15 dark:border-red-500/20 rounded-xl">
                <div className="w-9 h-9 rounded-full bg-[#9B3B3B]/10 dark:bg-red-500/20 flex items-center justify-center flex-shrink-0">
                  <Info size={16} className="text-[#9B3B3B] dark:text-red-400" />
                </div>
                <div className="text-xs text-[#9B3B3B] dark:text-red-300 leading-relaxed">
                  <p><b>{t("Включён:")}</b> {' '}{t("товары со скидкой показываются с перечёркнутой старой ценой.")}</p>
                  <p className="mt-1"><b>{t("Выключен:")}</b> {' '}{t("все цены обычные, блок скидок скрыт.")}</p>
                </div>
              </div>
            </div>
          )}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-auto">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
                <span>{saleMode ? <CheckCircle2 size={20} /> : <CircleSlash size={20} />}</span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#1B2A4A] dark:text-white">{saleMode?t("Скидки включены"):t("Скидки выключены")}</p>
                <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">{saleMode?t("Клиенты видят скидочные цены"):t("Клиенты видят обычные цены")}</p>
              </div>
            </div>
            <button onClick={handleToggleSaleMode} disabled={!enabled || savingSaleMode} className={`px-6 py-3 rounded-xl text-sm font-bold transition-colors disabled:opacity-50 flex-shrink-0 ${saleMode ? 'bg-[#9B3B3B] dark:bg-red-900 text-white hover:bg-[#7a2f2f] dark:hover:bg-red-800' : 'bg-[#1B2A4A] dark:bg-gold text-white dark:text-[#1B2A4A] hover:bg-[#142038] dark:hover:bg-[#d6b57e]'}`}>
              {savingSaleMode?t("Сохранение..."):(saleMode?t("Выключить"):t("Включить"))}
            </button>
          </div>
        </div>)}

        {/* ========== ДОСТАВКА ========== */}
        {section==='delivery'&&(<div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border overflow-hidden flex flex-col">
          <div className="flex items-center gap-3 p-5 border-b border-[#E8E2D5] dark:border-dark-border">
            <div className="w-11 h-11 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
              <Truck size={20} className="text-[#1B2A4A] dark:text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-[#1B2A4A] dark:text-white">{t("Доставка")}</h2>
              <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">{t("Стоимость и условия доставки")}</p>
            </div>
            <InfoToggle open={showDeliveryInfo} onClick={() => setShowDeliveryInfo(v => !v)} title={t("О доставке")} />
          </div>
          {showDeliveryInfo && (
            <div className="px-5 pt-5">
              <div className="flex items-start gap-3 p-4 bg-[#1B2A4A]/5 dark:bg-gold/10 border border-[#1B2A4A]/10 dark:border-gold/20 rounded-xl">
                <div className="w-9 h-9 rounded-full bg-[#1B2A4A]/10 dark:bg-gold/20 flex items-center justify-center flex-shrink-0">
                  <Info size={16} className="text-[#1B2A4A] dark:text-gold" />
                </div>
                <div className="text-xs text-[#1B2A4A] dark:text-white leading-relaxed">
                  <p>{t("Эта сумма добавляется к итогу заказа при выборе «Доставка».")}</p>
                  <p className="mt-1">{t("Если сумма заказа превысит указанный порог, доставка станет")}{' '}<b>{t("бесплатной")}</b>.</p>
                </div>
              </div>
            </div>
          )}
          <div className="p-5 space-y-4 mt-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <label className="text-sm font-bold text-[#1B2A4A] dark:text-white block">{t("Цена доставки (USD)")}</label>
                <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">{deliveryPrice > 0?t("Сейчас: {0} USD",[deliveryPrice.toLocaleString(getAdminLocale(), { maximumFractionDigits: 2 })]):t("Сейчас: доставка бесплатная")}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <input aria-label={t("Цена доставки (USD)")} type="number" value={deliveryPrice} onChange={(e) => setDeliveryPrice(Math.max(0, Number(e.target.value) || 0))} className="w-40 px-4 py-3 border border-[#E8E2D5] dark:border-dark-border rounded-xl focus:outline-none focus:border-[#1B2A4A] dark:focus:border-gold text-base font-bold bg-white dark:bg-dark-accent text-[#1B2A4A] dark:text-white text-right" step="0.01" min="0" />
                <span className="px-4 py-3 bg-[#E8E2D5] dark:bg-dark-border text-[#1B2A4A] dark:text-white rounded-xl text-sm font-bold">USD</span>
              </div>
            </div>

            {/* ✅ НОВОЕ: Порог бесплатной доставки */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#E8E2D5] dark:border-dark-border">
              <div className="min-w-0">
                <label className="text-sm font-bold text-[#1B2A4A] dark:text-white block">{t("Порог бесплатной доставки (USD)")}</label>
                <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">
                  {freeDeliveryThreshold > 0?t("При заказе от {0} USD",[freeDeliveryThreshold.toLocaleString(getAdminLocale(), { maximumFractionDigits: 2 })]):t("Отключено (всегда платная)")}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <input aria-label={t("Порог бесплатной доставки (USD)")} type="number" value={freeDeliveryThreshold} onChange={(e) => setFreeDeliveryThreshold(Math.max(0, Number(e.target.value) || 0))} className="w-40 px-4 py-3 border border-[#E8E2D5] dark:border-dark-border rounded-xl focus:outline-none focus:border-[#1B2A4A] dark:focus:border-gold text-base font-bold bg-white dark:bg-dark-accent text-[#1B2A4A] dark:text-white text-right" step="0.01" min="0" placeholder="0" />
                <span className="px-4 py-3 bg-[#E8E2D5] dark:bg-dark-border text-[#1B2A4A] dark:text-white rounded-xl text-sm font-bold">USD</span>
              </div>
            </div>

            <button onClick={handleSaveDelivery} disabled={!enabled || savingDelivery} className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#1B2A4A] dark:bg-gold text-white dark:text-[#1B2A4A] rounded-xl font-bold hover:bg-[#142038] dark:hover:bg-[#d6b57e] transition-colors disabled:opacity-50">
              <Save size={18} />
              {savingDelivery?t("Сохранение..."):t("Сохранить настройки доставки")}
            </button>
          </div>
        </div>)}

        {/* ========== КУРС ВАЛЮТ ========== */}
        {section==='prices'&&(<div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border overflow-hidden">
          <div className="flex items-center gap-3 p-5 border-b border-[#E8E2D5] dark:border-dark-border">
            <div className="w-11 h-11 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
              <DollarSign size={20} className="text-[#C9A961]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-[#1B2A4A] dark:text-white">{t("Курс валют")}</h2>
              <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">{t("USD → UZS, используется для отображения цен в сумах")}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 p-5">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-[#F5F1E8]/60 dark:bg-dark-accent/40 border border-[#E8E2D5] dark:border-dark-border rounded-xl">
                <div className="min-w-0">
                  <label className="text-sm font-bold text-[#1B2A4A] dark:text-white block">{t("Курс USD к UZS")}</label>
                  <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">{t("Фиксируется в каждом заказе")}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <input type="number" value={exchangeRate} disabled={!!pendingRate} onChange={e => { setExchangeRate(Number(e.target.value)); setRateSource('manual'); setQuoteId(null); setDirty(true) }} className="w-36 px-4 py-3 border border-[#E8E2D5] dark:border-dark-border rounded-xl focus:outline-none focus:border-[#1B2A4A] dark:focus:border-gold text-base font-bold bg-white dark:bg-dark-accent text-[#1B2A4A] dark:text-white text-right" step="0.01" min="0" />
                  <span className="px-4 py-3 bg-[#E8E2D5] dark:bg-dark-border text-[#1B2A4A] dark:text-white rounded-xl text-sm font-bold">{t("сум")}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <button onClick={handleFetchFromAPI} disabled={saving || !!pendingRate} className="flex items-center justify-center gap-2 px-4 py-3 bg-white dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border text-[#1B2A4A] dark:text-white rounded-xl font-bold hover:bg-[#F5F1E8] dark:hover:bg-dark-border transition-colors disabled:opacity-50">
                  <RefreshCw size={18} className={saving ? 'animate-spin' : ''} />
                  {t("Получить курс")}</button>
                <button onClick={handleSave} disabled={!enabled || saving || !!pendingRate} className="flex items-center justify-center gap-2 px-4 py-3 bg-[#C9A961] dark:bg-gold text-white dark:text-[#1B2A4A] rounded-xl font-bold hover:bg-[#b8954f] dark:hover:bg-[#d6b57e] transition-colors disabled:opacity-50">
                  <Save size={18} />
                  {t("Сохранить курс")}</button>
              </div>
              {pendingRate && <FinancialConfirmation busy={saving} onConfirm={code => void applyRate(pendingRate, code)} onCancel={() => setPendingRate(null)}>
                <p>{pendingRate.operation === 'rate_restore'
                  ? t('Восстановить курс из версии {0}?', [(pendingRate.value as {version: number}).version])
                  : t('Подтвердите изменение валютного курса.') + ' ' + (pendingRate.value as {rate: number}).rate}</p>
              </FinancialConfirmation>}
              <FinancialHistory onRestoreRate={enabled && !pendingRate ? version => setPendingRate({
                operation: 'rate_restore', value: { version }, version: currentVersion, requestId: crypto.randomUUID(), reason: 'rate_restore',
              }) : undefined} />
            </div>
            <div className="bg-[#F5F1E8]/60 dark:bg-dark-accent/40 border border-[#E8E2D5] dark:border-dark-border rounded-xl p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-[#FBF9F4] dark:bg-dark-card border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
                  <ClipboardList size={18} />
                </div>
                <p className="text-sm font-bold text-[#1B2A4A] dark:text-white">{t("Последнее обновление")}</p>
              </div>
              {lastUpdated ? (
                <div className="space-y-2 text-xs text-[#8A8275] dark:text-gray-300">
                  <p className="flex justify-between gap-4"><span> {' '}{t("Дата:")}</span><span className="font-bold text-[#1B2A4A] dark:text-white text-right">{adminDateTime(lastUpdated)}</span></p>
                  <p className="flex justify-between gap-4"><span> {' '}{t("Кем:")}</span><span className="font-bold text-[#1B2A4A] dark:text-white">{updatedBy === 'admin'?t("Менеджером"):t("Автоматически")}</span></p>
                  <p className="flex justify-between gap-4"><span> {' '}{t("Версия:")}</span><span className="font-bold text-[#1B2A4A] dark:text-white">{currentVersion}</span></p>
                </div>
              ) : (
                <p className="text-xs text-[#8A8275] dark:text-gray-300">{t("Курс ещё не обновлялся вручную")}</p>
              )}
            </div>
          </div>
        </div>)}
        </>}
      </div>
    </div>
  )
}
