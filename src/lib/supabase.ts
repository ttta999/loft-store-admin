import { setDashboardSession } from './dashboardSession'
import {dataCache} from './resourceCache'
import { readAll } from './readAll'
import { createDataFetch } from './dataFetch'
import { invalidateAllCaches } from './cache'
import { createClient } from '@supabase/supabase-js'
import { createAdminSessionBoundary, sessionIdentifier } from './adminSessionBoundary'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublicKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY

const storageKey = `sb-${new URL(supabaseUrl).hostname.split('.')[0]}-auth-token`
const sessionBoundary = createAdminSessionBoundary(storageKey)
let cacheUserId: string | null = null
let accessToken: string | null = null
const invalidationListeners = new Set<() => void>()

export const supabase = createClient(supabaseUrl, supabasePublicKey, {
  auth: { storageKey, storage: sessionBoundary.storage, detectSessionInUrl: false },
  global: { fetch: createDataFetch(invalidateAllCaches, () => cacheUserId || 'anonymous') },
})
export const getAdminCacheScope = () => cacheUserId || 'anonymous'
export const isAdminSessionCurrent = sessionBoundary.current
export const currentAdminSessionId = () => sessionIdentifier(accessToken ?? undefined)
export function onAdminSessionInvalidated(listener: () => void) {
  invalidationListeners.add(listener)
  return () => { invalidationListeners.delete(listener) }
}

function clearLocalAdminSession() {
  cacheUserId = null
  accessToken = null
  setDashboardSession(null)
  invalidateAllCaches()
  invalidationListeners.forEach(listener => listener())
}

export function detachAdminSession() {
  const token = sessionBoundary.current() ? accessToken : null
  sessionBoundary.invalidate(token ?? undefined)
  clearLocalAdminSession()
  return token
}

export function prepareAdminLogin() {
  sessionBoundary.resumeForLogin()
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (sessionBoundary.changedInAnotherTab(event)) clearLocalAdminSession()
  })
}
supabase.auth.onAuthStateChange((event, session) => {
  if (!sessionBoundary.current() || (session && !sessionBoundary.acceptsToken(session.access_token))) return
  accessToken = session?.access_token ?? null
  const nextUserId = session?.user.id || null
  if (nextUserId !== cacheUserId || event === 'SIGNED_OUT') {
    setDashboardSession(null)
    cacheUserId = nextUserId
    invalidateAllCaches()
  }
})

export async function privateFile(value: string | null, bucket: string, force=false) {
  if (!value) return null
  let path: string
  const marker = `private:${bucket}/`
  if (value.startsWith(marker)) path = value.slice(marker.length)
  else {
    try {
      const url = new URL(value)
      const prefix = `/storage/v1/object/public/${bucket}/`
      if (url.origin !== new URL(supabaseUrl).origin || !url.pathname.startsWith(prefix)) return null
      path = decodeURIComponent(url.pathname.slice(prefix.length))
    } catch { return null }
  }
  return dataCache.load(`signed:${getAdminCacheScope()}:${bucket}:${path}`,async()=>{const {data,error}=await supabase.storage.from(bucket).createSignedUrl(path,900);if(error)return null;return data.signedUrl},12*60000,force)
}

export const getOrders = async () => {
  const { data, error } = await readAll(supabase.from('orders').select('*').order('created_at', { ascending: false }))
  
  if (error) {
    console.error('Ошибка при загрузке заказов:', error)
    throw error
  }
  
  const itemsOf=(order:any):any[]=>{try{const value=typeof order.items==='string'?JSON.parse(order.items):order.items;return Array.isArray(value)?value.filter(i=>i&&typeof i==='object'):[]}catch{return []}}
  const requestId=(order:any,item:any)=>item.specialRequestId || (item.isSpecialOrder ? order.special_order_id : null)
  const missing=[...new Set((data||[]).flatMap(order=>itemsOf(order).filter(item=>(item.isSpecialOrder||item.specialRequestId)&&!item.image).map(item=>String(requestId(order,item)||'')))).values()].filter(id=>/^[1-9][0-9]*$/.test(id))
  const photos=new Map<string,string>()
  for(let offset=0;offset<missing.length;offset+=100){
    const {data:requests,error:photoError}=await supabase.from('china_requests').select('id,image_url').in('id',missing.slice(offset,offset+100))
    if(photoError)console.error('Не удалось загрузить фотографии спецзаказов')
    else for(const request of requests||[])if(request.image_url)photos.set(String(request.id),request.image_url)
  }
  return (data||[]).map(order=>({...order,items:itemsOf(order).map((item:any,index:number)=>item.isSpecialOrder||item.specialRequestId?{...item,_photoKey:`${order.id}-${requestId(order,item)}-${index}`,_specialImageRef:item.image||photos.get(String(requestId(order,item)))||null,image:item.image||photos.get(String(requestId(order,item)))||null}:item)}))
}

export const getChinaRequests = async () => {
  const { data, error } = await readAll(supabase.from('china_requests').select('*').order('created_at', { ascending: false }))
  
  if (error) {
    console.error('Ошибка при загрузке спецзаказов:', error)
    throw error
  }
  
  return data||[]
}

export type AdminNotice = { key: string; message: string }
export const updateOrderStatus = async (orderId: string, status: string, notice?: AdminNotice) => {
  const { data, error } = await supabase.rpc('store_admin_order_status', { p_id: orderId, p_status: status, p_notice: notice || null })
  if (error) throw error
  return data
}

export const updateChinaRequestStatus = async (requestId: string, status: string, extraData?: Record<string, unknown>, notice?: AdminNotice) => {
  const { data, error } = await supabase.rpc('store_admin_request_status', { p_id: requestId, p_status: status, p_extra: extraData || {}, p_notice: notice || null })
  if (error) throw error
  return data
}

// ✅ ИСПРАВЛЕНО: Отправка уведомления КЛИЕНТУ (через клиентский бот)
export const sendClientNotification = async (chatId: string, message: string, requestKey = crypto.randomUUID()) => {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return false
    const response = await fetch('/api/sendNotification', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ 
        chatId, 
        message,
        requestKey,
        botType: 'client' // ✅ Отправляем через КЛИЕНТСКИЙ бот
      }),
    })
    
    if (!response.ok) {
      console.error('Ошибка HTTP:', response.status)
      return false
    }
    
    const data = await response.json()
    return data.success
  } catch (error) {
    console.error('Ошибка отправки уведомления клиенту:', error)
    return false
  }
}
