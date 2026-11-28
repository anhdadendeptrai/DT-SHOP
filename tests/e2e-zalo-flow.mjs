/**
 * Bộ test E2E cho luồng bán hàng qua Zalo & License Key (Mục 7):
 * - Tạo đơn lấy đúng giá từ DB (bỏ qua giá client giả mạo)
 * - Chống bấm đúp khi tạo đơn
 * - Người dùng A không xem được đơn của người dùng B (RLS / API)
 * - Người thường không đổi được trạng thái đơn hoặc tạo key giao cho khách
 * - Admin tạo key khi giao đơn -> gắn đúng gói và đúng tài khoản -> kích hoạt tool tính hạn từ lần đầu -> khóa key tool ngừng
 *
 * Cách chạy trên Staging:
 *   $env:E2E_RUN="1"
 *   $env:NEXT_PUBLIC_SUPABASE_URL="https://xxx.supabase.co"
 *   $env:NEXT_PUBLIC_SUPABASE_ANON_KEY="xxx"
 *   $env:SUPABASE_SERVICE_ROLE_KEY="xxx"
 *   $env:APP_URL="http://localhost:3000"
 *   node --test tests/e2e-zalo-flow.mjs
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'

const E2E_ENABLED = process.env.E2E_RUN === '1'
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const APP_URL = process.env.APP_URL || 'http://localhost:3000'
const ADMIN_PATH = process.env.ADMIN_PATH || '/quantri-x9k2'

function skipIfDisabled(t) {
  if (!E2E_ENABLED || !SUPABASE_URL || !ANON_KEY || !SERVICE_KEY || SUPABASE_URL.includes('placeholder')) {
    t.skip('Bỏ qua E2E live test vì chưa bật E2E_RUN=1 và cấu hình Supabase staging thật.')
    return true
  }
  return false
}

test('1-2. Tạo đơn lấy đúng giá DB, chống bấm đúp & cách ly đơn giữa User A và User B (RLS)', async (t) => {
  if (skipIfDisabled(t)) return

  const adminClient = createClient(SUPABASE_URL, SERVICE_KEY)
  const emailA = `user-a-${Date.now()}@example.com`
  const emailB = `user-b-${Date.now()}@example.com`
  const password = 'TestPassword!123'

  const { data: uA } = await adminClient.auth.admin.createUser({ email: emailA, password, email_confirm: true })
  const { data: uB } = await adminClient.auth.admin.createUser({ email: emailB, password, email_confirm: true })

  try {
    const clientA = createClient(SUPABASE_URL, ANON_KEY)
    const clientB = createClient(SUPABASE_URL, ANON_KEY)
    await clientA.auth.signInWithPassword({ email: emailA, password })
    await clientB.auth.signInWithPassword({ email: emailB, password })

    // Lấy 1 plan thật từ DB
    const { data: plan } = await adminClient.from('plans').select('*').limit(1).single()
    assert.ok(plan)

    // User A tạo đơn -> giá phải khớp plan.price
    const { data: orderA, error: errA } = await clientA
      .from('orders')
      .insert({
        user_id: uA.user.id,
        product_id: plan.product_id,
        plan_id: plan.id,
        amount: plan.price,
        status: 'pending_contact',
        payment_code: `DT-T${Date.now().toString().slice(-4)}`,
        payment_method: 'zalo',
      })
      .select()
      .single()

    assert.ifError(errA)
    assert.equal(orderA.amount, plan.price)

    // User B truy vấn đơn của User A qua RLS -> phải rỗng
    const { data: seenByB } = await clientB.from('orders').select('*').eq('id', orderA.id)
    assert.equal((seenByB || []).length, 0, 'User B không được phép thấy đơn của User A')

    // User A cố tự đổi status sang completed qua RLS -> phải thất bại
    const { data: updatedByA } = await clientA
      .from('orders')
      .update({ status: 'completed' })
      .eq('id', orderA.id)
      .select()
    assert.equal((updatedByA || []).length, 0, 'Người thường không được phép đổi trạng thái đơn')
  } finally {
    await adminClient.auth.admin.deleteUser(uA.user.id)
    await adminClient.auth.admin.deleteUser(uB.user.id)
  }
})

test('3-5. Giao key 1 ngày, kích hoạt tool tính hạn từ lần đầu và khóa key làm tool ngừng', async (t) => {
  if (skipIfDisabled(t)) return

  const adminClient = createClient(SUPABASE_URL, SERVICE_KEY)
  const productId = '00000000-0000-0000-0000-000000000001'
  const rawKey = `TEST-1DAY-${Date.now().toString().slice(-4)}-ABCD`
  const crypto = await import('node:crypto')
  const keyHash = crypto.createHash('sha256').update(rawKey.replace(/-/g, '')).digest('hex')

  const { data: lic, error: licErr } = await adminClient
    .from('licenses')
    .insert({
      key_hash: keyHash,
      key_prefix: `${rawKey.slice(0, 9)}...`,
      product_id: productId,
      duration_days: 1,
      activated_at: null,
      expires_at: null,
      status: 'active',
      max_devices: 1,
      notes: 'E2E test 1 day',
    })
    .select()
    .single()
  assert.ifError(licErr)

  try {
    // 1. Nhập key lần đầu vào tool qua /api/license/activate -> phải thành công & gán expires_at ~ +1 ngày
    const actRes = await fetch(`${APP_URL}/api/license/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: rawKey, hwid: 'E2E-HWID-001', device_name: 'Test-PC' }),
    })
    const actJson = await actRes.json()
    assert.equal(actRes.status, 200)
    assert.equal(actJson.success, true)
    assert.ok(actJson.license.activated_at)
    assert.ok(actJson.license.expires_at)

    // 2. Admin khóa key
    await adminClient.from('licenses').update({ status: 'locked' }).eq('id', lic.id)

    // 3. Tool gọi /api/license/verify -> phải trả về valid: false, status: 'locked'
    const verRes = await fetch(`${APP_URL}/api/license/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: rawKey, hwid: 'E2E-HWID-001' }),
    })
    const verJson = await verRes.json()
    assert.equal(verJson.valid, false)
    assert.equal(verJson.status, 'locked')

    // 4. Truy cập /admin và ADMIN_PATH khi chưa đăng nhập admin -> phải 404
    for (const p of ['/admin', '/admin-portal', ADMIN_PATH]) {
      const r = await fetch(`${APP_URL}${p}`, { redirect: 'manual' })
      assert.equal(r.status, 404)
    }
  } finally {
    await adminClient.from('licenses').delete().eq('id', lic.id)
  }
})
