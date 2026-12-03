import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import type { BrowserContext } from '@playwright/test'

const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const idOfSession = '33333333-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const user = { id, email: 'fixture@example.test', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, factors: [] }
const expiry = Math.floor(Date.now() / 1000) + 3600
const jwt = ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ sub: id, session_id: idOfSession, role: 'authenticated', aal: 'aal2', exp: expiry })).toString('base64url'), 'fixture'].join('.')
const stored = { access_token: jwt, refresh_token: 'fixture-refresh', user, expires_at: expiry }
const headers = { 'access-control-allow-origin': '*', 'content-type': 'application/json' }
const authKey = 'sb-fixture-auth-token'

async function configure(context: BrowserContext, dark: boolean) {
  await context.addInitScript(({ stored, dark, authKey }) => {
    if (!sessionStorage.getItem('visual-fixture-started')) {
      sessionStorage.setItem('visual-fixture-started', 'true')
      localStorage.setItem(authKey, JSON.stringify(stored))
    }
    document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.toggle('dark', dark), { once: true })
  }, { stored, dark, authKey })
  let active = true
  let touches = 0
  let checks = 0
  await context.routeWebSocket('wss://fixture.supabase.co/**', ws => ws.close())
  await context.route('https://challenges.cloudflare.com/**', route => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.turnstile={render(node,opts){const content=document.createElement("div");content.style.cssText="box-sizing:border-box;max-width:100%;padding:12px;border:1px solid #8a8275;border-radius:8px;width:"+(opts.size==="compact"?"150px":"300px");content.textContent="Turnstile (test fixture)";node.replaceChildren(content);return "demo"},remove(){}}',
  }))
  await context.route('https://fixture.supabase.co/**', route => {
    const req = route.request()
    const endpoint = new URL(req.url()).pathname
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { ...headers, 'access-control-allow-methods': '*', 'access-control-allow-headers': '*' } })
    if (endpoint.endsWith('/store_admin_touch_session')) {
      touches++
      return route.fulfill({ headers, json: active })
    }
    if (endpoint.endsWith('/store_admin_session_status')) {
      checks++
      return route.fulfill({ headers, json: { allowed: active, enforced: true, checkedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 180_000).toISOString() } })
    }
    if (endpoint.endsWith('/store_is_admin')) return route.fulfill({ headers, json: active })
    if (endpoint.endsWith('/user')) return route.fulfill({ headers, json: user })
    return route.fulfill({ headers, json: [] })
  })
  return { expire: () => { active = false }, touches: () => touches, checks: () => checks }
}

test('trusted interaction extends a live session and server denial clears the protected UI', async ({ context, page }) => {
  const state = await configure(context, false)
  await page.clock.install()
  await page.goto('/auth/password')
  await expect(page.getByRole('heading', { name: 'Смена пароля' })).toBeVisible()
  await expect.poll(state.checks).toBeGreaterThan(0)
  await page.locator('input[name=current]').dispatchEvent('pointerdown')
  expect(state.touches()).toBe(0)
  await page.locator('input[name=current]').click()
  await expect.poll(state.touches).toBe(1)
  state.expire()
  await page.clock.fastForward(61_000)
  await expect(page).toHaveURL('/login')
  await expect(page.getByRole('heading', { name: 'Смена пароля' })).toHaveCount(0)
  expect(await page.evaluate(key => localStorage.getItem(key), authKey)).toBeNull()
  await page.goto('/auth/password')
  await expect(page).toHaveURL('/login')
})

test('login, recovery, reset and change fit the mobile viewport in both themes', async ({ context, browserName }, info) => {
  await configure(context, false)
  for (const scheme of ['light', 'dark'] as const) {
    for (const [name, url] of [
      ['login', '/login'], ['recovery', '/auth/recover'], ['reset', '/auth/reset#recovery_token=' + 'a'.repeat(56)], ['change', '/auth/password'],
    ] as const) {
      const page = await context.newPage()
      try {
        await page.setViewportSize({ width: 320, height: 710 })
        await page.emulateMedia({ colorScheme: scheme })
        await page.goto(url)
        await expect(page.locator('h1')).toBeVisible()
        await page.evaluate(dark => document.documentElement.classList.toggle('dark', dark), scheme === 'dark')
        await expect(page.locator('body')).toHaveCSS('background-color', scheme === 'dark'
          ? 'rgb(11, 17, 30)' : 'rgb(245, 241, 232)')
        const geometry = await page.locator('form').evaluate(form => ({
          width: form.getBoundingClientRect().width, left: form.getBoundingClientRect().left,
          scroll: document.documentElement.scrollWidth, viewport: innerWidth,
        }))
        expect(geometry.left).toBeGreaterThanOrEqual(0)
        expect(geometry.scroll, name + ' ' + scheme).toBeLessThanOrEqual(geometry.viewport)
        expect(geometry.width).toBeGreaterThan(200)
        await page.screenshot({ path: info.outputPath(browserName + '-' + scheme + '-' + name + '.png'), fullPage: true })
      } finally { await page.close() }
    }
  }
})

test('all 13 email templates render without external requests and fit 320px in light and dark', async ({ page, browserName }, info) => {
  const files = (await readdir('docs/auth-email')).filter(file => file.endsWith('.html')).sort()
  const vars = { ConfirmationURL: 'https://auth.example.test/verify', SiteURL: 'https://admin.example.test', TokenHash: 'a'.repeat(56), Token: '12345678', Provider: 'email', FactorType: 'totp' }
  const external: string[] = []
  page.on('request', request => external.push(request.url()))
  await page.setViewportSize({ width: 320, height: 670 })
  expect(files).toHaveLength(13)
  for (const file of files) {
    const data = (await readFile(path.join('docs/auth-email', file), 'utf8')).replace(/{{ \.(\w+) }}/g, (_, key: keyof typeof vars) => vars[key])
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme })
      await page.setContent(data)
      await expect(page.locator('h1[lang=ru]')).toBeVisible()
      await expect(page.locator('h2[lang=uz-Latn]')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
      expect(await page.locator('.card').evaluate(node => getComputedStyle(node).color))
        .toBe(scheme === 'light' ? 'rgb(27, 42, 74)' : 'rgb(245, 241, 232)')
      await page.screenshot({ path: info.outputPath(browserName + '-' + scheme + '-' + file.replace('.html', '.png')), fullPage: true })
    }
  }
  expect(external).toEqual([])
})
