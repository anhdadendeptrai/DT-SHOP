# DT SHOP – Hệ Thống Bán Tool MMO, Source Code & Dịch Vụ Lập Trình (Đặt Đơn Qua Zalo)

> **Thương hiệu**: DT SHOP – Bản quyền sáng lập bởi **Đỗ Đức Trí**  
> **Kiến trúc**: Next.js 16 + TypeScript + Tailwind CSS + Supabase (PostgreSQL, Auth, RLS) + Đặt đơn Zalo & Telegram Bot + License Key mã hóa AES-256 / SHA-256

---

## 🌟 Quy Trình Hoạt Động Hiện Tại

1. **Khách hàng đặt đơn trên web:**
   - Đăng nhập 1-click bằng Google OAuth.
   - Chọn sản phẩm/gói và bấm **"Mua ngay"** (giá đọc trực tiếp từ Database, chống bấm đúp, giới hạn tối đa 5 đơn "Chờ liên hệ" và rate limit 5 đơn/10 phút).
   - Hệ thống sinh mã đơn duy nhất dạng **`DT-XXXXX`** (5 ký tự an toàn, bỏ `0, O, 1, I, L`) ở trạng thái **Chờ liên hệ**.
   - Hiện trang **Hoàn tất đơn hàng** với mã đơn lớn, ảnh **mã QR Zalo**, nút **Mở Zalo**, nút **Sao chép tin nhắn mẫu** và hướng dẫn 3 bước.
2. **Thông báo & Xử lý Admin:**
   - Ngay khi tạo đơn, hệ thống bắn tin **Telegram Bot** (và Email nếu cấu hình Resend) kèm link vào chi tiết đơn trong khu Admin bảo mật (`ADMIN_PATH`).
   - Menu Admin hiển thị số đơn chờ (`Đơn hàng (N)`), đơn "Chờ liên hệ" mới nhất nằm trên cùng màu đỏ nổi bật.
   - Trong chi tiết đơn: Admin ghi chú nội bộ, đổi trạng thái (**Chờ liên hệ**, **Đang xử lý**, **Đã giao**, **Hoàn tất**, **Đã hủy** — mọi chuyển đổi ghi Audit Log), bấm **"Tạo key và giao"** (với tool theo key) hoặc nhập **"Nội dung đã bàn giao"** -> **"Đánh dấu đã giao"**.
3. **Hệ thống License Key & Tool:**
   - Key lưu cả `key_hash` (SHA-256) và `key_encrypted` (AES-256-GCM) — không lưu plaintext trong DB.
   - Hạn dùng key được tính bắt đầu **từ lúc khách nhập key lần đầu vào tool**, không tính từ lúc tạo key.
   - Admin có thể tạo key 1/7/30/90/365 ngày, vĩnh viễn hoặc số ngày bất kỳ; xem lại/hiện/copy key; khóa key, gia hạn và reset máy bất kỳ lúc nào.
   - Cron job chạy mỗi giờ (`/api/cron/process-orders`) tự hủy đơn "Chờ liên hệ" quá hạn cấu hình (mặc định 24 giờ).

---

## 🔧 Biến Môi Trường (Mới & Đã Gỡ Bỏ)

### Biến môi trường ĐÃ BỎ (thuộc chế độ ví & webhook ngân hàng cũ):
* `PAYMENT_PROVIDER`, `PAYMENT_WEBHOOK_SECRET`
* `SEPAY_API_KEY`, `CASSO_API_KEY`, `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`
* `NEXT_PUBLIC_BANK_BIN`, `NEXT_PUBLIC_BANK_NAME`, `NEXT_PUBLIC_BANK_ACCOUNT_NO`, `NEXT_PUBLIC_BANK_ACCOUNT_NAME`
* `NEXT_PUBLIC_MIN_DEPOSIT`, `MAX_DAILY_DEPOSIT`

### Biến môi trường CẦN CẤU HÌNH (`.env.local` / Vercel):
* **Supabase:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
* **Admin bảo mật:** `ADMIN_EMAILS`, `ADMIN_PATH` (vd: `/quantri-x9k2`), `NEXT_PUBLIC_ADMIN_PATH`, `ADMIN_IP_ALLOWLIST` *(tùy chọn)*
* **Mã hóa & Key:** `LICENSE_JWT_SECRET`, `KEY_ENCRYPTION_SECRET` *(sao lưu khóa này ra nơi an toàn ngoài repo!)*
* **Zalo & Tự hủy đơn (có thể đổi trong Admin -> Cài đặt):** `NEXT_PUBLIC_ZALO_PHONE`, `NEXT_PUBLIC_ZALO_URL`, `NEXT_PUBLIC_ZALO_QR_URL`, `ORDER_AUTO_CANCEL_HOURS=24`
* **Telegram Bot & Cron:** `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `CRON_SECRET`
* **Email (tùy chọn):** `RESEND_API_KEY`, `FROM_EMAIL`

---

## 📱 Cách Thay Ảnh Mã QR Zalo & Tin Nhắn Mẫu

Bạn **không cần sửa code** khi đổi tài khoản Zalo hay ảnh QR:
1. Đăng nhập Admin qua `https://tenmien.com/quantri-x9k2` (hoặc subdomain `admin.tenmien.com`) và xác thực **2FA TOTP**.
2. Vào mục **Cài đặt Zalo & Hệ thống**.
3. Nhập **Số điện thoại Zalo**, **Link Zalo**, bấm **"Chọn ảnh từ máy tính"** để tải ảnh QR Zalo mới (dưới 900KB) hoặc dán URL ảnh.
4. Sửa **Mẫu tin nhắn**, **Thời gian tự hủy đơn (giờ)**, bật/tắt **Telegram Bot** (có nút **Gửi thử** để kiểm tra kết nối).
5. Bấm **Lưu tất cả cài đặt**.

---

## 🗄️ Chạy SQL Migration Trên Supabase

Vào **Supabase Dashboard -> SQL Editor**, chạy lần lượt 2 file nếu tạo DB mới (hoặc chỉ chạy file thứ 2 nếu DB đã chạy file 1 trước đó):
1. [supabase/migrations/20261116000000_dt_shop_schema.sql](file:///e:/Dự%20án/DT%20SHOP/supabase/migrations/20261116000000_dt_shop_schema.sql)
2. [supabase/migrations/20261128000000_zalo_sales_and_drop_wallet.sql](file:///e:/Dự%20án/DT%20SHOP/supabase/migrations/20261128000000_zalo_sales_and_drop_wallet.sql) *(gỡ sạch các bảng/hàm ví cũ, chuyển đổi trạng thái đơn cũ, cập nhật bảng `licenses`, `orders` và tạo `site_settings`)*

---

## 🧪 Chạy Kiểm Tra & Test Tự Động

* Kiểm tra TypeScript & unit/security tests:
  ```bash
  npx tsc --noEmit
  npm test
  ```
* Kiểm tra build production:
  ```bash
  npm run build
  ```
* Chạy E2E Test với Supabase Staging thật (kiểm tra giá DB, chống bấm đúp, cách ly đơn giữa User A/B, chặn user thường đổi trạng thái, cấp key & kích hoạt trong tool):
  ```powershell
  $env:E2E_RUN="1"
  $env:NEXT_PUBLIC_SUPABASE_URL="https://your-staging.supabase.co"
  $env:NEXT_PUBLIC_SUPABASE_ANON_KEY="..."
  $env:SUPABASE_SERVICE_ROLE_KEY="..."
  $env:APP_URL="http://localhost:3000"
  node --test tests/e2e-zalo-flow.mjs
  ```

---

## 📋 Danh Sách Việc Bạn Phải Tự Làm Trước Khi Mở Bán

1. **Chạy file SQL Migration** `20261128000000_zalo_sales_and_drop_wallet.sql` trên Supabase SQL Editor.
2. **Tạo Telegram Bot & Chat ID:** Nhắn `@BotFather` để tạo bot lấy `TELEGRAM_BOT_TOKEN`, nhắn `@userinfobot` lấy `TELEGRAM_CHAT_ID`, điền vào `.env` / Vercel rồi vào Admin -> Cài đặt bấm **"Gửi thử"** để chắc chắn tin nhắn về máy.
3. **Upload ảnh QR Zalo thật** và kiểm tra SĐT/Link Zalo trong Admin -> **Cài đặt Zalo & Hệ thống**.
4. **Cấu hình Google OAuth & `ADMIN_EMAILS`** để đăng nhập Admin; thiết lập **2FA Google Authenticator** ở lần đầu vào `ADMIN_PATH` và lưu 8 mã dự phòng.
5. **Sao lưu `KEY_ENCRYPTION_SECRET` và `LICENSE_JWT_SECRET`** ra nơi an toàn ngoài dự án.
6. **Bật Vercel Cron** (đã có [vercel.json](file:///e:/Dự%20án/DT%20SHOP/vercel.json)) và đặt biến `CRON_SECRET` trên Vercel để job tự hủy đơn "Chờ liên hệ" quá 24h chạy mỗi giờ.
