import Link from 'next/link'
import { headers } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/server'
import { formatCurrency, formatDate } from '@/lib/utils'
import { getAdminBasePath } from '@/lib/admin-config'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ORDER_STATUS_LABELS, type OrderStatus } from '@/types'
import {
  DollarSign,
  Key,
  Users,
  MessageSquare,
  ShoppingBag,
  ArrowRight,
  TrendingUp,
  PlusCircle,
  BellRing,
  Award,
  Settings,
} from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function AdminDashboardPage() {
  const supabase = await createAdminClient()
  const reqHeaders = await headers()
  const host = reqHeaders.get('host') || ''
  const isSubdomain = host.toLowerCase().split(':')[0].startsWith('admin.')
  const adminBase = isSubdomain ? '' : getAdminBasePath()

  let todayRevenue = 0
  let monthRevenue = 0
  let pendingContactCount = 0
  let totalKeys = 0
  let totalUsers = 0
  let pendingQuotes = 0
  let recentOrders: any[] = []
  let topProducts: Array<{ name: string; count: number; revenue: number }> = []

  try {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime()

    // Chạy song song 4 truy vấn độc lập để tăng tốc tải trang Tổng quan
    const [
      { data: allOrders },
      { count: keyCount },
      { count: userCount },
      { count: quoteCount },
    ] = await Promise.all([
      (supabase.from('orders') as any)
        .select(
          'id, amount, status, payment_code, created_at, completed_at, products(id, name), plans(name), profiles(email, full_name)'
        )
        .order('created_at', { ascending: false }),
      (supabase.from('licenses') as any).select('*', { count: 'exact', head: true }),
      (supabase.from('profiles') as any).select('*', { count: 'exact', head: true }),
      (supabase.from('quotes') as any)
        .select('*', { count: 'exact', head: true })
        .eq('status', 'new'),
    ])

    const ordersList = allOrders || []
    pendingContactCount = ordersList.filter((o: any) => o.status === 'pending_contact').length

    const completedOrders = ordersList.filter((o: any) => o.status === 'completed')
    const prodMap = new Map<string, { name: string; count: number; revenue: number }>()

    for (const o of completedOrders) {
      const amt = Number(o.amount || 0)
      const timeRef = new Date(o.completed_at || o.created_at).getTime()
      if (timeRef >= startOfToday) todayRevenue += amt
      if (timeRef >= startOfMonth) monthRevenue += amt

      const pName = o.products?.name || 'Sản phẩm'
      const cur = prodMap.get(pName) || { name: pName, count: 0, revenue: 0 }
      cur.count += 1
      cur.revenue += amt
      prodMap.set(pName, cur)
    }

    topProducts = Array.from(prodMap.values())
      .sort((a, b) => b.count - a.count || b.revenue - a.revenue)
      .slice(0, 5)

    // Sắp xếp đơn mới nhất: Chờ liên hệ lên đầu
    recentOrders = [...ordersList]
      .sort((a: any, b: any) => {
        const ap = a.status === 'pending_contact' ? 0 : 1
        const bp = b.status === 'pending_contact' ? 0 : 1
        if (ap !== bp) return ap - bp
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      })
      .slice(0, 6)

    totalKeys = keyCount || 0
    totalUsers = userCount || 0
    pendingQuotes = quoteCount || 0
  } catch (err) {
    console.warn('Lỗi truy vấn dashboard admin:', err)
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight">
            Tổng quan hệ thống Quản trị
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Theo dõi đơn hàng Zalo, doanh thu hoàn tất và quản lý License Key
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button size="sm" asChild className="gap-1.5 shadow-sm">
            <Link href={`${adminBase}/keys?action=create`}>
              <PlusCircle className="h-4 w-4" />
              Tạo Key mới
            </Link>
          </Button>
          <Button size="sm" variant="outline" asChild className="gap-1.5">
            <Link href={`${adminBase}/settings`}>
              <Settings className="h-4 w-4" />
              Cài đặt Zalo
            </Link>
          </Button>
        </div>
      </div>

      {/* Banner nổi bật khi có đơn Chờ liên hệ */}
      {pendingContactCount > 0 && (
        <Link href={`${adminBase}/orders?status=pending_contact`} className="block">
          <Card className="border-red-600 bg-red-500/10 hover:bg-red-500/15 transition-colors cursor-pointer">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <BellRing className="h-5 w-5 text-red-600 animate-pulse shrink-0" />
                <div>
                  <div className="font-black text-sm text-red-600 dark:text-red-400">
                    Có {pendingContactCount} đơn hàng mới &quot;Chờ liên hệ&quot; cần xử lý ngay!
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Bấm để mở danh sách đơn hàng và cấp key hoặc bàn giao cho khách
                  </div>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 text-red-600 shrink-0" />
            </CardContent>
          </Card>
        </Link>
      )}

      {/* 5 Thẻ KPI chính */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="border-red-500/30 bg-white dark:bg-surface shadow-sm">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-bold uppercase tracking-wider">Chờ liên hệ</span>
              <div className="p-2 rounded-xl bg-red-500/10 text-red-500">
                <BellRing className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-red-600 dark:text-red-400">
              {pendingContactCount}
            </div>
            <span className="text-[11px] text-muted-foreground">Đơn mới đặt qua web</span>
          </CardContent>
        </Card>

        <Card className="border-border bg-white dark:bg-surface shadow-sm">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-bold uppercase tracking-wider">Doanh thu hôm nay</span>
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <DollarSign className="h-4 w-4" />
              </div>
            </div>
            <div className="text-xl md:text-2xl font-black text-primary">
              {formatCurrency(todayRevenue)}
            </div>
            <span className="text-[11px] text-green-600 font-semibold flex items-center gap-1">
              <TrendingUp className="h-3 w-3" /> Đơn Hoàn tất hôm nay
            </span>
          </CardContent>
        </Card>

        <Card className="border-border bg-white dark:bg-surface shadow-sm">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-bold uppercase tracking-wider">Doanh thu tháng</span>
              <div className="p-2 rounded-xl bg-green-500/10 text-green-500">
                <TrendingUp className="h-4 w-4" />
              </div>
            </div>
            <div className="text-xl md:text-2xl font-black text-foreground">
              {formatCurrency(monthRevenue)}
            </div>
            <span className="text-[11px] text-muted-foreground">Tính từ đơn Hoàn tất</span>
          </CardContent>
        </Card>

        <Card className="border-border bg-white dark:bg-surface shadow-sm">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-bold uppercase tracking-wider">Tổng Keys</span>
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-500">
                <Key className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-foreground">{totalKeys}</div>
            <span className="text-[11px] text-muted-foreground">Key đang lưu mã hóa</span>
          </CardContent>
        </Card>

        <Card className="border-border bg-white dark:bg-surface shadow-sm">
          <CardContent className="p-5 space-y-2">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-xs font-bold uppercase tracking-wider">Khách & Báo giá</span>
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-foreground">
              {totalUsers} <span className="text-xs font-semibold text-amber-500">/ {pendingQuotes} lead</span>
            </div>
            <span className="text-[11px] text-muted-foreground">Tài khoản Google / Lead mới</span>
          </CardContent>
        </Card>
      </div>

      {/* Hai cột: Đơn hàng mới nhất & Top sản phẩm */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <Card className="lg:col-span-7 border-border bg-white dark:bg-surface shadow-sm">
          <CardHeader className="p-5 pb-3 border-b border-border flex flex-row items-center justify-between">
            <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-primary" />
              Đơn hàng mới nhất (Ưu tiên Chờ liên hệ)
            </CardTitle>
            <Button variant="ghost" size="sm" asChild className="text-xs gap-1">
              <Link href={`${adminBase}/orders`}>
                Xem tất cả <ArrowRight className="h-3 w-3" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {recentOrders.length > 0 ? (
              <div className="divide-y divide-border text-xs">
                {recentOrders.map((order) => {
                  const isPending = order.status === 'pending_contact'
                  const statusLabel = ORDER_STATUS_LABELS[order.status as OrderStatus] || order.status
                  return (
                    <Link
                      key={order.id}
                      href={`${adminBase}/orders/${order.id}`}
                      className={`p-4 flex items-center justify-between transition-colors ${
                        isPending
                          ? 'bg-red-500/5 hover:bg-red-500/10 border-l-4 border-l-red-600'
                          : 'hover:bg-surface/50'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-foreground">
                            {order.payment_code}
                          </span>
                          <Badge
                            variant={
                              isPending
                                ? 'destructive'
                                : order.status === 'completed'
                                ? 'success'
                                : order.status === 'delivered'
                                ? 'default'
                                : 'secondary'
                            }
                            className="text-[10px] py-0"
                          >
                            {statusLabel}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground">
                          {order.products?.name || 'Sản phẩm'} • {order.profiles?.full_name || order.profiles?.email}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="font-black text-primary text-sm block">
                          {formatCurrency(order.amount)}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatDate(order.created_at)}
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Chưa có đơn hàng nào.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 border-border bg-white dark:bg-surface shadow-sm">
          <CardHeader className="p-5 pb-3 border-b border-border">
            <CardTitle className="text-base font-bold text-foreground flex items-center gap-2">
              <Award className="h-4 w-4 text-primary" />
              Top sản phẩm (Đơn Hoàn tất)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {topProducts.length > 0 ? (
              <div className="divide-y divide-border text-xs">
                {topProducts.map((tp, idx) => (
                  <div key={tp.name} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="h-6 w-6 rounded-full bg-primary/10 text-primary font-black flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="font-bold text-foreground">{tp.name}</div>
                        <div className="text-[11px] text-muted-foreground">{tp.count} đơn hoàn tất</div>
                      </div>
                    </div>
                    <strong className="text-primary font-black">{formatCurrency(tp.revenue)}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
                <MessageSquare className="h-5 w-5 opacity-40" />
                <span>Chưa có đơn Hoàn tất để thống kê top sản phẩm.</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
