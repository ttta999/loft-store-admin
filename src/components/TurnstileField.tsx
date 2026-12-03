import { useEffect, useRef, useState } from 'react'
import { t } from '../lib/i18n'

import { turnstileSiteKey } from '../lib/adminAuthConfig'
type Turnstile = {
  render: (node: HTMLElement, options: {
    sitekey: string
    action: 'admin-login' | 'admin-recovery'
    size: 'flexible' | 'compact'
    theme: 'light' | 'dark'
    language: 'ru' | 'auto'
    'response-field': false
    callback: (token: string) => void
    'expired-callback': () => void
    'error-callback': () => void
    'timeout-callback': () => void
  }) => string
  remove: (id: string) => void
}

declare global {
  interface Window { turnstile?: Turnstile }
}

let script: Promise<Turnstile> | undefined
function loadWidget() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (script) return script
  script = new Promise<Turnstile>((resolve, reject) => {
    const node = document.createElement('script')
    node.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    node.async = true
    const fail = () => {
      node.remove()
      script = undefined
      reject(new Error('Turnstile unavailable'))
    }
    node.onload = () => window.turnstile ? resolve(window.turnstile) : fail()
    node.onerror = fail
    document.head.append(node)
  })
  return script
}

interface Props {
  action: 'admin-login' | 'admin-recovery'
  attempt: number
  onToken: (token: string | null) => void
}

export default function TurnstileField({ action, attempt, onToken }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [unavailable, setUnavailable] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!turnstileSiteKey) return
    let widget: { api: Turnstile; id: string } | undefined
    let cancelled = false
    const invalidate = () => { if (!cancelled) onToken(null) }
    const fail = () => { if (!cancelled) { invalidate(); setUnavailable(true) } }
    void loadWidget().then(api => {
      if (cancelled || !container.current) return
      const id = api.render(container.current, {
        sitekey: turnstileSiteKey,
        action,
        size: container.current.clientWidth < 300 ? 'compact' : 'flexible',
        theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
        language: document.documentElement.lang === 'ru' ? 'ru' : 'auto',
        'response-field': false,
        callback: token => { if (!cancelled) { setUnavailable(false); onToken(token) } },
        'expired-callback': invalidate,
        'timeout-callback': fail,
        'error-callback': fail,
      })
      widget = { api, id }
    }).catch(fail)
    return () => {
      cancelled = true
      if (widget) widget.api.remove(widget.id)
    }
  }, [action, attempt, onToken, retry])

  if (!turnstileSiteKey) return null
  return (
    <div className="space-y-2">
      <div ref={container} className="min-h-[65px]" />
      {unavailable && <button type="button" className="text-sm underline" onClick={() => {
        setUnavailable(false)
        onToken(null)
        setRetry(value => value + 1)
      }}>{t('Повторить проверку безопасности')}</button>}
    </div>
  )
}
