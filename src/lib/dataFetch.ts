import { dataCache } from './resourceCache.ts'

/** Cache only successful Data API reads; auth, signed URLs and stock checks stay live. */
export function createDataFetch(onMutation: () => void, getScope:()=>string=()=> '') {
  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url)
    const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase()
    const liveInit: RequestInit = { ...init, cache: 'no-store' }
    const table = url.pathname.startsWith('/rest/v1/') ? url.pathname.slice('/rest/v1/'.length).split('/')[0] : null
    if (!table) return fetch(input, liveInit)
    const scope=getScope()
    const assertScope=()=>{if(scope&&scope!=='anonymous'&&scope!==getScope())throw new Error('Сессия изменилась. Откройте раздел заново')}
    const fetchScoped=async()=>{const response=await fetch(input,liveInit);assertScope();return response}
    if (table === 'rpc') {
      const response = await fetchScoped()
      const settingsRead=url.pathname.endsWith('/store_admin_reminder_settings')&&(()=>{try{return JSON.parse(String(init?.body||'{}')).p_value==null}catch{return false}})()
      // Session RPCs may update authorization state but never invalidate content caches.
      const readOnly = settingsRead || ['store_admin_campaign_audience', 'store_admin_campaign_tests', 'store_admin_tasks','store_admin_order_history','get_product_popularity', 'store_is_admin', 'store_admin_auth_state', 'store_admin_begin_session', 'store_admin_session_status', 'store_admin_touch_session', 'store_available_sizes', 'store_product_available', 'store_admin_variants', 'store_admin_refunds', 'store_admin_refund_history'].includes(url.pathname.split('/').pop() || '')
      if (response.ok && !readOnly && method !== 'GET' && method !== 'HEAD') onMutation()
      return response
    }
    if (method !== 'GET' && method !== 'HEAD') {
      const response = await fetchScoped()
      if (response.ok) onMutation()
      return response
    }
    // Inventory can change between viewing an item and checkout; never cache its HTTP response.
    if (table === 'store_data_revisions' || table === 'product_variants' || init?.signal || (input instanceof Request && input.signal.aborted)) return fetchScoped()
    const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined))
    const key = `http:${method}:${url.href}:${headers.get('authorization')}:${headers.get('accept')}:${headers.get('range')}:${headers.get('prefer')}`
    const response = await dataCache.load(key, async () => {
      const response = await fetchScoped()
      if (!response.ok) throw Object.assign(new Error('Uncached response'), { response })
      return response
    }, ['orders', 'china_requests', 'subscribers'].includes(table) ? 10_000 : 60_000).catch((error: unknown) => {
      if (error && typeof error === 'object' && 'response' in error && error.response instanceof Response) return error.response
      throw error
    })
    assertScope()
    return response.clone()
  }
}
