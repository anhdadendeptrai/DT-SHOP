import type { Metadata } from 'next'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { ShieldCheck, RefreshCw, AlertCircle, MessageCircle } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Chính sách hoàn tiền',
  description: 'Chính sách hoàn tiền minh bạch cho sản phẩm bàn giao thủ công và License Key tại DT SHOP.',
}

export default function RefundPolicyPage() {
  return (
    <div className="container mx-auto px-4 md:px-6 py-12 max-w-4xl">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl mb-4">
          Chính Sách Hoàn Tiền
        </h1>
        <p className="text-muted-foreground text-base">
          Áp dụng cho sản phẩm License Key, Source Code và Dịch vụ bàn giao thủ công qua Zalo tại DT SHOP.
        </p>
      </div>

      <div className="space-y-6">
        <Card>
          <CardContent className="p-6 md:p-8 space-y-4">
            <div className="flex items-center gap-3 text-primary">
              <ShieldCheck className="h-6 w-6 shrink-0" />
              <h2 className="text-xl font-bold text-foreground">1. Nguyên tắc giao dịch qua Zalo</h2>
            </div>
            <p className="text-sm md:text-base leading-relaxed text-muted-foreground">
              DT SHOP tiếp nhận và xác nhận mọi giao dịch trực tiếp qua tài khoản Zalo chính thức. Khách hàng chỉ thực hiện thanh toán sau khi đã xác nhận đúng mã đơn hàng (<code className="text-primary">DT-XXXXX</code>), sản phẩm và giá tiền với shop qua Zalo.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 md:p-8 space-y-4">
            <div className="flex items-center gap-3 text-primary">
              <RefreshCw className="h-6 w-6 shrink-0" />
              <h2 className="text-xl font-bold text-foreground">2. Trường hợp được hoàn tiền (Hàng giao thủ công &amp; Key)</h2>
            </div>
            <ul className="list-disc list-inside space-y-2 text-sm md:text-base text-muted-foreground">
              <li>
                <strong className="text-foreground">Không thể bàn giao đúng hẹn:</strong> Khách đã thanh toán qua Zalo nhưng shop không thể bàn giao sản phẩm/dịch vụ đúng thỏa thuận; shop sẽ hoàn 100% số tiền khách đã chuyển.
              </li>
              <li>
                <strong className="text-foreground">Lỗi kỹ thuật không thể khắc phục:</strong> Tool MMO bị lỗi nghiêm trọng trên môi trường Windows 10/11 được công bố và kỹ thuật viên không thể khắc phục trong vòng 48 giờ kể từ khi tiếp nhận thông báo.
              </li>
              <li>
                <strong className="text-foreground">Chuyển khoản thừa hoặc nhầm số tiền:</strong> Shop hoàn trả ngay phần tiền chênh lệch cho khách hàng sau khi đối soát qua Zalo.
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 md:p-8 space-y-4">
            <div className="flex items-center gap-3 text-primary">
              <AlertCircle className="h-6 w-6 shrink-0" />
              <h2 className="text-xl font-bold text-foreground">3. Trường hợp không áp dụng hoàn tiền</h2>
            </div>
            <ul className="list-disc list-inside space-y-2 text-sm md:text-base text-muted-foreground">
              <li>License Key đã được khách nhập kích hoạt thành công và sử dụng bình thường trên thiết bị.</li>
              <li>Sản phẩm Source Code / Template / Tài khoản đã bàn giao đầy đủ thông tin và khách đã tải xuống / đăng nhập thành công.</li>
              <li>Khách hàng đổi ý không muốn sử dụng tiếp sau khi hàng đã được bàn giao đúng mô tả.</li>
              <li>Vi phạm điều khoản sử dụng (chia sẻ key trái phép, dịch ngược mã nguồn) dẫn đến việc key bị khóa.</li>
              <li>Chuyển tiền cho tài khoản giả mạo không phải Zalo chính thức của DT SHOP.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 md:p-8 space-y-4">
            <div className="flex items-center gap-3 text-primary">
              <MessageCircle className="h-6 w-6 shrink-0" />
              <h2 className="text-xl font-bold text-foreground">4. Quy trình yêu cầu hỗ trợ &amp; hoàn tiền</h2>
            </div>
            <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
              Quý khách vui lòng nhắn trực tiếp qua tài khoản Zalo chính thức đã giao dịch kèm theo <strong>Mã đơn hàng (DT-XXXXX)</strong> và ảnh/video mô tả vấn đề gặp phải. Thời gian xử lý hoàn tiền tối đa trong 24 giờ làm việc sau khi hai bên xác nhận.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 text-center text-sm text-muted-foreground">
        Xem thêm <Link href="/legal/terms" className="text-primary hover:underline font-medium">Điều khoản sử dụng &amp; Hướng dẫn mua hàng</Link>
      </div>
    </div>
  )
}
