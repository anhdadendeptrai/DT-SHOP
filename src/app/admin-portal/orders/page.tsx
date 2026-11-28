'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { formatCurrency, formatDate } from '@/lib/utils'
import { useAdminBasePath } from '@/components/admin/admin-layout-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ORDER_STATUS_LABELS, type OrderStatus } from '@/types'
import {
  ShoppingBag,
  Search,
  RefreshCw,
  ArrowRight,
  BellRing,
} from 'lucide-react'

export default function AdminOrdersPage() {
  const adminBase = useAdminBasePath()
  const searchParams = useSearchParams()
  const initialStatus = searchParams.get('status') || 'all'

  const [orders, setOrders] = useState<any[]>([])
  const [pendingCount, setPendingCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(initialStatus)

  const loadOrders = async () => {
    setLoading(true)
    try {
      const res = await fetch(
        `/api/admin/orders?search=${encodeURIComponent(search)}&status=${statusFilter}`
      )
      const data = await res.json()
      if (data.orders) {
        setOrders(data.orders)
        setPendingCount(data.pendingCount || 0)
      }
    } catch {} finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [statusFilter])

  const makeUrl = (path: string) => (!adminBase ? path : `${adminBase}${path}`)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-foreground flex items-center gap-2.5">
            <ShoppingBag className="h-6 w-6 text-primary" />
            Quản lý Đơn hàng
            {pendingCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-red-600 text-white animate-pulse">
                {pendingCount} Chờ liên hệ
              </span>
            )}
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Đơn &quot;Chờ liên hệ&quot; mới nhất luôn hiển thị trên đầu với màu đỏ nổi bật. Bấm vào đơn để xử lý hoặc tạo key giao ngay.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={loadOrders} className="gap-2">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </Button>
      </div>

      {/* Bộ lọc trạng thái nhanh + Tìm kiếm */}
      <Card className="border-border bg-white dark:bg-surface">
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: 'all', label: 'Tất cả' },
              { key: 'pending_contact', label: `Chờ liên hệ (${pendingCount})` },
              { key: 'processing', label: 'Đang xử lý' },
              { key: 'delivered', label: 'Đã giao' },
              { key: 'completed', label: 'Hoàn tất' },
              { key: 'cancelled', label: 'Đã hủy' },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  statusFilter === tab.key
                    ? tab.key === 'pending_contact'
                      ? 'bg-red-600 text-white shadow-sm'
                      : 'bg-primary text-white shadow-sm'
                    : 'bg-surface text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              loadOrders()
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm theo mã đơn DT-XXXXX, email hoặc tên khách..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-10 text-xs"
              />
            </div>
            <Button type="submit" size="sm" className="h-10 px-4">
              Tìm
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Bảng đơn hàng */}
      <Card className="border-border bg-white dark:bg-surface shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface dark:bg-dark border-b border-border font-bold uppercase text-muted-foreground">
              <tr>
                <th className="p-3.5">Mã đơn</th>
                <th className="p-3.5">Khách hàng</th>
                <th className="p-3.5">Sản phẩm & Gói</th>
                <th className="p-3.5">Giá</th>
                <th className="p-3.5">Thời gian đặt</th>
                <th className="p-3.5">Trạng thái</th>
                <th className="p-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-muted-foreground">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
                    Đang tải danh sách đơn hàng...
                  </td>
                </tr>
              ) : orders.length > 0 ? (
                orders.map((o) => {
                  const isPending = o.status === 'pending_contact'
                  const st = o.status as OrderStatus
                  return (
                    <tr
                      key={o.id}
                      className={`transition-colors ${
                        isPending
                          ? 'bg-red-500/10 hover:bg-red-500/15 border-l-4 border-l-red-600'
                          : 'hover:bg-surface/50'
                      }`}
                    >
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5">
                          {isPending && <BellRing className="h-3.5 w-3.5 text-red-600 animate-pulse" />}
                          <span className={`font-mono font-black ${isPending ? 'text-red-600 dark:text-red-400' : 'text-foreground'}`}>
                            {o.payment_code}
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="text-foreground font-semibold block">
                          {o.profiles?.full_name || 'Khách hàng'}
                        </span>
                        <span className="text-[11px] text-muted-foreground">{o.profiles?.email}</span>
                      </td>
                      <td className="p-3.5">
                        <strong className="text-foreground block">{o.products?.name || 'Sản phẩm'}</strong>
                        <span className="text-[11px] text-muted-foreground">{o.plans?.name}</span>
                      </td>
                      <td className="p-3.5 font-black text-primary text-sm">
                        {formatCurrency(o.amount)}
                      </td>
                      <td className="p-3.5 text-muted-foreground">
                        {formatDate(o.created_at)}
                      </td>
                      <td className="p-3.5">
                        <Badge
                          variant={
                            isPending
                              ? 'destructive'
                              : st === 'completed'
                              ? 'success'
                              : st === 'delivered'
                              ? 'default'
                              : st === 'cancelled'
                              ? 'outline'
                              : 'secondary'
                          }
                        >
                          {ORDER_STATUS_LABELS[st] || o.status}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-right">
                        <Button size="sm" variant={isPending ? 'default' : 'outline'} asChild className="h-8 text-xs gap-1">
                          <Link href={makeUrl(`/orders/${o.id}`)}>
                            {isPending ? 'Xử lý ngay' : 'Chi tiết'}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted-foreground">
                    Không tìm thấy đơn hàng nào.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
