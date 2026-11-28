'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { ORDER_STATUS_LABELS, type OrderStatus } from '@/types'
import {
  ShoppingBag,
  RefreshCw,
  ChevronRight,
  ArrowRight,
  MessageCircle,
  Key,
} from 'lucide-react'

function getStatusBadgeVariant(status: OrderStatus) {
  switch (status) {
    case 'pending_contact':
      return 'warning'
    case 'processing':
      return 'secondary'
    case 'delivered':
      return 'default'
    case 'completed':
      return 'success'
    case 'cancelled':
      return 'destructive'
    default:
      return 'outline'
  }
}

export default function AccountOrdersPage() {
  const router = useRouter()
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const loadOrders = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/account/orders')
      if (res.status === 401) {
        router.push('/auth/login?redirectTo=/account/orders')
        return
      }
      const data = await res.json()
      if (res.ok && data.orders) {
        setOrders(data.orders)
      }
    } catch (err) {
      console.error('Lỗi tải đơn hàng:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [])

  return (
    <div className="flex min-h-screen flex-col bg-surface/30 dark:bg-dark">
      <Header />
      <main className="flex-1 py-10 px-4 md:px-6">
        <div className="container mx-auto max-w-5xl space-y-8 animate-fade-in">
          <nav className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground">Trang chủ</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/account" className="hover:text-foreground">Tài khoản</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-foreground font-semibold">Đơn hàng của tôi</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-foreground flex items-center gap-2.5">
                <ShoppingBag className="h-6 w-6 text-primary" />
                Đơn hàng của tôi
              </h1>
              <p className="text-xs text-muted-foreground mt-1">
                Theo dõi mã đơn, trạng thái xử lý qua Zalo và nội dung/key đã được bàn giao
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" asChild className="gap-1.5">
                <Link href="/account">
                  <Key className="h-4 w-4 text-primary" />
                  Kho key của tôi
                </Link>
              </Button>
              <Button variant="outline" size="sm" onClick={loadOrders} className="gap-2">
                <RefreshCw className="h-4 w-4" />
                Làm mới
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-16 text-muted-foreground">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                Đang tải danh sách đơn hàng...
              </div>
            ) : orders.length === 0 ? (
              <Card className="border-border bg-white dark:bg-surface text-center py-16">
                <CardContent className="space-y-3">
                  <div className="p-4 rounded-full bg-primary/10 text-primary w-14 h-14 mx-auto flex items-center justify-center">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                  <h3 className="font-bold text-foreground">Bạn chưa có đơn hàng nào</h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    Khám phá kho tool MMO và source code chất lượng cao tại cửa hàng DT SHOP.
                  </p>
                  <Button asChild size="sm">
                    <Link href="/store">Xem Cửa hàng ngay</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              orders.map((order) => {
                const status = order.status as OrderStatus
                const statusLabel = ORDER_STATUS_LABELS[status] || order.status

                return (
                  <Card
                    key={order.id}
                    className="border-border bg-white dark:bg-surface shadow-sm hover:border-primary/40 transition-all"
                  >
                    <CardContent className="p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono font-black text-base text-primary">
                            {order.payment_code}
                          </span>
                          <Badge variant={getStatusBadgeVariant(status)} className="text-xs font-bold">
                            {statusLabel}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(order.created_at)}
                          </span>
                        </div>

                        <h3 className="font-bold text-base text-foreground">
                          {order.products?.name || 'Sản phẩm DT SHOP'}
                        </h3>

                        <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3">
                          <span>Gói: {order.plans?.name || 'Mặc định'}</span>
                          <span>•</span>
                          <span className="font-bold text-foreground">
                            {formatCurrency(order.amount)}
                          </span>
                        </div>

                        {order.delivered_content && (
                          <div className="mt-2 p-3 rounded-xl bg-surface border border-border text-xs font-mono text-foreground whitespace-pre-wrap">
                            {order.delivered_content}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button size="sm" asChild className="gap-1.5">
                          <Link href={`/account/orders/${order.id}`}>
                            {status === 'pending_contact' ? (
                              <>
                                <MessageCircle className="h-4 w-4" />
                                Xem QR Zalo & Gửi đơn
                              </>
                            ) : (
                              <>
                                Chi tiết đơn
                                <ArrowRight className="h-4 w-4" />
                              </>
                            )}
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
