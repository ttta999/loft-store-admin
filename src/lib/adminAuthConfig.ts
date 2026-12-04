export const recoveryEnabled = import.meta.env.VITE_ADMIN_PASSWORD_RECOVERY === 'true'
export const passwordChangeEnabled = import.meta.env.VITE_ADMIN_PASSWORD_CHANGE === 'true'
export const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() || ''
export const minimumPasswordLength = 14
export const adminSessionLimitsEnabled = import.meta.env.VITE_ADMIN_SESSION_LIMITS === 'true'

export function isAuthenticationScreen(pathname: string) {
  return ['/login', '/auth/recover', '/auth/reset', '/auth/password'].includes(pathname)
}
