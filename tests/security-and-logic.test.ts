import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

import {
  generateTotpSecret,
  generateTotpUri,
  verifyTotpToken,
  generateBackupCodes,
  decodeBase32,
} from '../src/lib/totp.ts'
import { encryptText, decryptText } from '../src/lib/encryption.ts'
import { checkRateLimit, resetRateLimitForTesting } from '../src/lib/rate-limit.ts'
import { createAdminSessionToken, verifyAdminSessionToken } from '../src/lib/admin-session.ts'
import { getAdminBasePath, isSubdomainAdmin, getAdminUrl } from '../src/lib/admin-config.ts'
import {
  generateZaloOrderCode,
  generateSecureLicenseKey,
  hashLicenseKey,
  computeTokenTtlSeconds,
  matchesProductScope,
} from '../src/lib/license.ts'
import { toSlug, estimateReadTime } from '../src/lib/utils.ts'
import {
  DEFAULT_SERVICES_CONTENT,
  DEFAULT_ABOUT_CONTENT,
} from '../src/lib/site-content-data.ts'

const ROOT = process.cwd()

test('1. Mã đơn Zalo DT-XXXXX: đúng định dạng, bỏ 0, O, 1, I, L và ngẫu nhiên an toàn', () => {
  const seen = new Set<string>()
  for (let i = 0; i < 100; i++) {
    const code = generateZaloOrderCode()
    assert.match(code, /^DT-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{5}$/)
    assert.equal(/[0O1IL]/.test(code.slice(3)), false)
    seen.add(code)
  }
  assert.ok(seen.size >= 98)
})

test('2. Mã hóa License Key AES-256-GCM & Hash SHA-256: giải mã đúng và phát hiện giả mạo', () => {
  const rawKey = generateSecureLicenseKey()
  assert.match(rawKey, /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}(-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{4}){3}$/)

  const encrypted = encryptText(rawKey)
  assert.notEqual(encrypted, rawKey)
  assert.equal(decryptText(encrypted), rawKey)

  // Sửa ciphertext -> giải mã thất bại an toàn
  const parts = encrypted.split(':')
  const tamperedCipher = (parts[2][0] === 'a' ? 'b' : 'a') + parts[2].slice(1)
  assert.equal(decryptText(`${parts[0]}:${parts[1]}:${tamperedCipher}`), '')

  // Hash chuẩn hóa bỏ dấu gạch ngang & chữ thường
  assert.equal(hashLicenseKey(rawKey), hashLicenseKey(rawKey.toLowerCase().replace(/-/g, '')))
})

test('3. TOTP 2FA: tạo secret, URI chuẩn và xác thực mã 6 số RFC 6238', () => {
  const secret = generateTotpSecret()
  assert.ok(secret.length >= 32)

  const uri = generateTotpUri({ secret, accountName: 'admin@dtshop.vn' })
  assert.ok(uri.startsWith('otpauth://totp/'))

  const key = decodeBase32(secret)
  const counter = Math.floor(Date.now() / 1000 / 30)
  const buf = Buffer.alloc(8)
  buf.writeBigInt64BE(BigInt(counter), 0)
  const digest = crypto.createHmac('sha1', key).update(buf).digest()
  const offset = digest[digest.length - 1] & 0xf
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff)
  const validCode = (binary % 1000000).toString().padStart(6, '0')

  assert.equal(verifyTotpToken(validCode, secret), true)
  assert.equal(verifyTotpToken('abc123', secret), false)

  const backups = generateBackupCodes(8)
  assert.equal(backups.length, 8)
})

test('4. Admin Session Token: kiểm tra chữ ký HMAC và tự đăng xuất sau 30 phút bất hoạt', async () => {
  const now = Date.now()
  const validToken = await createAdminSessionToken({
    userId: 'admin-1',
    email: 'admin@dtshop.vn',
    totpVerified: true,
    lastActive: now,
  })
  assert.ok(await verifyAdminSessionToken(validToken))
  assert.equal(await verifyAdminSessionToken(validToken + 'x'), null)

  const expiredToken = await createAdminSessionToken({
    userId: 'admin-1',
    email: 'admin@dtshop.vn',
    totpVerified: true,
    lastActive: now - 31 * 60 * 1000,
  })
  assert.equal(await verifyAdminSessionToken(expiredToken), null)
})

test('5. Rate Limiter tạo đơn & Admin Path', () => {
  resetRateLimitForTesting()
  for (let i = 0; i < 5; i++) {
    assert.equal(checkRateLimit('order_create:u1', 5, 600_000).allowed, true)
  }
  assert.equal(checkRateLimit('order_create:u1', 5, 600_000).allowed, false)

  delete process.env.ADMIN_PATH
  delete process.env.NEXT_PUBLIC_ADMIN_PATH
  assert.notEqual(getAdminBasePath(), '/admin')
  assert.equal(isSubdomainAdmin('admin.dtshop.vn'), true)
  assert.equal(getAdminUrl('/orders', true), '/orders')
})

test('6. Kiểm toán SQL Migration & Bảo mật API đơn hàng / key', () => {
  const sql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/20261128000000_zalo_sales_and_drop_wallet.sql'),
    'utf8'
  )

  // Gỡ sạch các bảng ví & phụ trợ ví
  for (const tbl of ['wallet_transactions', 'shop_revenues', 'deposits', 'wallets', 'idempotency_keys', 'order_messages', 'stock_items']) {
    assert.match(sql, new RegExp(`DROP TABLE IF EXISTS public\\.${tbl} CASCADE;`))
  }

  // 5 trạng thái đơn mới & hàm cron có REVOKE từ client
  assert.match(sql, /'pending_contact', 'processing', 'delivered', 'completed', 'cancelled'/)
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.cron_auto_cancel_stale_orders\(\) FROM PUBLIC, anon, authenticated;/)
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.cron_auto_cancel_stale_orders\(\) TO service_role;/)

  // API tạo đơn không nhận giá từ client, có chống bấm đúp & giới hạn 5 đơn
  const createOrderCode = fs.readFileSync(path.join(ROOT, 'src/app/api/orders/create/route.ts'), 'utf8')
  assert.equal(createOrderCode.includes('body.amount'), false)
  assert.match(createOrderCode, /MAX_PENDING_ORDERS_PER_USER\s*=\s*5/)
  assert.match(createOrderCode, /DOUBLE_CLICK_WINDOW_MS/)

  // API kích hoạt tính hạn từ lúc khách nhập key lần đầu (activated_at)
  const activateCode = fs.readFileSync(path.join(ROOT, 'src/app/api/license/activate/route.ts'), 'utf8')
  assert.match(activateCode, /if \(!effectiveActivatedAt\)/)
  assert.match(activateCode, /durationDays/)
})

test('7. CMS Dịch vụ, Giới thiệu & Blog: slug, read_time, dữ liệu mặc định và migration', () => {
  assert.equal(toSlug('Thiết kế & Phát triển Website'), 'thiet-ke-phat-trien-website')
  assert.equal(toSlug('Đỗ Đức Trí - Next.js 16'), 'do-duc-tri-next-js-16')

  assert.ok(DEFAULT_SERVICES_CONTENT.items.length >= 4)
  for (const item of DEFAULT_SERVICES_CONTENT.items) {
    assert.ok(item.slug.length >= 2)
    assert.ok(item.name.length >= 2)
    assert.ok(item.features.length > 0)
    assert.ok(item.process.length > 0)
  }

  assert.ok(DEFAULT_ABOUT_CONTENT.story_paragraphs.length >= 1)
  assert.ok(DEFAULT_ABOUT_CONTENT.values.length >= 1)

  assert.equal(estimateReadTime('hello world'), 1)
  assert.equal(estimateReadTime(Array(450).fill('word').join(' ')), 3)

  const cmsSql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/20261129000000_cms_services_about_and_blog.sql'),
    'utf8'
  )
  assert.match(cmsSql, /CREATE TABLE IF NOT EXISTS public\.site_content/)
  assert.match(cmsSql, /ENABLE ROW LEVEL SECURITY/)
  assert.match(cmsSql, /INSERT INTO public\.site_content/)
  assert.match(cmsSql, /INSERT INTO public\.posts/)

  // Đảm bảo các trang công khai dùng helper server đọc từ Supabase
  const blogPage = fs.readFileSync(path.join(ROOT, 'src/app/(marketing)/blog/page.tsx'), 'utf8')
  assert.match(blogPage, /fetchPostsFromDb/)

  const latestPosts = fs.readFileSync(path.join(ROOT, 'src/components/home/latest-posts.tsx'), 'utf8')
  assert.match(latestPosts, /fetchPostsFromDb/)

  const servicesPage = fs.readFileSync(path.join(ROOT, 'src/app/(marketing)/services/page.tsx'), 'utf8')
  assert.match(servicesPage, /getServicesContent/)

  const aboutPage = fs.readFileSync(path.join(ROOT, 'src/app/(marketing)/about/page.tsx'), 'utf8')
  assert.match(aboutPage, /getAboutContent/)
})

test('8. Tối ưu hiệu năng & Dọn code dư thừa: single rate-limiter, middleware fast-path, cache & không link chết', () => {
  const middlewareCode = fs.readFileSync(path.join(ROOT, 'src/middleware.ts'), 'utf8')
  assert.match(middlewareCode, /if \(pathname\.startsWith\('\/api\/'\)\)/)
  assert.match(middlewareCode, /hasSupabaseAuthCookie/)

  const licenseLib = fs.readFileSync(path.join(ROOT, 'src/lib/license.ts'), 'utf8')
  assert.equal(licenseLib.includes('checkRateLimit'), false)

  const communityCode = fs.readFileSync(path.join(ROOT, 'src/app/(marketing)/community/page.tsx'), 'utf8')
  assert.equal(communityCode.includes('/auth/register'), false)

  const contactQuickCode = fs.readFileSync(path.join(ROOT, 'src/components/home/contact-quick.tsx'), 'utf8')
  assert.match(contactQuickCode, /fetch\('\/api\/quote'/)
  assert.equal(contactQuickCode.includes('Placeholder'), false)
})

test('9. Bảo mật trước khi public: không lộ ADMIN_PATH ra client/robots, Cron fail-closed & Quote có rate limit', () => {
  const robotsCode = fs.readFileSync(path.join(ROOT, 'src/app/robots.ts'), 'utf8')
  assert.equal(robotsCode.includes('getAdminBasePath'), false)
  assert.equal(robotsCode.includes('/admin-portal'), false)

  const headerCode = fs.readFileSync(path.join(ROOT, 'src/components/layout/header.tsx'), 'utf8')
  assert.equal(headerCode.includes('NEXT_PUBLIC_ADMIN_PATH'), false)
  assert.equal(headerCode.includes('/quantri-x9k2'), false)

  const accountCode = fs.readFileSync(path.join(ROOT, 'src/app/account/page.tsx'), 'utf8')
  assert.equal(accountCode.includes('NEXT_PUBLIC_ADMIN_PATH'), false)
  assert.equal(accountCode.includes('/quantri-x9k2'), false)

  const cronCode = fs.readFileSync(path.join(ROOT, 'src/app/api/cron/process-orders/route.ts'), 'utf8')
  assert.match(cronCode, /if\s*\(\s*!cronSecret\s*\|\|/)

  const quoteCode = fs.readFileSync(path.join(ROOT, 'src/app/api/quote/route.ts'), 'utf8')
  assert.match(quoteCode, /checkRateLimit/)
})

test('10. License API & SDK: khóa theo sản phẩm (product_id/slug), giới hạn JWT exp theo expires_at & sửa bug SDK', () => {
  // 1. computeTokenTtlSeconds không vượt quá thời hạn thực của license
  assert.equal(computeTokenTtlSeconds(null, 86400), 86400)
  const twoHoursLater = new Date(Date.now() + 2 * 3600 * 1000).toISOString()
  const ttl = computeTokenTtlSeconds(twoHoursLater, 86400)
  assert.ok(ttl > 7000 && ttl <= 7200)

  // 2. matchesProductScope chặn dùng nhầm key giữa các tool
  const lic = { product_id: 'prod-a', products: { id: 'prod-a', slug: 'tool-a' } }
  assert.equal(matchesProductScope(lic, {}), true)
  assert.equal(matchesProductScope(lic, { product_id: 'prod-a', product_slug: 'tool-a' }), true)
  assert.equal(matchesProductScope(lic, { product_id: 'prod-b' }), false)
  assert.equal(matchesProductScope(lic, { product_slug: 'tool-b' }), false)

  // 3. Kiểm tra API & SDK đã đồng bộ product_id/product_slug, VerifyAsync & Python _http_post
  const activateApi = fs.readFileSync(path.join(ROOT, 'src/app/api/license/activate/route.ts'), 'utf8')
  assert.match(activateApi, /matchesProductScope/)
  assert.match(activateApi, /computeTokenTtlSeconds/)
  assert.match(activateApi, /PRODUCT_MISMATCH/)

  const verifyApi = fs.readFileSync(path.join(ROOT, 'src/app/api/license/verify/route.ts'), 'utf8')
  assert.match(verifyApi, /matchesProductScope/)
  assert.match(verifyApi, /computeTokenTtlSeconds/)
  assert.match(verifyApi, /PRODUCT_MISMATCH/)

  const csharpSdk = fs.readFileSync(path.join(ROOT, 'sdk/csharp/DtShopLicense.cs'), 'utf8')
  assert.equal(csharpSdk.includes('res.Success && res.Valid'), false)
  assert.match(csharpSdk, /MachineGuid/)
  assert.match(csharpSdk, /product_slug/)

  const pythonSdk = fs.readFileSync(path.join(ROOT, 'sdk/python/dt_shop_license.py'), 'utf8')
  assert.match(pythonSdk, /DtShopLicenseNetworkError/)
  assert.match(pythonSdk, /MachineGuid/)
  assert.match(pythonSdk, /product_slug/)
})
