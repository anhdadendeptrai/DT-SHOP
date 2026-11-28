import crypto from 'crypto'

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

/**
 * Mã hóa buffer sang chuỗi Base32 chuẩn RFC 4648
 */
export function encodeBase32(buffer: Buffer): string {
  let bits = 0
  let value = 0
  let output = ''

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i]
    bits += 8

    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }

  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31]
  }

  return output
}

/**
 * Giải mã chuỗi Base32 về Buffer
 */
export function decodeBase32(base32: string): Buffer {
  const clean = base32.toUpperCase().replace(/[^A-Z2-7]/g, '')
  let bits = 0
  let value = 0
  const bytes: number[] = []

  for (let i = 0; i < clean.length; i++) {
    const val = BASE32_ALPHABET.indexOf(clean[i])
    if (val === -1) continue

    value = (value << 5) | val
    bits += 5

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }

  return Buffer.from(bytes)
}

/**
 * Sinh secret ngẫu nhiên 20 bytes (160 bits) dạng Base32
 */
export function generateTotpSecret(): string {
  const randomBytes = crypto.randomBytes(20)
  return encodeBase32(randomBytes)
}

/**
 * Tạo URI chuẩn otpauth:// cho Google Authenticator / Authy
 */
export function generateTotpUri({
  secret,
  accountName,
  issuer = 'DT SHOP',
}: {
  secret: string
  accountName: string
  issuer?: string
}): string {
  const encodedIssuer = encodeURIComponent(issuer)
  const encodedAccount = encodeURIComponent(accountName)
  return `otpauth://totp/${encodedIssuer}:${encodedAccount}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`
}

/**
 * Tạo mã TOTP 6 số tại một time counter nhất định (RFC 6238)
 */
function generateCodeForCounter(secret: string, counter: number): string {
  const key = decodeBase32(secret)
  const counterBuffer = Buffer.alloc(8)
  counterBuffer.writeBigInt64BE(BigInt(counter), 0)

  const hmac = crypto.createHmac('sha1', key)
  hmac.update(counterBuffer)
  const digest = hmac.digest()

  const offset = digest[digest.length - 1] & 0xf
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff)

  const otp = binary % 1000000
  return otp.toString().padStart(6, '0')
}

/**
 * Xác thực mã TOTP 6 số từ người dùng (cho phép sai số window step +/- 1)
 */
export function verifyTotpToken(
  token: string,
  secret: string,
  window: number = 1
): boolean {
  if (!token || !secret) return false
  const cleanToken = token.trim().replace(/\s+/g, '')
  if (cleanToken.length !== 6 || !/^\d+$/.test(cleanToken)) return false

  const timeStep = 30
  const currentCounter = Math.floor(Date.now() / 1000 / timeStep)

  for (let errorStep = -window; errorStep <= window; errorStep++) {
    const calculatedCode = generateCodeForCounter(secret, currentCounter + errorStep)
    if (calculatedCode === cleanToken) {
      return true
    }
  }

  return false
}

/**
 * Sinh 8 mã dự phòng (Backup codes) ngẫu nhiên 8 ký tự
 */
export function generateBackupCodes(count: number = 8): string[] {
  const codes: string[] = []
  for (let i = 0; i < count; i++) {
    const raw = crypto.randomBytes(4).toString('hex').toUpperCase()
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4)}`)
  }
  return codes
}
