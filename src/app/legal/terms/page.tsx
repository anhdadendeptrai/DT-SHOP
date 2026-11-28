import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Điều khoản sử dụng & Hướng dẫn mua hàng',
  description: 'Điều khoản sử dụng và quy trình mua hàng chính thức qua Zalo tại DT SHOP.',
}

export default function TermsPage() {
  return (
    <div className="py-16 md:py-24">
      <div className="container mx-auto px-4 md:px-6 max-w-3xl">
        <h1 className="text-4xl font-black mb-3">Điều khoản sử dụng &amp; Hướng dẫn mua hàng</h1>
        <p className="text-muted-foreground mb-10">Cập nhật lần cuối: Tháng 11 năm 2026</p>

        <div className="prose dark:prose-invert max-w-none space-y-8 text-foreground">
          <section>
            <h2 className="text-xl font-bold mb-3">1. Chấp nhận điều khoản</h2>
            <p className="text-muted-foreground leading-relaxed">
              Khi truy cập, đặt đơn hàng hoặc sử dụng các sản phẩm phần mềm, mã nguồn và dịch vụ trên website DT SHOP (sáng lập bởi Đỗ Đức Trí), bạn đồng ý tuân thủ các điều khoản quy định trong tài liệu này.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3">2. Quy trình mua hàng chính thức qua Zalo</h2>
            <div className="p-4 rounded-xl bg-surface border border-border text-sm space-y-2.5 text-muted-foreground">
              <ol className="list-decimal list-inside space-y-1.5">
                <li>
                  <strong className="text-foreground">Đăng nhập Google &amp; Tạo đơn:</strong> Khách hàng đăng nhập bằng tài khoản Google trên website, chọn sản phẩm/gói cần mua và bấm <em>&quot;Mua ngay&quot;</em>. Hệ thống tạo đơn hàng trạng thái <em>&quot;Chờ liên hệ&quot;</em> kèm mã đơn duy nhất dạng <code className="text-primary">DT-XXXXX</code>.
                </li>
                <li>
                  <strong className="text-foreground">Liên hệ qua Zalo chính thức:</strong> Khách hàng quét mã QR Zalo hoặc bấm nút <em>&quot;Mở Zalo&quot;</em> hiển thị trên màn hình hoàn tất đơn hàng, gửi tin nhắn mẫu kèm mã đơn cho shop.
                </li>
                <li>
                  <strong className="text-foreground">Thanh toán &amp; Nhận hàng:</strong> Sau khi xác nhận thanh toán theo hướng dẫn từ tài khoản Zalo chính thức, Admin sẽ bàn giao License Key trực tiếp vào mục <em>&quot;Kho key của tôi&quot;</em> trên web (hoặc bàn giao mã nguồn/tài khoản kèm hướng dẫn qua Zalo).
                </li>
                <li>
                  <strong className="text-foreground">Thời hạn xử lý đơn chờ:</strong> Các đơn hàng ở trạng thái <em>&quot;Chờ liên hệ&quot;</em> chưa được xử lý sẽ tự động hủy sau 24 giờ (hoặc theo cấu hình hiện hành của shop).
                </li>
              </ol>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3">3. Cảnh báo an toàn giao dịch</h2>
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-sm space-y-2 text-red-700 dark:text-red-300">
              <p className="font-bold">
                ⚠️ DT SHOP CHỈ GIAO DỊCH QUA TÀI KHOẢN ZALO CHÍNH THỨC HIỂN THỊ TRÊN WEBSITE.
              </p>
              <p className="leading-relaxed">
                Khách hàng tuyệt đối không chuyển tiền, đặt cọc hoặc cung cấp thông tin cho bất kỳ tài khoản Zalo, Facebook, Telegram lạ hoặc cá nhân nào khác tự xưng là đại lý/cộng tác viên của DT SHOP. Chúng tôi không chịu trách nhiệm đối với các giao dịch phát sinh ngoài kênh Zalo chính thức được công bố trực tiếp trên trang hoàn tất đơn hàng.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3">4. Quyền sở hữu trí tuệ &amp; License Key</h2>
            <ul className="list-disc list-inside space-y-1.5 text-muted-foreground text-sm">
              <li>Mọi sản phẩm (tool MMO, source code, template) trên DT SHOP thuộc quyền sở hữu trí tuệ của Đỗ Đức Trí.</li>
              <li>Thời hạn sử dụng License Key được tính bắt đầu từ lúc khách hàng nhập key lần đầu tiên vào phần mềm (trừ gói vĩnh viễn).</li>
              <li>Không được phép chia sẻ key, cho thuê lại, dịch ngược (reverse engineer) hoặc phân phối lại sản phẩm trái phép.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3">5. Chính sách hoàn tiền</h2>
            <p className="text-muted-foreground leading-relaxed">
              Quy định hoàn tiền đối với sản phẩm giao thủ công và license key xem chi tiết tại trang{' '}
              <Link href="/legal/refund" className="text-primary hover:underline font-semibold">
                Chính sách hoàn tiền
              </Link>.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold mb-3">6. Liên hệ</h2>
            <p className="text-muted-foreground leading-relaxed">
              Mọi thắc mắc vui lòng liên hệ trực tiếp qua Zalo chính thức của shop hoặc email:{' '}
              <a href="mailto:doductri735@gmail.com" className="text-primary hover:underline font-semibold">
                doductri735@gmail.com
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
