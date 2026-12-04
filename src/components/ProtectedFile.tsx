import { t, useAdminLanguage } from '../lib/i18n'
import { useEffect, useRef, useState, type AnchorHTMLAttributes } from 'react'
import { fetchPrivateFile, usePrivateFile, type PrivateFileRef } from '../lib/privateFile'
import { onAdminSessionInvalidated } from '../lib/supabase'
import PrivateFileRetry from './PrivateFileRetry'

export default function ProtectedFile({ file, revision, imageClassName, ...props }: {
  file: PrivateFileRef
  revision?: string | null
  imageClassName?: string
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>) {
  useAdminLanguage()
  const host = useRef<HTMLSpanElement>(null)
  const pending = useRef<AbortController | null>(null)
  const [visible, setVisible] = useState(false)
  const [failed, setFailed] = useState(false)
  const preview = usePrivateFile(imageClassName && visible ? file : null, revision)

  useEffect(() => {
    if (!imageClassName || !host.current) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true)
        observer.disconnect()
      }
    }, { rootMargin: '100px' })
    observer.observe(host.current)
    return () => observer.disconnect()
  }, [imageClassName])

  const { kind, id } = file
  const item = file.kind === 'order-photo' ? file.item : undefined
  useEffect(() => {
    setFailed(false)
    return () => pending.current?.abort()
  }, [kind, id, item, revision])

  const open = async () => {
    if (pending.current) return
    // Open synchronously so Safari allows navigation after the authenticated fetch.
    const tab = window.open('about:blank', '_blank')
    if (!tab) { setFailed(true); return }
    tab.opener = null
    const controller = new AbortController()
    pending.current = controller
    const timeout = setTimeout(() => {
      if (pending.current === controller) setFailed(true)
      controller.abort()
    }, 65_000)
    const closeOnAbort = () => {
      clearTimeout(timeout)
      tab.close()
      if (pending.current === controller) pending.current = null
    }
    controller.signal.addEventListener('abort', closeOnAbort, { once: true })
    const unsubscribe = onAdminSessionInvalidated(() => controller.abort())
    try {
      const blob = await fetchPrivateFile(file, controller.signal)
      if (controller.signal.aborted || tab.closed) { tab.close(); return }
      const objectUrl = URL.createObjectURL(blob)
      tab.location.replace(objectUrl)
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
      setFailed(false)
    } catch {
      tab.close()
      if (!controller.signal.aborted) setFailed(true)
    } finally {
      clearTimeout(timeout)
      controller.signal.removeEventListener('abort', closeOnAbort)
      unsubscribe()
      if (pending.current === controller) pending.current = null
    }
  }

  return <span ref={host} className="inline-block">
    {preview.status === 'error' ? <PrivateFileRetry onRetry={preview.retry} />
      : failed ? <PrivateFileRetry onRetry={() => void open()} />
      : <a {...props} href="#" onClick={event => { event.preventDefault(); void open() }} onAuxClick={event => { if (event.button === 1) { event.preventDefault(); void open() } }}>
        {imageClassName
          ? preview.url ? <img src={preview.url} alt={props['aria-label'] || t("Фото товара")} className={imageClassName} loading="lazy" onError={preview.imageError} />
            : <span className={`block ${imageClassName} bg-[#F5F1E8] dark:bg-dark-accent`} aria-label={props['aria-label'] || t("Загрузка файла")} />
          : props.children}
      </a>}
  </span>
}
