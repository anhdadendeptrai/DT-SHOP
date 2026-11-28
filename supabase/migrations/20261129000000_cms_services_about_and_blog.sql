-- ========================================================
-- DT SHOP - MIGRATION: CMS CHO DỊCH VỤ, GIỚI THIỆU & ĐỒNG BỘ BLOG
-- Phiên bản: 20261129000000 (An toàn chạy lại nhiều lần - Idempotent)
-- ========================================================

-- ========================================================
-- 1. BẢNG SITE_CONTENT (NỘI DUNG TRANG DỊCH VỤ & GIỚI THIỆU)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.site_content (
    key TEXT PRIMARY KEY,
    data JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP TRIGGER IF EXISTS update_site_content_updated_at ON public.site_content;
CREATE TRIGGER update_site_content_updated_at
    BEFORE UPDATE ON public.site_content
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read site content" ON public.site_content;
CREATE POLICY "Public can read site content"
    ON public.site_content FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Admins can manage site content" ON public.site_content;
CREATE POLICY "Admins can manage site content"
    ON public.site_content FOR ALL
    USING (public.is_admin());

-- ========================================================
-- 2. DỮ LIỆU MẶC ĐỊNH CHO DỊCH VỤ & GIỚI THIỆU
-- ========================================================
INSERT INTO public.site_content (key, data)
VALUES
(
    'services',
    $services${
      "home_eyebrow": "Dịch vụ",
      "home_title": "Dịch vụ của chúng tôi",
      "page_eyebrow": "Dịch vụ của chúng tôi",
      "page_title": "Bảng giá dịch vụ",
      "page_subtitle": "Chúng tôi cung cấp giải pháp công nghệ toàn diện từ website, app đến AI. Minh bạch, chất lượng, đúng hạn.",
      "items": [
        {
          "slug": "website",
          "name": "Thiết kế & Phát triển Website",
          "short_description": "Website doanh nghiệp, landing page, e-commerce chuyên nghiệp, SEO-ready.",
          "description": "Website doanh nghiệp, landing page, e-commerce chuyên nghiệp. Tối ưu SEO, tốc độ tải nhanh, giao diện đẹp trên mọi thiết bị.",
          "price_from": 299000,
          "price_label": null,
          "icon": "globe",
          "color_theme": "blue",
          "is_active": true,
          "features": [
            "Thiết kế UI/UX chuyên nghiệp",
            "Responsive mọi thiết bị (mobile, tablet, desktop)",
            "SEO On-Page cơ bản (meta, sitemap, schema)",
            "Tích hợp quản trị nội dung (CMS)",
            "Tích hợp Google Analytics",
            "Bảo trì 3 tháng miễn phí",
            "Bàn giao mã nguồn hoàn chỉnh",
            "Hỗ trợ deploy lên VPS/hosting"
          ],
          "process": [
            { "step": 1, "title": "Tư vấn & Lên kế hoạch", "desc": "Thảo luận yêu cầu, lên wireframe và timeline chi tiết." },
            { "step": 2, "title": "Thiết kế UI/UX", "desc": "Mockup đầy đủ trên Figma, sửa đến khi hài lòng." },
            { "step": 3, "title": "Lập trình & Tích hợp", "desc": "Code theo thiết kế, tích hợp backend và CMS." },
            { "step": 4, "title": "Test & Bàn giao", "desc": "Kiểm tra kỹ trên nhiều thiết bị, deploy và bàn giao." }
          ]
        },
        {
          "slug": "mobile-app",
          "name": "Phát triển App Di động",
          "short_description": "App iOS & Android với React Native, tích hợp đầy đủ backend và thanh toán.",
          "description": "App iOS & Android từ một codebase với React Native. Tích hợp đầy đủ backend, thanh toán và analytics.",
          "price_from": 999000,
          "price_label": null,
          "icon": "smartphone",
          "color_theme": "purple",
          "is_active": true,
          "features": [
            "iOS & Android từ 1 codebase (React Native)",
            "Đăng nhập xã hội (Google, Facebook, Apple)",
            "Tích hợp thanh toán (VNPay, Momo, ZaloPay)",
            "Push notification",
            "Dashboard quản trị (web)",
            "Realtime data với Supabase",
            "Hỗ trợ upload lên App Store & Play Store",
            "Bảo trì 3 tháng"
          ],
          "process": [
            { "step": 1, "title": "Phân tích yêu cầu", "desc": "Phân tích tính năng, luồng người dùng và kiến trúc." },
            { "step": 2, "title": "Prototype & Design", "desc": "Figma prototype tương tác, đánh giá UX." },
            { "step": 3, "title": "Sprint Development", "desc": "Phát triển theo sprint 2 tuần, demo sau mỗi sprint." },
            { "step": 4, "title": "QA & Launch", "desc": "Kiểm thử toàn diện, submit Store và hỗ trợ launch." }
          ]
        },
        {
          "slug": "ai-business",
          "name": "AI cho Doanh nghiệp",
          "short_description": "Chatbot AI, phân tích dữ liệu, tự động hóa quy trình kinh doanh bằng AI.",
          "description": "Chatbot AI chăm sóc khách hàng 24/7, phân tích dữ liệu kinh doanh thông minh và tự động hóa quy trình.",
          "price_from": 1999000,
          "price_label": null,
          "icon": "brain",
          "color_theme": "primary",
          "is_active": true,
          "features": [
            "Chatbot AI trả lời tự động 24/7",
            "Tích hợp vào website/Facebook/Zalo",
            "Phân tích dữ liệu bán hàng & khách hàng",
            "Tự động hóa email marketing",
            "Dashboard thông minh & báo cáo",
            "Fine-tuning model theo lĩnh vực",
            "Tích hợp vào hệ thống sẵn có (API)",
            "Đào tạo nhóm sử dụng (2 buổi)"
          ],
          "process": [
            { "step": 1, "title": "Audit & Tư vấn", "desc": "Đánh giá quy trình hiện tại và xác định điểm cần AI." },
            { "step": 2, "title": "Xây dựng & Fine-tune", "desc": "Phát triển mô hình AI phù hợp với dữ liệu doanh nghiệp." },
            { "step": 3, "title": "Tích hợp & Test", "desc": "Tích hợp vào hệ thống, kiểm tra hiệu suất." },
            { "step": 4, "title": "Deploy & Đào tạo", "desc": "Go-live, đào tạo nhóm và theo dõi 1 tháng đầu." }
          ]
        },
        {
          "slug": "ai-competition",
          "name": "Sản phẩm AI cho Cuộc thi",
          "short_description": "Phát triển sản phẩm AI đạt giải cho các cuộc thi hackathon, startup pitch.",
          "description": "Đồng hành phát triển sản phẩm AI đạt giải cho hackathon, startup pitch và nghiên cứu khoa học.",
          "price_from": null,
          "price_label": "Liên hệ",
          "icon": "trophy",
          "color_theme": "yellow",
          "is_active": true,
          "features": [
            "Tư vấn ý tưởng & chiến lược cạnh tranh",
            "Phát triển prototype nhanh (48-72h)",
            "Demo hoàn chỉnh & slide thuyết trình",
            "Báo cáo kỹ thuật chuyên sâu",
            "Đồng hành qua tất cả vòng thi",
            "Hỗ trợ pitch trước ban giám khảo",
            "Portfolio & CV hỗ trợ sau cuộc thi",
            "Mã nguồn thuộc về đội thi"
          ],
          "process": [
            { "step": 1, "title": "Tiếp nhận yêu cầu", "desc": "Phân tích đề thi, xác định hướng giải quyết độc đáo." },
            { "step": 2, "title": "Phát triển nhanh", "desc": "Sprint development 24-72h tạo prototype hoạt động." },
            { "step": 3, "title": "Hoàn thiện & Demo", "desc": "Tinh chỉnh sản phẩm, chuẩn bị demo ấn tượng." },
            { "step": 4, "title": "Hỗ trợ pitch", "desc": "Luyện thuyết trình, trả lời câu hỏi ban giám khảo." }
          ]
        }
      ]
    }$services$::jsonb
),
(
    'about',
    $about${
      "badge": "Về chúng tôi",
      "hero_title": "Chào mừng đến với",
      "hero_highlight": "DT SHOP",
      "hero_subtitle": "DT SHOP được xây dựng bởi Đỗ Đức Trí – một developer với niềm đam mê tạo ra những công cụ hữu ích và dịch vụ chuyên nghiệp cho cộng đồng công nghệ Việt Nam.",
      "story_title": "Câu chuyện của DT SHOP",
      "story_paragraphs": [
        "DT SHOP ra đời từ nhu cầu thực tế – khi tôi (Đỗ Đức Trí) cần những công cụ MMO chất lượng nhưng không tìm được sản phẩm đáng tin cậy trên thị trường. Thay vì phụ thuộc vào sản phẩm nước ngoài thiếu hỗ trợ tiếng Việt, tôi quyết định tự xây dựng.",
        "Từ những tool đơn giản ban đầu, DT SHOP đã phát triển thành một nền tảng cung cấp source code chất lượng cao và dịch vụ lập trình web/app/AI cho doanh nghiệp. Mỗi sản phẩm đều được kiểm thử kỹ lưỡng và có tài liệu hướng dẫn rõ ràng bằng tiếng Việt.",
        "Chúng tôi cam kết tiếp tục phát triển thêm nhiều sản phẩm và dịch vụ công nghệ chất lượng cao, hỗ trợ tận tâm và đồng hành lâu dài cùng cộng đồng công nghệ Việt Nam."
      ],
      "values_title": "Giá trị cốt lõi",
      "values": [
        {
          "icon": "target",
          "title": "Sứ mệnh",
          "desc": "Cung cấp công cụ và dịch vụ công nghệ chất lượng cao, giá hợp lý cho cộng đồng Việt Nam."
        },
        {
          "icon": "eye",
          "title": "Tầm nhìn",
          "desc": "Trở thành nền tảng công nghệ hàng đầu cho cộng đồng MMO và startup công nghệ Việt."
        },
        {
          "icon": "heart",
          "title": "Giá trị",
          "desc": "Chất lượng, minh bạch, hỗ trợ tận tâm. Mỗi sản phẩm đều được kiểm thử kỹ trước khi phát hành."
        },
        {
          "icon": "award",
          "title": "Cam kết",
          "desc": "Hoàn tiền 100% nếu sản phẩm không hoạt động như mô tả. Hỗ trợ 24/7 qua Zalo."
        }
      ],
      "cta_title": "Sẵn sàng bắt đầu?",
      "cta_subtitle": "Khám phá cửa hàng hoặc liên hệ để tư vấn miễn phí.",
      "cta_primary_text": "Khám phá cửa hàng",
      "cta_secondary_text": "Dịch vụ & Báo giá"
    }$about$::jsonb
)
ON CONFLICT (key) DO NOTHING;

-- ========================================================
-- 3. ĐẢM BẢO 3 BÀI VIẾT BLOG MẪU CÓ TRONG BẢNG POSTS (NẾU CHƯA CÓ)
-- ========================================================
INSERT INTO public.posts (id, title, slug, content, excerpt, category, tags, published, published_at)
VALUES
(
    '00000000-0000-0000-0000-000000000011',
    'Hướng dẫn MMO Facebook 2026: Chiến lược tăng thu nhập bền vững',
    'huong-dan-mmo-facebook-2026',
    E'## 1. Xu hướng kiếm tiền MMO Facebook trong năm 2026\n\nFacebook trong những năm gần đây đã có sự chuyển mình mạnh mẽ với việc ưu tiên thuật toán phân phối nội dung video ngắn (Facebook Reels). Đây là cơ hội vàng cho những nhà sáng tạo nội dung và dân MMO biết áp dụng công nghệ tự động hóa.\n\n### Những thay đổi thuật toán quan trọng:\n- **Tương tác thực & thời gian xem**: Lượt giữ chân người xem (Retention Rate) trong 3 giây đầu tiên quyết định đến 80% khả năng video được đẩy vào luồng đề xuất triệu view.\n- **Quét bản quyền âm thanh & hình ảnh thông minh**: Thuật toán AI của Meta có khả năng nhận diện hình ảnh trùng lặp rất gắt gao. Do đó, việc "reup thô" đã không còn đất sống.\n\n## 2. Chiến lược xây dựng kênh Reels tự động\n\n1. Khai thác nội dung gốc quốc tế.\n2. Tự động hóa dịch thuật & lồng tiếng bằng **Sub Studio**.\n3. Đổi mã nhận diện video với **Auto Edit Shorts**.',
    'Tổng hợp các phương pháp MMO Facebook hiệu quả nhất năm 2026, từ xây dựng video Reels ngắn đến affiliate marketing thông minh và tự động hóa quy trình.',
    'Hướng dẫn',
    ARRAY['mmo', 'facebook', 'video-ai', 'reels'],
    true,
    '2026-03-01T08:00:00Z'
),
(
    '00000000-0000-0000-0000-000000000012',
    'Next.js 16 và Supabase: Cặp đôi hoàn hảo cho sản phẩm số',
    'nextjs-16-supabase-san-pham-so',
    E'## 1. Thách thức khi xây dựng website bán sản phẩm số\n\nKhi bán các sản phẩm kỹ thuật số như **License Key**, **Source Code** hay **Khóa học**, bảo mật và tốc độ xác thực là hai yếu tố sống còn.\n\n## 2. Vì sao Next.js 16 kết hợp Supabase là giải pháp số 1?\n\n- Bảo vệ dữ liệu ở tầng Database với Row Level Security (RLS).\n- Tốc độ xử lý siêu tốc với Next.js 16 App Router.\n\n## 3. Kiến trúc License Key an toàn\n\nDatabase chỉ lưu mã băm SHA-256 của key và cấp JWT Token offline có chữ ký HMAC-SHA256.',
    'Khám phá kiến trúc hiện đại với Next.js 16 App Router, Supabase RLS và hệ thống License API an toàn cho các trang bán phần mềm bản quyền.',
    'Lập trình',
    ARRAY['nextjs', 'supabase', 'security', 'license'],
    true,
    '2026-02-20T08:00:00Z'
),
(
    '00000000-0000-0000-0000-000000000013',
    'AI trong kinh doanh: Tối ưu 80% thời gian với Automation & OCR',
    'ai-trong-kinh-doanh-automation-ocr',
    E'## 1. Tự động hóa không còn là đặc quyền của tập đoàn lớn\n\nVới sự phát triển của **VietQR Open API**, **Webhook ngân hàng** và **Mô hình thị giác máy tính OCR**, cá nhân kinh doanh và SME đều có thể tự động hóa 80% công việc lặp lại.\n\n## 2. 3 Ứng dụng AI thiết thực nhất\n\n1. Tự động hóa quy trình đối soát & xử lý đơn hàng.\n2. Trích xuất hóa đơn & chứng từ bằng AI OCR.\n3. Trợ lý AI Chatbot chăm sóc khách hàng 24/7.',
    'Danh sách các ứng dụng AI thực tế giúp doanh nghiệp và cá nhân tự động hóa công việc lặp đi lặp lại: đối soát chuyển khoản ngân hàng, trích xuất hóa đơn và chatbot bán hàng.',
    'AI & Công nghệ',
    ARRAY['ai', 'ocr', 'automation', 'vietqr'],
    true,
    '2026-02-15T08:00:00Z'
)
ON CONFLICT (id) DO NOTHING;
