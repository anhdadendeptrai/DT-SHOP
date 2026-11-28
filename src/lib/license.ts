import crypto from 'node:crypto'

// Bảng ký tự an toàn: loại bỏ các ký tự dễ nhầm lẫn như 0, O, 1, I, L
const SAFE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

/**
 * Sinh License Key dạng XXXX-XXXX-XXXX-XXXX bằng bộ sinh ngẫu nhiên an toàn (crypto.randomInt)
 */
export function generateSecureLicenseKey(): string {
  const blockSize = 4
  const numBlocks = 4
  const blocks: string[] = []

  for (let b = 0; b < numBlocks; b++) {
    let block = ''
    for (let i = 0; i < blockSize; i++) {
      const randomIndex = crypto.randomInt(0, SAFE_ALPHABET.length)
      block += SAFE_ALPHABET[randomIndex]
    }
    blocks.push(block)
  }

  return blocks.join('-')
}

/**
 * Chuẩn hóa và băm key bằng thuật toán SHA-256
 * Database chỉ lưu mã băm này để bảo vệ chống lộ lọt dữ liệu
 */
export function hashLicenseKey(rawKey: string): string {
  const normalized = rawKey.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  return crypto.createHash('sha256').update(normalized).digest('hex')
}

/**
 * Lấy tiền tố key để hiển thị an toàn trên giao diện (ví dụ: "DT8A-9X2Y")
 */
export function getKeyPrefix(rawKey: string): string {
  const clean = rawKey.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  if (clean.length < 8) return clean
  return `${clean.slice(0, 4)}-${clean.slice(4, 8)}...`
}

/**
 * Sinh mã đơn hàng duy nhất dạng DT-XXXXX (5 ký tự an toàn, bỏ 0, O, 1, I, L)
 * Sử dụng crypto.randomInt để không thể đoán trước
 */
export function generateZaloOrderCode(): string {
  let code = 'DT-'
  for (let i = 0; i < 5; i++) {
    const randomIndex = crypto.randomInt(0, SAFE_ALPHABET.length)
    code += SAFE_ALPHABET[randomIndex]
  }
  return code
}

// -------------------------------------------------------------
// JWT Chữ ký số offline cho Tool
// Sử dụng HMAC-SHA256 thuần Node.js crypto, không cần thư viện bên ngoài
// -------------------------------------------------------------

function base64UrlEncode(str: string): string {
  return Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/')
  while (base64.length % 4) {
    base64 += '='
  }
  return Buffer.from(base64, 'base64').toString('utf8')
}

export interface LicenseJwtPayload {
  license_id: string
  product_id: string
  hwid: string
  expires_at: string | null // null nếu vĩnh viễn
  issued_at: number
  exp: number // timestamp hết hạn của token (cho phép offline trong thời hạn này)
}

/**
 * Ký tạo JWT token xác thực cho tool chạy offline tạm thời
 * Mặc định token có hiệu lực 24 giờ (86400 giây)
 */
export function signLicenseJwt(
  payload: Omit<LicenseJwtPayload, 'issued_at' | 'exp'>,
  secret: string,
  expiresInSeconds: number = 86400
): string {
  const now = Math.floor(Date.now() / 1000)
  const header = { alg: 'HS256', typ: 'JWT' }
  const fullPayload: LicenseJwtPayload = {
    ...payload,
    issued_at: now,
    exp: now + expiresInSeconds,
  }

  const encodedHeader = base64UrlEncode(JSON.stringify(header))
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload))
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')

  return `${encodedHeader}.${encodedPayload}.${signature}`
}

/**
 * Xác thực token JWT của tool
 */
export function verifyLicenseJwt(
  token: string,
  secret: string
): { valid: boolean; payload?: LicenseJwtPayload; reason?: string } {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) {
      return { valid: false, reason: 'INVALID_TOKEN_FORMAT' }
    }

    const [encodedHeader, encodedPayload, signature] = parts
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')

    // So sánh chữ ký an toàn chống timing attack
    const sigBuffer = Buffer.from(signature)
    const expectedSigBuffer = Buffer.from(expectedSignature)
    if (
      sigBuffer.length !== expectedSigBuffer.length ||
      !crypto.timingSafeEqual(sigBuffer, expectedSigBuffer)
    ) {
      return { valid: false, reason: 'INVALID_SIGNATURE' }
    }

    const payload: LicenseJwtPayload = JSON.parse(base64UrlDecode(encodedPayload))
    const now = Math.floor(Date.now() / 1000)

    if (payload.exp < now) {
      return { valid: false, payload, reason: 'TOKEN_EXPIRED' }
    }

    return { valid: true, payload }
  } catch (err) {
    return { valid: false, reason: 'PARSE_ERROR' }
  }
}

/**
 * Giới hạn thời gian sống của JWT offline không bao giờ vượt quá thời hạn thực của License Key
 */
export function computeTokenTtlSeconds(
  expiresAt?: string | null,
  maxSeconds: number = 86400
): number {
  if (!expiresAt) return maxSeconds
  const expiresMs = new Date(expiresAt).getTime()
  if (!Number.isFinite(expiresMs)) return maxSeconds
  const remainingSeconds = Math.floor((expiresMs - Date.now()) / 1000)
  return Math.max(1, Math.min(maxSeconds, remainingSeconds))
}

/**
 * Kiểm tra License Key có thuộc đúng sản phẩm/tool đang yêu cầu hay không.
 * Nếu caller không gửi product_id / product_slug (vd: ô Kiểm tra Key công khai trên trang chủ) thì bỏ qua bước khóa theo tool.
 */
export function matchesProductScope(
  license: {
    product_id?: string | null
    products?: { id?: string | null; slug?: string | null } | null
  },
  expected?: { product_id?: string | null; product_slug?: string | null }
): boolean {
  const expectedId = expected?.product_id?.trim()
  const expectedSlug = expected?.product_slug?.trim()

  if (expectedId && license.product_id !== expectedId) {
    return false
  }
  if (expectedSlug && license.products?.slug !== expectedSlug) {
    return false
  }
  return true
}
