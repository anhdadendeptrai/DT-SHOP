import type {
  ServiceIconKey,
  ServiceColorTheme,
  AboutIconKey,
  ServicesContent,
  AboutContent,
} from '@/types'

export const SERVICE_ICON_OPTIONS: Array<{ value: ServiceIconKey; label: string }> = [
  { value: 'globe', label: 'Website / Globe' },
  { value: 'smartphone', label: 'App Di động' },
  { value: 'brain', label: 'Trí tuệ nhân tạo (AI)' },
  { value: 'trophy', label: 'Cuộc thi / Giải thưởng' },
  { value: 'code', label: 'Lập trình / Code' },
  { value: 'sparkles', label: 'Tự động hóa / Sparkles' },
  { value: 'shield', label: 'Bảo mật / Shield' },
  { value: 'zap', label: 'Tốc độ / Zap' },
]

export const SERVICE_COLOR_OPTIONS: Array<{
  value: ServiceColorTheme
  label: string
  textClass: string
  bgClass: string
}> = [
  { value: 'blue', label: 'Xanh dương', textClass: 'text-blue-500', bgClass: 'bg-blue-50 dark:bg-blue-900/20' },
  { value: 'purple', label: 'Tím', textClass: 'text-purple-500', bgClass: 'bg-purple-50 dark:bg-purple-900/20' },
  { value: 'primary', label: 'Đỏ thương hiệu', textClass: 'text-primary', bgClass: 'bg-primary/10' },
  { value: 'yellow', label: 'Vàng', textClass: 'text-yellow-500', bgClass: 'bg-yellow-50 dark:bg-yellow-900/20' },
  { value: 'green', label: 'Xanh lá', textClass: 'text-green-500', bgClass: 'bg-green-50 dark:bg-green-900/20' },
]

export const ABOUT_ICON_OPTIONS: Array<{ value: AboutIconKey; label: string }> = [
  { value: 'target', label: 'Mục tiêu (Target)' },
  { value: 'eye', label: 'Tầm nhìn (Eye)' },
  { value: 'heart', label: 'Giá trị (Heart)' },
  { value: 'award', label: 'Cam kết (Award)' },
  { value: 'shield', label: 'Bảo mật (Shield)' },
  { value: 'sparkles', label: 'Sáng tạo (Sparkles)' },
  { value: 'zap', label: 'Hiệu năng (Zap)' },
  { value: 'code', label: 'Công nghệ (Code)' },
]

export function getServiceThemeClasses(theme?: ServiceColorTheme) {
  return (
    SERVICE_COLOR_OPTIONS.find((item) => item.value === theme) || SERVICE_COLOR_OPTIONS[2]
  )
}

export const DEFAULT_SERVICES_CONTENT: ServicesContent = {
  home_eyebrow: 'Dịch vụ',
  home_title: 'Dịch vụ của chúng tôi',
  page_eyebrow: 'Dịch vụ của chúng tôi',
  page_title: 'Bảng giá dịch vụ',
  page_subtitle:
    'Chúng tôi cung cấp giải pháp công nghệ toàn diện từ website, app đến AI. Minh bạch, chất lượng, đúng hạn.',
  items: [
    {
      slug: 'website',
      name: 'Thiết kế & Phát triển Website',
      short_description:
        'Website doanh nghiệp, landing page, e-commerce chuyên nghiệp, SEO-ready.',
      description:
        'Website doanh nghiệp, landing page, e-commerce chuyên nghiệp. Tối ưu SEO, tốc độ tải nhanh, giao diện đẹp trên mọi thiết bị.',
      price_from: 299000,
      price_label: null,
      icon: 'globe',
      color_theme: 'blue',
      is_active: true,
      features: [
        'Thiết kế UI/UX chuyên nghiệp',
        'Responsive mọi thiết bị (mobile, tablet, desktop)',
        'SEO On-Page cơ bản (meta, sitemap, schema)',
        'Tích hợp quản trị nội dung (CMS)',
        'Tích hợp Google Analytics',
        'Bảo trì 3 tháng miễn phí',
        'Bàn giao mã nguồn hoàn chỉnh',
        'Hỗ trợ deploy lên VPS/hosting',
      ],
      process: [
        { step: 1, title: 'Tư vấn & Lên kế hoạch', desc: 'Thảo luận yêu cầu, lên wireframe và timeline chi tiết.' },
        { step: 2, title: 'Thiết kế UI/UX', desc: 'Mockup đầy đủ trên Figma, sửa đến khi hài lòng.' },
        { step: 3, title: 'Lập trình & Tích hợp', desc: 'Code theo thiết kế, tích hợp backend và CMS.' },
        { step: 4, title: 'Test & Bàn giao', desc: 'Kiểm tra kỹ trên nhiều thiết bị, deploy và bàn giao.' },
      ],
    },
    {
      slug: 'mobile-app',
      name: 'Phát triển App Di động',
      short_description:
        'App iOS & Android với React Native, tích hợp đầy đủ backend và thanh toán.',
      description:
        'App iOS & Android từ một codebase với React Native. Tích hợp đầy đủ backend, thanh toán và analytics.',
      price_from: 999000,
      price_label: null,
      icon: 'smartphone',
      color_theme: 'purple',
      is_active: true,
      features: [
        'iOS & Android từ 1 codebase (React Native)',
        'Đăng nhập xã hội (Google, Facebook, Apple)',
        'Tích hợp thanh toán (VNPay, Momo, ZaloPay)',
        'Push notification',
        'Dashboard quản trị (web)',
        'Realtime data với Supabase',
        'Hỗ trợ upload lên App Store & Play Store',
        'Bảo trì 3 tháng',
      ],
      process: [
        { step: 1, title: 'Phân tích yêu cầu', desc: 'Phân tích tính năng, luồng người dùng và kiến trúc.' },
        { step: 2, title: 'Prototype & Design', desc: 'Figma prototype tương tác, đánh giá UX.' },
        { step: 3, title: 'Sprint Development', desc: 'Phát triển theo sprint 2 tuần, demo sau mỗi sprint.' },
        { step: 4, title: 'QA & Launch', desc: 'Kiểm thử toàn diện, submit Store và hỗ trợ launch.' },
      ],
    },
    {
      slug: 'ai-business',
      name: 'AI cho Doanh nghiệp',
      short_description:
        'Chatbot AI, phân tích dữ liệu, tự động hóa quy trình kinh doanh bằng AI.',
      description:
        'Chatbot AI chăm sóc khách hàng 24/7, phân tích dữ liệu kinh doanh thông minh và tự động hóa quy trình.',
      price_from: 1999000,
      price_label: null,
      icon: 'brain',
      color_theme: 'primary',
      is_active: true,
      features: [
        'Chatbot AI trả lời tự động 24/7',
        'Tích hợp vào website/Facebook/Zalo',
        'Phân tích dữ liệu bán hàng & khách hàng',
        'Tự động hóa email marketing',
        'Dashboard thông minh & báo cáo',
        'Fine-tuning model theo lĩnh vực',
        'Tích hợp vào hệ thống sẵn có (API)',
        'Đào tạo nhóm sử dụng (2 buổi)',
      ],
      process: [
        { step: 1, title: 'Audit & Tư vấn', desc: 'Đánh giá quy trình hiện tại và xác định điểm cần AI.' },
        { step: 2, title: 'Xây dựng & Fine-tune', desc: 'Phát triển mô hình AI phù hợp với dữ liệu doanh nghiệp.' },
        { step: 3, title: 'Tích hợp & Test', desc: 'Tích hợp vào hệ thống, kiểm tra hiệu suất.' },
        { step: 4, title: 'Deploy & Đào tạo', desc: 'Go-live, đào tạo nhóm và theo dõi 1 tháng đầu.' },
      ],
    },
    {
      slug: 'ai-competition',
      name: 'Sản phẩm AI cho Cuộc thi',
      short_description:
        'Phát triển sản phẩm AI đạt giải cho các cuộc thi hackathon, startup pitch.',
      description:
        'Đồng hành phát triển sản phẩm AI đạt giải cho hackathon, startup pitch và nghiên cứu khoa học.',
      price_from: null,
      price_label: 'Liên hệ',
      icon: 'trophy',
      color_theme: 'yellow',
      is_active: true,
      features: [
        'Tư vấn ý tưởng & chiến lược cạnh tranh',
        'Phát triển prototype nhanh (48-72h)',
        'Demo hoàn chỉnh & slide thuyết trình',
        'Báo cáo kỹ thuật chuyên sâu',
        'Đồng hành qua tất cả vòng thi',
        'Hỗ trợ pitch trước ban giám khảo',
        'Portfolio & CV hỗ trợ sau cuộc thi',
        'Mã nguồn thuộc về đội thi',
      ],
      process: [
        { step: 1, title: 'Tiếp nhận yêu cầu', desc: 'Phân tích đề thi, xác định hướng giải quyết độc đáo.' },
        { step: 2, title: 'Phát triển nhanh', desc: 'Sprint development 24-72h tạo prototype hoạt động.' },
        { step: 3, title: 'Hoàn thiện & Demo', desc: 'Tinh chỉnh sản phẩm, chuẩn bị demo ấn tượng.' },
        { step: 4, title: 'Hỗ trợ pitch', desc: 'Luyện thuyết trình, trả lời câu hỏi ban giám khảo.' },
      ],
    },
  ],
}

export const DEFAULT_ABOUT_CONTENT: AboutContent = {
  badge: 'Về chúng tôi',
  hero_title: 'Chào mừng đến với',
  hero_highlight: 'DT SHOP',
  hero_subtitle:
    'DT SHOP được xây dựng bởi Đỗ Đức Trí – một developer với niềm đam mê tạo ra những công cụ hữu ích và dịch vụ chuyên nghiệp cho cộng đồng công nghệ Việt Nam.',
  story_title: 'Câu chuyện của DT SHOP',
  story_paragraphs: [
    'DT SHOP ra đời từ nhu cầu thực tế – khi tôi (Đỗ Đức Trí) cần những công cụ MMO chất lượng nhưng không tìm được sản phẩm đáng tin cậy trên thị trường. Thay vì phụ thuộc vào sản phẩm nước ngoài thiếu hỗ trợ tiếng Việt, tôi quyết định tự xây dựng.',
    'Từ những tool đơn giản ban đầu, DT SHOP đã phát triển thành một nền tảng cung cấp source code chất lượng cao và dịch vụ lập trình web/app/AI cho doanh nghiệp. Mỗi sản phẩm đều được kiểm thử kỹ lưỡng và có tài liệu hướng dẫn rõ ràng bằng tiếng Việt.',
    'Chúng tôi cam kết tiếp tục phát triển thêm nhiều sản phẩm và dịch vụ công nghệ chất lượng cao, hỗ trợ tận tâm và đồng hành lâu dài cùng cộng đồng công nghệ Việt Nam.',
  ],
  values_title: 'Giá trị cốt lõi',
  values: [
    {
      icon: 'target',
      title: 'Sứ mệnh',
      desc: 'Cung cấp công cụ và dịch vụ công nghệ chất lượng cao, giá hợp lý cho cộng đồng Việt Nam.',
    },
    {
      icon: 'eye',
      title: 'Tầm nhìn',
      desc: 'Trở thành nền tảng công nghệ hàng đầu cho cộng đồng MMO và startup công nghệ Việt.',
    },
    {
      icon: 'heart',
      title: 'Giá trị',
      desc: 'Chất lượng, minh bạch, hỗ trợ tận tâm. Mỗi sản phẩm đều được kiểm thử kỹ trước khi phát hành.',
    },
    {
      icon: 'award',
      title: 'Cam kết',
      desc: 'Hoàn tiền 100% nếu sản phẩm không hoạt động như mô tả. Hỗ trợ 24/7 qua Zalo.',
    },
  ],
  cta_title: 'Sẵn sàng bắt đầu?',
  cta_subtitle: 'Khám phá cửa hàng hoặc liên hệ để tư vấn miễn phí.',
  cta_primary_text: 'Khám phá cửa hàng',
  cta_secondary_text: 'Dịch vụ & Báo giá',
}
