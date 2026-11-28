'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Settings,
  Save,
  Upload,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  QrCode,
} from 'lucide-react'

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testingTelegram, setTestingTelegram] = useState(false)

  const [zaloPhone, setZaloPhone] = useState('')
  const [zaloUrl, setZaloUrl] = useState('')
  const [zaloQrUrl, setZaloQrUrl] = useState('')
  const [messageTemplate, setMessageTemplate] = useState('')
  const [autoCancelHours, setAutoCancelHours] = useState(24)
  const [telegramEnabled, setTelegramEnabled] = useState(true)

  const [toast, setToast] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const res = await fetch('/api/admin/settings')
        const data = await res.json()
        if (res.ok && data.settings) {
          setZaloPhone(data.settings.zalo_phone || '')
          setZaloUrl(data.settings.zalo_url || '')
          setZaloQrUrl(data.settings.zalo_qr_url || '')
          setMessageTemplate(data.settings.message_template || '')
          setAutoCancelHours(Number(data.settings.auto_cancel_hours || 24))
          setTelegramEnabled(data.settings.telegram_enabled !== false)
        }
      } catch {} finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const handleQrFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 900 * 1024) {
      setErrorMsg('Ảnh mã QR quá lớn (vui lòng chọn ảnh dưới 900KB)')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setZaloQrUrl(reader.result)
        setErrorMsg(null)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErrorMsg(null)
    setToast(null)

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          zalo_phone: zaloPhone,
          zalo_url: zaloUrl,
          zalo_qr_url: zaloQrUrl || null,
          message_template: messageTemplate,
          auto_cancel_hours: Number(autoCancelHours),
          telegram_enabled: telegramEnabled,
        }),
      })

      const data = await res.json()
      if (res.ok && data.success) {
        setToast(data.message)
      } else {
        setErrorMsg(data.error || 'Không thể lưu cấu hình')
      }
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ')
    } finally {
      setSaving(false)
    }
  }

  const handleTestTelegram = async () => {
    setTestingTelegram(true)
    setErrorMsg(null)
    setToast(null)
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test_telegram' }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setToast(data.message)
      } else {
        setErrorMsg(data.error || 'Gửi thử Telegram thất bại')
      }
    } catch {
      setErrorMsg('Lỗi kết nối')
    } finally {
      setTestingTelegram(false)
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center text-muted-foreground text-xs">
        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
        Đang tải cài đặt...
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-black text-foreground flex items-center gap-2.5">
          <Settings className="h-6 w-6 text-primary" />
          Cài đặt Zalo & Hệ thống
        </h1>
        <p className="text-xs text-muted-foreground mt-1">
          Tùy chỉnh ảnh QR Zalo, số điện thoại, mẫu tin nhắn cho khách và thời gian tự hủy đơn quá hạn.
        </p>
      </div>

      {toast && (
        <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Zalo QR & Contact */}
        <Card className="border-border bg-white dark:bg-surface">
          <CardHeader className="p-5 pb-3 border-b border-border">
            <CardTitle className="text-sm font-bold">Thông tin tài khoản Zalo chính thức</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Số điện thoại Zalo:</label>
                <Input
                  value={zaloPhone}
                  onChange={(e) => {
                    setZaloPhone(e.target.value)
                    const clean = e.target.value.replace(/\D/g, '')
                    if (clean) setZaloUrl(`https://zalo.me/${clean}`)
                  }}
                  placeholder="0987654321"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Link mở Zalo trực tiếp:</label>
                <Input
                  value={zaloUrl}
                  onChange={(e) => setZaloUrl(e.target.value)}
                  placeholder="https://zalo.me/0987654321"
                  className="text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center pt-2">
              <div className="md:col-span-4 flex flex-col items-center p-4 rounded-2xl bg-surface border border-border">
                {zaloQrUrl ? (
                  <img
                    src={zaloQrUrl}
                    alt="QR Zalo hiện tại"
                    className="w-40 h-40 object-contain rounded-xl bg-white p-2 border border-border"
                  />
                ) : (
                  <div className="w-40 h-40 flex flex-col items-center justify-center text-muted-foreground text-xs text-center gap-2">
                    <QrCode className="h-8 w-8 opacity-50" />
                    <span>Chưa có ảnh QR Zalo</span>
                  </div>
                )}
              </div>

              <div className="md:col-span-8 space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">
                    Tải lên ảnh mã QR Zalo mới (PNG/JPG dưới 900KB):
                  </label>
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-surface hover:bg-surface/80 text-xs font-bold cursor-pointer">
                    <Upload className="h-4 w-4 text-primary" />
                    Chọn ảnh từ máy tính
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleQrFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">
                    Hoặc dán URL ảnh QR Zalo:
                  </label>
                  <Input
                    value={zaloQrUrl}
                    onChange={(e) => setZaloQrUrl(e.target.value)}
                    placeholder="https://... hoặc data:image/..."
                    className="text-xs font-mono"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Mẫu tin nhắn & Tự hủy đơn */}
        <Card className="border-border bg-white dark:bg-surface">
          <CardHeader className="p-5 pb-3 border-b border-border">
            <CardTitle className="text-sm font-bold">Mẫu tin nhắn & Tự động hóa</CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">Mẫu tin nhắn gửi cho khách:</label>
              <textarea
                rows={3}
                value={messageTemplate}
                onChange={(e) => setMessageTemplate(e.target.value)}
                className="w-full p-3 rounded-xl border border-border bg-surface text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <p className="text-[11px] text-muted-foreground">
                Các biến được tự động thay thế:{' '}
                <code className="text-primary">[MÃ ĐƠN]</code>,{' '}
                <code className="text-primary">[Tên sản phẩm - gói]</code>,{' '}
                <code className="text-primary">[giá]</code>,{' '}
                <code className="text-primary">[email]</code>.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">
                  Tự động hủy đơn &quot;Chờ liên hệ&quot; sau (giờ):
                </label>
                <Input
                  type="number"
                  min={1}
                  max={720}
                  value={autoCancelHours}
                  onChange={(e) => setAutoCancelHours(Math.max(1, Number(e.target.value)))}
                  className="text-xs font-bold"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-foreground block">
                  Thông báo Telegram khi có đơn mới:
                </label>
                <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-surface border border-border">
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={telegramEnabled}
                      onChange={(e) => setTelegramEnabled(e.target.checked)}
                      className="rounded border-border"
                    />
                    Bật gửi Telegram Bot
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleTestTelegram}
                    disabled={testingTelegram}
                    className="h-7 text-xs gap-1"
                  >
                    <Send className="h-3 w-3" />
                    {testingTelegram ? 'Đang gửi...' : 'Gửi thử'}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Button type="submit" disabled={saving} className="gap-2 px-6">
          <Save className="h-4 w-4" />
          {saving ? 'Đang lưu cài đặt...' : 'Lưu tất cả cài đặt'}
        </Button>
      </form>
    </div>
  )
}
