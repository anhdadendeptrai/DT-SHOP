'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Key, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react'
import { cn } from '@/lib/utils'

type VerifyStatus = 'idle' | 'loading' | 'valid' | 'expired' | 'invalid'

interface VerifyResult {
  status: VerifyStatus
  message: string
  product_name?: string | null
  expires_at?: string | null
}

function formatKey(value: string): string {
  const cleaned = value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  const chunks = cleaned.match(/.{1,4}/g) ?? []
  return chunks.slice(0, 4).join('-')
}

export function KeyChecker() {
  const [key, setKey] = useState('')
  const [result, setResult] = useState<VerifyResult | null>(null)
  const [status, setStatus] = useState<VerifyStatus>('idle')

  const handleKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setKey(formatKey(e.target.value))
    setResult(null)
    setStatus('idle')
  }

  const handleVerify = async () => {
    if (key.replace(/-/g, '').length < 16) return
    setStatus('loading')
    setResult(null)

    try {
      const res = await fetch('/api/license/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      })
      const data = await res.json() as {
        valid: boolean
        status: string
        message: string
        product_name?: string | null
        expires_at?: string | null
      }

      const mappedStatus: VerifyStatus =
        data.status === 'active' ? 'valid' : data.status === 'expired' ? 'expired' : 'invalid'
      setStatus(mappedStatus)
      setResult({
        status: mappedStatus,
        message: data.message,
        product_name: data.product_name,
        expires_at: data.expires_at,
      })
    } catch {
      setStatus('invalid')
      setResult({ status: 'invalid', message: 'Không thể kết nối máy chủ. Thử lại sau.' })
    }
  }

  const statusConfig = {
    valid: {
      icon: CheckCircle2,
      color: 'text-green-600 dark:text-green-400',
      bg: 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800',
      badge: 'success' as const,
      label: 'Hợp lệ',
    },
    expired: {
      icon: AlertTriangle,
      color: 'text-yellow-600 dark:text-yellow-400',
      bg: 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800',
      badge: 'warning' as const,
      label: 'Hết hạn',
    },
    invalid: {
      icon: XCircle,
      color: 'text-red-600 dark:text-red-400',
      bg: 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800',
      badge: 'destructive' as const,
      label: 'Không hợp lệ',
    },
  }

  return (
    <section className="bg-surface dark:bg-dark py-16">
      <div className="container mx-auto px-4 md:px-6 max-w-xl">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Key className="h-6 w-6 text-primary" />
            </span>
          </div>
          <h2 className="text-2xl font-bold mb-2">Kiểm tra License Key</h2>
          <p className="text-muted-foreground text-sm">
            Nhập key của bạn để xác minh tình trạng và thời hạn sử dụng.
          </p>
        </div>

        <div className="flex gap-2">
          <Input
            value={key}
            onChange={handleKeyChange}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            className="font-mono text-center tracking-widest uppercase text-base h-12"
            maxLength={19}
            aria-label="Nhập license key"
          />
          <Button
            onClick={handleVerify}
            loading={status === 'loading'}
            disabled={key.replace(/-/g, '').length < 16}
            size="lg"
          >
            Kiểm tra
          </Button>
        </div>

        {result && status !== 'loading' && status !== 'idle' && (() => {
          const cfg = statusConfig[status as keyof typeof statusConfig]
          const Icon = cfg.icon
          return (
            <div
              className={cn(
                'mt-4 p-4 rounded-xl border flex items-start gap-3 animate-fade-in',
                cfg.bg
              )}
            >
              <Icon className={cn('h-5 w-5 mt-0.5 shrink-0', cfg.color)} />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant={cfg.badge}>{cfg.label}</Badge>
                  {result.product_name && (
                    <span className="text-sm font-medium">{result.product_name}</span>
                  )}
                </div>
                <p className="text-sm text-foreground">{result.message}</p>
                {result.expires_at && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Hết hạn:{' '}
                    {new Intl.DateTimeFormat('vi-VN', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                    }).format(new Date(result.expires_at))}
                  </p>
                )}
              </div>
            </div>
          )
        })()}
      </div>
    </section>
  )
}
