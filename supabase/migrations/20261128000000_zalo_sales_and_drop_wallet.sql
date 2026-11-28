-- ========================================================
-- DT SHOP - MIGRATION: CHUYỂN SANG BÁN QUA ZALO & GỠ HỆ THỐNG VÍ
-- Phiên bản: 20261128000000 (An toàn chạy lại nhiều lần - Idempotent)
-- ========================================================

-- ========================================================
-- 1. GỠ BỎ TRIGGER, HÀM RPC VÀ BẢNG CỦA HỆ THỐNG VÍ CŨ
-- (Kiểm tra tồn tại bảng trước khi DROP TRIGGER để tránh lỗi 42P01)
-- ========================================================
DO $$
BEGIN
    IF to_regclass('public.profiles') IS NOT NULL THEN
        DROP TRIGGER IF EXISTS trg_create_wallet_on_profile ON public.profiles;
    END IF;
    IF to_regclass('public.wallet_transactions') IS NOT NULL THEN
        DROP TRIGGER IF EXISTS trg_prevent_wallet_tx_update_delete ON public.wallet_transactions;
    END IF;
    IF to_regclass('public.shop_revenues') IS NOT NULL THEN
        DROP TRIGGER IF EXISTS trg_prevent_shop_revenues_update_delete ON public.shop_revenues;
    END IF;
    IF to_regclass('public.wallets') IS NOT NULL THEN
        DROP TRIGGER IF EXISTS update_wallets_updated_at ON public.wallets;
    END IF;
END;
$$;

DROP FUNCTION IF EXISTS public.handle_user_wallet_creation() CASCADE;
DROP FUNCTION IF EXISTS public.prevent_wallet_tx_modification() CASCADE;
DROP FUNCTION IF EXISTS public.generate_unique_deposit_code() CASCADE;
DROP FUNCTION IF EXISTS public.credit_wallet_from_deposit(TEXT, UUID, BIGINT, TEXT, JSONB) CASCADE;
DROP FUNCTION IF EXISTS public.credit_unmatched_deposit_manual(UUID, UUID, UUID, TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.purchase_auto_order(UUID, UUID, UUID, BIGINT, TEXT, BOOLEAN, TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.purchase_auto_order(UUID, UUID, UUID, BIGINT, TEXT, UUID, TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.purchase_manual_order(UUID, UUID, UUID, BIGINT, TEXT, JSONB, INT) CASCADE;
DROP FUNCTION IF EXISTS public.deliver_manual_order(UUID, UUID, TEXT, INT) CASCADE;
DROP FUNCTION IF EXISTS public.complete_manual_order(UUID, UUID, TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.dispute_manual_order(UUID, UUID, TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.refund_manual_order(UUID, UUID, TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.admin_adjust_wallet(UUID, BIGINT, TEXT, UUID) CASCADE;
DROP FUNCTION IF EXISTS public.verify_wallet_integrity() CASCADE;
DROP FUNCTION IF EXISTS public.cron_auto_refund_overdue_orders() CASCADE;
DROP FUNCTION IF EXISTS public.cron_auto_complete_delivered_orders() CASCADE;

DROP TABLE IF EXISTS public.wallet_transactions CASCADE;
DROP TABLE IF EXISTS public.shop_revenues CASCADE;
DROP TABLE IF EXISTS public.deposits CASCADE;
DROP TABLE IF EXISTS public.wallets CASCADE;
DROP TABLE IF EXISTS public.idempotency_keys CASCADE;
DROP TABLE IF EXISTS public.order_messages CASCADE;
DROP TABLE IF EXISTS public.stock_items CASCADE;

-- ========================================================
-- 2. CẬP NHẬT BẢNG LICENSES: LƯU KEY MÃ HÓA & TÍNH HẠN TỪ LÚC NHẬP VÀO TOOL
-- ========================================================
ALTER TABLE public.licenses
    ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.licenses
    ADD COLUMN IF NOT EXISTS key_encrypted TEXT,
    ADD COLUMN IF NOT EXISTS duration_days INTEGER NOT NULL DEFAULT 30,
    ADD COLUMN IF NOT EXISTS activated_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS notes TEXT,
    ADD COLUMN IF NOT EXISTS order_id UUID;

CREATE INDEX IF NOT EXISTS idx_licenses_order_id ON public.licenses(order_id);
CREATE INDEX IF NOT EXISTS idx_licenses_status ON public.licenses(status);

-- ========================================================
-- 3. CẬP NHẬT BẢNG ORDERS: TRẠNG THÁI MỚI & CHUYỂN ĐỔI ĐƠN CŨ
-- Trạng thái mới:
--   pending_contact (Chờ liên hệ)
--   processing      (Đang xử lý)
--   delivered       (Đã giao)
--   completed       (Hoàn tất)
--   cancelled       (Đã hủy)
-- ========================================================
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;

-- Script chuyển đổi trạng thái đơn cũ (test data) sang bộ trạng thái mới
UPDATE public.orders
SET status = CASE
    WHEN status IN ('pending', 'pending_delivery') THEN 'pending_contact'
    WHEN status = 'disputed' THEN 'processing'
    WHEN status = 'paid' THEN 'completed'
    WHEN status = 'refunded' THEN 'cancelled'
    WHEN status IN ('pending_contact', 'processing', 'delivered', 'completed', 'cancelled') THEN status
    ELSE 'pending_contact'
END;

ALTER TABLE public.orders ADD CONSTRAINT orders_status_check
    CHECK (status IN ('pending_contact', 'processing', 'delivered', 'completed', 'cancelled'));

ALTER TABLE public.orders
    ALTER COLUMN status SET DEFAULT 'pending_contact',
    ALTER COLUMN payment_method SET DEFAULT 'zalo';

ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS admin_note TEXT,
    ADD COLUMN IF NOT EXISTS delivered_content TEXT,
    ADD COLUMN IF NOT EXISTS assigned_license_id UUID REFERENCES public.licenses(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ;

-- Dọn các cột của luồng ví/escrow cũ nếu tồn tại
ALTER TABLE public.orders
    DROP COLUMN IF EXISTS delivery_type,
    DROP COLUMN IF EXISTS customer_data,
    DROP COLUMN IF EXISTS delivered_data_encrypted,
    DROP COLUMN IF EXISTS deadline,
    DROP COLUMN IF EXISTS confirm_deadline,
    DROP COLUMN IF EXISTS disputed_at,
    DROP COLUMN IF EXISTS dispute_reason,
    DROP COLUMN IF EXISTS refunded_at,
    DROP COLUMN IF EXISTS refund_reason;

ALTER TABLE public.products
    DROP COLUMN IF EXISTS delivery_type,
    DROP COLUMN IF EXISTS handover_hours,
    DROP COLUMN IF EXISTS customer_instructions;

ALTER TABLE public.plans
    DROP COLUMN IF EXISTS delivery_type,
    DROP COLUMN IF EXISTS handover_hours;

DROP INDEX IF EXISTS idx_orders_delivery_status;
DROP INDEX IF EXISTS idx_orders_deadline;
DROP INDEX IF EXISTS idx_orders_confirm_deadline;

CREATE INDEX IF NOT EXISTS idx_orders_pending_created ON public.orders(created_at DESC) WHERE status = 'pending_contact';

-- ========================================================
-- 4. BẢNG SITE_SETTINGS (CÀI ĐẶT ZALO, MẪU TIN NHẮN, TỰ HỦY ĐƠN, TELEGRAM)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.site_settings (
    id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    zalo_phone TEXT NOT NULL DEFAULT '0987654321',
    zalo_url TEXT NOT NULL DEFAULT 'https://zalo.me/0987654321',
    zalo_qr_url TEXT,
    message_template TEXT NOT NULL DEFAULT 'Chào shop, mình vừa đặt đơn [MÃ ĐƠN] mua [Tên sản phẩm - gói] giá [giá]. Email web của mình: [email].',
    auto_cancel_hours INTEGER NOT NULL DEFAULT 24 CHECK (auto_cancel_hours >= 1),
    telegram_enabled BOOLEAN NOT NULL DEFAULT true,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP TRIGGER IF EXISTS update_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER update_site_settings_updated_at
    BEFORE UPDATE ON public.site_settings
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage site settings" ON public.site_settings;
CREATE POLICY "Admins can manage site settings"
    ON public.site_settings FOR ALL
    USING (public.is_admin());

-- ========================================================
-- 4B. BẢNG ADMIN_2FA (ĐẢM BẢO TỒN TẠI TRÊN DB MỚI)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.admin_2fa (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    secret TEXT NOT NULL,
    is_enabled BOOLEAN NOT NULL DEFAULT false,
    backup_codes TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

DROP TRIGGER IF EXISTS update_admin_2fa_updated_at ON public.admin_2fa;
CREATE TRIGGER update_admin_2fa_updated_at
    BEFORE UPDATE ON public.admin_2fa
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.admin_2fa ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view their own 2fa" ON public.admin_2fa;
CREATE POLICY "Admins can view their own 2fa"
    ON public.admin_2fa FOR ALL
    USING (auth.uid() = user_id AND public.is_admin());

-- ========================================================
-- 5. CẬP NHẬT RLS BẢNG ORDERS: CHẶT CHẼ HƠN
-- Khách chỉ xem đơn của mình, chỉ tạo được đơn mới ở trạng thái pending_contact,
-- không tự sửa status/giá/ghi chú nội bộ
-- ========================================================
DROP POLICY IF EXISTS "Users can view their own orders" ON public.orders;
CREATE POLICY "Users can view their own orders"
    ON public.orders FOR SELECT
    USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users can create their own orders" ON public.orders;
CREATE POLICY "Users can create their own orders"
    ON public.orders FOR INSERT
    WITH CHECK (auth.uid() = user_id AND status = 'pending_contact');

DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;
CREATE POLICY "Admins can update orders"
    ON public.orders FOR UPDATE
    USING (public.is_admin());

-- ========================================================
-- 6. HÀM CRON: TỰ ĐỘNG HỦY ĐƠN "CHỜ LIÊN HỆ" QUÁ HẠN (MẶC ĐỊNH 24 GIỜ)
-- Chỉ service_role được phép gọi
-- ========================================================
CREATE OR REPLACE FUNCTION public.cron_auto_cancel_stale_orders()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_hours INT;
    v_cancelled_ids UUID[];
    v_count INT := 0;
BEGIN
    SELECT COALESCE(auto_cancel_hours, 24) INTO v_hours
    FROM public.site_settings
    WHERE id = 1;

    IF v_hours IS NULL OR v_hours < 1 THEN
        v_hours := 24;
    END IF;

    WITH updated AS (
        UPDATE public.orders
        SET status = 'cancelled',
            cancelled_at = timezone('utc'::text, now()),
            admin_note = COALESCE(admin_note || E'\n', '') || '[Hệ thống] Tự động hủy do quá ' || v_hours || ' giờ chờ liên hệ.',
            updated_at = timezone('utc'::text, now())
        WHERE status = 'pending_contact'
          AND created_at < timezone('utc'::text, now()) - make_interval(hours => v_hours)
        RETURNING id
    )
    SELECT array_agg(id), count(*) INTO v_cancelled_ids, v_count FROM updated;

    IF v_count > 0 THEN
        INSERT INTO public.audit_logs (action, entity_type, metadata)
        VALUES (
            'cron_auto_cancel_stale_orders',
            'order',
            jsonb_build_object('cancelled_count', v_count, 'auto_cancel_hours', v_hours, 'order_ids', v_cancelled_ids)
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'cancelled_count', v_count,
        'auto_cancel_hours', v_hours
    );
END;
$$;

REVOKE ALL ON FUNCTION public.cron_auto_cancel_stale_orders() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cron_auto_cancel_stale_orders() TO service_role;
