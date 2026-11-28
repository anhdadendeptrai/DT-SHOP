/**
 * Quản lý token phiên Admin bằng Web Crypto API (HMAC-SHA256)
 * Tương thích 100% cả Edge Runtime (middleware) lẫn Node.js Runtime.
 */

const SESSION_SECRET =
  process.env.LICENSE_JWT_SECRET ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  'dt-shop-admin-session-secret-salt-2026'

export interface AdminSessionData {
  userId: string
  email: string
  totpVerified: boolean
  lastActive: number
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
}

function fromBase64Url(str: string): Uint8Array {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/')
  while (base64.length % 4) base64 += '='
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

async function getHmacKey(): Promise<CryptoKey> {
  const encoder = new TextEncoder()
  return globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(SESSION_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

function toHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let hex = ''
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0')
  }
  return hex
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

/**
 * Tạo token phiên admin có chữ ký HMAC-SHA256 kèm timestamp hoạt động
 */
export async function createAdminSessionToken(data: AdminSessionData): Promise<string> {
  const encoder = new TextEncoder()
  const payload = JSON.stringify(data)
  const encodedPayload = toBase64Url(encoder.encode(payload))
  const key = await getHmacKey()
  const signature = await globalThis.crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(payload)
  )
  return `${encodedPayload}.${toHex(signature)}`
}

/**
 * Xác thực token phiên admin và kiểm tra giới hạn 30 phút không hoạt động
 */
export async function verifyAdminSessionToken(
  token?: string | null
): Promise<AdminSessionData | null> {
  if (!token) return null
  try {
    const [encodedPayload, receivedHmac] = token.split('.')
    if (!encodedPayload || !receivedHmac) return null

    const decoder = new TextDecoder()
    const encoder = new TextEncoder()
    const payload = decoder.decode(fromBase64Url(encodedPayload))

    const key = await getHmacKey()
    const sigBuf = await globalThis.crypto.subtle.sign(
      'HMAC',
      key,
      encoder.encode(payload)
    )
    const expectedHmac = toHex(sigBuf)

    if (!timingSafeHexEqual(expectedHmac, receivedHmac)) {
      return null
    }

    const data: AdminSessionData = JSON.parse(payload)

    // Tự động hết hạn sau 30 phút bất hoạt
    const IDLE_LIMIT_MS = 30 * 60 * 1000
    if (Date.now() - data.lastActive > IDLE_LIMIT_MS) {
      return null
    }

    return data
  } catch {
    return null
  }
}
