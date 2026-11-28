'use client'

import { useState, useEffect, use } from 'react'
import Link from 'next/link'
import { formatCurrency, formatDate } from '@/lib/utils'
import { useAdminBasePath } from '@/components/admin/admin-layout-client'
import { ORDER_STATUS_LABELS, type OrderStatus } from '@/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  ArrowLeft,
  Key,
  Copy,
  Check,
  Save,
  PackageCheck,
  RefreshCw,
  User,
  History,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: orderId } = use(params)
  const adminBase = useAdminBasePath()
  const makeUrl = (path: string) => (!adminBase ? path : `${adminBase}${path}`)

  const [loading, setLoading] = useState(true)
  const [order, setOrder] = useState<any | null>(null)
  const [assignedLicense, setAssignedLicense] = useState<any | null>(null)
  const [logs, setLogs] = useState<any[]>([])

  // Form States
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus>('pending_contact')
  const [adminNote, setAdminNote] = useState('')
  const [deliveredContent, setDeliveredContent] = useState('')
  const [durationDays, setDurationDays] = useState<number>(30)
  const [maxDevices, setMaxDevices] = useState<number>(1)

  const [saving, setSaving] = useState(false)
  const [generatedKey, setGeneratedKey] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const loadDetail = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`)
      const data = await res.json()
      if (res.ok && data.order) {
        setOrder(data.order)
        setSelectedStatus(data.order.status)
        setAdminNote(data.order.admin_note || '')
        setDeliveredContent(data.order.delivered_content || '')
        setDurationDays(Number(data.order.plans?.duration_days ?? 30))
        setMaxDevices(Number(data.order.plans?.max_devices ?? 1))
        setAssignedLicense(data.assignedLicense || null)
        if (data.assignedLicense?.full_key) {
          setGeneratedKey(data.assignedLicense.full_key)
        }
        setLogs(data.logs || [])
      }
    } catch {} finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDetail()
  }, [orderId])

  const showToast = (msg: string) => {
    setToast(msg)
    setErrorMsg(null)
    setTimeout(() => setToast(null), 5000)
  }

  const handleSaveStatusAndNote = async () => {
    setSaving(true)
    setErrorMsg(null)
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: selectedStatus,
          admin_note: adminNote,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        showToast(data.message)
        window.dispatchEvent(new Event('dt-admin-orders-updated'))
        loadDetail()
      } else {
        setErrorMsg(data.error || 'Không thể cập nhật đơn')
      }
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ')
    } finally {
      setSaving(false)
    }
  }

  const handleGenerateKeyAndDeliver = async () => {
    setSaving(true)
    setErrorMsg(null)
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_key_and_deliver',
          duration_days: Number(durationDays),
          max_devices: Number(maxDevices),
          admin_note: adminNote,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setGeneratedKey(data.full_key)
        showToast(data.message)
        window.dispatchEvent(new Event('dt-admin-orders-updated'))
        loadDetail()
      } else {
        setErrorMsg(data.error || 'Không thể tạo key và giao')
      }
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ')
    } finally {
      setSaving(false)
    }
  }

  const handleManualDeliver = async () => {
    if (!deliveredContent.trim()) {
      setErrorMsg('Vui lòng nhập nội dung đã bàn giao (tài khoản, link tải, ghi chú bàn giao...)')
      return
    }
    setSaving(true)
    setErrorMsg(null)
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'mark_manual_delivered',
          delivered_content: deliveredContent.trim(),
          admin_note: adminNote,
        }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        showToast(data.message)
        window.dispatchEvent(new Event('dt-admin-orders-updated'))
        loadDetail()
      } else {
        setErrorMsg(data.error || 'Lỗi bàn giao đơn')
      }
    } catch {
      setErrorMsg('Lỗi kết nối máy chủ')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center text-muted-foreground text-xs">
        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
        Đang tải chi tiết đơn hàng...
      </div>
    )
  }

  if (!order) {
    return (
      <div className="py-16 text-center space-y-3">
        <p className="text-sm text-muted-foreground">Không tìm thấy đơn hàng.</p>
        <Button asChild size="sm">
          <Link href={makeUrl('/orders')}>Quay lại danh sách</Link>
        </Button>
      </div>
    )
  }

  const isKeyProduct = order.products?.category === 'mmo-tool'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" asChild className="gap-1.5">
            <Link href={makeUrl('/orders')}>
              <ArrowLeft className="h-4 w-4" />
              Danh sách đơn
            </Link>
          </Button>
          <div>
            <h1 className="text-xl md:text-2xl font-black text-foreground flex items-center gap-2">
              Đơn hàng <span className="font-mono text-primary">{order.payment_code}</span>
            </h1>
            <p className="text-xs text-muted-foreground">
              Đặt lúc {formatDate(order.created_at)}
            </p>
          </div>
        </div>

        <Badge
          variant={
            order.status === 'pending_contact'
              ? 'destructive'
              : order.status === 'completed'
              ? 'success'
              : order.status === 'delivered'
              ? 'default'
              : 'secondary'
          }
          className="text-xs font-bold px-3 py-1"
        >
          {ORDER_STATUS_LABELS[order.status as OrderStatus] || order.status}
        </Badge>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Cột trái: Thông tin khách, sản phẩm & bàn giao */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="border-border bg-white dark:bg-surface">
            <CardHeader className="p-5 pb-3 border-b border-border">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                Thông tin Khách hàng & Sản phẩm
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 rounded-xl bg-surface border border-border space-y-1">
                  <span className="text-muted-foreground">Khách hàng</span>
                  <div className="font-bold text-sm text-foreground">
                    {order.profiles?.full_name || 'Khách hàng'}
                  </div>
                  <div className="text-muted-foreground">{order.profiles?.email}</div>
                </div>

                <div className="p-3 rounded-xl bg-surface border border-border space-y-1">
                  <span className="text-muted-foreground">Sản phẩm & Giá</span>
                  <div className="font-bold text-sm text-foreground">
                    {order.products?.name}
                  </div>
                  <div className="text-muted-foreground">
                    {order.plans?.name} •{' '}
                    <strong className="text-primary font-black">{formatCurrency(order.amount)}</strong>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Giao hàng: Nếu là Tool bán theo key -> Nút "Tạo key và giao" */}
          {isKeyProduct && (
            <Card className="border-primary/30 bg-primary/5">
              <CardHeader className="p-5 pb-3 border-b border-primary/20">
                <CardTitle className="text-sm font-bold flex items-center gap-2 text-primary">
                  <Key className="h-4 w-4" />
                  Tạo Key & Giao cho Khách
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                {generatedKey ? (
                  <div className="p-4 rounded-xl bg-white dark:bg-surface border border-green-500/30 space-y-3">
                    <div className="text-xs font-bold text-green-600 dark:text-green-400">
                      ✓ Đã tạo & gắn key vào tài khoản của khách ({order.profiles?.email}):
                    </div>
                    <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-surface border border-border">
                      <code className="font-mono font-black text-base text-primary tracking-wider select-all">
                        {generatedKey}
                      </code>
                      <Button
                        size="sm"
                        onClick={() => {
                          navigator.clipboard.writeText(generatedKey)
                          setCopiedKey(true)
                          setTimeout(() => setCopiedKey(false), 2000)
                        }}
                        className="gap-1.5"
                      >
                        {copiedKey ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        {copiedKey ? 'Đã chép' : 'Sao chép gửi Zalo'}
                      </Button>
                    </div>
                    {assignedLicense && (
                      <div className="text-[11px] text-muted-foreground">
                        Thời hạn:{' '}
                        <strong>
                          {assignedLicense.duration_days === 0
                            ? 'Vĩnh viễn'
                            : `${assignedLicense.duration_days} ngày (tính từ lúc khách nhập key vào tool)`}
                        </strong>{' '}
                        • Tối đa {assignedLicense.max_devices} máy
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1">
                        <label className="font-bold text-foreground">
                          Thời hạn theo gói (ngày, 0 = Vĩnh viễn):
                        </label>
                        <Input
                          type="number"
                          min={0}
                          value={durationDays}
                          onChange={(e) => setDurationDays(Number(e.target.value))}
                          className="h-9 text-xs font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold text-foreground">Số máy tối đa:</label>
                        <Input
                          type="number"
                          min={1}
                          value={maxDevices}
                          onChange={(e) => setMaxDevices(Number(e.target.value))}
                          className="h-9 text-xs font-bold"
                        />
                      </div>
                    </div>

                    <Button
                      onClick={handleGenerateKeyAndDeliver}
                      disabled={saving}
                      className="w-full h-11 font-bold gap-2 bg-primary hover:bg-primary-hover text-white"
                    >
                      <Key className="h-4 w-4" />
                      {saving ? 'Đang tạo key...' : 'Tạo key và giao (Chuyển Đã giao)'}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Bàn giao thủ công khác (Source Code, Tài khoản, Dịch vụ) */}
          <Card className="border-border bg-white dark:bg-surface">
            <CardHeader className="p-5 pb-3 border-b border-border">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <PackageCheck className="h-4 w-4 text-primary" />
                Nội dung đã bàn giao (Hiển thị cho khách)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-3">
              <textarea
                rows={4}
                placeholder="Nhập link tải source code, thông tin tài khoản, hướng dẫn hoặc key đã giao cho khách..."
                value={deliveredContent}
                onChange={(e) => setDeliveredContent(e.target.value)}
                className="w-full p-3 rounded-xl border border-border bg-surface text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <Button
                variant="outline"
                onClick={handleManualDeliver}
                disabled={saving}
                className="gap-1.5 font-bold"
              >
                <PackageCheck className="h-4 w-4 text-green-600" />
                Đánh dấu đã giao
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Cột phải: Đổi trạng thái, Ghi chú nội bộ & Audit log */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="border-border bg-white dark:bg-surface">
            <CardHeader className="p-5 pb-3 border-b border-border">
              <CardTitle className="text-sm font-bold">Xử lý trạng thái & Ghi chú nội bộ</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Trạng thái đơn hàng:</label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value as OrderStatus)}
                  className="w-full h-10 px-3 rounded-xl border border-border bg-surface text-xs font-bold text-foreground"
                >
                  <option value="pending_contact">Chờ liên hệ</option>
                  <option value="processing">Đang xử lý</option>
                  <option value="delivered">Đã giao</option>
                  <option value="completed">Hoàn tất (Tính doanh thu)</option>
                  <option value="cancelled">Đã hủy</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">
                  Ghi chú nội bộ (Khách hàng KHÔNG thấy):
                </label>
                <textarea
                  rows={4}
                  placeholder="Ví dụ: Đã nhận CK 299k qua MBBank lúc 14h05, Zalo khách tên Minh..."
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  className="w-full p-3 rounded-xl border border-border bg-surface text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <Button onClick={handleSaveStatusAndNote} disabled={saving} className="w-full gap-2">
                <Save className="h-4 w-4" />
                {saving ? 'Đang lưu...' : 'Lưu trạng thái & Ghi chú'}
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border bg-white dark:bg-surface">
            <CardHeader className="p-5 pb-3 border-b border-border">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <History className="h-4 w-4 text-primary" />
                Nhật ký xử lý đơn (Audit Log)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-2.5 max-h-64 overflow-y-auto text-xs">
              {logs.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">Chưa có thao tác nào được ghi nhận.</p>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="p-2.5 rounded-lg bg-surface border border-border space-y-0.5">
                    <div className="flex items-center justify-between font-bold text-foreground">
                      <span className="font-mono">{log.action}</span>
                      <span className="text-[10px] text-muted-foreground font-normal">
                        {formatDate(log.created_at)}
                      </span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Bởi: {log.profiles?.email || 'System'}
                    </div>
                    {log.metadata && (
                      <div className="text-[10px] font-mono text-muted-foreground truncate">
                        {JSON.stringify(log.metadata)}
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
