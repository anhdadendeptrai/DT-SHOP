'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ORDER_STATUS_LABELS, type OrderStatus } from '@/types'
import {
  Key,
  Download,
  Monitor,
  Trash2,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ShoppingBag,
  Shield,
  Copy,
  Check,
  Eye,
  EyeOff,
  RefreshCw,
} from 'lucide-react'

export default function AccountPage() {
  const router = useRouter()
  const [user, setUser] = useState<{ id: string; email: string; full_name?: string; role?: string } | null>(null)
  const [adminPath, setAdminPath] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const [licenses, setLicenses] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [activeTab, setActiveTab] = useState<'keys' | 'orders'>('keys')

  const [selectedLicenseForDevices, setSelectedLicenseForDevices] = useState<any | null>(null)
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null)
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null)
  const [revealedKeyIds, setRevealedKeyIds] = useState<Record<string, boolean>>({})

  const loadAccountData = async () => {
    const supabase = createClient()
    try {
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser()

      if (!authUser) {
        router.push('/auth/login?redirectTo=/account')
        return
      }

      const { data: rawProfile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single()

      const profile = rawProfile as unknown as { full_name?: string | null; role?: string } | null

      const role = profile?.role || 'user'
      setUser({
        id: authUser.id,
        email: authUser.email || '',
        full_name: profile?.full_name || authUser.email?.split('@')[0],
        role,
      })

      if (role === 'admin') {
        fetch('/api/auth/admin-entry')
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.adminPath) setAdminPath(data.adminPath)
          })
          .catch(() => {})
      }

      const [licRes, ordRes] = await Promise.all([
        fetch('/api/account/licenses'),
        fetch('/api/account/orders'),
      ])

      const licData = await licRes.json()
      if (licData.licenses) {
        setLicenses(licData.licenses)
      }

      const ordData = await ordRes.json()
      if (ordData.orders) {
        setOrders(ordData.orders)
      }
    } catch (err) {
      console.error('Lỗi tải dữ liệu tài khoản:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAccountData()
  }, [])

  const handleDeactivateDevice = async (activationId: string, licenseId: string) => {
    if (!confirm('Bạn có chắc chắn muốn gỡ thiết bị này khỏi key? Bạn có thể kích hoạt lại trên máy tính khác sau khi gỡ.')) {
      return
    }

    setDeactivatingId(activationId)
    try {
      const res = await fetch('/api/account/deactivate-device', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activation_id: activationId, license_id: licenseId }),
      })

      const data = await res.json()
      if (res.ok && data.success) {
        await loadAccountData()
        setSelectedLicenseForDevices((prev: any) =>
          prev
            ? {
                ...prev,
                activations: prev.activations.filter((a: any) => a.id !== activationId),
              }
            : null
        )
      } else {
        alert(data.error || 'Không thể gỡ thiết bị')
      }
    } catch {
      alert('Lỗi kết nối máy chủ')
    } finally {
      setDeactivatingId(null)
    }
  }

  const handleCopyKey = (id: string, keyValue: string) => {
    navigator.clipboard.writeText(keyValue)
    setCopiedKeyId(id)
    setTimeout(() => setCopiedKeyId(null), 2000)
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 py-20 text-center space-y-4">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-primary border-r-transparent" />
          <p className="text-sm text-muted-foreground font-medium">Đang tải thông tin tài khoản...</p>
        </main>
        <Footer />
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="flex min-h-screen flex-col bg-surface/30 dark:bg-dark">
      <Header />
      <main className="flex-1 py-10 px-4 md:px-6">
        <div className="container mx-auto max-w-6xl space-y-8">
          {/* User Greeting */}
          <div className="bg-white dark:bg-surface p-6 md:p-8 rounded-3xl border border-border shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-extrabold text-foreground">
                  Chào, {user.full_name}
                </h1>
                {user.role === 'admin' && (
                  <Badge variant="primary-soft" className="text-xs">
                    Admin
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm" variant="outline" asChild className="gap-2">
                <Link href="/account/orders">
                  <Clock className="h-4 w-4 text-primary" />
                  Đơn hàng của tôi ({orders.length})
                </Link>
              </Button>
              {user.role === 'admin' && adminPath && (
                <Button size="sm" asChild className="gap-2">
                  <Link href={adminPath}>
                    <Shield className="h-4 w-4" />
                    Trang Quản trị Admin
                  </Link>
                </Button>
              )}
              <Button size="sm" variant="outline" asChild className="gap-2">
                <Link href="/store">
                  <ShoppingBag className="h-4 w-4" />
                  Mua thêm tool
                </Link>
              </Button>
            </div>
          </div>

          {/* Tab Buttons */}
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <button
              onClick={() => setActiveTab('keys')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === 'keys'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface'
              }`}
            >
              <Key className="h-4 w-4" />
              Kho License Key của tôi ({licenses.length})
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === 'orders'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface'
              }`}
            >
              <Clock className="h-4 w-4" />
              Lịch sử đơn hàng ({orders.length})
            </button>
          </div>

          {/* TAB 1: KHO LICENSE KEY */}
          {activeTab === 'keys' && (
            <div className="space-y-6">
              {licenses.length === 0 ? (
                <Card className="border-border bg-white dark:bg-surface p-12 text-center space-y-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface dark:bg-dark text-muted-foreground mx-auto">
                    <Key className="h-8 w-8" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-bold text-lg text-foreground">Bạn chưa sở hữu License Key nào</h3>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto">
                      Sau khi đặt đơn và liên hệ Zalo shop, Admin sẽ tạo và cấp key trực tiếp vào tài khoản của bạn tại đây.
                    </p>
                  </div>
                  <Button asChild>
                    <Link href="/store">Xem danh sách Tool ngay</Link>
                  </Button>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {licenses.map((lic) => {
                    const isExpired =
                      lic.status === 'expired' ||
                      (lic.expires_at && new Date(lic.expires_at).getTime() < Date.now())
                    const isLocked = lic.status === 'locked'
                    const isUnused = !lic.activated_at && !isLocked && !isExpired
                    const isRevealed = Boolean(revealedKeyIds[lic.id])
                    const displayKey = lic.full_key || lic.key_prefix

                    return (
                      <Card key={lic.id} className="border-border bg-white dark:bg-surface shadow-sm hover:shadow-md transition-shadow">
                        <CardHeader className="p-6 pb-3 flex flex-row items-start justify-between border-b border-border">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-base text-foreground">
                                {lic.product?.name || 'Tool MMO'}
                              </h3>
                              <Badge variant="outline" className="text-[10px]">
                                v{lic.product?.version || '1.0'}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {lic.plan?.name ||
                                (lic.duration_days === 0
                                  ? 'Gói vĩnh viễn'
                                  : `Thời hạn ${lic.duration_days} ngày`)}
                            </p>
                          </div>

                          {isLocked ? (
                            <Badge variant="destructive" className="gap-1">
                              <AlertTriangle className="h-3 w-3" /> Đã khóa
                            </Badge>
                          ) : isExpired ? (
                            <Badge variant="warning" className="gap-1">
                              <Clock className="h-3 w-3" /> Hết hạn
                            </Badge>
                          ) : isUnused ? (
                            <Badge variant="secondary" className="gap-1">
                              <Clock className="h-3 w-3" /> Chưa dùng
                            </Badge>
                          ) : (
                            <Badge variant="success" className="gap-1">
                              <CheckCircle2 className="h-3 w-3" /> Đang dùng
                            </Badge>
                          )}
                        </CardHeader>

                        <CardContent className="p-6 space-y-4">
                          {/* License Key display */}
                          <div className="p-3 rounded-xl bg-surface dark:bg-dark border border-border flex items-center justify-between gap-2">
                            <div>
                              <span className="text-[10px] text-muted-foreground block uppercase font-bold tracking-wider">
                                Mã License Key
                              </span>
                              <span className="font-mono font-bold text-sm text-foreground tracking-wider">
                                {isRevealed ? displayKey : lic.key_prefix}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              {lic.full_key && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    setRevealedKeyIds((prev) => ({
                                      ...prev,
                                      [lic.id]: !prev[lic.id],
                                    }))
                                  }
                                  className="h-8 px-2 text-xs gap-1"
                                >
                                  {isRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                  {isRevealed ? 'Ẩn' : 'Hiện key'}
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleCopyKey(lic.id, displayKey)}
                                className="h-8 gap-1 text-xs"
                              >
                                {copiedKeyId === lic.id ? (
                                  <Check className="h-3.5 w-3.5 text-green-500" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                                {copiedKeyId === lic.id ? 'Đã chép' : 'Sao chép'}
                              </Button>
                            </div>
                          </div>

                          {/* Expiry and devices info */}
                          <div className="grid grid-cols-2 gap-4 text-xs">
                            <div className="p-3 rounded-xl bg-surface/50 dark:bg-dark/50 border border-border">
                              <span className="text-muted-foreground block mb-0.5">Hạn sử dụng</span>
                              <strong className="text-foreground font-semibold">
                                {lic.duration_days === 0
                                  ? 'Vĩnh viễn'
                                  : lic.expires_at
                                  ? formatDate(lic.expires_at)
                                  : `Còn ${lic.duration_days} ngày (tính từ lúc nhập vào tool)`}
                              </strong>
                            </div>
                            <div className="p-3 rounded-xl bg-surface/50 dark:bg-dark/50 border border-border">
                              <span className="text-muted-foreground block mb-0.5">Thiết bị kích hoạt</span>
                              <strong className="text-foreground font-semibold">
                                {lic.activations?.length || 0} / {lic.max_devices} máy
                              </strong>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex flex-wrap items-center gap-2 pt-2">
                            {lic.product?.download_url && (
                              <Button size="sm" asChild className="flex-1 gap-1.5">
                                <a href={lic.product.download_url} target="_blank" rel="noopener noreferrer">
                                  <Download className="h-4 w-4" />
                                  Tải bản mới nhất
                                </a>
                              </Button>
                            )}

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedLicenseForDevices(lic)}
                              className="flex-1 gap-1.5"
                            >
                              <Monitor className="h-4 w-4" />
                              Quản lý máy ({lic.activations?.length || 0})
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: LỊCH SỬ ĐƠN HÀNG */}
          {activeTab === 'orders' && (
            <Card className="border-border bg-white dark:bg-surface shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs md:text-sm">
                  <thead className="bg-surface dark:bg-dark border-b border-border text-muted-foreground font-semibold">
                    <tr>
                      <th className="p-4">Mã đơn</th>
                      <th className="p-4">Sản phẩm & Gói</th>
                      <th className="p-4">Giá</th>
                      <th className="p-4">Thời gian</th>
                      <th className="p-4">Trạng thái</th>
                      <th className="p-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {orders.length > 0 ? (
                      orders.map((ord) => {
                        const st = ord.status as OrderStatus
                        return (
                          <tr key={ord.id} className="hover:bg-surface/50 transition-colors">
                            <td className="p-4 font-mono font-bold text-primary">
                              {ord.payment_code}
                            </td>
                            <td className="p-4">
                              <strong className="text-foreground block">{ord.products?.name || 'Sản phẩm'}</strong>
                              <span className="text-xs text-muted-foreground">{ord.plans?.name}</span>
                            </td>
                            <td className="p-4 font-bold text-foreground">
                              {formatCurrency(ord.amount)}
                            </td>
                            <td className="p-4 text-xs text-muted-foreground">
                              {formatDate(ord.created_at)}
                            </td>
                            <td className="p-4">
                              <Badge
                                variant={
                                  st === 'completed'
                                    ? 'success'
                                    : st === 'cancelled'
                                    ? 'destructive'
                                    : st === 'delivered'
                                    ? 'default'
                                    : 'warning'
                                }
                              >
                                {ORDER_STATUS_LABELS[st] || ord.status}
                              </Badge>
                            </td>
                            <td className="p-4 text-right">
                              <Button size="sm" variant="outline" asChild className="h-7 text-xs">
                                <Link href={`/account/orders/${ord.id}`}>Xem chi tiết</Link>
                              </Button>
                            </td>
                          </tr>
                        )
                      })
                    ) : (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-muted-foreground">
                          Chưa có lịch sử đơn hàng nào.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>

        {/* Modal Quản lý thiết bị */}
        {selectedLicenseForDevices && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
            <Card className="w-full max-w-lg border-border bg-white dark:bg-surface shadow-2xl">
              <CardHeader className="p-6 pb-4 border-b border-border flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-bold text-foreground">
                    Thiết bị đã kích hoạt
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Key: <span className="font-mono font-bold text-foreground">{selectedLicenseForDevices.key_prefix}</span> (Tối đa {selectedLicenseForDevices.max_devices} máy)
                  </p>
                </div>
                <button
                  onClick={() => setSelectedLicenseForDevices(null)}
                  className="text-muted-foreground hover:text-foreground text-sm font-bold px-2 py-1"
                >
                  ✕
                </button>
              </CardHeader>

              <CardContent className="p-6 space-y-4">
                {selectedLicenseForDevices.activations?.length > 0 ? (
                  <div className="space-y-3">
                    {selectedLicenseForDevices.activations.map((act: any) => (
                      <div
                        key={act.id}
                        className="p-3.5 rounded-xl bg-surface dark:bg-dark border border-border flex items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <Monitor className="h-4 w-4 text-primary shrink-0" />
                            <strong className="text-xs font-bold text-foreground truncate">
                              {act.device_name}
                            </strong>
                          </div>
                          <p className="text-[11px] font-mono text-muted-foreground truncate">
                            HWID: {act.hwid}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            Hoạt động gần nhất: {formatDate(act.last_seen)}
                          </p>
                        </div>

                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 h-8 px-2.5 text-xs shrink-0 gap-1"
                          disabled={deactivatingId === act.id}
                          onClick={() => handleDeactivateDevice(act.id, selectedLicenseForDevices.id)}
                        >
                          {deactivatingId === act.id ? (
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          Gỡ máy
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    Chưa có máy tính nào kích hoạt key này.
                  </div>
                )}

                <div className="pt-2 flex justify-end">
                  <Button variant="outline" size="sm" onClick={() => setSelectedLicenseForDevices(null)}>
                    Đóng
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
