/**
 * Rate Limiter (Sliding Window In-Memory)
 * Lưu ý: Trong môi trường Serverless đa node (Vercel), kết hợp thêm WAF/Upstash nếu lưu lượng lớn.
 */
interface RateRecord {
  timestamps: number[]
}

const store = new Map<string, RateRecord>()

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfterSeconds: number
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now()
  const cutoff = now - windowMs

  let record = store.get(key)
  if (!record) {
    record = { timestamps: [] }
    store.set(key, record)
  }

  // Lọc bỏ các timestamp ngoài cửa sổ thời gian
  record.timestamps = record.timestamps.filter((t) => t > cutoff)

  if (record.timestamps.length >= maxRequests) {
    const oldest = record.timestamps[0]
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    }
  }

  record.timestamps.push(now)

  // Dọn dẹp định kỳ nếu map quá lớn
  if (store.size > 10000) {
    for (const [k, v] of store.entries()) {
      if (v.timestamps.length === 0 || v.timestamps[v.timestamps.length - 1] <= cutoff) {
        store.delete(k)
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - record.timestamps.length),
    retryAfterSeconds: 0,
  }
}

export function resetRateLimitForTesting() {
  store.clear()
}
