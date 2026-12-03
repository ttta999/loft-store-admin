export function adminDeadlineDelay(checkedAt: string, expiresAt: string, elapsedMs: number) {
  const ms = Date.parse(expiresAt) - Date.parse(checkedAt) - elapsedMs
  return Number.isFinite(ms) ? Math.max(ms, 0) : 0
}
