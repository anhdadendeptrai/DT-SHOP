import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Chính sách bảo mật',
  description: 'Chính sách bảo mật thông tin của DT SHOP.',
}

export default function PrivacyPage() {
  return (
    <div className="py-16 md:py-24">
      <div className="container mx-auto px-4 md:px-6 max-w-3xl">
        <h1 className="text-4xl font-black mb-3">Chính sách bảo mật</h1>
        <p className="text-muted-foreground mb-10">Cập nhật lần cuối: Tháng 11 năm 2026</p>

        <div className="space-y-8 text-foreground">
          <section>
            <h2 className="text-xl font-bold mb-3">1. Thông tin chúng tôi thu thập</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              Chúng tôi thu thập các thông tin cần thiết sau khi bạn đăng nhập và đặt hàng trên DT SHOP:
            </p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground text-sm">
              <li>Thông tin tài khoản Google: email, họ tên, ảnh đại diện</li>
              <li>Thông tin đơn hàng &amp; bản quyền: mã đơn hàng (DT-XXXXX), gói dịch vụ, mã kích hoạt thiết bị (HWID)</li>
              <li>Thông tin liên hệ báo giá: họ tên, Zalo/Email và mô tả nhu cầu do bạn chủ động gửi</li>
              <li>Thông tin kỹ thuật: địa chỉ IP và nhật ký kích hoạt phục vụ chống gian lận và bảo vệ license</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3">2. Mục đích sử dụng thông tin</h2>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground text-sm">
              <li>Xác nhận đơn hàng qua Zalo chính thức và cấp License Key</li>
              <li>Hỗ trợ kỹ thuật, cài đặt và bảo hành 1-1 cho khách hàng</li>
              <li>Gửi thông báo trạng thái đơn hàng và bàn giao sản phẩm</li>
              <li>Cải thiện chất lượng công cụ và dịch vụ</li>
              <li>Phòng chống spam, lạm dụng key và bảo vệ hệ thống</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3">3. Chia sẻ thông tin</h2>
            <p className="text-muted-foreground leading-relaxed">
              Chúng tôi KHÔNG bán hoặc chia sẻ thông tin cá nhân của bạn với bên thứ ba vì mục đích
              thương mại. Dữ liệu chỉ được xử lý thông qua các hạ tầng kỹ thuật cần thiết:
            </p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground text-sm mt-2">
              <li>Google OAuth (xác thực đăng nhập an toàn, không lưu mật khẩu trên DT SHOP)</li>
              <li>Supabase (lưu trữ dữ liệu có mã hóa và phân quyền Row Level Security)</li>
              <li>Cơ quan pháp luật (khi được yêu cầu hợp pháp)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3">4. Bảo mật dữ liệu</h2>
            <p className="text-muted-foreground leading-relaxed">
              License Key được lưu trữ bằng mã băm SHA-256 kết hợp mã hóa AES-256-GCM. Hệ thống không lưu mật khẩu người dùng nhờ xác thực qua Google OAuth, toàn bộ kết nối đều sử dụng HTTPS/TLS và phân quyền truy cập dữ liệu chặt chẽ theo từng tài khoản.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3">5. Quyền của bạn</h2>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground text-sm">
              <li>Truy cập và xem thông tin cá nhân đã lưu</li>
              <li>Chỉnh sửa thông tin không chính xác</li>
              <li>Yêu cầu xóa tài khoản và dữ liệu liên quan</li>
              <li>Hủy đăng ký nhận email marketing</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3">6. Cookie</h2>
            <p className="text-muted-foreground leading-relaxed">
              Chúng tôi sử dụng cookie cần thiết để duy trì phiên đăng nhập và cookie phân tích ẩn
              danh để cải thiện dịch vụ. Bạn có thể tắt cookie trong trình duyệt, tuy nhiên một số
              tính năng có thể không hoạt động đúng.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3">7. Liên hệ</h2>
            <p className="text-muted-foreground leading-relaxed">
              Mọi yêu cầu về quyền riêng tư vui lòng liên hệ:{' '}
              <a href="mailto:doductri735@gmail.com" className="text-primary hover:underline">
                doductri735@gmail.com
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
