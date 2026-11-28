'use client'

import { AlertTriangle } from 'lucide-react'

interface MigrationNoticeProps {
  visible: boolean
}

export function MigrationNotice({ visible }: MigrationNoticeProps) {
  if (!visible) return null

  return (
    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs space-y-1.5">
      <div className="font-bold flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span>Cần chạy SQL Migration trên Supabase để lưu chỉnh sửa</span>
      </div>
      <p className="leading-relaxed">
        Bảng <code className="font-mono font-bold">public.site_content</code> chưa tồn tại trên Supabase của bạn (hệ thống đang hiển thị dữ liệu mặc định). Hãy mở <strong>Supabase Dashboard → SQL Editor</strong> và chạy file{' '}
        <code className="font-mono font-bold">
          supabase/migrations/20261129000000_cms_services_about_and_blog.sql
        </code>{' '}
        để kích hoạt lưu trữ.
      </p>
    </div>
  )
}
