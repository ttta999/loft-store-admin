import { useOrderFocus } from '../lib/useOrderFocus'
import {useAdminViewState} from '../lib/useAdminViewState'
import AdminHeaderActions from '../components/AdminPageHeader'
import {adminDateTime} from '../lib/adminDateTime'
import {useLocalTimeZone} from '../lib/useLocalTimeZone'
import {t,tx,uiError,useAdminLanguage} from '../lib/i18n'
import ProtectedFile from '../components/ProtectedFile'
import { ContentSkeleton } from '../components/PageSkeleton'
import OrderHistory from '../components/OrderHistory'
import { useAdminRefresh } from '../lib/adminLive'
import SpecialOrderPhoto from '../components/SpecialOrderPhoto'
import {orderStatus, nextOrdinaryStatuses, canManagerCancel, formatOrderMoney, formatMoney} from '../lib/orderState'
import CancelOrderModal from '../components/CancelOrderModal'
import { specialOrderIds, specialStatusTone, usesSpecialFulfillment, nextSpecialStatuses, SPECIAL_PICKUP, SPECIAL_DELIVERY } from '../lib/specialOrders'
import { useState, useEffect } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { getOrders, sendClientNotification, supabase } from '../lib/supabase'
import { ordersCacheApi } from '../lib/cache'
import { toast } from 'sonner'
import {

  RefreshCw,
  Truck,
  Store,
  MessageCircle,
  CheckCircle,
  XCircle,
  Eye,
  Package,
  User,
  MapPin,
  CreditCard,
  Link2,
  X,
  Send,
  Clock,
  Camera,
  Search,
  ChevronDown,
} from 'lucide-react'
import { confirmPayment } from '../lib/payments'

function orderItems(order: any): any[] {
  if (Array.isArray(order.items)) return order.items
  try { const items = JSON.parse(order.items || '[]'); return Array.isArray(items) ? items : [] } catch { return [] }
}
function specialRequestNumber(order: any) {
  return specialOrderIds(order).join(", №")
}
function orderComposition(order: any) {
  return orderItems(order).map(item => `${item.name || 'Товар'}${item.size ? ', ' + item.size : ''}${item.colorName ? ', ' + item.colorName : ''} × ${item.quantity || 1}`).join('\n')
}

interface StatusItem {
  old: string
  new: string
}

const DELIVERY_STATUSES: StatusItem[] = [
  { old: 'Активный', new: 'Принят ' },
  { old: 'В обработке', new: 'Собирается ' },
  { old: 'Выдан', new: 'Передан курьеру ' },
  { old: 'Доставлен', new: 'Доставлен ' },
  { old: 'Отменён', new: 'Отменен ' },
]

const PICKUP_STATUSES: StatusItem[] = [
  { old: 'Активный', new: 'Принят ' },
  { old: 'В обработке', new: 'Собирается ' },
  { old: 'Готов', new: 'Готов к выдаче ' },
  { old: 'Выдан', new: 'Получен ' },
  { old: 'Отменён', new: 'Отменен ' },
]

// ✅ Валюта заказа: берём из поля order_currency (USD/UZS), для старых заказов фолбэк UZS
const getOrderCurrency = (order: any): 'USD' | 'UZS' | '—' => {
  if (order?.order_currency === 'USD') return 'USD'
  if (order?.order_currency === 'UZS') return 'UZS'
  return '—'
}

// ✅ Форматирование цены заказа — в ВАЛЮТЕ ЗАКАЗА
const formatOrderPrice = (order: any) => formatOrderMoney(order)

// ✅ Форматирование цены товара в заказе — в ВАЛЮТЕ ЗАКАЗА
const formatItemPrice = (item: any, order: any) => {
  const cur = getOrderCurrency(order)
  if (cur === 'USD') {
    return formatMoney(item.priceUsd, 'USD')
  }
  const uzs = item.priceUzs != null
    ? Number(item.priceUzs)
    : (item.priceUsd != null && order.exchange_rate_at_order > 0 ? Math.round(item.priceUsd * order.exchange_rate_at_order) : null)
  return formatMoney(uzs, order.order_currency)
}

// ✅ Цвет статус-пиллы (единый с основным приложением)
const getStatusColor = (status: string): string => {
  status = specialStatusTone(status)
  return {
    'Активный': 'bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30',
    'В обработке': 'bg-yellow-100 dark:bg-yellow-500/20 text-yellow-800 dark:text-yellow-300 border border-yellow-200 dark:border-yellow-500/30',
    'Готов': 'bg-green-100 dark:bg-green-500/20 text-green-800 dark:text-green-300 border border-green-200 dark:border-green-500/30',
    'Выдан': 'bg-gray-100 dark:bg-gray-500/20 text-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-500/30',
    'Доставлен': 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30',
    'Отменён': 'bg-red-100 dark:bg-red-500/20 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-500/30',
    'Ожидает оплаты': 'bg-orange-100 dark:bg-orange-500/20 text-orange-800 dark:text-orange-300 border border-orange-200 dark:border-orange-500/30',
  }[status] || 'bg-gray-100 dark:bg-gray-500/20 text-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-500/30'
}

// ✅ Компактная мини-строка информации внутри раскрытой карточки
function InfoMini({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
 useAdminLanguage()
 useLocalTimeZone()

  return (
    <div className="flex items-center gap-2.5 p-2.5 bg-[#FBF9F4] dark:bg-dark-card rounded-xl border border-[#E8E2D5] dark:border-dark-border">
      <div className="w-8 h-8 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] text-[#8A8275] dark:text-gray-300 uppercase tracking-wider font-bold">{tx(label)}</p>
        <div className="text-xs font-medium text-[#1B2A4A] dark:text-white truncate">{children}</div>
      </div>
    </div>
  )
}

export default function OrdersPage() {
 useAdminLanguage()
 useLocalTimeZone()

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { key: locationKey } = useLocation()
  const requestedOrder = searchParams.get('order')
  const targetId = requestedOrder && /^\d+$/.test(requestedOrder) ? requestedOrder : null
  const [changedExpansion, setChangedExpansion] = useState<string | null>(null)
  const [orders, setOrders] = useState<any[]>(() => ordersCacheApi.get(undefined,60_000) || [])
  const [loading, setLoading] = useState(() => !ordersCacheApi.get(undefined,60_000))
  const [refreshing, setRefreshing] = useState(false)
  const [filter, setFilter] = useAdminViewState<'all' | 'delivery' | 'pickup'>('orders:delivery','all')
  const [cancelOrder,setCancelOrder]=useState<any>(null)
  const [statusFilter, setStatusFilter] = useAdminViewState<string>('orders:status','all')
  const [searchQuery, setSearchQuery] = useAdminViewState('orders:search','')
  const [expandedId, setExpandedId] = useAdminViewState<string | null>('orders:expanded',null)
  const [showCustomMessage, setShowCustomMessage] = useState<string | null>(null)
  const [customMessageText, setCustomMessageText] = useState('')

  // ✅ МОДАЛКА ССЫЛКИ НА КУРЬЕРА
  const [courierModalOrder, setCourierModalOrder] = useState<any>(null)
  const [courierLink, setCourierLink] = useState('')

  useEffect(() => {
    loadOrders(false)
  }, [])

  useAdminRefresh(['orders', 'refunds'], () => loadOrders(false, true))

  const loadOrders = async (forceRefresh = false, background = false) => {
    // ✅ Проверяем кеш
    if (!forceRefresh) {
      const cached = ordersCacheApi.get()
      if (cached) {
        const sorted = [...(cached as any[])].sort((a: any, b: any) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
        setOrders(sorted)
        setLoading(false)
        return
      }
    }

    if (forceRefresh) {
      setRefreshing(true)
    } else {
      if (!background && !ordersCacheApi.get(undefined,60_000)) setLoading(true)
    }

    try {
      const data = await getOrders()
      const sorted = data.sort((a: any, b: any) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      setOrders(sorted)
      // ✅ Сохраняем в кеш
      ordersCacheApi.set(sorted)
    } catch (error) {
      console.error('Ошибка загрузки заказов:', error)
      toast.error(uiError('Ошибка загрузки заказов'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const handleRefresh = () => {
    ordersCacheApi.invalidate()
    loadOrders(true)
  }

  // ✅ Применение смены статуса (+ опционально ссылка курьера)
  const applyStatusChange = async (order: any, newStatus: string, _clientChatId: string, courierLinkValue: string | null) => {
    try {
      const {error}=await supabase.rpc('store_admin_order_status',{p_id:order.id,p_status:newStatus,p_courier:courierLinkValue})
      if(error)throw error
      toast.success(tx(t("Статус сохранён. Уведомление поставлено в очередь.")))
      ordersCacheApi.invalidate(); await loadOrders(true)
    } catch(error:any) { toast.error(uiError(error.message || 'Не удалось изменить статус')) }
  }

  const handleStatusChange = async (_orderId: string, newStatus: string, clientChatId: string, deliveryMethod: string, order: any) => {
    if (newStatus === 'Отменён') { setCancelOrder(order); return }
    if (newStatus === 'Выдан' && order.delivery_method === 'pickup' && order.payment_method === 'upon_receipt') {
      if (!confirm(tx(t("Подтвердите, что заказ выдан клиенту и оплата получена")))) return
    }

    if ((newStatus === 'Выдан' || newStatus === 'Передан курьеру') && deliveryMethod === 'delivery') {
      setCourierModalOrder(order)
      setCourierLink('')
      return
    }
    await applyStatusChange(order, newStatus, clientChatId, null)
  }

  const handleCourierSubmit = async () => {
    const link = courierLink.trim()
    if (link && !/^https?:\/\//i.test(link)) {
      toast.error(uiError('Ссылка должна начинаться с http:// или https://'))
      return
    }
    const order = courierModalOrder
    if (!order) return
    const clientChatId = order.user_chat_id || order.user_id
    setCourierModalOrder(null)
    await applyStatusChange(order, usesSpecialFulfillment(order) ? 'Передан курьеру' : 'Выдан', clientChatId, link || null)
  }

  const handleConfirmPayment = async (order: any) => {
    const confirmed = confirm(tx(t(" Подтвердить оплату заказа №{0}?\n\nКлиент: {1}\nТелефон: {2}{3}\n\nТовары:\n{4}\n\nСумма: {5} ({6})",[order.id,order.client_name,order.client_phone || '—',specialRequestNumber(order) ? '\nСпецзаказ №' + specialRequestNumber(order) : '',orderComposition(order),formatOrderPrice(order),getOrderCurrency(order)])))
    if (!confirmed) return
    const success = await confirmPayment(order.id)
    if (success) {
      toast.success(tx(t("Оплата подтверждена! Заказ активирован.")))
      ordersCacheApi.invalidate()
      await loadOrders(true)
    } else {
      toast.error(uiError('Ошибка подтверждения'))
    }
  }

  const handleSendCustomMessage = async (orderId: string, clientChatId: string) => {
    if (!customMessageText.trim()) {
      toast.error(uiError('Введите сообщение'))
      return
    }
    if (!clientChatId) {
      toast.error(uiError('Chat ID клиента не найден'))
      return
    }
    try {
      const message = `📩 <b>Сообщение по заказу №${orderId}:</b>\n\n${customMessageText}`
      const sent = !!(await sendClientNotification(clientChatId, message))
      if (sent) {
        toast.success(tx(t("Сообщение отправлено клиенту ")))
        setShowCustomMessage(null)
        setCustomMessageText('')
      } else {
        toast.error(uiError('Не удалось отправить сообщение'))
      }
    } catch (error) {
      console.error('Ошибка:', error)
      toast.error(uiError('Произошла ошибка при отправке'))
    }
  }

  const getAvailableStatuses = (deliveryMethod: string): StatusItem[] => {
    return deliveryMethod === 'pickup' ? PICKUP_STATUSES : DELIVERY_STATUSES
  }

  // ✅ ПОИСК: по номеру заказа, имени или телефону клиента
  const q = searchQuery.trim().toLowerCase()
  const searchFiltered = q
    ? orders.filter(o =>
        String(o.id).includes(q) ||
        (o.client_name || '').toLowerCase().includes(q) ||
        (o.client_phone || '').replace(/\D/g, '').includes(q.replace(/\D/g, '') || q)
      )
    : orders

  const target = targetId ? orders.find(order => String(order.id) === targetId) : undefined
  const filtered = searchFiltered.filter(order => {
    const task=searchParams.get('task')
    if(task==='payment'&&!(order.payment_method==='online_card'&&order.receipt_submitted_at&&order.payment_status==='pending'&&order.status!=='Отменён'))return false
    if(task==='supplier'&&!(order.special_fulfillment&&order.status==='Принят'&&order.payment_status==='paid'&&order.paid_at))return false
    if(task==='prepare'&&order.payment_method==='online_card'&&!(order.payment_status==='paid'&&order.paid_at))return false
    if(task==='prepare'&&!((!order.special_fulfillment&&['Активный','В обработке'].includes(order.status))||(order.special_fulfillment&&order.status==='Собирается')))return false
    if (filter === 'delivery' && order.delivery_method !== 'delivery') return false
    if (filter === 'pickup' && order.delivery_method !== 'pickup') return false
    if (statusFilter !== 'all' && (['Отменён клиентом','Отменён магазином'].includes(statusFilter) ? orderStatus(order)!==statusFilter : order.status!==statusFilter)) return false
    return true
  })

  // Keep the manager's filters. Only the explicitly linked, already authorized
  // row may appear outside their selection, in its original sort position.
  const visibleOrders = new Set(filtered)
  if (target) visibleOrders.add(target)
  const filteredOrders = target && !filtered.includes(target)
    ? orders.filter(order => visibleOrders.has(order)) : filtered
  useOrderFocus(!loading && target ? targetId : null, locationKey)

  const deliveryOrders = searchFiltered.filter(o => o.delivery_method === 'delivery')
  const pickupOrders = searchFiltered.filter(o => o.delivery_method === 'pickup')
  const pendingPaymentOrders = filteredOrders.filter(o => o.status === 'Ожидает оплаты')
  const mainOrders = filteredOrders.filter(o => o.status !== 'Ожидает оплаты')

  // ✅ Опции статусов для селекта (объединение для «Все»)
  const statusOptions: StatusItem[] = filter === 'all'
    ? Array.from(new Map([{old:'Ожидает оплаты',new:'На обработке'},{old:'Отменён клиентом',new:'Отменён клиентом'},{old:'Отменён магазином',new:'Отменён магазином'}, ...DELIVERY_STATUSES, ...PICKUP_STATUSES, ...SPECIAL_DELIVERY.map(s => ({old:s,new:s==='Ожидает оплаты'?'На обработке':s})), ...SPECIAL_PICKUP.map(s => ({old:s,new:s==='Ожидает оплаты'?'На обработке':s}))].map(s => [s.old, s])).values())
    : Array.from(new Map([{old:'Ожидает оплаты',new:'На обработке'},{old:'Отменён клиентом',new:'Отменён клиентом'},{old:'Отменён магазином',new:'Отменён магазином'}, ...getAvailableStatuses(filter), ...(filter === 'pickup' ? SPECIAL_PICKUP : SPECIAL_DELIVERY).map(s => ({old:s,new:s==='Ожидает оплаты'?'На обработке':s}))].map(s => [s.old,s])).values())

  return (
    <div className="min-h-screen bg-[#F5F1E8] dark:bg-dark-bg">

      {/* ✅ Sticky-шапка: назад / заголовок / refresh + поиск + фильтры */}
      <AdminHeaderActions actions={<button onClick={handleRefresh} disabled={refreshing} aria-label={t("Обновить список")} className="p-3 rounded-xl border border-[#E8E2D5] dark:border-dark-border"><RefreshCw size={16} className={refreshing?"animate-spin":""}/><span className="sr-only">{t("Обновить")}</span></button>}/>
  <div className="max-w-5xl mx-auto px-4 pt-3 sm:px-6">

          {/* ✅ Поиск по номеру заказа / имени / телефону */}
          <div className="mt-4 bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border flex items-center gap-3 p-3">
            <div className="w-9 h-9 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
              <Search size={16} className="text-[#1B2A4A] dark:text-white" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("Поиск: № заказа, имя или телефон клиента...")}
              className="flex-1 bg-transparent text-sm font-medium text-[#1B2A4A] dark:text-white focus:outline-none placeholder:text-[#8A8275] dark:placeholder:text-gray-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="p-1.5 rounded-lg text-[#8A8275] dark:text-gray-300 hover:bg-[#F5F1E8] dark:hover:bg-dark-accent transition-colors"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* ✅ Фильтры: способ получения (пилюли) + статус (компактный селект) */}
          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <button
              onClick={() => { setFilter('all'); setStatusFilter('all') }}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
                filter === 'all'
                  ? 'bg-[#1B2A4A] dark:bg-gold text-white dark:text-[#1B2A4A]'
                  : 'bg-[#FBF9F4] dark:bg-dark-card border border-[#E8E2D5] dark:border-dark-border text-[#1B2A4A] dark:text-white hover:bg-[#F5F1E8] dark:hover:bg-dark-accent'
              }`}
            >
              {t("Все")}{' '}<span className="opacity-70">({searchFiltered.length})</span>
            </button>
            <button
              onClick={() => { setFilter('delivery'); setStatusFilter('all') }}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors flex items-center gap-2 ${
                filter === 'delivery'
                  ? 'bg-[#1B2A4A] dark:bg-gold text-white dark:text-[#1B2A4A]'
                  : 'bg-[#FBF9F4] dark:bg-dark-card border border-[#E8E2D5] dark:border-dark-border text-[#1B2A4A] dark:text-white hover:bg-[#F5F1E8] dark:hover:bg-dark-accent'
              }`}
            >
              <Truck size={14} />
              {t("Доставка")}{' '}<span className="opacity-70">({deliveryOrders.length})</span>
            </button>
            <button
              onClick={() => { setFilter('pickup'); setStatusFilter('all') }}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors flex items-center gap-2 ${
                filter === 'pickup'
                  ? 'bg-[#1B2A4A] dark:bg-gold text-white dark:text-[#1B2A4A]'
                  : 'bg-[#FBF9F4] dark:bg-dark-card border border-[#E8E2D5] dark:border-dark-border text-[#1B2A4A] dark:text-white hover:bg-[#F5F1E8] dark:hover:bg-dark-accent'
              }`}
            >
              <Store size={14} />
              {t("Самовывоз")}{' '}<span className="opacity-70">({pickupOrders.length})</span>
            </button>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="ml-auto px-3 py-2 rounded-xl border border-[#E8E2D5] dark:border-dark-border bg-[#FBF9F4] dark:bg-dark-card text-sm font-bold text-[#1B2A4A] dark:text-white focus:outline-none focus:border-[#1B2A4A] dark:focus:border-gold"
            >
              <option value="all">{t("Все статусы")}</option>
              {statusOptions.map(s => (
                <option key={s.old} value={s.old}>{tx(s.new)}</option>
              ))}
            </select>
          </div>
        </div>
  <div data-loft-content data-order-list className="max-w-5xl mx-auto p-6 space-y-4">
        {/* ✅ Блок «На обработке» — компактные строки */}
        {loading ? <ContentSkeleton/> : <>
        {targetId && !target && <p role="status" className="text-sm">{t("Заказов не найдено")}</p>}
        {pendingPaymentOrders.length > 0 && (
          <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border-2 border-[#C9A961]/40 dark:border-gold/40 overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[#C9A961]/30 dark:border-gold/30 bg-[#C9A961]/5 dark:bg-gold/10">
              <div className="w-9 h-9 rounded-full bg-[#C9A961]/20 dark:bg-gold/30 border border-[#C9A961]/40 dark:border-gold/50 flex items-center justify-center flex-shrink-0">
                <Clock size={16} className="text-[#C9A961]" />
              </div>
              <p className="text-sm font-bold text-[#1B2A4A] dark:text-white">
                {t("На обработке")}{' '}<span className="text-[#C9A961]">({pendingPaymentOrders.length})</span>
              </p>
            </div>
            <div className="divide-y divide-[#E8E2D5] dark:divide-dark-border">
              {pendingPaymentOrders.map((order) => {
                const clientChatId = order.user_chat_id || order.user_id
                return (
                  <div key={order.id} id={`admin-order-${order.id}`} data-order-row className="p-3.5 flex items-center gap-3 flex-wrap">
                    <div data-order-summary tabIndex={-1} className="flex-1 min-w-[180px]">
                      <p className="text-sm font-bold text-[#1B2A4A] dark:text-white">
                        {t("Заказ №")}{order.id}
                        {specialRequestNumber(order) && <span className="ml-2 text-xs text-purple-700 dark:text-purple-300">{t("Спецзаказ №")}{specialRequestNumber(order)}</span>}
                        <span className="ml-2 text-xs font-medium text-[#8A8275] dark:text-gray-300">
                          {order.client_name}
                        </span>
                      </p>
                      <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5 flex items-center gap-2">
                        <span className="font-bold text-[#C9A961]">{tx(formatOrderPrice(order))}</span>
                        <span>·</span>
                        <span>{order.delivery_method === 'pickup'?t("Самовывоз"):t("Доставка")}</span>
                        {order.payment_screenshot_url ? (
                          <>
                            <span>·</span>
                            <ProtectedFile
                              file={{ kind: 'receipt', id: order.id }} revision={order.payment_screenshot_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-green-700 dark:text-green-400 hover:underline font-medium"
                            >
                              <Camera size={11} /> {' '}{t("скриншот")}</ProtectedFile>
                          </>
                        ) : (
                          <>
                            <span>·</span>
                            <span className="text-[#C9A961]">{t("скриншота нет")}</span>
                          </>
                        )}
                      </p>
                      <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-1">{order.client_phone}</p>
                      <ul className="mt-2 space-y-1 text-sm text-[#1B2A4A] dark:text-white">{orderItems(order).map((item, index) => <li key={index} className="flex items-center gap-2">{(item.isSpecialOrder||item.specialRequestId)&&item.image&&<SpecialOrderPhoto orderId={order.id} item={item} size={40}/>}<span>{item.name || t("Товар")}{item.size ? ` · ${item.size}` : ''}{item.colorName ? ` · ${item.colorName}` : ''} × {item.quantity || 1}</span></li>)}</ul>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => handleConfirmPayment(order)}
                        className="px-3.5 py-2 rounded-xl bg-[#1B2A4A] dark:bg-gold text-white dark:text-[#1B2A4A] text-xs font-bold hover:bg-[#142038] dark:hover:bg-[#d6b57e] transition-colors flex items-center gap-1.5"
                      >
                        <CheckCircle size={14} />
                        {t("Подтвердить")}</button>
                      <button
                        onClick={() => handleStatusChange(order.id, 'Отменён', clientChatId, order.delivery_method, order)}
                        className="px-3.5 py-2 rounded-xl bg-[#9B3B3B] dark:bg-red-900 text-white text-xs font-bold hover:bg-red-700 dark:hover:bg-red-800 transition-colors flex items-center gap-1.5"
                      >
                        <XCircle size={14} />
                        {t("Отменить")}</button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ✅ СПИСОК ЗАКАЗОВ — компактные строки-аккордеон */}
        {mainOrders.length === 0 ? (
          <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border mx-auto mb-4 flex items-center justify-center">
              <Package size={28} className="text-[#8A8275] dark:text-gray-300" />
            </div>
            <p className="text-base font-medium text-[#1B2A4A] dark:text-white mb-1">
              {t("Заказов не найдено")}</p>
            <p className="text-sm text-[#8A8275] dark:text-gray-300">
              {q?t("По запросу «{0}» ничего нет",[searchQuery]):t("Попробуйте изменить фильтры")}
            </p>
          </div>
        ) : (
          <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border overflow-hidden divide-y divide-[#E8E2D5] dark:divide-dark-border">
            {mainOrders.map((order) => {
              const clientChatId = order.user_chat_id || order.user_id
              const orderCurrency = getOrderCurrency(order)
              const orderId = String(order.id)
              const isOpen = (target && changedExpansion !== locationKey ? targetId : expandedId) === orderId
              const items = typeof order.items === 'string' ? JSON.parse(order.items) : (order.items || [])

              return (
                <div key={order.id} id={`admin-order-${order.id}`} data-order-row>
                  {/* ✅ Компактная строка заказа */}
                  <button
                    data-order-summary aria-expanded={isOpen}
                    onClick={() => {
                      setChangedExpansion(locationKey)
                      setExpandedId(isOpen ? null : orderId)
                    }}
                    className="w-full flex items-center gap-3 p-3.5 text-left hover:bg-[#F5F1E8] dark:hover:bg-dark-accent transition-colors"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
                      {order.delivery_method === 'pickup'
                        ? <Store size={16} className="text-[#1B2A4A] dark:text-white" />
                        : <Truck size={16} className="text-[#1B2A4A] dark:text-white" />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-[#1B2A4A] dark:text-white">
                          {t("Заказ №")}{order.id}
                        </p>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          orderCurrency === 'USD'
                            ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-800 dark:text-blue-300'
                            : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                        }`}>
                          {orderCurrency}
                        </span>
                        {specialRequestNumber(order) && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-500/20 text-purple-800 dark:text-purple-300">
                            {t("Спецзаказ №")}{specialRequestNumber(order)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#8A8275] dark:text-gray-300 mt-0.5 truncate">
                        {adminDateTime(order.created_at, { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}
                        {' · '}{order.client_name}
                        {' · '}{items.length} {' '}{t("тов.")}</p>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-bold text-[#1B2A4A] dark:text-white">
                        {tx(formatOrderPrice(order))}
                      </p>
                      <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${getStatusColor(order.status)}`}>
                        {tx(orderStatus(order))}
                      </span>
                    </div>

                    <ChevronDown
                      size={18}
                      className={`text-[#8A8275] dark:text-gray-300 flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {/* ✅ Раскрытые детали */}
                  {isOpen && (
                    <div className="px-4 pb-4 pt-3 bg-[#F5F1E8]/40 dark:bg-dark-accent/30 border-t border-[#E8E2D5] dark:border-dark-border space-y-3">
                      {/* Инфо-сетка */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <InfoMini icon={<User size={14} className="text-[#1B2A4A] dark:text-white" />} label={t("Клиент")}>
                          {order.client_name} · {order.client_phone}
                        </InfoMini>
                        <InfoMini icon={<CreditCard size={14} className="text-[#1B2A4A] dark:text-white" />} label={t("Оплата")}>
                          {order.payment_method === 'online_card'?t("Переводом"):t("При получении")} · {order.payment_status==='refunded'?t("Возврат выполнен"):order.payment_status==='refund_pending'?t("Ожидает возврата"):order.payment_status==='payment_review'?t("Проверка платежа"):order.payment_status==='paid'&&order.paid_at?t("Оплата подтверждена"):order.status==='Отменён'?t("Заказ отменён"):t("Оплата не подтверждена")}
                        </InfoMini>
                        {order.delivery_method === 'delivery' && (
                          <InfoMini icon={<MapPin size={14} className="text-[#1B2A4A] dark:text-white" />} label={t("Адрес доставки")}>
                            {order.delivery_address || '—'}
                          </InfoMini>
                        )}
                        {order.courier_link && (
                          <InfoMini icon={<Link2 size={14} className="text-[#1B2A4A] dark:text-white" />} label={t("Трек курьера")}>
                            <a
                              href={order.courier_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#C9A961] hover:underline"
                            >
                              {t("открыть ссылку")}</a>
                          </InfoMini>
                        )}
                        {clientChatId && (
                          <InfoMini icon={<MessageCircle size={14} className="text-[#1B2A4A] dark:text-white" />} label="Chat ID">
                            <span className="font-mono">{clientChatId}</span>
                          </InfoMini>
                        )}
                        {order.payment_screenshot_url && (
                          <InfoMini icon={<Camera size={14} className="text-[#1B2A4A] dark:text-white" />} label={t("Скриншот оплаты")}>
                            <ProtectedFile
                              file={{ kind: 'receipt', id: order.id }} revision={order.payment_screenshot_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-green-700 dark:text-green-400 hover:underline font-medium"
                            >
                              <Eye size={12} /> {' '}{t("открыть")}</ProtectedFile>
                          </InfoMini>
                        )}
                      </div>

                      {/* ✅ Товары: миниатюра фото + название + размер/кол-во + цвет + цена */}
                      {items.length > 0 && (
                        <div className="bg-[#FBF9F4] dark:bg-dark-card rounded-xl border border-[#E8E2D5] dark:border-dark-border divide-y divide-[#E8E2D5] dark:divide-dark-border overflow-hidden">
                          {items.map((item: any, idx: number) => (
                            <div key={idx} className="flex items-center gap-3 px-3 py-2">
                              {/* Миниатюра фото товара (заглушка для старых заказов без фото) */}
                              {item.image && (item.isSpecialOrder||item.specialRequestId) ? (
                                <SpecialOrderPhoto orderId={order.id} item={item}/>
                              ) : item.image ? (
                                <img
                                  src={item.image || undefined}
                                  alt={item.name}
                                  className="w-12 h-12 rounded-lg object-cover border border-[#E8E2D5] dark:border-dark-border flex-shrink-0"
                                />
                              ) : (item.isSpecialOrder||item.specialRequestId) ? null : (
                                <div className="w-12 h-12 rounded-lg bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border flex items-center justify-center flex-shrink-0">
                                  <Package size={16} className="text-[#8A8275] dark:text-gray-300" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium text-[#1B2A4A] dark:text-white truncate">
                                  {item.name}
                                </p>
                                <p className="text-[10px] text-[#8A8275] dark:text-gray-300">
                                  {item.size} · {item.quantity} {' '}{t("шт.")}{item.colorName && (
                                    <>
                                      <span className="mx-1">·</span>
                                      <span className="text-[#C9A961] dark:text-gold font-medium">{item.colorName}</span>
                                    </>
                                  )}
                                </p>
                              </div>
                              <p className="text-xs font-bold text-[#1B2A4A] dark:text-white whitespace-nowrap">
                                {formatItemPrice(item, order)}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      <OrderHistory order={order} open={isOpen}/>

                      {/* Действия: сообщение + статусы */}
                      <div className="flex flex-wrap items-center gap-2">
                        {clientChatId && (
                          <button
                            onClick={() => setShowCustomMessage(showCustomMessage === order.id ? null : order.id)}
                            className="px-3.5 py-2 bg-[#F5F1E8] dark:bg-dark-accent hover:bg-[#E8E2D5] dark:hover:bg-dark-border border border-[#E8E2D5] dark:border-dark-border rounded-xl text-xs font-bold text-[#1B2A4A] dark:text-white transition-colors flex items-center gap-1.5"
                          >
                            <MessageCircle size={13} />
                            {showCustomMessage === order.id?t("Скрыть"):t("Написать клиенту")}
                          </button>
                        )}
                        {canManagerCancel(order) && <button onClick={()=>setCancelOrder(order)} className="px-3 py-1.5 rounded-xl border border-[#E8E2D5] dark:border-dark-border text-xs font-bold text-[#9B3B3B] dark:text-red-300">{t("Отменить заказ")}</button>}
                        {order.status==='Отменён' && <button onClick={()=>navigate(`/refunds?order=${order.id}`)} className="px-3 py-1.5 rounded-xl border border-[#E8E2D5] dark:border-dark-border text-xs font-bold text-[#1B2A4A] dark:text-white">{t("Возврат средств")}</button>}
                        {order.cancellation_reason && <p className="w-full text-sm text-[#8A8275] dark:text-gray-300">{t("Причина отмены:")}{' '}{order.cancellation_reason}</p>}
                        <span className="text-[10px] font-bold text-[#8A8275] dark:text-gray-300 uppercase tracking-wider">
                          {t("Статус:")}</span>
                        {(usesSpecialFulfillment(order) ? nextSpecialStatuses(order).filter(s=>s!=='Отменён').map(s=>({old:s,new:s==='Ожидает оплаты'?'На обработке':s})) : nextOrdinaryStatuses(order).map(s=>({old:s,new:orderStatus({...order,status:s})})))
                          .filter((s: StatusItem) => s.old !== order.status)
                          .map((s: StatusItem) => (
                            <button
                              key={s.old}
                              onClick={() => handleStatusChange(order.id, s.old, clientChatId, order.delivery_method, order)}
                              className="px-3 py-1.5 bg-[#FBF9F4] dark:bg-dark-card border border-[#E8E2D5] dark:border-dark-border hover:border-[#C9A961] dark:hover:border-gold rounded-xl text-xs font-bold text-[#1B2A4A] dark:text-white transition-colors"
                            >
                              {tx(s.new)}
                            </button>
                          ))}
                      </div>

                      {/* Textarea сообщения */}
                      {showCustomMessage === order.id && (
                        <div className="space-y-2">
                          <textarea
                            value={customMessageText}
                            onChange={(e) => setCustomMessageText(e.target.value)}
                            placeholder={t("Введите сообщение для клиента...")}
                            rows={2}
                            className="w-full px-4 py-3 border border-[#E8E2D5] dark:border-dark-border rounded-xl text-sm bg-white dark:bg-dark-accent text-[#1B2A4A] dark:text-white placeholder:text-[#8A8275] dark:placeholder:text-gray-500 focus:outline-none focus:border-[#1B2A4A] dark:focus:border-gold resize-none"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleSendCustomMessage(order.id, clientChatId)}
                              className="px-4 py-2 bg-[#C9A961] text-white rounded-xl text-xs font-bold hover:bg-[#b8954f] transition-colors flex items-center gap-1.5"
                            >
                              <Send size={13} />
                              {t("Отправить")}</button>
                            <button
                              onClick={() => {
                                setShowCustomMessage(null)
                                setCustomMessageText('')
                              }}
                              className="px-4 py-2 bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border text-[#1B2A4A] dark:text-white rounded-xl text-xs font-bold hover:bg-[#E8E2D5] dark:hover:bg-dark-border transition-colors"
                            >
                              {t("Отмена")}</button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
        </>}
      </div>

      {/* ✅ МОДАЛКА: ССЫЛКА НА ТРЕК КУРЬЕРА */}
      {cancelOrder && <CancelOrderModal order={cancelOrder} onClose={()=>setCancelOrder(null)} onSaved={()=>{setCancelOrder(null);void loadOrders(true)}}/>}
      {courierModalOrder && (
        <div
          className="loft-modal fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setCourierModalOrder(null)}
        >
          <div
            className="bg-[#FBF9F4] dark:bg-dark-card rounded-2xl border border-[#E8E2D5] dark:border-dark-border p-6 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-500/20 border border-blue-200 dark:border-blue-500/30 flex items-center justify-center">
                  <Truck size={18} className="text-blue-700 dark:text-blue-300" />
                </div>
                <h3 className="text-xl font-bold text-[#1B2A4A] dark:text-white">
                  {t("Передан курьеру")}</h3>
              </div>
              <button
                onClick={() => setCourierModalOrder(null)}
                className="p-2 rounded-lg hover:bg-[#F5F1E8] dark:hover:bg-dark-accent text-[#8A8275] dark:text-gray-300 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-sm text-[#8A8275] dark:text-gray-300 mb-4 leading-relaxed">
              {t("Заказ №")}{courierModalOrder.id}{t(". Вставьте ссылку на отслеживание — клиент получит её в уведомлении и увидит кнопку «Отследить курьера» в приложении.")}</p>

            <label className="text-xs font-bold text-[#8A8275] dark:text-gray-300 uppercase tracking-wider mb-1.5 block">
              {t("Ссылка на трек (необязательно)")}</label>
            <input
              type="text"
              value={courierLink}
              onChange={(e) => setCourierLink(e.target.value)}
              placeholder="https://..."
              className="w-full px-4 py-3 border border-[#E8E2D5] dark:border-dark-border rounded-xl bg-white dark:bg-dark-accent text-[#1B2A4A] dark:text-white focus:outline-none focus:border-[#1B2A4A] dark:focus:border-gold text-sm font-medium mb-5"
              autoFocus
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setCourierModalOrder(null)}
                className="px-4 py-3 rounded-xl bg-[#F5F1E8] dark:bg-dark-accent border border-[#E8E2D5] dark:border-dark-border text-[#1B2A4A] dark:text-white font-bold hover:bg-[#E8E2D5] dark:hover:bg-dark-border transition-colors"
              >
                {t("Отмена")}</button>
              <button
                onClick={handleCourierSubmit}
                className="px-4 py-3 rounded-xl bg-[#1B2A4A] dark:bg-gold text-white dark:text-[#1B2A4A] font-bold hover:bg-[#142038] dark:hover:bg-[#d6b57e] transition-colors flex items-center justify-center gap-2"
              >
                <Send size={14} />
                {t("Сохранить")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
