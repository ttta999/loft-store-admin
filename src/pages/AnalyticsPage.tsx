import PrivateFileRetry from '../components/PrivateFileRetry'
import { usePrivateFile } from '../lib/privateFile'
import AdminHeaderActions from '../components/AdminPageHeader'
import {adminTime,adminDateTime} from '../lib/adminDateTime'
import {createLocalDateKey,timestampDate} from '../lib/dateTime'
import {useAdminViewState} from '../lib/useAdminViewState'
import {useLocalTimeZone} from '../lib/useLocalTimeZone'
import {t,tx,useAdminLanguage} from '../lib/i18n'
import { ContentSkeleton } from '../components/PageSkeleton'
import { displayMoney } from '../lib/money'
import { useAdminRefresh } from '../lib/adminLive'
import { readAll } from '../lib/readAll'
import { isConfirmedRevenue, confirmedRevenue, WORK_STATUSES } from '../lib/revenue'
import { startTransition, useState, useEffect, useRef, useCallback } from 'react'
import { supabase, getAdminCacheScope } from '../lib/supabase'
import {
  analyticsCacheApi,
  type AnalyticsPeriod,
  type AnalyticsCacheEntry,
  type OrderStatsEntry,
  type DailyStatsEntry,
  type ProductStatsEntry,
  type CategoryStat,
  type BrandStat,
} from '../lib/cache'
import {

  TrendingUp,
  Package,
  DollarSign,
  Calendar,
  Users,
  Award,
  RefreshCw,
  XCircle,
  Clock,
  Truck,
  Store,
  CreditCard,
  Banknote,
  PieChart,
} from 'lucide-react'

// ✅ Статусы, дающие реальную выручку (исключаем отменённые и неоплаченные)

// ✅ Подписи категорий для графика
const CATEGORY_LABELS: Record<string, string> = {
  shoes: 'Обувь ',
  clothes: 'Одежда ',
  accessories: 'Аксессуары ',
  special: 'Спецзаказы ',
  other: 'Прочее ',
}

// ✅ KPI-карточка
function KpiCard({ icon, label, value, subtitle, accent = false }: {
  icon: React.ReactNode
  label: string
  value: string
  subtitle: string
  accent?: boolean
}) {
 useAdminLanguage()
 useLocalTimeZone()

  return (
    <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
      <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 border border-[#E8E2D5] dark:border-dark-border ${
        accent ? 'bg-[#C9A961]/10 dark:bg-gold/20' : 'bg-[#F5F1E8] dark:bg-dark-accent'
      }`}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-[#8A8275] dark:text-gray-300 truncate">{tx(label)}</p>
        <p className={`text-3xl font-bold truncate mt-0.5 ${
          accent ? 'text-[#C9A961]' : 'text-[#1B2A4A] dark:text-white'
        }`}>{value}</p>
        <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5 truncate">{tx(subtitle)}</p>
      </div>
    </div>
  )
}

// ✅ Мини-плитка разбивки заказов
function MiniStat({ icon, label, value, percent }: {
  icon: React.ReactNode
  label: string
  value: number
  percent: number
}) {
 useAdminLanguage()

  return (
    <div className="bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border rounded-xl p-3 flex items-center gap-3">
      <div className="w-9 h-9 rounded-full bg-[#FBF9F4] dark:bg-dark-card border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-[#8A8275] dark:text-gray-300 truncate">{tx(label)}</p>
        <p className="text-lg font-bold text-[#1B2A4A] dark:text-white leading-tight">
          {value}
          <span className="text-xs font-medium text-[#8A8275] dark:text-gray-300 ml-1">({percent}%)</span>
        </p>
      </div>
    </div>
  )
}

function ProductThumbnail({ image, name, orderId, item }: { image?: string | null; name: string; orderId?: string; item?: number }) {
 useAdminLanguage()

  const [failed, setFailed] = useState(false)
  const protectedImage = image?.startsWith('private:') || image?.includes('/storage/v1/object/public/china-requests/')
  const preview = usePrivateFile(protectedImage && orderId && typeof item === 'number' && Number.isInteger(item) ? { kind: 'order-photo', id: orderId, item } : null, image)
  const url = protectedImage ? preview.url : image
  if (preview.status === 'error') return <PrivateFileRetry onRetry={preview.retry} compact />
  return <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center">
    {url && !failed ? <img src={url} alt={name} loading="lazy" referrerPolicy="no-referrer" className="w-full h-full object-cover" onError={protectedImage ? preview.imageError : () => setFailed(true)} /> : <Package size={20} className="text-[#8A8275] dark:text-gray-400" />}
  </div>
}

const getDateFilter = (period: AnalyticsPeriod): string | null => {
  if (period === 'all') return null
  const now = new Date()
  if (period === 'week') now.setDate(now.getDate() - 7)
  else if (period === 'month') now.setMonth(now.getMonth() - 1)
  else if (period === 'year') now.setFullYear(now.getFullYear() - 1)
  return now.toISOString()
}

// ✅ ОДИН проход по заказам: считаем все метрики сразу
async function computeAnalytics(selectedPeriod: AnalyticsPeriod, timeZone: string) {
  const fetchStart = performance.now()
  const dateFilter = getDateFilter(selectedPeriod)
  // The scoped analytics cache owns deduplication. Signal-bearing reads bypass the
  // transport cache so the refresh timestamp represents a real server response.
  const signal = new AbortController().signal

  let ordersQuery = supabase
    .from('orders')
    .select('id, total_price_usd, status, created_at, items, delivery_method, payment_method, client_phone, payment_status, paid_at')
  if (dateFilter) {
    ordersQuery = ordersQuery.gte('created_at', dateFilter)
  }

  const [{ data: ordersRaw, error: ordersError }, { data: productsRaw, error: productsError }] = await Promise.all([
    readAll(ordersQuery.abortSignal(signal)),
    readAll(supabase.from('products').select('id, category, brand, images').abortSignal(signal)),
  ])

  performance.measure('loft:analytics:fetch', { start: fetchStart, end: performance.now() })
  if (ordersError || productsError) throw ordersError || productsError
  const computeStart = performance.now()
  const orders = ordersRaw || []
  const productMap: Record<string, { category: string; brand: string | null; images?: string[] }> = {}
  ;(productsRaw || []).forEach((p: any) => {
    productMap[p.id] = { category: p.category, brand: p.brand, images: p.images || null }
  })

  // -------- Основные метрики --------
  const valid = orders.filter(isConfirmedRevenue)
  const totalRevenue = confirmedRevenue(valid)
  const totalOrders = valid.length
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0
  const activeOrders = orders.filter((o: any) => WORK_STATUSES.includes(o.status)).length
  const cancelledOrders = orders.filter((o: any) => o.status === 'Отменён').length
  const pendingPaymentOrders = orders.filter((o: any) => o.status === 'Ожидает оплаты').length
  const uniqueCustomers = new Set(valid.map((o: any) => o.client_phone).filter(Boolean)).size
  const deliveryOrders = valid.filter((o: any) => o.delivery_method === 'delivery').length
  const pickupOrders = totalOrders - deliveryOrders
  const onlinePaymentOrders = valid.filter((o: any) => o.payment_method === 'online_card').length
  const receiptPaymentOrders = totalOrders - onlinePaymentOrders

  const orderStats: OrderStatsEntry = {
    totalRevenue, totalOrders, averageOrderValue, activeOrders,
    cancelledOrders, pendingPaymentOrders, uniqueCustomers,
    deliveryOrders, pickupOrders, onlinePaymentOrders, receiptPaymentOrders,
  }

  // -------- Продажи по дням (ISO-ключ — без коллизий между годами) --------
  const statsByDay: Record<string, DailyStatsEntry> = {}
  const localDateKey = createLocalDateKey(timeZone)
  valid.forEach((o: any) => {
    const dateObj = timestampDate(o.created_at)
    const dateKey = localDateKey(dateObj)
    if (!statsByDay[dateKey]) {
      const dateLabel = adminDateTime(dateObj, { day: '2-digit', month: '2-digit' })
      statsByDay[dateKey] = { dateKey, dateLabel, revenue: 0, orders: 0 }
    }
    statsByDay[dateKey].revenue += Number(o.total_price_usd) || 0
    statsByDay[dateKey].orders += 1
  })
  const dailyStats = Object.values(statsByDay)
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .slice(-7)

  // -------- Топ товаров + категории + бренды (один проход по items) --------
  const productMapStats: Record<string, ProductStatsEntry> = {}
  const categoryMapStats: Record<string, CategoryStat> = {}
  const brandMapStats: Record<string, BrandStat> = {}

  valid.forEach((o: any) => {
    const items = typeof o.items === 'string' ? JSON.parse(o.items) : (o.items || [])
    items.forEach((item: any, itemIndex: number) => {
      const qty = item.quantity || 1
      const rev = (item.priceUsd || 0) * qty
      const productId = item.productId || item.id
      const isSpecial = String(productId).startsWith('special')

      // Топ товаров
      if (!productMapStats[productId]) {
        productMapStats[productId] = {
          product_id: productId,
          product_name: item.name,
          product_image: productMap[productId]?.images?.[0] || item.image || null,
          image_order_id: o.id,
          image_item_index: itemIndex,
          total_sold: 0,
          revenue: 0,
        }
      }
      productMapStats[productId].total_sold += qty
      productMapStats[productId].revenue += rev

      // Категории
      const catKey = isSpecial ? 'special' : (productMap[productId]?.category || 'other')
      if (!categoryMapStats[catKey]) {
        categoryMapStats[catKey] = { key: catKey, label: CATEGORY_LABELS[catKey] || catKey, revenue: 0, sold: 0 }
      }
      categoryMapStats[catKey].revenue += rev
      categoryMapStats[catKey].sold += qty

      // Бренды (спецзаказы и без бренда не учитываем)
      const brandName = isSpecial ? null : productMap[productId]?.brand
      if (brandName) {
        if (!brandMapStats[brandName]) {
          brandMapStats[brandName] = { name: brandName, revenue: 0, sold: 0 }
        }
        brandMapStats[brandName].revenue += rev
        brandMapStats[brandName].sold += qty
      }
    })
  })

  const topProducts = Object.values(productMapStats)
    .sort((a, b) => b.total_sold - a.total_sold)
    .slice(0, 5)
  const categoryStats = Object.values(categoryMapStats).sort((a, b) => b.revenue - a.revenue)
  const brandStats = Object.values(brandMapStats).sort((a, b) => b.revenue - a.revenue).slice(0, 5)

  performance.measure('loft:analytics:compute', { start: computeStart, end: performance.now() })
  return { orderStats, dailyStats, topProducts, categoryStats, brandStats, timestamp: Date.now() }
}


export default function AnalyticsPage() {
 useAdminLanguage()
 const timeZone=useLocalTimeZone()

  const loadRequest = useRef(0)
  const scope = getAdminCacheScope()
  const [period, setPeriod] = useAdminViewState<AnalyticsPeriod>('analytics:period', 'month')
  const selection = `${period}:${timeZone}`
  const lastSelection = useRef(selection)
  const cached = analyticsCacheApi.get(period, scope, timeZone)
  const [result, setResult] = useState<{ selection: string; entry: AnalyticsCacheEntry } | null>(
    () => cached ? { selection, entry: cached } : null,
  )
  const [errorSelection, setErrorSelection] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const currentEntry = cached ?? (result?.selection === selection ? result.entry : null)
  const displayed = currentEntry || result?.entry
  const pending = !currentEntry && errorSelection !== selection
  const loadError = errorSelection === selection
  const { orderStats, dailyStats = [], topProducts = [], categoryStats = [], brandStats = [] } = displayed ?? {}
  const lastUpdated = currentEntry?.timestamp ?? 0

  const loadAnalytics = useCallback(async (revalidateCached = true) => {
    const request = ++loadRequest.current
    const current = () => request === loadRequest.current && scope === getAdminCacheScope()
    const hit = analyticsCacheApi.get(period, scope, timeZone)
    if (hit && !revalidateCached) return

    try {
      const entry = await analyticsCacheApi.refresh(period, scope, () => computeAnalytics(period, timeZone), timeZone)
      if (!entry && current() && !hit) setErrorSelection(selection)
      if (entry && current()) startTransition(() => {
        setResult(previous => current() ? { selection, entry } : previous)
        setErrorSelection(previous => current() ? null : previous)
      })
    } catch (error) {
      if (current()) setErrorSelection(selection)
      console.error('Ошибка загрузки аналитики:', error)
    } finally {
      if (current()) setRefreshing(false)
    }
  }, [period, scope, selection, timeZone])

  useEffect(() => {
    const sameSelection = lastSelection.current === selection
    lastSelection.current = selection
    void loadAnalytics(sameSelection)
    return () => { loadRequest.current++ }
  }, [period, selection, loadAnalytics])

  useAdminRefresh(['orders','refunds','products','brands','categories','subcategories'], () => loadAnalytics())


  const handleRefresh = () => {
    setRefreshing(true)
    setErrorSelection(null)
    analyticsCacheApi.invalidate(period)
    void loadAnalytics()
  }

  const choosePeriod = (nextPeriod: AnalyticsPeriod) => {
    if (nextPeriod === period) return
    loadRequest.current++
    const hit = analyticsCacheApi.get(nextPeriod, scope, timeZone)
    setResult(previous => hit ? { selection: nextPeriod + ':' + timeZone, entry: hit } : previous)
    setErrorSelection(null)
    setRefreshing(false)
    setPeriod(nextPeriod)
  }

  const maxRevenue = Math.max(...dailyStats.map(d => d.revenue), 1)
  const maxCategoryRevenue = Math.max(...categoryStats.map(c => c.revenue), 1)
  const pct = (value: number) => (orderStats && orderStats.totalOrders > 0 ? Math.round((value / orderStats.totalOrders) * 100) : 0)

  return (
    <div className="min-h-screen bg-[#F5F1E8] dark:bg-dark-bg">
      {/* ✅ Sticky-шапка */}
      <AdminHeaderActions actions={<button onClick={handleRefresh} disabled={refreshing} aria-label={t("Обновить список")} className="p-3 rounded-xl border border-[#E8E2D5] dark:border-dark-border"><RefreshCw size={16} className={refreshing?"animate-spin":""}/><span className="sr-only">{t("Обновить")}</span></button>}/>
  <div className="max-w-7xl mx-auto px-4 pt-3 sm:px-6">

          {/* Переключатель периода + время обновления */}
          <div className="mt-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex gap-2 flex-wrap">
              {[
                { key: 'week' as const, label: 'Неделя' },
                { key: 'month' as const, label: 'Месяц' },
                { key: 'year' as const, label: 'Год' },
                { key: 'all' as const, label: 'Всё время' },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  aria-pressed={period === key}
                  onClick={() => choosePeriod(key)}
                  className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                    period === key
                      ? 'bg-[#1B2A4A] dark:bg-gold text-white dark:text-[#1B2A4A]'
                      : 'bg-[#FBF9F4] dark:bg-dark-card border border-[#E8E2D5] dark:border-dark-border text-[#1B2A4A] dark:text-white hover:bg-[#F5F1E8] dark:hover:bg-dark-accent'
                  }`}
                >
                  {tx(label)}
                </button>
              ))}
            </div>
            <p role="status" className="min-h-4 text-xs text-[#8A8275] dark:text-gray-300">
              {pending ? t('Данные обновляются…') : lastUpdated > 0 ? `${t('Обновлено:')} ${adminTime(lastUpdated)}` : null}
            </p>
          </div>
        </div>
  <div data-loft-content className="max-w-7xl mx-auto p-6 space-y-4">
        {loadError && <p role="alert" className="text-sm text-[#9B3B3B] dark:text-red-300">
          {t('Ошибка загрузки данных панели')}
        </p>}
        {!displayed && pending && <ContentSkeleton kind="analytics"/>}
        {displayed && <div data-analytics-results aria-busy={pending} inert={!currentEntry}
          className={`space-y-4 tabular-nums motion-safe:transition-opacity motion-safe:duration-150 ${currentEntry ? '' : 'opacity-25'}`}>
        {/* ✅ KPI */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            icon={<DollarSign size={20} className="text-[#C9A961]" />}
            label={t("Выручка")}
            value={displayMoney(orderStats?.totalRevenue || 0, 'USD')}
            subtitle={t("Подтверждённая, за период")}
            accent
          />
          <KpiCard
            icon={<Package size={20} className="text-[#1B2A4A] dark:text-white" />}
            label={t("Заказы")}
            value={String(orderStats?.totalOrders || 0)}
            subtitle={t("{0} клиентов",[orderStats?.uniqueCustomers || 0])}
          />
          <KpiCard
            icon={<TrendingUp size={20} className="text-[#C9A961]" />}
            label={t("Средний чек")}
            value={`$${Math.round(orderStats?.averageOrderValue || 0)}`}
            subtitle={t("На успешный заказ")}
            accent
          />
          <KpiCard
            icon={<Users size={20} className="text-[#C9A961]" />}
            label={t("В работе")}
            value={String(orderStats?.activeOrders || 0)}
            subtitle={t("Текущие заказы")}
            accent
          />
        </div>

        {/* ✅ Отменённые / ожидают оплаты */}
        {orderStats && (orderStats.cancelledOrders > 0 || orderStats.pendingPaymentOrders > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {orderStats.cancelledOrders > 0 && (
              <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-red-200 dark:border-red-500/30 p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-500/20 border border-red-200 dark:border-red-500/30 flex items-center justify-center flex-shrink-0">
                  <XCircle size={18} className="text-red-700 dark:text-red-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[#8A8275] dark:text-gray-300">{t("Отменённых заказов")}</p>
                  <p className="text-xl font-bold text-red-700 dark:text-red-300">{orderStats.cancelledOrders}</p>
                </div>
                <p className="text-xs text-[#8A8275] dark:text-gray-400 max-w-[140px]">{t("Не учитываются в выручке")}</p>
              </div>
            )}
            {orderStats.pendingPaymentOrders > 0 && (
              <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-orange-200 dark:border-orange-500/30 p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-orange-100 dark:bg-orange-500/20 border border-orange-200 dark:border-orange-500/30 flex items-center justify-center flex-shrink-0">
                  <Clock size={18} className="text-orange-700 dark:text-orange-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[#8A8275] dark:text-gray-300">{t("На обработке")}</p>
                  <p className="text-xl font-bold text-orange-700 dark:text-orange-300">{orderStats.pendingPaymentOrders}</p>
                </div>
                <p className="text-xs text-[#8A8275] dark:text-gray-400 max-w-[140px]">{t("Деньги ещё не получены")}</p>
              </div>
            )}
          </div>
        )}

        {/* ✅ Разбивка заказов: доставка/самовывоз/оплата */}
        <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border overflow-hidden">
          <div className="flex items-center gap-3 p-4 border-b border-[#E8E2D5] dark:border-dark-border">
            <div className="w-10 h-10 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
              <Truck size={18} className="text-[#1B2A4A] dark:text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#1B2A4A] dark:text-white">{t("Разбивка заказов")}</h2>
              <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">{t("Получение и способы оплаты за период")}</p>
            </div>
          </div>
          <div className="p-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <MiniStat icon={<Truck size={16} className="text-[#1B2A4A] dark:text-white" />} label={t("Доставка")} value={orderStats?.deliveryOrders || 0} percent={pct(orderStats?.deliveryOrders || 0)} />
            <MiniStat icon={<Store size={16} className="text-[#1B2A4A] dark:text-white" />} label={t("Самовывоз")} value={orderStats?.pickupOrders || 0} percent={pct(orderStats?.pickupOrders || 0)} />
            <MiniStat icon={<CreditCard size={16} className="text-[#1B2A4A] dark:text-white" />} label={t("Переводом")} value={orderStats?.onlinePaymentOrders || 0} percent={pct(orderStats?.onlinePaymentOrders || 0)} />
            <MiniStat icon={<Banknote size={16} className="text-[#1B2A4A] dark:text-white" />} label={t("При получении")} value={orderStats?.receiptPaymentOrders || 0} percent={pct(orderStats?.receiptPaymentOrders || 0)} />
          </div>
        </div>

        {/* ✅ Категории + бренды */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Продажи по категориям */}
          <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border overflow-hidden">
            <div className="flex items-center gap-3 p-4 border-b border-[#E8E2D5] dark:border-dark-border">
              <div className="w-10 h-10 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
                <PieChart size={18} className="text-[#C9A961]" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#1B2A4A] dark:text-white">{t("Продажи по категориям")}</h2>
                <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">{t("Выручка и штуки за период")}</p>
              </div>
            </div>
            <div className="p-4 space-y-3">
              {categoryStats.length === 0 ? (
                <p className="text-center text-[#8A8275] dark:text-gray-300 py-6 text-sm">{t("Нет данных за период")}</p>
              ) : (
                categoryStats.map(cat => (
                  <div key={cat.key} className="flex items-center gap-3">
                    <span className="w-32 text-xs font-bold text-[#1B2A4A] dark:text-white truncate flex-shrink-0">
                      {tx(cat.label)}
                    </span>
                    <div className="flex-1">
                      <div
                        className="h-6 origin-left rounded-lg motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out bg-gradient-to-r from-[#1B2A4A] to-[#C9A961] dark:from-gold dark:to-gold/80"
                        style={{ scale: `${Math.min(cat.revenue / maxCategoryRevenue, 1)} 1` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-[#1B2A4A] dark:text-white whitespace-nowrap w-20 text-right">
                      {displayMoney(cat.revenue, 'USD')}
                    </span>
                    <span className="text-[10px] text-[#8A8275] dark:text-gray-300 whitespace-nowrap w-14 text-right">
                      {cat.sold} {' '}{t("шт.")}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Топ брендов */}
          <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border overflow-hidden">
            <div className="flex items-center gap-3 p-4 border-b border-[#E8E2D5] dark:border-dark-border">
              <div className="w-10 h-10 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
                <Award size={18} className="text-[#C9A961]" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#1B2A4A] dark:text-white">{t("Топ брендов")}</h2>
                <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">{t("По выручке за период")}</p>
              </div>
            </div>
            <div className="divide-y divide-[#E8E2D5] dark:divide-dark-border">
              {brandStats.length === 0 ? (
                <p className="text-center text-[#8A8275] dark:text-gray-300 py-6 text-sm">{t("Нет данных за период")}</p>
              ) : (
                brandStats.map((b, index) => (
                  <div key={b.name} className="flex items-center justify-between gap-3 p-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 border border-[#E8E2D5] dark:border-dark-border ${
                        index === 0 ? 'bg-[#C9A961] text-white dark:bg-gold dark:text-[#1B2A4A]' : 'bg-[#F5F1E8] dark:bg-dark-accent text-[#1B2A4A] dark:text-white'
                      }`}>
                        {index + 1}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#1B2A4A] dark:text-white truncate">{b.name}</p>
                        <p className="text-[10px] text-[#8A8275] dark:text-gray-300">{b.sold} {' '}{t("шт. продано")}</p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-[#C9A961] whitespace-nowrap">
                      {displayMoney(b.revenue, 'USD')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* ✅ График по дням */}
        <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border overflow-hidden">
          <div className="flex items-center gap-3 p-4 border-b border-[#E8E2D5] dark:border-dark-border">
            <div className="w-10 h-10 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
              <Calendar size={18} className="text-[#1B2A4A] dark:text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-bold text-[#1B2A4A] dark:text-white">{t("Продажи по дням")}</h2>
              <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">
                {t("Последние")}{' '}{dailyStats.length} {' '}{t("дней с продажами (только успешные заказы)")}</p>
            </div>
          </div>
          <div className="p-4 space-y-3">
            {dailyStats.length === 0 ? (
              <p className="text-center text-[#8A8275] dark:text-gray-300 py-6 text-sm">{t("Нет данных за выбранный период")}</p>
            ) : (
              dailyStats.map(day => (
                <div key={day.dateKey} className="flex items-center gap-4">
                  <div className="w-16 text-sm font-bold text-[#1B2A4A] dark:text-white flex-shrink-0">{adminDateTime(new Date(day.dateKey+'T12:00:00'),{day:'2-digit',month:'2-digit'})}</div>
                  <div className="flex-1">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="h-7 min-w-0 flex-1 origin-left motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out rounded-lg bg-gradient-to-r from-[#1B2A4A] to-[#C9A961] dark:from-gold dark:to-gold/80"
                        style={{ scale: `${Math.min(day.revenue / maxRevenue, 1)} 1` }}
                      />
                      <span className="text-sm font-bold text-[#1B2A4A] dark:text-white whitespace-nowrap">
                        {displayMoney(day.revenue, 'USD')}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs text-[#8A8275] dark:text-gray-300 whitespace-nowrap w-20 text-right">
                    {day.orders} {day.orders === 1?t("заказ"):day.orders < 5?t("заказа"):t("заказов")}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ✅ Топ товаров */}
        <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border overflow-hidden">
          <div className="flex items-center gap-3 p-4 border-b border-[#E8E2D5] dark:border-dark-border">
            <div className="w-10 h-10 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
              <Award size={18} className="text-[#C9A961]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#1B2A4A] dark:text-white">{t("Топ-5 товаров")}</h2>
              <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">{t("Самые продаваемые за период (без отменённых)")}</p>
            </div>
          </div>
          <div className="divide-y divide-[#E8E2D5] dark:divide-dark-border">
            {topProducts.length === 0 ? (
              <p className="text-center text-[#8A8275] dark:text-gray-300 py-6 text-sm">{t("Нет данных о продажах")}</p>
            ) : (
              topProducts.map((product, index) => (
                <div key={product.product_id} className="flex items-center justify-between p-3.5 hover:bg-[#F5F1E8] dark:hover:bg-dark-accent transition-colors">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 border border-[#E8E2D5] dark:border-dark-border ${
                      index === 0 ? 'bg-[#C9A961] text-white dark:bg-gold dark:text-[#1B2A4A]' :
                      index === 1 ? 'bg-[#E8E2D5] dark:bg-dark-accent text-[#1B2A4A] dark:text-white' :
                      index === 2 ? 'bg-[#C9A961]/60 text-white dark:bg-gold/60 dark:text-[#1B2A4A]' :
                      'bg-[#F5F1E8] dark:bg-dark-accent text-[#1B2A4A] dark:text-white'
                    }`}>
                      {index + 1}
                    </div>
                    <ProductThumbnail key={product.product_image || product.product_id} image={product.product_image} name={product.product_name} orderId={product.image_order_id} item={product.image_item_index} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#1B2A4A] dark:text-white truncate">{product.product_name}</p>
                      <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5">{t("Продано:")}{' '}{product.total_sold} {' '}{t("шт.")}</p>
                    </div>
                  </div>
                  <p className="text-sm font-bold text-[#C9A961] whitespace-nowrap ml-3">
                    {displayMoney(product.revenue, 'USD')}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
        </div>}
      </div>
    </div>
  )
}
