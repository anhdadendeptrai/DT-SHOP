'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { CheckCircle2 } from 'lucide-react'
import type { BudgetRange } from '@/types'
import { BUDGET_LABELS } from '@/types'

const quoteSchema = z.object({
  full_name: z.string().min(2, 'Vui lòng nhập họ tên (ít nhất 2 ký tự)'),
  contact: z.string().min(5, 'Vui lòng nhập Zalo hoặc Email'),
  description: z.string().min(20, 'Mô tả dự án cần ít nhất 20 ký tự'),
  budget: z.enum(['under_1m', '1m_5m', '5m_20m', 'over_20m', 'negotiable'] as const),
  deadline: z.string().optional(),
})

type QuoteFormData = z.infer<typeof quoteSchema>

interface QuoteFormProps {
  serviceSlug: string
  serviceName: string
}

export function QuoteForm({ serviceSlug, serviceName }: QuoteFormProps) {
  const [success, setSuccess] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<QuoteFormData>({
    resolver: zodResolver(quoteSchema),
    defaultValues: { budget: 'negotiable' },
  })

  const onSubmit = async (data: QuoteFormData) => {
    setSubmitError(null)
    try {
      const res = await fetch('/api/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, service_slug: serviceSlug }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setSubmitError(json.error || 'Không thể gửi yêu cầu. Vui lòng thử lại.')
        return
      }
      setSuccess(true)
      reset()
    } catch {
      setSubmitError('Lỗi kết nối máy chủ. Vui lòng thử lại sau.')
    }
  }

  if (success) {
    return (
      <div className="text-center py-12">
        <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold mb-2">Yêu cầu đã được gửi!</h3>
        <p className="text-muted-foreground mb-6">
          Chúng tôi sẽ liên hệ báo giá trong vòng 24 giờ.
        </p>
        <Button variant="outline" onClick={() => setSuccess(false)}>
          Gửi yêu cầu khác
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="full_name">Họ và tên *</Label>
        <Input
          id="full_name"
          placeholder="Nguyễn Văn A"
          {...register('full_name')}
          aria-invalid={!!errors.full_name}
        />
        {errors.full_name && (
          <p className="text-xs text-red-500">{errors.full_name.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact">Zalo / Email *</Label>
        <Input
          id="contact"
          placeholder="0xxx xxx xxx hoặc email@example.com"
          {...register('contact')}
          aria-invalid={!!errors.contact}
        />
        {errors.contact && (
          <p className="text-xs text-red-500">{errors.contact.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Mô tả dự án *</Label>
        <Textarea
          id="description"
          placeholder="Mô tả chi tiết dự án, yêu cầu kỹ thuật, tính năng mong muốn..."
          className="min-h-[120px]"
          {...register('description')}
          aria-invalid={!!errors.description}
        />
        {errors.description && (
          <p className="text-xs text-red-500">{errors.description.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="budget">Ngân sách dự kiến *</Label>
        <select
          id="budget"
          {...register('budget')}
          className="flex h-10 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary dark:bg-surface dark:border-border dark:text-foreground transition-colors"
        >
          {(Object.entries(BUDGET_LABELS) as [BudgetRange, string][]).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="deadline">Thời hạn mong muốn</Label>
        <Input
          id="deadline"
          type="date"
          {...register('deadline')}
        />
      </div>

      {submitError && (
        <p className="text-xs text-red-500 font-medium">{submitError}</p>
      )}

      <Button
        type="submit"
        size="lg"
        className="w-full"
        loading={isSubmitting}
      >
        Nhận báo giá
      </Button>

      <p className="text-xs text-center text-muted-foreground">
        Báo giá hoàn toàn miễn phí trong vòng 24 giờ
      </p>
    </form>
  )
}
