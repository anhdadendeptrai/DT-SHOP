import type { Product, Plan } from '@/types'

export interface ProductWithPlans extends Product {
  plans: Plan[]
  features?: string[]
  requirements?: string[]
  changelog?: { version: string; date: string; changes: string[] }[]
}

export const SEED_PRODUCTS: ProductWithPlans[] = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Sub Studio – Dịch & Lồng tiếng Video',
    slug: 'sub-studio',
    description: `Sub Studio là giải pháp đột phá ứng dụng công nghệ trí tuệ nhân tạo (AI) chuyên sâu cho các nhà sáng tạo nội dung YouTube, TikTok, Facebook Reels quốc tế.

### Các tính năng cốt lõi:
- **Tự động trích xuất phụ đề (Whisper AI)**: Bóc băng âm thanh với độ chính xác lên đến 99%, lọc sạch tạp âm và nhạc nền.
- **Dịch thuật ngữ cảnh thông minh**: Hỗ trợ hơn 50 cặp ngôn ngữ, giữ nguyên văn phong tự nhiên, không dịch máy móc.
- **Lồng tiếng AI (TTS & Voice Cloning)**: Bộ sưu tập 200+ giọng đọc nam/nữ chuẩn studio tiếng Việt, Anh, Trung, Nhật, Hàn... với cảm xúc chân thực.
- **Tự động gắn sub & re-render video**: Xuất video Full HD / 4K không watermark với phụ đề song ngữ đẹp mắt.

### Vì sao nên chọn Sub Studio?
Phần mềm hoạt động tối ưu tài nguyên phần cứng, hỗ trợ render bằng GPU NVIDIA/AMD giúp tiết kiệm 90% thời gian so với dựng thủ công.`,
    short_desc: 'Tool dịch và lồng tiếng video tự động bằng AI, xuất phụ đề song ngữ và giọng đọc AI chuẩn Việt/Anh.',
    category: 'mmo-tool',
    images: ['/images/products/sub-studio.png'],
    is_active: true,
    is_free: false,
    version: '2.4.0',
    downloads_count: 0,
    created_at: '2026-01-10T08:00:00Z',
    updated_at: '2026-03-01T08:00:00Z',
    features: [
      'Bóc phụ đề tự động độ chính xác 99%',
      'Dịch phụ đề song ngữ hơn 50 thứ tiếng',
      'Lồng tiếng AI 200+ giọng đọc siêu mượt',
      'Xuất file SRT, ASS và render video 4K',
      'Tối ưu tăng tốc phần cứng bằng GPU',
      'Cập nhật thuật ngữ mới liên tục',
    ],
    requirements: [
      'Hệ điều hành: Windows 10/11 64-bit',
      'RAM tối thiểu 8GB (khuyên dùng 16GB)',
      'GPU: NVIDIA GTX 1060 trở lên (tùy chọn để tăng tốc)',
      'Kết nối Internet để xác thực license',
    ],
    changelog: [
      {
        version: 'v2.4.0',
        date: '01/03/2026',
        changes: ['Thêm 15 giọng AI tiếng Việt tự nhiên mới', 'Tăng tốc độ trích xuất phụ đề lên 40%', 'Fix lỗi căn lề phụ đề song ngữ'],
      },
      {
        version: 'v2.3.0',
        date: '15/02/2026',
        changes: ['Hỗ trợ định dạng video MKV, WebM', 'Cải thiện thuật toán chống trùng lặp âm'],
      },
    ],
    plans: [
      {
        id: 'plan-sub-7d',
        product_id: '00000000-0000-0000-0000-000000000001',
        name: 'Gói Trải nghiệm (7 ngày)',
        price: 99000,
        duration_days: 7,
        max_devices: 1,
        is_active: true,
        sort_order: 1,
        created_at: '2026-01-10T08:00:00Z',
      },
      {
        id: 'plan-sub-30d',
        product_id: '00000000-0000-0000-0000-000000000001',
        name: 'Gói Tiêu chuẩn (30 ngày)',
        price: 299000,
        duration_days: 30,
        max_devices: 1,
        is_active: true,
        sort_order: 2,
        created_at: '2026-01-10T08:00:00Z',
      },
      {
        id: 'plan-sub-1y',
        product_id: '00000000-0000-0000-0000-000000000001',
        name: 'Gói Tiết kiệm (1 năm)',
        price: 899000,
        duration_days: 365,
        max_devices: 2,
        is_active: true,
        sort_order: 3,
        created_at: '2026-01-10T08:00:00Z',
      },
      {
        id: 'plan-sub-lifetime',
        product_id: '00000000-0000-0000-0000-000000000001',
        name: 'Gói Vĩnh viễn (Trọn đời)',
        price: 1799000,
        duration_days: 0,
        max_devices: 3,
        is_active: true,
        sort_order: 4,
        created_at: '2026-01-10T08:00:00Z',
      },
    ],
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    name: 'Auto Edit Shorts Hàng Loạt',
    slug: 'auto-edit-shorts',
    description: `Auto Edit Shorts là công cụ đắc lực nhất dành cho các cá nhân và đội nhóm làm Affiliate Marketing, Reup sạch trên TikTok, YouTube Shorts và Facebook Reels.

### Tính năng vượt trội:
- **Cắt video dài thành Shorts tự động**: Tự động phát hiện cao trào, ngắt nghỉ câu thoại để tạo ra các đoạn cắt hấp dẫn nhất.
- **Biến đổi khung hình chống quét bản quyền**: Tự động crop 9:16 thông minh theo dõi chủ thể, zoom lật ngẫu nhiên, thay đổi màu sắc và tần số âm thanh kín đáo.
- **Chèn tiêu đề & Call To Action tự động**: Thêm thanh tiến trình (progress bar), tiêu đề giật tít và hiệu ứng bắt mắt kích thích giữ chân người xem.
- **Render hàng loạt**: Cho phép nạp hàng trăm video nguồn và xuất ra hàng ngàn biến thể độc nhất trong một đêm.`,
    short_desc: 'Chỉnh sửa video ngắn (Shorts/Reels/TikTok) hàng loạt: cắt ghép, zoom lật, phụ đề tự động và chống quét bản quyền.',
    category: 'mmo-tool',
    images: ['/images/products/auto-edit-shorts.png'],
    is_active: true,
    is_free: false,
    version: '1.8.5',
    downloads_count: 0,
    created_at: '2026-01-15T08:00:00Z',
    updated_at: '2026-03-05T08:00:00Z',
    features: [
      'Cắt video dài thành hàng trăm shorts tự động',
      'Thuật toán theo dõi chủ thể Auto-Reframe 9:16',
      'Bộ lọc lật hình, zoom nhẹ chống quét bản quyền',
      'Thêm hiệu ứng chữ động, progress bar chuyên nghiệp',
      'Tự động thêm nhạc nền không dính bản quyền',
      'Xuất hàng loạt video chạy ngầm ổn định',
    ],
    requirements: [
      'Hệ điều hành: Windows 10/11 64-bit',
      'RAM: 8GB trở lên',
      'Ổ cứng trống tối thiểu 10GB SSD',
    ],
    changelog: [
      {
        version: 'v1.8.5',
        date: '05/03/2026',
        changes: ['Cập nhật thuật toán chống quét TikTok mới nhất', 'Thêm 20 mẫu layout tiêu đề bắt mắt', 'Tối ưu tốc độ render batch'],
      },
    ],
    plans: [
      {
        id: 'plan-edit-7d',
        product_id: '00000000-0000-0000-0000-000000000002',
        name: 'Gói Trải nghiệm (7 ngày)',
        price: 129000,
        duration_days: 7,
        max_devices: 1,
        is_active: true,
        sort_order: 1,
        created_at: '2026-01-15T08:00:00Z',
      },
      {
        id: 'plan-edit-30d',
        product_id: '00000000-0000-0000-0000-000000000002',
        name: 'Gói Tiêu chuẩn (30 ngày)',
        price: 399000,
        duration_days: 30,
        max_devices: 1,
        is_active: true,
        sort_order: 2,
        created_at: '2026-01-15T08:00:00Z',
      },
      {
        id: 'plan-edit-1y',
        product_id: '00000000-0000-0000-0000-000000000002',
        name: 'Gói Tiết kiệm (1 năm)',
        price: 1199000,
        duration_days: 365,
        max_devices: 2,
        is_active: true,
        sort_order: 3,
        created_at: '2026-01-15T08:00:00Z',
      },
      {
        id: 'plan-edit-lifetime',
        product_id: '00000000-0000-0000-0000-000000000002',
        name: 'Gói Vĩnh viễn (Trọn đời)',
        price: 2399000,
        duration_days: 0,
        max_devices: 3,
        is_active: true,
        sort_order: 4,
        created_at: '2026-01-15T08:00:00Z',
      },
    ],
  },
  {
    id: '00000000-0000-0000-0000-000000000003',
    name: 'Review Phim Auto (1-Click)',
    slug: 'review-phim-auto',
    description: `Review Phim Auto tự động hóa 100% quy trình làm kênh review phim từ khâu kịch bản đến video thành phẩm.

### Quy trình tự động 1-Click:
1. **Phân tích cốt truyện**: Nhập tên phim hoặc tóm tắt sơ bộ, AI tự động tra cứu nội dung chi tiết và viết kịch bản giật gân, cuốn hút.
2. **Tạo giọng đọc thuyết minh**: Giọng đọc review phim chuyên nghiệp, ngắt nghỉ đúng cao trào hồi hộp.
3. **Cắt ghép phân cảnh thông minh**: Tự động khớp cảnh hành động/tâm lý tương ứng với từng câu thoại trong kịch bản.
4. **Xuất video hoàn chỉnh**: Đầy đủ nhạc nền kịch tính, phụ đề phụ họa và hiệu ứng chuyển cảnh điện ảnh.`,
    short_desc: 'Tự động tóm tắt phim, sinh kịch bản giọng đọc và ghép cảnh review phim chuyên nghiệp chỉ với 1 cú click.',
    category: 'mmo-tool',
    images: ['/images/products/review-phim.png'],
    is_active: true,
    is_free: false,
    version: '3.1.2',
    downloads_count: 0,
    created_at: '2026-01-20T08:00:00Z',
    updated_at: '2026-03-08T08:00:00Z',
    features: [
      'Tự động viết kịch bản review phim siêu lôi cuốn',
      'Giọng đọc review phim chuyên biệt với ngữ điệu kịch tính',
      'Tự khớp cảnh phim chính xác theo từng phân đoạn',
      'Thêm nhạc nền theo diễn biến cảm xúc của phim',
      'Render 1 video hoàn chỉnh chỉ trong 5-10 phút',
    ],
    requirements: [
      'Hệ điều hành: Windows 10/11 64-bit',
      'RAM: 16GB khuyên dùng',
      'Card đồ họa rời để render nhanh',
    ],
    changelog: [
      {
        version: 'v3.1.2',
        date: '08/03/2026',
        changes: ['Thêm kho kịch bản phim kinh dị & hành động', 'Nâng cấp mô hình khớp cảnh phim AI'],
      },
    ],
    plans: [
      {
        id: 'plan-review-7d',
        product_id: '00000000-0000-0000-0000-000000000003',
        name: 'Gói Trải nghiệm (7 ngày)',
        price: 149000,
        duration_days: 7,
        max_devices: 1,
        is_active: true,
        sort_order: 1,
        created_at: '2026-01-20T08:00:00Z',
      },
      {
        id: 'plan-review-30d',
        product_id: '00000000-0000-0000-0000-000000000003',
        name: 'Gói Tiêu chuẩn (30 ngày)',
        price: 449000,
        duration_days: 30,
        max_devices: 1,
        is_active: true,
        sort_order: 2,
        created_at: '2026-01-20T08:00:00Z',
      },
      {
        id: 'plan-review-1y',
        product_id: '00000000-0000-0000-0000-000000000003',
        name: 'Gói Tiết kiệm (1 năm)',
        price: 1399000,
        duration_days: 365,
        max_devices: 2,
        is_active: true,
        sort_order: 3,
        created_at: '2026-01-20T08:00:00Z',
      },
      {
        id: 'plan-review-lifetime',
        product_id: '00000000-0000-0000-0000-000000000003',
        name: 'Gói Vĩnh viễn (Trọn đời)',
        price: 2799000,
        duration_days: 0,
        max_devices: 3,
        is_active: true,
        sort_order: 4,
        created_at: '2026-01-20T08:00:00Z',
      },
    ],
  },
  {
    id: '00000000-0000-0000-0000-000000000004',
    name: 'Next.js 15 Starter Kit (Full Auth & Supabase)',
    slug: 'nextjs-starter-kit',
    description: `Bộ boilerplate Next.js 15 App Router hoàn chỉnh với Supabase Auth, Tailwind CSS, TypeScript và phân quyền RLS.

### Bao gồm:
- Cấu trúc thư mục sạch chuẩn Clean Architecture
- Tích hợp sẵn Google OAuth qua Supabase SSR
- Chế độ Sáng / Tối Dark & Light mode
- Xác thực form với React Hook Form & Zod
- Miễn phí trọn đời cho cộng đồng lập trình viên Việt Nam.`,
    short_desc: 'Source code Next.js + Supabase Auth hoàn chỉnh, miễn phí 100% cho cộng đồng.',
    category: 'source-code',
    images: ['/images/products/nextjs-starter.png'],
    is_active: true,
    is_free: true,
    version: '1.0.0',
    downloads_count: 0,
    download_url: 'https://github.com/dtshop/nextjs-starter-kit',
    created_at: '2026-02-01T08:00:00Z',
    updated_at: '2026-02-01T08:00:00Z',
    features: [
      'Next.js 15 App Router + Turbopack',
      'Supabase Server & Browser Clients',
      'Tailwind CSS + shadcn/ui components',
      'Miễn phí mã nguồn 100%',
    ],
    plans: [],
  },
  {
    id: '00000000-0000-0000-0000-000000000005',
    name: 'E-Commerce MMO Template Full API',
    slug: 'ecommerce-mmo-template',
    description: `Template cổng thanh toán số chuyên nghiệp bán key tool MMO và source code, liên hệ chốt đơn và bàn giao nhanh chóng qua Zalo chính thức.

### Điểm nổi bật:
- Tích hợp sẵn hệ thống tạo đơn hàng nhanh qua Zalo
- Hệ thống sinh key an toàn XXXX-XXXX-XXXX-XXXX
- Bảng điều khiển Admin quản lý doanh thu, key và đơn hàng
- Đầy đủ tài liệu hướng dẫn deploy Vercel và cấu hình Supabase`,
    short_desc: 'Template website bán hàng số hoàn chỉnh với quy trình đặt đơn qua Zalo và cấp key tự động.',
    category: 'template',
    images: ['/images/products/ecommerce-mmo.png'],
    is_active: true,
    is_free: false,
    version: '1.2.0',
    downloads_count: 0,
    created_at: '2026-02-10T08:00:00Z',
    updated_at: '2026-03-01T08:00:00Z',
    features: [
      'Giao diện bán hàng số hiện đại, responsive',
      'Đặt đơn nhanh chóng và trao đổi trực tiếp qua Zalo',
      'Hệ thống quản lý License Key và chống dò key',
      'Trang Admin tổng quan doanh thu và khách hàng',
    ],
    plans: [
      {
        id: 'plan-template-full',
        product_id: '00000000-0000-0000-0000-000000000005',
        name: 'Toàn bộ Source Code & Quyền sử dụng vĩnh viễn',
        price: 499000,
        duration_days: 0,
        max_devices: 999,
        is_active: true,
        sort_order: 1,
        created_at: '2026-02-10T08:00:00Z',
      },
    ],
  },
  {
    id: '00000000-0000-0000-0000-000000000006',
    name: 'Dịch vụ Cài đặt Hệ thống VPS & Anti-Detect MMO',
    slug: 'setup-vps-antidetect',
    description: `Dịch vụ kỹ thuật viên thiết lập trọn gói hệ thống server VPS Windows, cấu hình proxy xoay IP và anti-detect browser sẵn sàng vận hành nuôi tài khoản MMO quy mô lớn.

### Phạm vi bàn giao:
- Setup VPS chuyên dụng chuẩn cấu hình MMO (tối ưu RAM, tắt Windows Defender rác).
- Cài đặt và cấu hình sẵn profile Anti-detect kèm extension tự động.
- Tích hợp proxy tĩnh/xoay IP theo yêu cầu thị trường (US, VN, EU).
- Bàn giao chi tiết tài khoản RDP và hướng dẫn vận hành trực tiếp qua Zalo.`,
    short_desc: 'Cấu hình VPS, Anti-detect browser và Proxy nuôi tài khoản MMO chuyên nghiệp, bàn giao trực tiếp qua Zalo.',
    category: 'mmo-tool',
    images: ['/images/products/vps-setup.png'],
    is_active: true,
    is_free: false,
    version: '1.0.0',
    downloads_count: 0,
    created_at: '2026-03-01T08:00:00Z',
    updated_at: '2026-03-01T08:00:00Z',
    features: [
      'Cấu hình VPS tối ưu hiệu năng cao',
      'Hỗ trợ kỹ thuật trực tiếp 1-1 qua Zalo',
      'Kiểm tra và bàn giao đầy đủ thông tin đăng nhập',
    ],
    plans: [
      {
        id: 'plan-setup-basic',
        product_id: '00000000-0000-0000-0000-000000000006',
        name: 'Gói Cơ bản (1 VPS 4GB + 20 Profiles)',
        price: 350000,
        duration_days: 30,
        max_devices: 1,
        is_active: true,
        sort_order: 1,
        created_at: '2026-03-01T08:00:00Z',
      },
      {
        id: 'plan-setup-pro',
        product_id: '00000000-0000-0000-0000-000000000006',
        name: 'Gói Chuyên nghiệp (1 VPS 8GB + 50 Profiles + Proxy)',
        price: 750000,
        duration_days: 30,
        max_devices: 2,
        is_active: true,
        sort_order: 2,
        created_at: '2026-03-01T08:00:00Z',
      },
    ],
  },
]

export function getProductBySlug(slug: string): ProductWithPlans | undefined {
  return SEED_PRODUCTS.find((p) => p.slug === slug)
}

export function getAllProducts(): ProductWithPlans[] {
  return SEED_PRODUCTS
}
