'use client'

import { useState, useEffect, use } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { ORDER_STATUS_LABELS, type OrderStatus } from '@/types'
import {
  Check,
  Copy,
  MessageCircle,
  QrCode,
  ShieldAlert,
  ArrowLeft,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  Key,
} from 'lucide-react'

export default function OrderDetailCompletionPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id: orderId } = use(params)
  const router = useRouter()
  const searchParams = useSearchParams()
  const isNew = searchParams.get('new') === '1'

  const [loading, setLoading] = useState(true)
  const [order, setOrder] = useState<any | null>(null)
  const [zalo, setZalo] = useState<any | null>(null)
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedMsg, setCopiedMsg] = useState(false)
  const [copiedDelivered, setCopiedDelivered] = useState(false)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const res = await fetch(`/api/account/orders?id=${encodeURIComponent(orderId)}`)
        if (res.status === 401) {
          router.push(`/auth/login?redirectTo=/account/orders/${orderId}`)
          return
        }
        const data = await res.json()
        if (res.ok && data.order) {
          setOrder(data.order)
          setZalo(data.zalo)
        }
      } catch {} finally {
        setLoading(false)
      }
    }
    load()
  }, [orderId, router])

  const copyText = (text: string, setter: (v: boolean) => void) => {
    navigator.clipboard.writeText(text)
    setter(true)
    setTimeout(() => setter(false), 2000)
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center py-20">
          <div className="text-center space-y-3">
            <RefreshCw className="h-8 w-8 animate-spin text-primary mx-auto" />
            <p className="text-xs text-muted-foreground font-semibold">Đang tải thông tin đơn hàng...</p>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center py-20 px-4">
          <div className="text-center space-y-4">
            <h1 className="text-xl font-bold text-foreground">Không tìm thấy đơn hàng</h1>
            <Button asChild size="sm">
              <Link href="/account/orders">Quay lại danh sách đơn</Link>
            </Button>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  const status = order.status as OrderStatus
  const statusLabel = ORDER_STATUS_LABELS[status] || order.status

  return (
    <div className="flex min-h-screen flex-col bg-surface/30 dark:bg-dark">
      <Header />
      <main className="flex-1 py-10 px-4 md:px-6">
        <div className="container mx-auto max-w-3xl space-y-6 animate-fade-in">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm" asChild className="gap-1.5 -ml-2">
              <Link href="/account/orders">
                <ArrowLeft className="h-4 w-4" />
                Đơn hàng của tôi
              </Link>
            </Button>
            <Badge
              variant={
                status === 'completed'
                  ? 'success'
                  : status === 'cancelled'
                  ? 'destructive'
                  : status === 'delivered'
                  ? 'default'
                  : 'warning'
              }
              className="text-xs font-bold px-3 py-1"
            >
              {statusLabel}
            </Badge>
          </div>

          {isNew && status === 'pending_contact' && (
            <div className="p-4 rounded-2xl bg-green-500/10 border border-green-500/30 text-green-700 dark:text-green-300 text-sm font-semibold flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
              <span>Đơn hàng đã được tạo thành công! Làm theo 3 bước bên dưới để hoàn tất qua Zalo.</span>
            </div>
          )}

          {/* Màn hình Hoàn tất đơn hàng */}
          <Card className="border-border bg-white dark:bg-surface shadow-xl overflow-hidden">
            <CardHeader className="p-6 md:p-8 border-b border-border bg-surface/40 text-center space-y-3">
              <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Hoàn tất đơn hàng • Mã đơn của bạn
              </span>

              <div className="flex items-center justify-center gap-3">
                <span className="text-3xl md:text-4xl font-black font-mono tracking-wider text-primary select-all">
                  {order.payment_code}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyText(order.payment_code, setCopiedCode)}
                  className="gap-1.5"
                >
                  {copiedCode ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                  {copiedCode ? 'Đã chép' : 'Sao chép'}
                </Button>
              </div>

              <div className="text-sm text-foreground font-semibold">
                {order.products?.name}
                {order.plans?.name ? ` – ${order.plans.name}` : ''} •{' '}
                <strong className="text-primary">{formatCurrency(order.amount)}</strong>
              </div>
              <div className="text-xs text-muted-foreground">
                Đặt lúc {formatDate(order.created_at)}
              </div>
            </CardHeader>

            <CardContent className="p-6 md:p-8 space-y-6">
              {/* Nếu đơn đã bàn giao hoặc hoàn tất -> hiển thị nội dung đã giao */}
              {order.delivered_content && (
                <div className="p-5 rounded-2xl bg-green-500/5 border border-green-500/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-green-700 dark:text-green-400 flex items-center gap-2">
                      <Key className="h-4 w-4" />
                      Thông tin / License Key đã bàn giao:
                    </h3>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyText(order.delivered_content, setCopiedDelivered)}
                      className="h-7 text-xs gap-1"
                    >
                      {copiedDelivered ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedDelivered ? 'Đã chép' : 'Sao chép'}
                    </Button>
                  </div>
                  <pre className="p-3.5 rounded-xl bg-white dark:bg-dark border border-border font-mono text-xs text-foreground whitespace-pre-wrap select-all">
                    {order.delivered_content}
                  </pre>
                  <Button size="sm" variant="outline" asChild className="gap-1.5">
                    <Link href="/account">
                      <Key className="h-3.5 w-3.5 text-primary" />
                      Mở Kho License Key của tôi
                    </Link>
                  </Button>
                </div>
              )}

              {/* Khu vực QR Zalo & tin nhắn mẫu */}
              {status !== 'cancelled' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  {/* Cột ảnh QR Zalo */}
                  <div className="md:col-span-5 flex flex-col items-center justify-center p-5 rounded-2xl bg-surface border border-border space-y-3">
                    {zalo?.qr_url ? (
                      <img
                        src={zalo.qr_url}
                        alt="Mã QR Zalo DT SHOP"
                        className="w-52 h-52 object-contain rounded-xl border border-border bg-white p-2"
                      />
                    ) : (
                      <div className="w-48 h-48 rounded-xl border border-dashed border-border flex flex-col items-center justify-center text-center p-4 space-y-2 text-muted-foreground">
                        <QrCode className="h-10 w-10 text-primary/60" />
                        <span className="text-xs">
                          Bấm nút &quot;Mở Zalo&quot; bên cạnh để nhắn tin trực tiếp với SĐT{' '}
                          <strong className="text-foreground">{zalo?.phone}</strong>
                        </span>
                      </div>
                    )}

                    <Button asChild className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold gap-2">
                      <a href={zalo?.url || '#'} target="_blank" rel="noopener noreferrer">
                        <MessageCircle className="h-4 w-4" />
                        Mở Zalo ({zalo?.phone})
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                  </div>

                  {/* Cột tin nhắn mẫu & hướng dẫn 3 bước */}
                  <div className="md:col-span-7 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-foreground">
                          Tin nhắn mẫu gửi qua Zalo:
                        </label>
                        <Button
                          size="sm"
                          onClick={() => copyText(zalo?.sample_message || '', setCopiedMsg)}
                          className="h-7 text-xs gap-1.5"
                        >
                          {copiedMsg ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedMsg ? 'Đã sao chép tin nhắn' : 'Sao chép tin nhắn mẫu'}
                        </Button>
                      </div>
                      <div className="p-3.5 rounded-xl bg-surface border border-border text-xs text-foreground leading-relaxed select-all">
                        {zalo?.sample_message}
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <span className="text-xs font-bold text-foreground block">
                        Hướng dẫn 3 bước nhận hàng nhanh:
                      </span>
                      <ol className="space-y-1.5 text-xs text-muted-foreground list-decimal list-inside">
                        <li>
                          <strong className="text-foreground">Mở Zalo quét mã QR</strong> hoặc bấm nút &quot;Mở Zalo&quot;.
                        </li>
                        <li>
                          <strong className="text-foreground">Dán và gửi tin nhắn mẫu</strong> kèm mã đơn <span className="font-mono font-bold text-primary">{order.payment_code}</span>.
                        </li>
                        <li>
                          <strong className="text-foreground">Thanh toán và nhận hàng</strong> (Key bản quyền sẽ hiện ngay trong &quot;Kho key của tôi&quot;).
                        </li>
                      </ol>
                    </div>
                  </div>
                </div>
              )}

              {/* Cảnh báo chính thức */}
              <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300 flex items-start gap-3">
                <ShieldAlert className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <strong className="block text-sm">
                    Chỉ giao dịch qua tài khoản Zalo chính thức của DT SHOP
                  </strong>
                  <p className="leading-relaxed">
                    Số Zalo chính thức duy nhất: <strong>{zalo?.phone}</strong>. Tuyệt đối không chuyển tiền hoặc nhận file từ bất kỳ tài khoản Zalo, Facebook hay cá nhân nào khác tự xưng là nhân viên DT SHOP. Đơn hàng &quot;Chờ liên hệ&quot; sẽ tự động hủy sau {zalo?.auto_cancel_hours || 24} giờ nếu chưa được xử lý.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  )
}
