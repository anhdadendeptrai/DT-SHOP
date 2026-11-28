import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Home, ArrowLeft } from 'lucide-react'

export const metadata = {
  title: '404 - Không tìm thấy trang | DT SHOP',
  robots: {
    index: false,
    follow: false,
  },
}

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="space-y-2">
          <span className="text-7xl font-black text-primary tracking-tight block">
            404
          </span>
          <h1 className="text-2xl font-extrabold text-foreground">
            Trang không tồn tại
          </h1>
          <p className="text-sm text-muted-foreground">
            Đường dẫn bạn yêu cầu không tồn tại hoặc đã được chuyển sang địa chỉ khác.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button variant="outline" asChild className="w-full sm:w-auto gap-2">
            <Link href="/">
              <Home className="h-4 w-4" />
              Về trang chủ
            </Link>
          </Button>
          <Button asChild className="w-full sm:w-auto gap-2">
            <Link href="/store">
              <ArrowLeft className="h-4 w-4" />
              Xem cửa hàng
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
