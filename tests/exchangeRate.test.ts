import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/getExchangeRate.ts'
import { exchangeRate } from '../server/exchangeRate.ts'
process.env.SUPABASE_URL='https://currency-fixture.supabase.co'
process.env.SUPABASE_ANON_KEY='fixture-anon'
process.env.SUPABASE_SERVICE_ROLE_KEY='fixture-server'
const usd = { Ccy: 'USD', Code: '840', Nominal: '1', Rate: '12029.22', Date: '01.12.2026' }

test('currency refresh requires admin MFA and rate-limit capacity before calling any external provider',async()=>{
  const original=globalThis.fetch; let allowed=false,capacity=false,providers=0
  globalThis.fetch=async input=>{
    const url=new URL(String(input))
    if(url.hostname==='cbu.uz'){providers++;return Response.json([{ ...usd, Date: '01.01.2020' }])}
    assert.equal(url.hostname,'currency-fixture.supabase.co')
    if(url.pathname.endsWith('/user'))return Response.json({id:'fixture-admin'})
    if(url.pathname.endsWith('/store_is_admin'))return Response.json(allowed)
    if(url.pathname.endsWith('/store_rate_limit'))return Response.json(capacity)
    throw new Error('Unexpected request')
  }
  const response=()=>({statusCode:200,body:null as any,setHeader(){},status(code:number){this.statusCode=code;return this},json(body:any){this.body=body;return this}})
  try{
    for(const [auth,role,quota,expected] of [['',false,false,401],['Bearer fixture',false,false,403],['Bearer fixture',true,false,429],['Bearer fixture',true,true,200]] as const){
      allowed=role;capacity=quota;const res=response()
      await handler({method:'GET',headers:{authorization:auth}} as any,res as any)
      assert.equal(res.statusCode,expected)
    }
    assert.equal(providers,1)
  }finally{globalThis.fetch=original}
})

test('uses the official dated USD endpoint in Tashkent and preserves the effective date', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json([usd]))
  const rate = await exchangeRate(new Date('2026-11-30T19:00:00Z'))
  assert.deepEqual(rate, { rate: 12029.22, source: 'CBU.uz', effectiveDate: '2026-12-01', timestamp: '2026-11-30T19:00:00.000Z' })
  assert.equal(String(request.mock.calls[0].arguments[0]), 'https://cbu.uz/ru/arkhiv-kursov-valyut/json/USD/2026-12-01/')

  request.mock.mockImplementation(async () => Response.json([{ ...usd, Rate: '12017.70', Date: '28.11.2026' }]))
  assert.equal((await exchangeRate(new Date('2026-11-29T10:00:00Z'))).effectiveDate, '2026-11-28')

  request.mock.mockImplementation(async () => Response.json([{ ...usd, Date: '30.12.2026' }]))
  assert.equal((await exchangeRate(new Date('2027-01-03T08:00:00Z'))).effectiveDate, '2026-12-30')
})

test('rejects invalid official data and never calls another provider on failure', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json([usd]))
  const now = new Date('2026-12-01T10:00:00Z')
  for (const bad of [
    { Ccy: 'EUR' }, { Code: '978' }, { Nominal: '100' }, { Nominal: '0' }, { Nominal: ['1'] },
    { Rate: '0' }, { Rate: '-1' }, { Rate: '1e4' }, { Rate: 'NaN' }, { Rate: '12029.12345' },
    { Date: '31.11.2026' }, { Date: '02.12.2026' }, { Date: '2026-12-01' },
  ]) {
    request.mock.mockImplementation(async () => Response.json([{ ...usd, ...bad }]))
    await assert.rejects(() => exchangeRate(now), /CBU USD rate unavailable/)
  }
  for (const response of [new Response('', { status: 503 }), new Response('<html>bad gateway</html>'), Response.json([]), Response.json([usd, usd])]) {
    request.mock.mockImplementation(async () => response)
    await assert.rejects(() => exchangeRate(now), /CBU USD rate unavailable/)
  }
  request.mock.mockImplementation(async () => { throw new Error('network failure') })
  await assert.rejects(() => exchangeRate(now), /CBU USD rate unavailable/)
  assert.equal(request.mock.callCount(), 18)
  assert.ok(request.mock.calls.every(({ arguments: [url] }) => new URL(String(url)).hostname === 'cbu.uz'))
})
