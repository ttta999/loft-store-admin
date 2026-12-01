const tashkentDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Tashkent',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export class CbuRateUnavailable extends Error {
  constructor() {
    super('CBU USD rate unavailable')
  }
}

export async function exchangeRate(now = new Date()) {
  const asOf = tashkentDate.format(now)
  try {
    const response = await fetch(`https://cbu.uz/ru/arkhiv-kursov-valyut/json/USD/${asOf}/`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(4000),
    })
    if (!response.ok) throw new CbuRateUnavailable()
    const rows: unknown = await response.json()
    if (!Array.isArray(rows) || rows.length !== 1) throw new CbuRateUnavailable()
    const row = rows[0]
    if (row?.Ccy !== 'USD' || (row.Code !== '840' && row.Code !== 840) ||
        (row.Nominal !== '1' && row.Nominal !== 1) ||
        typeof row.Rate !== 'string' || !/^\d+(?:\.\d{1,4})?$/.test(row.Rate) ||
        typeof row.Date !== 'string') throw new CbuRateUnavailable()

    const rate = Number(row.Rate)
    const date = /^(\d{2})\.(\d{2})\.([1-9]\d{3})$/.exec(row.Date)
    if (!(rate > 0 && rate < 1_000_000_000) || !date) throw new CbuRateUnavailable()
    const effectiveDate = `${date[3]}-${date[2]}-${date[1]}`
    const parsedDate = new Date(effectiveDate + 'T00:00:00Z')
    if (!Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== effectiveDate ||
        effectiveDate > asOf) throw new CbuRateUnavailable()

    // The date-specific archive carries forward the last effective rate on non-publication days.
    return { rate, source: 'CBU.uz', effectiveDate, timestamp: now.toISOString() }
  } catch {
    throw new CbuRateUnavailable()
  }
}
