'use client'

import { useState, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { GoogleIcon } from '@/components/icons'
import { Key, ShieldCheck, Download, ArrowLeft, AlertCircle } from 'lucide-react'

function LoginForm() {
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get('redirectTo') ?? '/account'
  const errorParam = searchParams.get('error')

  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(
    errorParam ? 'Đăng nhập không thành công. Vui lòng thử lại.' : null
  )

  const handleGoogleLogin = async () => {
    try {
      setLoading(true)
      setErrorMessage(null)
      const supabase = createClient()
      const origin = window.location.origin

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${origin}/api/auth/callback?next=${encodeURIComponent(redirectTo)}`,
        },
      })

      if (error) {
        setErrorMessage(error.message)
        setLoading(false)
      }
    } catch {
      setErrorMessage('Không thể kết nối dịch vụ xác thực. Vui lòng thử lại sau.')
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md space-y-6">
      {/* Header / Brand */}
      <div className="text-center space-y-2">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-2">
          <img
            src="/images/logo-icon.png"
            alt="DT SHOP Logo"
            className="h-10 w-10 rounded-xl object-contain shadow-sm"
          />
          <span className="text-2xl font-black tracking-tight text-foreground">
            SHOP
          </span>
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Đăng nhập tài khoản
        </h1>
        <p className="text-sm text-muted-foreground">
          Sử dụng tài khoản Google để truy cập nhanh chóng, an toàn, không cần mật khẩu.
        </p>
      </div>

      {/* Card đăng nhập */}
      <Card className="border-border bg-white dark:bg-surface shadow-lg">
        <CardContent className="p-6 md:p-8 space-y-6">
          {errorMessage && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 dark:bg-red-900/20 dark:border-red-800 flex items-center gap-2.5 text-sm text-red-600 dark:text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full h-12 text-base font-medium flex items-center justify-center gap-3 border-border hover:bg-surface dark:hover:bg-dark transition-all"
            onClick={handleGoogleLogin}
            loading={loading}
          >
            <GoogleIcon className="h-5 w-5" />
            <span>Tiếp tục với Google</span>
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white dark:bg-surface px-2 text-muted-foreground">
                Quyền lợi tài khoản
              </span>
            </div>
          </div>

          <div className="space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-3">
              <Key className="h-4 w-4 text-primary shrink-0" />
              <span>Quản lý kho license key và gỡ đổi máy chủ động</span>
            </div>
            <div className="flex items-center gap-3">
              <Download className="h-4 w-4 text-primary shrink-0" />
              <span>Tải tool và các bản cập nhật phần mềm mới nhất</span>
            </div>
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
              <span>Bảo mật tuyệt đối qua Google OAuth, không lo lộ pass</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Footer link */}
      <div className="text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại trang chủ
        </Link>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface dark:bg-dark px-4 py-12">
      <Suspense
        fallback={
          <div className="text-center py-12 text-sm text-muted-foreground">
            Đang tải trang đăng nhập...
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  )
}
