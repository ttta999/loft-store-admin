import { useEffect } from 'react'
import { adminSessionLimitsEnabled } from './adminAuthConfig'
import { currentAdminSessionId, detachAdminSession, onAdminSessionInvalidated, supabase } from './supabase'
import { adminDeadlineDelay } from './adminSessionDeadline'

export function useAdminSessionLimits(enabled: boolean) {
  useEffect(() => {
    if (!enabled || !adminSessionLimitsEnabled) return
    let stopped = false
    let checking = false
    let touching = false
    let deadlineTimer: ReturnType<typeof setTimeout> | undefined
    let retryTimer: ReturnType<typeof setTimeout> | undefined
    let lastInteraction = -Infinity

    function stillCurrent(sessionId: string) {
      return !stopped && Boolean(sessionId) && currentAdminSessionId() === sessionId
    }

    async function check(due = false) {
      if (stopped) return
      if (checking) {
        if (due) retryTimer = setTimeout(() => void check(true), 500)
        return
      }
      checking = true
      const sessionId = currentAdminSessionId()
      const started = performance.now()
      try {
        const { data, error } = await supabase.rpc('store_admin_session_status').abortSignal(AbortSignal.timeout(6000))
        if (!stillCurrent(sessionId)) return
        if (error) {
          if (due) detachAdminSession()
          return
        }
        if (data?.allowed !== true) {
          detachAdminSession()
          return
        }
        clearTimeout(deadlineTimer)
        clearTimeout(retryTimer)
        if (data.enforced && typeof data.expiresAt === 'string') {
          const delay = adminDeadlineDelay(data.checkedAt, data.expiresAt, performance.now() - started)
          deadlineTimer = setTimeout(() => void check(true), Math.max(100, delay))
        }
      } finally { checking = false }
    }

    async function touch(event: Event) {
      if (!event.isTrusted || document.hidden || touching || performance.now() - lastInteraction < 45_000) return
      const sessionId = currentAdminSessionId()
      if (!sessionId || stopped) return
      touching = true
      lastInteraction = performance.now()
      try {
        const { data, error } = await supabase.rpc('store_admin_touch_session')
        if (!stillCurrent(sessionId)) return
        if (!error && data === true) void check()
        // The server can return false for a legacy session before activation.
        // Status distinguishes compatibility mode from an enforced denial.
        if (!error && data === false) void check()
      } finally { touching = false }
    }

    const resume = () => { if (!document.hidden) void check() }
    const interaction = (event: Event) => void touch(event)
    const stop = () => {
      stopped = true
      clearTimeout(deadlineTimer)
      clearTimeout(retryTimer)
    }
    const invalidate = onAdminSessionInvalidated(stop)
    const interval = setInterval(resume, 60_000)
    window.addEventListener('focus', resume)
    window.addEventListener('online', resume)
    document.addEventListener('visibilitychange', resume)
    document.addEventListener('pointerdown', interaction, { passive: true })
    document.addEventListener('keydown', interaction)
    document.addEventListener('wheel', interaction, { passive: true })
    void check()

    return () => {
      stop()
      invalidate()
      clearInterval(interval)
      window.removeEventListener('focus', resume)
      window.removeEventListener('online', resume)
      document.removeEventListener('visibilitychange', resume)
      document.removeEventListener('pointerdown', interaction)
      document.removeEventListener('keydown', interaction)
      document.removeEventListener('wheel', interaction)
    }
  }, [enabled])
}
