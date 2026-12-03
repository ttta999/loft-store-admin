import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function fixtureWidget(page: Page) {
  await page.route('https://challenges.cloudflare.com/**', route => route.fulfill({
    contentType: 'application/javascript',
    body: [
      'window.turnstile = {render(node, options) {',
      ' const solve=document.createElement("button"); solve.type="button"; solve.textContent="Solve fixture CAPTCHA";',
      ' solve.onclick=()=>options.callback("fixture-" + options.action); node.append(solve);',
      ' const expire=document.createElement("button"); expire.type="button"; expire.textContent="Expire fixture CAPTCHA";',
      ' expire.onclick=()=>options["expired-callback"](); node.append(expire); return "fixture-widget";',
      '}, remove() { for (const button of document.querySelectorAll("button")) {',
      ' if (button.textContent?.endsWith("fixture CAPTCHA")) button.remove(); } }};',
    ].join('\n'),
  }))
}
const headers = { 'access-control-allow-origin': '*', 'content-type': 'application/json' }
const preflight = {
  status: 204,
  headers: { ...headers, 'access-control-allow-methods': 'POST,OPTIONS', 'access-control-allow-headers': '*' },
}

test('login consumes CAPTCHA, clears expired results and maps HTTP 429', async ({ page }) => {
  await fixtureWidget(page)
  let attempts = 0
  await page.route('https://fixture.supabase.co/auth/v1/token**', async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill(preflight)
    expect(route.request().postDataJSON().gotrue_meta_security.captcha_token).toBe('fixture-admin-login')
    attempts++
    return route.fulfill({ status: 429, headers, json: { code: 'over_request_rate_limit' } })
  })
  await page.goto('/login')
  await page.locator('input[type=email]').fill('fixture@example.test')
  await page.locator('input[type=password]').fill('synthetic-password')
  const login = page.getByRole('button', { name: 'Войти', exact: true })
  await expect(login).toBeDisabled()
  await page.getByRole('button', { name: 'Solve fixture CAPTCHA' }).click()
  await expect(login).toBeEnabled()
  await page.getByRole('button', { name: 'Expire fixture CAPTCHA' }).click()
  await expect(login).toBeDisabled()
  await page.getByRole('button', { name: 'Solve fixture CAPTCHA' }).click()
  await login.click()
  await expect(page.getByText('Слишком много попыток. Попробуйте позже.')).toBeVisible()
  await expect(login).toBeDisabled()
  expect(attempts).toBe(1)
})

test('recovery sends CAPTCHA and uses an identical public result for lookup and rate limit failures', async ({ page }) => {
  await fixtureWidget(page)
  const statuses = [404, 429]
  await page.route('https://fixture.supabase.co/auth/v1/recover**', async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill(preflight)
    expect(route.request().postDataJSON().gotrue_meta_security.captcha_token).toBe('fixture-admin-recovery')
    return route.fulfill({ status: statuses.shift(), headers, json: { code: 'fixture-auth-error' } })
  })
  for (const address of ['first@example.test', 'second@example.test']) {
    await page.goto('/auth/recover')
    await page.getByRole('textbox', { name: 'Email' }).fill(address)
    await page.getByRole('button', { name: 'Solve fixture CAPTCHA' }).click()
    await page.getByRole('button', { name: 'Отправить ссылку' }).click()
    await expect(page.getByRole('status')).toContainText('Если восстановление доступно')
  }
  expect(statuses).toEqual([])
})

test('reset does not redeem a link on navigation and removes its hash from the address bar', async ({ page }) => {
  let verification = 0
  await page.route('https://fixture.supabase.co/auth/v1/verify', async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill(preflight)
    verification++
    expect(route.request().postDataJSON()).toMatchObject({ type: 'recovery', token_hash: 'a'.repeat(56) })
    return route.fulfill({ status: 403, headers, json: { code: 'otp_expired' } })
  })
  await page.goto('/auth/reset#recovery_token=' + 'a'.repeat(56))
  await expect(page).toHaveURL('/auth/reset')
  expect(verification).toBe(0)
  await page.getByLabel('Новый пароль').fill('LongSynthetic3!Password')
  await page.getByLabel('Код двухфакторного входа').fill('123456')
  await page.getByRole('button', { name: 'Сохранить пароль' }).click()
  await expect(page.getByRole('alert')).toContainText('Ссылка недействительна или истекла.')
  expect(verification).toBe(1)
})
