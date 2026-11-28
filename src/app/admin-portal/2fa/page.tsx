'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminBasePath } from '@/components/admin/admin-layout-client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ShieldCheck, Key, Lock, Copy, Check, ArrowRight, AlertTriangle, RefreshCw } from 'lucide-react'

export default function Admin2FAPage() {
  const router = useRouter()
  const adminBasePath = useAdminBasePath()
  const adminHomeUrl = adminBasePath || '/'
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [isEnabled, setIsEnabled] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  // Verification state
  const [code, setCode] = useState('')

  // Setup state
  const [setupData, setSetupData] = useState<{
    secret: string
    qrUri: string
    backupCodes: string[]
  } | null>(null)
  const [copiedSecret, setCopiedSecret] = useState(false)
  const [copiedBackup, setCopiedBackup] = useState(false)

  // 1. Kiểm tra trạng thái 2FA
  const checkStatus = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/2fa')
      const data = await res.json()
      if (res.ok) {
        setIsEnabled(Boolean(data.enabled))
        if (!data.enabled) {
          // Tự động khởi tạo setup
          initSetup()
        }
      }
    } catch (err) {
      console.error('Lỗi kiểm tra 2FA:', err)
    } finally {
      setLoading(false)
    }
  }

  // 2. Khởi tạo setup
  const initSetup = async () => {
    try {
      const res = await fetch('/api/admin/2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'setup' }),
      })
      const data = await res.json()
      if (res.ok) {
        setSetupData(data)
      }
    } catch (err) {
      console.error('Lỗi setup 2FA:', err)
    }
  }

  useEffect(() => {
    checkStatus()
  }, [])

  // 3. Xử lý xác thực đăng nhập
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim()) return

    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', code: code.trim() }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setSuccessMsg('Xác thực thành công! Đang chuyển hướng vào bảng điều khiển...')
        setTimeout(() => {
          router.push(adminHomeUrl)
          router.refresh()
        }, 1000)
      } else {
        setError(data.error || 'Mã xác thực không hợp lệ')
      }
    } catch {
      setError('Lỗi kết nối máy chủ')
    } finally {
      setSubmitting(false)
    }
  }

  // 4. Xử lý kích hoạt 2FA lần đầu
  const handleEnable = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!code.trim()) return

    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'enable', code: code.trim() }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setSuccessMsg('Kích hoạt 2FA thành công! Đang chuyển hướng...')
        setIsEnabled(true)
        setTimeout(() => {
          router.push(adminHomeUrl)
          router.refresh()
        }, 1000)
      } else {
        setError(data.error || 'Mã không đúng')
      }
    } catch {
      setError('Lỗi kết nối máy chủ')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-[500px] flex items-center justify-center">
        <div className="space-y-4 text-center">
          <RefreshCw className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="text-sm text-muted-foreground font-medium">Đang kiểm tra bảo mật phiên quản trị...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto py-8 px-4 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-2xl bg-primary/10 text-primary mb-2">
          <ShieldCheck className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-black tracking-tight text-foreground">
          Bảo mật 2 Lớp (TOTP 2FA)
        </h1>
        <p className="text-sm text-muted-foreground">
          Khu vực quản trị DT SHOP bắt buộc xác thực 2FA. Phiên làm việc tự động khóa sau 30 phút không hoạt động.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-green-500 text-sm flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {isEnabled ? (
        // Màn hình xác thực đăng nhập
        <Card className="border-border bg-white dark:bg-surface shadow-md">
          <CardHeader>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Lock className="h-4 w-4 text-primary" />
              Nhập mã xác thực 6 số
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground">
                  Mã từ Google Authenticator / Authy (hoặc Mã dự phòng):
                </label>
                <Input
                  type="text"
                  placeholder="000 000"
                  maxLength={10}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  autoFocus
                  className="text-center font-mono text-2xl tracking-widest font-black h-14"
                />
              </div>

              <Button type="submit" disabled={submitting || !code.trim()} className="w-full gap-2">
                {submitting ? 'Đang xác thực...' : 'Xác thực & Vào Admin'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        // Màn hình kích hoạt lần đầu
        <Card className="border-border bg-white dark:bg-surface shadow-md">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Key className="h-4 w-4 text-primary" />
                Thiết lập 2FA lần đầu
              </CardTitle>
              <Badge variant="warning">Chưa kích hoạt</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {setupData && (
              <>
                <div className="space-y-3">
                  <span className="text-xs font-bold text-foreground block">
                    Bước 1: Quét mã QR bằng ứng dụng Google Authenticator hoặc Authy
                  </span>
                  <div className="p-4 bg-white rounded-2xl border border-border flex items-center justify-center">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                        setupData.qrUri
                      )}`}
                      alt="TOTP QR Code"
                      className="w-44 h-44 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] text-muted-foreground">Hoặc nhập Secret Key thủ công:</span>
                    <div className="flex items-center gap-2">
                      <Input readOnly value={setupData.secret} className="font-mono text-xs" />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          navigator.clipboard.writeText(setupData.secret)
                          setCopiedSecret(true)
                          setTimeout(() => setCopiedSecret(false), 2000)
                        }}
                      >
                        {copiedSecret ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">
                      Mã dự phòng khẩn cấp (Lưu lại đề phòng mất điện thoại):
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => {
                        navigator.clipboard.writeText(setupData.backupCodes.join('\n'))
                        setCopiedBackup(true)
                        setTimeout(() => setCopiedBackup(false), 2000)
                      }}
                    >
                      {copiedBackup ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                      Sao chép
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 p-3 bg-surface rounded-xl font-mono text-xs text-muted-foreground">
                    {setupData.backupCodes.map((c) => (
                      <span key={c} className="font-semibold text-foreground">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleEnable} className="space-y-3 pt-2 border-t border-border">
                  <span className="text-xs font-bold text-foreground block">
                    Bước 2: Nhập mã 6 số từ app để hoàn tất kích hoạt:
                  </span>
                  <div className="flex gap-2">
                    <Input
                      placeholder="000000"
                      maxLength={6}
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      className="text-center font-mono text-lg font-bold"
                    />
                    <Button type="submit" disabled={submitting || code.length < 6}>
                      {submitting ? 'Đang kích hoạt...' : 'Kích hoạt 2FA'}
                    </Button>
                  </div>
                </form>
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
