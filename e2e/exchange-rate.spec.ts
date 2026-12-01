import { ADMIN, expect, test } from './fixture'

test('official quote stays unsaved and a failed fetch keeps the working rate', async ({ page, harness }) => {
  let available = false
  await page.route('**/api/getExchangeRate', route => route.fulfill(available
    ? { json: { success: true, rate: 12029.22, source: 'CBU.uz', effectiveDate: '2026-12-01' } }
    : { status: 503, json: { success: false, error: 'cbu_rate_unavailable' } }))
  await page.goto(ADMIN + '/settings?section=prices')
  const input = page.getByRole('spinbutton')
  await expect(input).toHaveValue('12000')
  await page.getByRole('button', { name: 'Получить курс' }).click()
  await expect(page.getByText('Курс ЦБ недоступен. Действующий курс не изменён.')).toBeVisible()
  await expect(input).toHaveValue('12000')

  available = true
  await page.getByRole('button', { name: 'Получить курс' }).click()
  await expect(input).toHaveValue('12029.22')
  await expect(page.getByRole('status').filter({ hasText: 'Центральный банк Узбекистана' })).toContainText('01.12.2026')
  const rate = () => harness.db.settings.find(entry => entry.key === 'exchange_rate')!.value.rate
  expect(rate()).toBe(12000)

  await input.fill('12100')
  await expect(page.getByText('Центральный банк Узбекистана')).toHaveCount(0)
  await page.getByRole('button', { name: 'Сохранить курс' }).click()
  await expect.poll(rate).toBe(12100)
})
