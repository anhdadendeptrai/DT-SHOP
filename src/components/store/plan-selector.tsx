'use client'

import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import type { Plan } from '@/types'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import {
  Check,
  ShieldCheck,
  Download,
  Monitor,
  Sparkles,
  AlertTriangle,
  MessageCircle,
} from 'lucide-react'

interface PlanSelectorProps {
  productId: string
  productName: string
  isFree: boolean
  downloadUrl?: string | null
  plans: Plan[]
}

export function PlanSelector({
  productId,
  isFree,
  downloadUrl,
  plans,
}: PlanSelectorProps) {
  const router = useRouter()
  const pathname = usePathname()
  const sortedPlans = [...plans].sort((a, b) => a.sort_order - b.sort_order)
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    sortedPlans.length > 1 ? sortedPlans[1]?.id ?? sortedPlans[0]?.id : sortedPlans[0]?.id ?? ''
  )

  const [user, setUser] = useState<{ id: string; email: string } | null>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedPlan = sortedPlans.find((p) => p.id === selectedPlanId) ?? sortedPlans[0]

  useEffect(() => {
    const supabase = createClient()
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (data.user) {
          setUser({ id: data.user.id, email: data.user.email || '' })
        }
      })
      .catch(() => {})
  }, [])

  const handleBuyNow = async () => {
    if (!selectedPlan || creating) return

    if (!user) {
      router.push(`/auth/login?redirectTo=${encodeURIComponent(pathname || '/store')}`)
      return
    }

    setCreating(true)
    setError(null)

    try {
      const res = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: productId,
          plan_id: selectedPlan.id,
        }),
      })

      const data = await res.json()

      if (res.status === 401) {
        router.push(`/auth/login?redirectTo=${encodeURIComponent(pathname || '/store')}`)
        return
      }

      if (res.ok && data.success && data.order?.id) {
        router.push(`/account/orders/${data.order.id}?new=1`)
      } else {
        setError(data.error || 'Không thể tạo đơn hàng. Vui lòng thử lại.')
      }
    } catch {
      setError('Lỗi kết nối máy chủ. Vui lòng thử lại.')
    } finally {
      setCreating(false)
    }
  }

  if (isFree) {
    return (
      <Card className="border-border bg-white dark:bg-surface shadow-md sticky top-24">
        <CardContent className="p-6 space-y-6">
          <div className="text-center space-y-2">
            <Badge variant="success" className="px-3 py-1 text-xs">
              Miễn phí hoàn toàn
            </Badge>
            <div className="text-3xl font-black text-green-600 dark:text-green-400">
              0 ₫
            </div>
            <p className="text-xs text-muted-foreground">
              Tải về và sử dụng ngay không cần key kích hoạt
            </p>
          </div>

          <Button
            size="lg"
            className="w-full gap-2 text-base font-bold bg-green-600 hover:bg-green-700 text-white"
            asChild
          >
            <a href={downloadUrl || '#'} target="_blank" rel="noopener noreferrer">
              <Download className="h-5 w-5" />
              Tải mã nguồn miễn phí
            </a>
          </Button>

          <div className="pt-4 border-t border-border space-y-2.5 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-green-500 shrink-0" />
              <span>Sử dụng cho mục đích cá nhân và thương mại</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="h-4 w-4 text-green-500 shrink-0" />
              <span>Mã nguồn mở đầy đủ tài liệu</span>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-border bg-white dark:bg-surface shadow-xl sticky top-24 overflow-hidden">
      <div className="py-2.5 px-4 text-xs font-bold flex items-center justify-between bg-primary/10 text-primary border-b border-primary/20">
        <div className="flex items-center gap-1.5">
          <MessageCircle className="h-3.5 w-3.5" />
          <span>Đặt đơn & Chốt giao dịch trực tiếp qua Zalo DT SHOP</span>
        </div>
      </div>

      <CardContent className="p-6 space-y-6">
        <div>
          <span className="text-xs uppercase font-bold text-primary tracking-wider block mb-1">
            Bảng giá gói bản quyền
          </span>
          <h3 className="text-xl font-bold text-foreground">Chọn gói phù hợp</h3>
        </div>

        {/* Plan options */}
        <div className="space-y-3">
          {sortedPlans.map((plan) => {
            const isSelected = plan.id === selectedPlanId
            const isPopular = plan.duration_days === 30

            return (
              <div
                key={plan.id}
                onClick={() => setSelectedPlanId(plan.id)}
                className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  isSelected
                    ? 'border-primary bg-primary/5 dark:bg-primary/10'
                    : 'border-border hover:border-border/80 bg-white dark:bg-surface'
                }`}
              >
                {isPopular && (
                  <span className="absolute -top-2.5 right-4 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-white shadow-sm">
                    Phổ biến nhất
                  </span>
                )}

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div
                        className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                          isSelected
                            ? 'border-primary bg-primary text-white'
                            : 'border-muted-foreground'
                        }`}
                      >
                        {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </div>
                      <span className="font-bold text-sm text-foreground">
                        {plan.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground pl-6">
                      <span className="flex items-center gap-1">
                        <Monitor className="h-3 w-3" />
                        Tối đa {plan.max_devices} máy
                      </span>
                      <span>•</span>
                      <span>
                        {plan.duration_days === 0
                          ? 'Vĩnh viễn'
                          : `${plan.duration_days} ngày`}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-base font-black text-primary">
                      {formatCurrency(plan.price)}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-xs flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Selected Plan Summary & Buy Button */}
        <div className="space-y-3 pt-1">
          {selectedPlan && (
            <div className="flex items-center justify-between text-sm py-2.5 px-3.5 rounded-xl bg-surface dark:bg-dark border border-border">
              <span className="text-muted-foreground">Giá gói đã chọn:</span>
              <span className="text-xl font-black text-primary">
                {formatCurrency(selectedPlan.price)}
              </span>
            </div>
          )}

          <Button
            size="lg"
            className="w-full h-12 text-base font-bold shadow-md bg-primary hover:bg-primary-hover text-white"
            onClick={handleBuyNow}
            disabled={creating}
          >
            <Sparkles className="h-4 w-4 mr-2" />
            {creating
              ? 'Đang tạo đơn hàng...'
              : user
              ? 'Mua ngay'
              : 'Đăng nhập Google để Mua ngay'}
          </Button>

          <p className="text-[11px] text-center text-muted-foreground">
            Sau khi bấm Mua ngay, hệ thống tạo mã đơn và hiển thị mã QR Zalo chính thức của DT SHOP.
          </p>
        </div>

        {/* Guarantees */}
        <div className="space-y-2.5 pt-4 border-t border-border text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
            <span>Chỉ giao dịch qua tài khoản Zalo chính thức của DT SHOP</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-primary shrink-0" />
            <span>Hỗ trợ cài đặt, cấp key và bảo hành 1-1 qua Zalo</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-primary shrink-0" />
            <span>Hạn sử dụng key tính từ lúc bạn nhập key lần đầu vào tool</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
