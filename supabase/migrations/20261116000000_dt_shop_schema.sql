-- ========================================================
-- DT SHOP - SCHEMA MIGRATION POSTGRESQL & SUPABASE RLS
-- Thương hiệu: ĐỖ ĐỨC TRÍ
-- ========================================================

-- Kích hoạt UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================================
-- 1. BẢNG PROFILES (HỒ SƠ NGƯỜI DÙNG)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================
-- 2. BẢNG PRODUCTS (SẢN PHẨM: TOOL MMO, SOURCE CODE, TEMPLATE)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    short_desc TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('mmo-tool', 'source-code', 'template')),
    images TEXT[] NOT NULL DEFAULT '{}',
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_free BOOLEAN NOT NULL DEFAULT false,
    download_url TEXT,
    version TEXT NOT NULL DEFAULT '1.0.0',
    downloads_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================
-- 3. BẢNG PLANS (GÓI BẢN QUYỀN SẢN PHẨM)
-- duration_days: 7, 30, 365, 0 (0 = vĩnh viễn)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    price BIGINT NOT NULL DEFAULT 0,
    duration_days INTEGER NOT NULL DEFAULT 30,
    max_devices INTEGER NOT NULL DEFAULT 1,
    is_active BOOLEAN NOT NULL DEFAULT true,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================
-- 4. BẢNG ORDERS (ĐƠN HÀNG)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    plan_id UUID REFERENCES public.plans(id) ON DELETE SET NULL,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    amount BIGINT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
    payment_code TEXT NOT NULL UNIQUE,
    payment_method TEXT NOT NULL DEFAULT 'vietqr',
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================
-- 5. BẢNG LICENSES (KHÓA BẢN QUYỀN)
-- Key lưu dạng SHA-256 hash để bảo mật tối đa
-- key_prefix lưu 8 ký tự đầu để người dùng nhận diện (VD: "DT7A-9X2Y")
-- ========================================================
CREATE TABLE IF NOT EXISTS public.licenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key_hash TEXT NOT NULL UNIQUE,
    key_prefix TEXT NOT NULL,
    plan_id UUID REFERENCES public.plans(id) ON DELETE SET NULL,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ, -- NULL nghĩa là vĩnh viễn (lifetime)
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'locked', 'expired')),
    max_devices INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================
-- 6. BẢNG ACTIVATIONS (KÍCH HOẠT THIẾT BỊ / MÁY TÍNH)
-- HWID (Hardware ID) định danh máy tính của người dùng
-- ========================================================
CREATE TABLE IF NOT EXISTS public.activations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    license_id UUID NOT NULL REFERENCES public.licenses(id) ON DELETE CASCADE,
    hwid TEXT NOT NULL,
    device_name TEXT NOT NULL DEFAULT 'PC-User',
    ip_address TEXT,
    last_seen TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT unique_license_hwid UNIQUE(license_id, hwid)
);

-- ========================================================
-- 7. BẢNG PRODUCT_VERSIONS (PHIÊN BẢN SẢN PHẨM & TẢI VỀ)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.product_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    version TEXT NOT NULL,
    file_url TEXT NOT NULL,
    file_size BIGINT,
    notes TEXT,
    is_required_update BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================
-- 8. BẢNG QUOTES (YÊU CẦU BÁO GIÁ DỊCH VỤ)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.quotes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_slug TEXT NOT NULL,
    full_name TEXT NOT NULL,
    contact TEXT NOT NULL,
    description TEXT NOT NULL,
    budget TEXT NOT NULL DEFAULT 'negotiable',
    deadline TEXT,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================
-- 9. BẢNG POSTS (BÀI VIẾT BLOG)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    content TEXT NOT NULL,
    excerpt TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Kiến thức',
    tags TEXT[] NOT NULL DEFAULT '{}',
    cover_image TEXT,
    published BOOLEAN NOT NULL DEFAULT true,
    published_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
    author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================
-- 10. BẢNG AUDIT_LOGS (NHẬT KÝ HOẠT ĐỘNG HỆ THỐNG)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    action TEXT NOT NULL, -- 'activate', 'verify_fail', 'lock', 'renew', 'deactivate', etc.
    entity_type TEXT NOT NULL, -- 'license', 'order', 'product', 'user', 'auth'
    entity_id TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    ip_address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================
-- INDEXES TỐI ƯU HIỆU NĂNG TRUY VẤN
-- ========================================================
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);
CREATE INDEX IF NOT EXISTS idx_plans_product_id ON public.plans(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_payment_code ON public.orders(payment_code);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_licenses_user_id ON public.licenses(user_id);
CREATE INDEX IF NOT EXISTS idx_licenses_key_hash ON public.licenses(key_hash);
CREATE INDEX IF NOT EXISTS idx_activations_license_id ON public.activations(license_id);
CREATE INDEX IF NOT EXISTS idx_activations_hwid ON public.activations(hwid);
CREATE INDEX IF NOT EXISTS idx_posts_slug ON public.posts(slug);
CREATE INDEX IF NOT EXISTS idx_quotes_status ON public.quotes(status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);

-- ========================================================
-- TRIGGER TỰ ĐỘNG CẬP NHẬT UPDATED_AT
-- ========================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER update_licenses_updated_at BEFORE UPDATE ON public.licenses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER update_quotes_updated_at BEFORE UPDATE ON public.quotes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========================================================
-- TRIGGER TỰ ĐỘNG TẠO PROFILE KHI ĐĂNG NHẬP GOOGLE OAUTH
-- ========================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
        COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', NULL),
        'user' -- Role mặc định là user, quyền admin gán qua ADMIN_EMAILS hoặc update thủ công
    )
    ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        avatar_url = EXCLUDED.avatar_url,
        updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT OR UPDATE ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ========================================================
-- CẤU HÌNH ROW LEVEL SECURITY (RLS) - BẢO MẬT TUYỆT ĐỐI
-- ========================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper function: Kiểm tra người dùng có phải là Admin hay không
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN (
        SELECT role = 'admin' 
        FROM public.profiles 
        WHERE id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- --- RLS: PROFILES ---
CREATE POLICY "Public profiles can be viewed by anyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "Admins have full access to profiles" ON public.profiles FOR ALL USING (public.is_admin());

-- --- RLS: PRODUCTS ---
CREATE POLICY "Active products can be viewed by anyone" ON public.products FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Admins have full access to products" ON public.products FOR ALL USING (public.is_admin());

-- --- RLS: PLANS ---
CREATE POLICY "Active plans can be viewed by anyone" ON public.plans FOR SELECT USING (is_active = true OR public.is_admin());
CREATE POLICY "Admins have full access to plans" ON public.plans FOR ALL USING (public.is_admin());

-- --- RLS: ORDERS ---
CREATE POLICY "Users can view their own orders" ON public.orders FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users can create their own orders" ON public.orders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can update orders" ON public.orders FOR UPDATE USING (public.is_admin());

-- --- RLS: LICENSES ---
CREATE POLICY "Users can view their own licenses" ON public.licenses FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Admins have full access to licenses" ON public.licenses FOR ALL USING (public.is_admin());

-- --- RLS: ACTIVATIONS ---
CREATE POLICY "Users can view activations of their licenses" ON public.activations FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.licenses 
        WHERE licenses.id = activations.license_id 
        AND (licenses.user_id = auth.uid() OR public.is_admin())
    )
);
CREATE POLICY "Users can delete activations to unbind device" ON public.activations FOR DELETE USING (
    EXISTS (
        SELECT 1 FROM public.licenses 
        WHERE licenses.id = activations.license_id 
        AND (licenses.user_id = auth.uid() OR public.is_admin())
    )
);
CREATE POLICY "Admins have full access to activations" ON public.activations FOR ALL USING (public.is_admin());

-- --- RLS: PRODUCT_VERSIONS ---
CREATE POLICY "Product versions can be viewed by anyone" ON public.product_versions FOR SELECT USING (true);
CREATE POLICY "Admins have full access to product versions" ON public.product_versions FOR ALL USING (public.is_admin());

-- --- RLS: QUOTES ---
CREATE POLICY "Anyone can submit a quote request" ON public.quotes FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can view and manage all quotes" ON public.quotes FOR ALL USING (public.is_admin());

-- --- RLS: POSTS ---
CREATE POLICY "Published posts can be viewed by anyone" ON public.posts FOR SELECT USING (published = true OR public.is_admin());
CREATE POLICY "Admins have full access to posts" ON public.posts FOR ALL USING (public.is_admin());

-- --- RLS: AUDIT_LOGS ---
CREATE POLICY "Admins can view audit logs" ON public.audit_logs FOR SELECT USING (public.is_admin());

-- ========================================================
-- DỮ LIỆU MẪU (SEED DATA CHUẨN)
-- ========================================================

-- 1. Thêm 3 Tool mẫu + 2 Source Code
INSERT INTO public.products (id, name, slug, description, short_desc, category, images, is_active, is_free, version, downloads_count)
VALUES 
(
    '00000000-0000-0000-0000-000000000001',
    'Sub Studio – Dịch & Lồng tiếng Video',
    'sub-studio',
    'Sub Studio là phần mềm AI tự động hóa quy trình làm video quốc tế: tự động bóc phụ đề (Whisper AI), dịch chuẩn ngữ cảnh sang hơn 50 ngôn ngữ, và lồng tiếng (Voice cloning & TTS cao cấp) với giọng điệu tự nhiên chuẩn người thật. Hỗ trợ xuất file SRT, ASS và render video trực tiếp không giảm chất lượng.',
    'Tool dịch và lồng tiếng video tự động bằng AI, xuất phụ đề song ngữ và giọng đọc AI chuẩn Việt/Anh.',
    'mmo-tool',
    ARRAY['/images/products/sub-studio-1.png'],
    true,
    false,
    '2.4.0',
    0
),
(
    '00000000-0000-0000-0000-000000000002',
    'Auto Edit Shorts Hàng Loạt',
    'auto-edit-shorts',
    'Giải pháp tối ưu cho dân làm Affiliate và Reup sạch: Cắt ghép video dài thành hàng trăm video ngắn tự động, tự động nhận diện khung hình đẹp nhất, phóng to thu nhỏ, lật khung hình, chèn watermark động và hiệu ứng chuyển cảnh chống bản quyền TikTok, YouTube Shorts, Reels.',
    'Chỉnh sửa video ngắn hàng loạt: cắt ghép, zoom lật, phụ đề tự động và chống quét bản quyền.',
    'mmo-tool',
    ARRAY['/images/products/auto-edit-shorts-1.png'],
    true,
    false,
    '1.8.5',
    0
),
(
    '00000000-0000-0000-0000-000000000003',
    'Review Phim Auto (1-Click)',
    'review-phim-auto',
    'Tool dựng video tóm tắt phim hoàn toàn tự động: Phân tích kịch bản gốc, sinh lời bình hấp dẫn, tạo giọng đọc truyền cảm và tự động cắt ghép phân cảnh phim tương ứng với giọng nói chỉ trong vòng 5 phút.',
    'Tự động tóm tắt phim, sinh kịch bản giọng đọc và ghép cảnh review phim chuyên nghiệp 1-click.',
    'mmo-tool',
    ARRAY['/images/products/review-phim-auto-1.png'],
    true,
    false,
    '3.1.2',
    0
),
(
    '00000000-0000-0000-0000-000000000004',
    'Next.js 15 Starter Kit (Full Auth & Supabase)',
    'nextjs-starter-kit',
    'Source code khởi đầu chuẩn doanh nghiệp: Next.js 15 App Router, TypeScript, Tailwind CSS, Supabase SSR Auth, Dark/Light mode, Zod validation và cấu trúc thư mục module hóa sạch sẽ.',
    'Source code Next.js + Supabase Auth hoàn chỉnh, miễn phí 100% cho cộng đồng.',
    'source-code',
    ARRAY['/images/products/nextjs-starter-1.png'],
    true,
    true,
    '1.0.0',
    0
),
(
    '00000000-0000-0000-0000-000000000005',
    'E-Commerce MMO Template Full API',
    'ecommerce-mmo-template',
    'Giao diện và backend bán hàng sản phẩm số tích hợp thanh toán VietQR tự động, quản lý kho key và gửi email khách hàng. Phù hợp cho cá nhân kinh doanh dịch vụ MMO.',
    'Template website bán hàng số hoàn chỉnh với VietQR webhook tự động.',
    'template',
    ARRAY['/images/products/ecommerce-mmo-1.png'],
    true,
    false,
    '1.2.0',
    0
)
ON CONFLICT (id) DO NOTHING;

-- 2. Thêm các Gói bản quyền (Plans) cho 3 Tool MMO
-- Tool 1: Sub Studio
INSERT INTO public.plans (product_id, name, price, duration_days, max_devices, sort_order)
VALUES 
('00000000-0000-0000-0000-000000000001', 'Gói Trải nghiệm (7 ngày)', 99000, 7, 1, 1),
('00000000-0000-0000-0000-000000000001', 'Gói Tiêu chuẩn (30 ngày)', 299000, 30, 1, 2),
('00000000-0000-0000-0000-000000000001', 'Gói Tiết kiệm (1 năm)', 899000, 365, 2, 3),
('00000000-0000-0000-0000-000000000001', 'Gói Vĩnh viễn (Trọn đời)', 1799000, 0, 3, 4);

-- Tool 2: Auto Edit Shorts
INSERT INTO public.plans (product_id, name, price, duration_days, max_devices, sort_order)
VALUES 
('00000000-0000-0000-0000-000000000002', 'Gói Trải nghiệm (7 ngày)', 129000, 7, 1, 1),
('00000000-0000-0000-0000-000000000002', 'Gói Tiêu chuẩn (30 ngày)', 399000, 30, 1, 2),
('00000000-0000-0000-0000-000000000002', 'Gói Tiết kiệm (1 năm)', 1199000, 365, 2, 3),
('00000000-0000-0000-0000-000000000002', 'Gói Vĩnh viễn (Trọn đời)', 2399000, 0, 3, 4);

-- Tool 3: Review Phim Auto
INSERT INTO public.plans (product_id, name, price, duration_days, max_devices, sort_order)
VALUES 
('00000000-0000-0000-0000-000000000003', 'Gói Trải nghiệm (7 ngày)', 149000, 7, 1, 1),
('00000000-0000-0000-0000-000000000003', 'Gói Tiêu chuẩn (30 ngày)', 449000, 30, 1, 2),
('00000000-0000-0000-0000-000000000003', 'Gói Tiết kiệm (1 năm)', 1399000, 365, 2, 3),
('00000000-0000-0000-0000-000000000003', 'Gói Vĩnh viễn (Trọn đời)', 2799000, 0, 3, 4);

-- Template trả phí: Gói mua mã nguồn
INSERT INTO public.plans (product_id, name, price, duration_days, max_devices, sort_order)
VALUES 
('00000000-0000-0000-0000-000000000005', 'Bản quyền Mã nguồn Toàn bộ', 499000, 0, 999, 1);

-- 3. Thêm bài viết Blog mẫu
INSERT INTO public.posts (id, title, slug, content, excerpt, category, tags, published)
VALUES 
(
    '00000000-0000-0000-0000-000000000011',
    'Hướng dẫn MMO Facebook 2026: Chiến lược tăng thu nhập bền vững',
    'huong-dan-mmo-facebook-2026',
    '## Tổng quan về MMO trên Facebook năm 2026

Facebook vẫn là mỏ vàng cho các nhà phát triển nội dung và người làm MMO (Make Money Online) nếu biết tận dụng tự động hóa thông minh.

### 1. Xu hướng Video Ngắn Reels & Tự động hóa
Thuật toán Facebook hiện ưu tiên mạnh mẽ cho Reels. Việc sở hữu các công cụ tự động cắt ghép, biến tấu kịch bản và xuất bản hàng loạt video chất lượng cao là chìa khóa để đạt hàng triệu view mà không kiệt sức.

### 2. Xây dựng thương hiệu cá nhân bền vững
Đừng chỉ reup thô sơ. Hãy kết hợp phụ đề song ngữ và giọng đọc AI (như công cụ Sub Studio) để mở rộng tệp khán giả quốc tế, tăng RPM quảng cáo lên gấp 5-10 lần so với lượt xem tại Việt Nam.',
    'Tổng hợp các phương pháp MMO Facebook hiệu quả nhất năm 2026, từ xây dựng video Reels đến affiliate marketing thông minh.',
    'Hướng dẫn',
    ARRAY['mmo', 'facebook', 'video-ai'],
    true
),
(
    '00000000-0000-0000-0000-000000000012',
    'Next.js 16 và Supabase: Cặp đôi hoàn hảo cho sản phẩm số',
    'nextjs-16-supabase-san-pham-so',
    '## Tại sao nên chọn Next.js 16 kết hợp Supabase?

Khi xây dựng cổng bán license key hoặc dịch vụ lập trình chuyên nghiệp, bảo mật và tốc độ là hai yếu tố sống còn.

### 1. Row Level Security (RLS) bảo vệ dữ liệu ở tầng Database
Không cần viết hàng trăm dòng code kiểm tra quyền ở backend; chính PostgreSQL của Supabase sẽ chặn đứng mọi hành vi truy cập dữ liệu trái phép từ client.

### 2. Server Components và API Route siêu tốc
Với Turbopack và App Router mới nhất, thời gian phản hồi cho các yêu cầu kiểm tra license chỉ tính bằng mili giây, đảm bảo tool của bạn khởi động tức thì.',
    'Khám phá kiến trúc hiện đại với Next.js 16, Supabase RLS và hệ thống License API an toàn cho sản phẩm số.',
    'Lập trình',
    ARRAY['nextjs', 'supabase', 'security'],
    true
),
(
    '00000000-0000-0000-0000-000000000013',
    'AI trong kinh doanh: Tối ưu 80% thời gian với Automation & OCR',
    'ai-trong-kinh-doanh-automation-ocr',
    '## Cách doanh nghiệp tiết kiệm hàng triệu đồng mỗi tháng nhờ AI

Trí tuệ nhân tạo không còn là thứ xa vời mà đã trực tiếp tham gia vào việc giảm bớt tác vụ thủ công.

### 1. Tự động hóa đối soát thanh toán ngân hàng
Thay vì cử nhân viên ngồi kiểm tra từng giao dịch ngân hàng, hệ thống webhook VietQR kết hợp AI OCR có thể xác nhận đơn hàng và kích hoạt dịch vụ cho khách ngay trong 3 giây.

### 2. Chatbot AI trả lời tự nhiên theo kịch bản thực tế
Chatbot huấn luyện riêng theo dữ liệu dịch vụ của bạn giúp chốt đơn 24/7 mà không lo sót khách hàng tiềm năng.',
    'Danh sách các ứng dụng AI thực tế giúp doanh nghiệp và cá nhân tự động hóa công việc lặp đi lặp lại hiệu quả nhất.',
    'AI & Công nghệ',
    ARRAY['ai', 'ocr', 'automation'],
    true
)
ON CONFLICT (id) DO NOTHING;
