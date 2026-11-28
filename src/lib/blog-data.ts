import type { Post } from '@/types'

export interface BlogPostWithMeta extends Post {
  read_time: number
}

export const SEED_POSTS: BlogPostWithMeta[] = [
  {
    id: '00000000-0000-0000-0000-000000000011',
    title: 'Hướng dẫn MMO Facebook 2026: Chiến lược tăng thu nhập bền vững',
    slug: 'huong-dan-mmo-facebook-2026',
    excerpt:
      'Tổng hợp các phương pháp MMO Facebook hiệu quả nhất năm 2026, từ xây dựng video Reels ngắn đến affiliate marketing thông minh và tự động hóa quy trình.',
    category: 'Hướng dẫn',
    tags: ['mmo', 'facebook', 'video-ai', 'reels'],
    published: true,
    published_at: '2026-03-01T08:00:00Z',
    created_at: '2026-03-01T08:00:00Z',
    updated_at: '2026-03-01T08:00:00Z',
    read_time: 8,
    content: `## 1. Xu hướng kiếm tiền MMO Facebook trong năm 2026

Facebook trong những năm gần đây đã có sự chuyển mình mạnh mẽ với việc ưu tiên thuật toán phân phối nội dung video ngắn (Facebook Reels). Đây là cơ hội vàng cho những nhà sáng tạo nội dung và dân MMO biết áp dụng công nghệ tự động hóa.

### Những thay đổi thuật toán quan trọng:
- **Tương tác thực & thời gian xem**: Lượt giữ chân người xem (Retention Rate) trong 3 giây đầu tiên quyết định đến 80% khả năng video được đẩy vào luồng đề xuất triệu view.
- **Quét bản quyền âm thanh & hình ảnh thông minh**: Thuật toán AI của Meta có khả năng nhận diện hình ảnh trùng lặp rất gắt gao. Do đó, việc "reup thô" đã không còn đất sống. Bạn bắt buộc phải "xào nấu" lại nội dung: lật khung hình, zoom động, thay đổi tần số âm thanh nền hoặc chèn phụ đề song ngữ.

---

## 2. Chiến lược xây dựng kênh Reels tự động

Để xây dựng một hệ thống từ 5 - 10 Fanpage cùng lúc mà không bị kiệt sức, bạn cần áp dụng quy trình 3 bước sau:

### Bước 1: Khai thác nội dung gốc quốc tế
Tìm kiếm các nguồn video tiềm năng từ Douyin, TikTok US/UK hoặc Kuaishou. Những nội dung về đời sống, khoa học đời thường, review công nghệ hoặc tóm tắt phim luôn có sức hút vượt biên giới.

### Bước 2: Tự động hóa dịch thuật & lồng tiếng
Sử dụng công cụ chuyên biệt như **Sub Studio** để tự động:
1. Bóc phụ đề gốc bằng Whisper AI với độ chính xác cao.
2. Dịch thuật ngữ cảnh sang tiếng Việt mượt mà.
3. Lồng tiếng tự nhiên bằng giọng đọc AI cảm xúc.

### Bước 3: Đổi mã nhận diện video (Hash & Reframe)
Sử dụng công cụ **Auto Edit Shorts** để tự động crop khung hình 9:16, chèn thanh tiến trình (progress bar), giật tít hấp dẫn và xuất hàng loạt 50 - 100 video mỗi ngày.

---

## 3. Các mô hình kiếm tiền hiệu quả

- **Ad Breaks & Tiền thưởng Reels**: Kiếm tiền trực tiếp từ lượt xem khi page đủ điều kiện bật kiếm tiền.
- **Affiliate Marketing (Tiếp thị liên kết)**: Gắn link Shopee/Lazada/TikTok Shop ở phần bình luận đã ghim.
- **Kéo traffic về Group & Phễu Zalo**: Bán khóa học, phần mềm hoặc dịch vụ cá nhân.

> **Lời khuyên từ Đỗ Đức Trí**: Hãy tập trung vào chất lượng kịch bản và sự đều đặn. Một kênh duy trì đăng 3 - 5 video chất lượng mỗi ngày bằng tool tự động sẽ cho kết quả vượt trội sau 30 ngày.`,
  },
  {
    id: '00000000-0000-0000-0000-000000000012',
    title: 'Next.js 16 và Supabase: Cặp đôi hoàn hảo cho sản phẩm số',
    slug: 'nextjs-16-supabase-san-pham-so',
    excerpt:
      'Khám phá kiến trúc hiện đại với Next.js 16 App Router, Supabase RLS và hệ thống License API an toàn cho các trang bán phần mềm bản quyền.',
    category: 'Lập trình',
    tags: ['nextjs', 'supabase', 'security', 'license'],
    published: true,
    published_at: '2026-02-20T08:00:00Z',
    created_at: '2026-02-20T08:00:00Z',
    updated_at: '2026-02-20T08:00:00Z',
    read_time: 6,
    content: `## 1. Thách thức khi xây dựng website bán sản phẩm số

Khi bán các sản phẩm kỹ thuật số như **License Key**, **Source Code** hay **Khóa học**, rủi ro lớn nhất mà lập trình viên gặp phải là:
1. **Lộ lọt License Key**: Key bị người dùng chia sẻ bừa bãi hoặc bị rò rỉ từ database.
2. **Xác thực thanh toán chậm**: Phải mất thời gian nhân sự ngồi kiểm tra sao kê ngân hàng rồi mới gửi key thủ công.
3. **Lỗ hổng phân quyền (BOLA / IDOR)**: Khách hàng có thể xem trộm key hoặc đơn hàng của người khác nếu backend viết lỏng lẻo.

---

## 2. Vì sao Next.js 16 kết hợp Supabase là giải pháp số 1?

### Bảo vệ dữ liệu ở tầng Database với Row Level Security (RLS)
Với PostgreSQL trên Supabase, quyền truy cập dữ liệu được quản lý trực tiếp bằng chính sách RLS:
\`\`\`sql
-- Người dùng chỉ có quyền đọc license của chính họ
CREATE POLICY "Users view own licenses" 
ON public.licenses FOR SELECT 
USING (auth.uid() = user_id);
\`\`\`
Điều này triệt tiêu hoàn toàn nguy cơ rò rỉ dữ liệu, ngay cả khi API route của bạn vô tình viết thiếu điều kiện \`WHERE user_id = ...\`.

### Tốc độ xử lý siêu tốc với Turbopack
Next.js 16 với trình biên dịch Turbopack giúp thời gian phản hồi API License Verify chỉ mất từ 30 - 50ms. Khi tool MMO của người dùng khởi động, quá trình kiểm tra bản quyền diễn ra mượt mà, không gây độ trễ khó chịu.

---

## 3. Kiến trúc License Key an toàn: Băm SHA-256 & Token JWT Offline

Tại **DT SHOP**, chúng tôi áp dụng nguyên tắc bảo mật chuẩn công nghiệp:
- **Database chỉ lưu mã băm SHA-256** của key. Ngay cả khi hacker có được quyền truy cập vào database, họ cũng không thể khôi phục lại key gốc để bán lại.
- **Cấp JWT Token offline**: Sau khi kích hoạt thành công, server trả về một token có chữ ký HMAC-SHA256 lưu tạm trên máy. Nếu người dùng mang laptop ra quán cà phê rớt mạng, tool vẫn hoạt động bình thường trong thời hạn token cho phép mà không bị thoát đột ngột.`,
  },
  {
    id: '00000000-0000-0000-0000-000000000013',
    title: 'AI trong kinh doanh: Tối ưu 80% thời gian với Automation & OCR',
    slug: 'ai-trong-kinh-doanh-automation-ocr',
    excerpt:
      'Danh sách các ứng dụng AI thực tế giúp doanh nghiệp và cá nhân tự động hóa công việc lặp đi lặp lại: đối soát chuyển khoản ngân hàng, trích xuất hóa đơn và chatbot bán hàng.',
    category: 'AI & Công nghệ',
    tags: ['ai', 'ocr', 'automation', 'vietqr'],
    published: true,
    published_at: '2026-02-15T08:00:00Z',
    created_at: '2026-02-15T08:00:00Z',
    updated_at: '2026-02-15T08:00:00Z',
    read_time: 5,
    content: `## 1. Tự động hóa không còn là đặc quyền của tập đoàn lớn

Trước đây, để xây dựng một quy trình tự động đối soát ngân hàng hoặc bóc tách dữ liệu hóa đơn, doanh nghiệp phải chi hàng trăm triệu đồng cho các giải pháp ERP cồng kềnh.

Năm 2026, với sự phát triển của **VietQR Open API**, **Webhook ngân hàng** và **Mô hình thị giác máy tính OCR**, bất kỳ cá nhân kinh doanh hoặc doanh nghiệp vừa và nhỏ nào cũng có thể tự động hóa 80% công việc thủ công chỉ với chi phí rất nhỏ.

---

## 2. 3 Ứng dụng AI thiết thực nhất cho doanh nghiệp

### 1. Tự động kích hoạt dịch vụ qua VietQR Webhook
Thay vì yêu cầu khách hàng chụp màn hình chuyển khoản rồi gửi qua Zalo chờ kế toán duyệt:
- Hệ thống sinh mã VietQR động chứa mã đơn hàng.
- Khi khách chuyển khoản thành công, ngân hàng phát webhook về server trong 2 giây.
- Đơn hàng tự động chuyển trạng thái "Đã thanh toán", hóa đơn điện tử hoặc License Key được phát ngay lập tức.

### 2. Trích xuất hóa đơn & chứng từ bằng AI OCR
Sử dụng AI để đọc ảnh chụp hóa đơn VAT, chứng minh thư, hợp đồng viết tay và đưa vào bảng tính Excel tự động với độ chính xác trên 98%.

### 3. Trợ lý AI Chatbot chăm sóc khách hàng 24/7
Huấn luyện AI dựa trên tài liệu sản phẩm riêng của bạn để trả lời thắc mắc, tư vấn bảng giá và hướng dẫn kích hoạt cho khách hàng ngay trong đêm mà không cần nhân viên trực ca đêm.

---

## Kết luận
Tự động hóa bằng AI không nhằm thay thế con người, mà giải phóng bạn khỏi những tác vụ nhàm chán lặp đi lặp lại để tập trung vào chiến lược phát triển sản phẩm và chăm sóc khách hàng VIP.`,
  },
]
