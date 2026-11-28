import crypto from 'node:crypto'

/**
 * Lấy khóa mã hóa 32 bytes (AES-256) cho License Key và Secret 2FA
 */
function getEncryptionKey(): Buffer {
  const secret =
    process.env.KEY_ENCRYPTION_SECRET ||
    process.env.STOCK_ENCRYPTION_KEY ||
    process.env.LICENSE_JWT_SECRET ||
    'dt-shop-default-encryption-secret-key-32-chars'

  return crypto.createHash('sha256').update(secret).digest()
}

/**
 * Mã hóa chuỗi bằng AES-256-GCM (iv:authTag:cipherHex)
 */
export function encryptText(plainText: string): string {
  if (!plainText) return ''
  const iv = crypto.randomBytes(12)
  const key = getEncryptionKey()
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)

  let encrypted = cipher.update(plainText, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  const authTag = cipher.getAuthTag().toString('hex')

  return `${iv.toString('hex')}:${authTag}:${encrypted}`
}

/**
 * Giải mã chuỗi AES-256-GCM
 */
export function decryptText(cipherPayload: string): string {
  if (!cipherPayload) return ''
  try {
    const parts = cipherPayload.split(':')
    if (parts.length !== 3) {
      return cipherPayload
    }

    const [ivHex, authTagHex, encryptedHex] = parts
    const iv = Buffer.from(ivHex, 'hex')
    const authTag = Buffer.from(authTagHex, 'hex')
    const key = getEncryptionKey()

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
    decipher.setAuthTag(authTag)

    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8')
    decrypted += decipher.final('utf8')

    return decrypted
  } catch (err) {
    console.error('Lỗi giải mã AES-256-GCM:', err)
    return ''
  }
}
