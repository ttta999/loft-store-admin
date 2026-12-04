import { RefreshCw } from 'lucide-react'
import { t } from '../lib/i18n'

export default function PrivateFileRetry({ onRetry, compact = false }: { onRetry: () => void; compact?: boolean }) {
  return <button type="button" aria-label={t("Повторить загрузку файла")} title={t("Файл недоступен. Повторить")}
    className={`inline-flex items-center gap-1 rounded-lg border border-[#E8E2D5] bg-[#F5F1E8] text-[#6D665B] hover:text-[#1B2A4A] dark:border-dark-border dark:bg-dark-accent dark:text-gray-300 ${compact ? 'h-12 w-12 shrink-0 justify-center' : 'px-2 py-1 text-xs'}`}
    onClick={onRetry}>
    <RefreshCw size={compact ? 16 : 12} aria-hidden="true" />
    <span className={compact ? 'sr-only' : undefined}>{t("Файл недоступен. Повторить")}</span>
  </button>
}
