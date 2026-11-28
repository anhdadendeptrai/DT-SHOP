-- ========================================================
-- DT SHOP - MIGRATION: HỆ THỐNG VÍ NỘI BỘ, SỔ CÁI & HAI KIỂU GIAO HÀNG
-- Phiên bản nâng cấp bảo mật: 20261117000000
-- ========================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ========================================================
-- 1. HÀM TẠO MÃ NẠP TIỀN CỐ ĐỊNH DUY NHẤT (DT + 6 KÝ TỰ RÕ RÀNG)
-- Loại bỏ các ký tự dễ nhầm lẫn như: 0, O, 1, I, L
-- ========================================================
CREATE OR REPLACE FUNCTION public.generate_unique_deposit_code()
RETURNS TEXT
LANGUAGE plpgsql
VOLATILE
SET search_path = public
AS $$
DECLARE
    chars TEXT := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
    code TEXT;
    exists_count INT;
    i INT;
BEGIN
    LOOP
        code := 'DT';
        FOR i IN 1..6 LOOP
            code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
        END LOOP;

        SELECT count(*) INTO exists_count FROM public.wallets WHERE deposit_code = code;
        IF exists_count = 0 THEN
            RETURN code;
        END IF;
    END LOOP;
END;
$$;

-- ========================================================
-- 2. BẢNG WALLETS (VÍ TIỀN NỘI BỘ NGƯỜI DÙNG)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.wallets (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    balance BIGINT NOT NULL DEFAULT 0 CHECK (balance >= 0),
    held_amount BIGINT NOT NULL DEFAULT 0 CHECK (held_amount >= 0),
    deposit_code TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_wallets_deposit_code ON public.wallets(deposit_code);
DROP TRIGGER IF EXISTS update_wallets_updated_at ON public.wallets;
CREATE TRIGGER update_wallets_updated_at BEFORE UPDATE ON public.wallets FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ========================================================
-- 3. BẢNG WALLET_TRANSACTIONS (SỔ CÁI BẤT BIẾN - APPEND ONLY)
-- Chỉ được INSERT, cấm tuyệt đối UPDATE hoặc DELETE
-- Theo dõi đồng thời biến động số dư khả dụng (amount) và tiền giữ (held_delta)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.wallet_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('topup', 'purchase', 'hold', 'release', 'refund', 'admin_adjust')),
    amount BIGINT NOT NULL, -- Dương khi cộng balance, âm khi trừ balance
    held_delta BIGINT NOT NULL DEFAULT 0, -- Dương khi tăng held_amount, âm khi giảm held_amount
    balance_after BIGINT NOT NULL CHECK (balance_after >= 0),
    held_after BIGINT NOT NULL DEFAULT 0 CHECK (held_after >= 0),
    ref_type TEXT NOT NULL, -- 'deposit', 'order', 'admin', 'dispute'
    ref_id TEXT,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.wallet_transactions
    ADD COLUMN IF NOT EXISTS held_delta BIGINT NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_wallet_tx_user_id ON public.wallet_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_wallet_tx_created_at ON public.wallet_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wallet_tx_ref ON public.wallet_transactions(ref_type, ref_id);

CREATE OR REPLACE FUNCTION public.prevent_wallet_tx_modification()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    RAISE EXCEPTION 'BẢNG SỔ CÁI LÀ BẤT BIẾN: Không được phép sửa hoặc xóa dữ liệu!';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_wallet_tx_update_delete ON public.wallet_transactions;
CREATE TRIGGER trg_prevent_wallet_tx_update_delete
    BEFORE UPDATE OR DELETE ON public.wallet_transactions
    FOR EACH ROW EXECUTE FUNCTION public.prevent_wallet_tx_modification();

-- ========================================================
-- 3B. BẢNG SHOP_REVENUES (SỔ CÁI DOANH THU CỦA SHOP - APPEND ONLY)
-- Ghi nhận doanh thu thực nhận khi đơn auto hoàn tất hoặc đơn manual chốt release
-- ========================================================
CREATE TABLE IF NOT EXISTS public.shop_revenues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    amount BIGINT NOT NULL CHECK (amount >= 0),
    source TEXT NOT NULL CHECK (source IN ('auto_purchase', 'manual_release')),
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_shop_revenues_created_at ON public.shop_revenues(created_at DESC);

DROP TRIGGER IF EXISTS trg_prevent_shop_revenues_update_delete ON public.shop_revenues;
CREATE TRIGGER trg_prevent_shop_revenues_update_delete
    BEFORE UPDATE OR DELETE ON public.shop_revenues
    FOR EACH ROW EXECUTE FUNCTION public.prevent_wallet_tx_modification();

-- ========================================================
-- 4. BẢNG DEPOSITS (LỊCH SỬ GIAO DỊCH TIỀN VÀO TỪ NGÂN HÀNG)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.deposits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    bank_tx_id TEXT NOT NULL UNIQUE,
    amount BIGINT NOT NULL CHECK (amount > 0),
    content TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('credited', 'unmatched')),
    raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    matched_at TIMESTAMPTZ,
    matched_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_deposits_bank_tx_id ON public.deposits(bank_tx_id);
CREATE INDEX IF NOT EXISTS idx_deposits_user_id ON public.deposits(user_id);
CREATE INDEX IF NOT EXISTS idx_deposits_status ON public.deposits(status);

-- ========================================================
-- 5. BẢNG STOCK_ITEMS (KHO HÀNG GIAO TỰ ĐỘNG)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.stock_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    plan_id UUID REFERENCES public.plans(id) ON DELETE CASCADE,
    content_encrypted TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'sold', 'reserved')),
    sold_to_order_id UUID,
    sold_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_stock_product_plan_avail ON public.stock_items(product_id, plan_id, status);
CREATE INDEX IF NOT EXISTS idx_stock_sold_order ON public.stock_items(sold_to_order_id);

-- ========================================================
-- 6. BẢNG ORDER_MESSAGES (KHUNG CHAT ĐƠN HÀNG THỦ CÔNG)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.order_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    sender_role TEXT NOT NULL CHECK (sender_role IN ('user', 'admin')),
    message TEXT NOT NULL,
    attachment_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_order_messages_order_id ON public.order_messages(order_id, created_at ASC);

-- ========================================================
-- 7. BẢNG ADMIN_2FA (BẢO MẬT 2 LỚP TOTP CHO ADMIN)
-- secret được mã hóa AES-256-GCM; backup_codes lưu dạng SHA-256 hash
-- ========================================================
CREATE TABLE IF NOT EXISTS public.admin_2fa (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    secret TEXT NOT NULL,
    is_enabled BOOLEAN NOT NULL DEFAULT false,
    backup_codes TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================
-- 8. BẢNG IDEMPOTENCY_KEYS (CHỐNG CLICK ĐÚP KHI MUA HÀNG)
-- ========================================================
CREATE TABLE IF NOT EXISTS public.idempotency_keys (
    key TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing', 'completed')),
    response_data JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.idempotency_keys
    ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('processing', 'completed'));

CREATE INDEX IF NOT EXISTS idx_idempotency_created_at ON public.idempotency_keys(created_at);

-- ========================================================
-- 9. NÂNG CẤP CẤU TRÚC BẢNG PRODUCTS VÀ PLANS
-- ========================================================
ALTER TABLE public.products
    ADD COLUMN IF NOT EXISTS delivery_type TEXT NOT NULL DEFAULT 'auto' CHECK (delivery_type IN ('auto', 'manual')),
    ADD COLUMN IF NOT EXISTS handover_hours INTEGER NOT NULL DEFAULT 24,
    ADD COLUMN IF NOT EXISTS customer_instructions TEXT;

ALTER TABLE public.plans
    ADD COLUMN IF NOT EXISTS delivery_type TEXT DEFAULT 'auto' CHECK (delivery_type IN ('auto', 'manual')),
    ADD COLUMN IF NOT EXISTS handover_hours INTEGER DEFAULT 24;

-- ========================================================
-- 10. NÂNG CẤP CẤU TRÚC BẢNG ORDERS
-- ========================================================
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders ADD CONSTRAINT orders_status_check
    CHECK (status IN ('pending', 'paid', 'pending_delivery', 'delivered', 'completed', 'disputed', 'refunded', 'cancelled'));

ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS delivery_type TEXT NOT NULL DEFAULT 'auto' CHECK (delivery_type IN ('auto', 'manual')),
    ADD COLUMN IF NOT EXISTS customer_data JSONB DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS delivered_data_encrypted TEXT,
    ADD COLUMN IF NOT EXISTS deadline TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS confirm_deadline TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS disputed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS dispute_reason TEXT,
    ADD COLUMN IF NOT EXISTS refunded_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS refund_reason TEXT;

CREATE INDEX IF NOT EXISTS idx_orders_delivery_status ON public.orders(delivery_type, status);
CREATE INDEX IF NOT EXISTS idx_orders_deadline ON public.orders(deadline) WHERE status = 'pending_delivery';
CREATE INDEX IF NOT EXISTS idx_orders_confirm_deadline ON public.orders(confirm_deadline) WHERE status = 'delivered';

-- ========================================================
-- 11. TỰ ĐỘNG TẠO VÍ KHI CÓ USER MỚI (TRIGGER)
-- ========================================================
CREATE OR REPLACE FUNCTION public.handle_user_wallet_creation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    new_code TEXT;
BEGIN
    new_code := public.generate_unique_deposit_code();
    INSERT INTO public.wallets (user_id, balance, held_amount, deposit_code)
    VALUES (NEW.id, 0, 0, new_code)
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_create_wallet_on_profile ON public.profiles;
CREATE TRIGGER trg_create_wallet_on_profile
    AFTER INSERT ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_user_wallet_creation();

-- ========================================================
-- 12. HÀM RPC: CỘNG TIỀN VÍ TỪ WEBHOOK NGÂN HÀNG (ACID TRANSACTION)
-- Chỉ service_role mới được gọi
-- ========================================================
CREATE OR REPLACE FUNCTION public.credit_wallet_from_deposit(
    p_bank_tx_id TEXT,
    p_user_id UUID,
    p_amount BIGINT,
    p_content TEXT,
    p_raw_payload JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_wallet RECORD;
    v_new_balance BIGINT;
    v_deposit_id UUID;
BEGIN
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RETURN jsonb_build_object('success', false, 'error', 'Số tiền nạp phải lớn hơn 0');
    END IF;

    -- 1. Chống trùng lặp bằng UNIQUE bank_tx_id trước khi khóa ví
    INSERT INTO public.deposits (user_id, bank_tx_id, amount, content, status, raw_payload, matched_at)
    VALUES (p_user_id, p_bank_tx_id, p_amount, p_content, 'credited', p_raw_payload, timezone('utc'::text, now()))
    ON CONFLICT (bank_tx_id) DO NOTHING
    RETURNING id INTO v_deposit_id;

    IF v_deposit_id IS NULL THEN
        RETURN jsonb_build_object(
            'success', true,
            'message', 'Giao dịch ngân hàng này đã được xử lý trước đó (Idempotent)',
            'already_processed', true
        );
    END IF;

    -- 2. Khóa dòng ví của user (SELECT ... FOR UPDATE)
    SELECT * INTO v_wallet
    FROM public.wallets
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        INSERT INTO public.wallets (user_id, balance, held_amount, deposit_code)
        VALUES (p_user_id, p_amount, 0, public.generate_unique_deposit_code())
        RETURNING * INTO v_wallet;
        v_new_balance := p_amount;
    ELSE
        v_new_balance := v_wallet.balance + p_amount;
        UPDATE public.wallets
        SET balance = v_new_balance,
            updated_at = timezone('utc'::text, now())
        WHERE user_id = p_user_id;
    END IF;

    -- 3. Ghi sổ cái bất biến (wallet_transactions)
    INSERT INTO public.wallet_transactions (
        user_id, type, amount, held_delta, balance_after, held_after, ref_type, ref_id, note
    )
    VALUES (
        p_user_id,
        'topup',
        p_amount,
        0,
        v_new_balance,
        v_wallet.held_amount,
        'deposit',
        v_deposit_id::text,
        'Nạp tiền tự động qua chuyển khoản ngân hàng (' || p_bank_tx_id || ')'
    );

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Cộng tiền vào ví thành công',
        'deposit_id', v_deposit_id,
        'new_balance', v_new_balance,
        'already_processed', false
    );
END;
$$;

-- ========================================================
-- 13. HÀM RPC: ADMIN GÁN THỦ CÔNG TIỀN CHƯA KHỚP CHO MỘT USER
-- ========================================================
CREATE OR REPLACE FUNCTION public.credit_unmatched_deposit_manual(
    p_deposit_id UUID,
    p_target_user_id UUID,
    p_admin_id UUID,
    p_note TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_deposit RECORD;
    v_wallet RECORD;
    v_new_balance BIGINT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND role = 'admin') THEN
        RAISE EXCEPTION 'Chỉ quản trị viên hợp lệ mới có quyền gán tiền chưa khớp!';
    END IF;

    SELECT * INTO v_deposit
    FROM public.deposits
    WHERE id = p_deposit_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Không tìm thấy giao dịch nạp tiền!');
    END IF;

    IF v_deposit.status = 'credited' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Giao dịch này đã được ghi nhận trước đó!');
    END IF;

    SELECT * INTO v_wallet
    FROM public.wallets
    WHERE user_id = p_target_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Người dùng chưa có ví tiền!');
    END IF;

    v_new_balance := v_wallet.balance + v_deposit.amount;

    UPDATE public.wallets
    SET balance = v_new_balance,
        updated_at = timezone('utc'::text, now())
    WHERE user_id = p_target_user_id;

    UPDATE public.deposits
    SET user_id = p_target_user_id,
        status = 'credited',
        matched_at = timezone('utc'::text, now()),
        matched_by = p_admin_id
    WHERE id = p_deposit_id;

    INSERT INTO public.wallet_transactions (
        user_id, type, amount, held_delta, balance_after, held_after, ref_type, ref_id, note
    )
    VALUES (
        p_target_user_id,
        'topup',
        v_deposit.amount,
        0,
        v_new_balance,
        v_wallet.held_amount,
        'deposit',
        p_deposit_id::text,
        'Admin gán thủ công giao dịch chưa khớp: ' || COALESCE(NULLIF(trim(p_note), ''), 'Không có ghi chú')
    );

    INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, metadata)
    VALUES (
        p_admin_id,
        'admin_match_unmatched_deposit',
        'deposit',
        p_deposit_id::text,
        jsonb_build_object('target_user_id', p_target_user_id, 'amount', v_deposit.amount, 'note', p_note)
    );

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Đã gán thành công tiền vào ví khách hàng!',
        'new_balance', v_new_balance
    );
END;
$$;

-- ========================================================
-- 14. HÀM RPC: MUA HÀNG GIAO TỰ ĐỘNG (AUTO) BẰNG VÍ
-- Lấy stock bằng SELECT ... FOR UPDATE SKIP LOCKED ngay trong transaction
-- Ghi doanh thu vào shop_revenues
-- ========================================================
CREATE OR REPLACE FUNCTION public.purchase_auto_order(
    p_user_id UUID,
    p_product_id UUID,
    p_plan_id UUID,
    p_amount BIGINT,
    p_payment_code TEXT,
    p_use_stock BOOLEAN DEFAULT false,
    p_delivered_data_encrypted TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_wallet RECORD;
    v_new_balance BIGINT;
    v_order_id UUID;
    v_stock_item RECORD;
    v_final_delivered TEXT;
BEGIN
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RETURN jsonb_build_object('success', false, 'error', 'Số tiền thanh toán không hợp lệ!');
    END IF;

    -- 1. Khóa ví của người dùng
    SELECT * INTO v_wallet
    FROM public.wallets
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Không tìm thấy ví của người dùng!');
    END IF;

    -- 2. Kiểm tra đủ số dư
    IF v_wallet.balance < p_amount THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Số dư ví không đủ để thanh toán',
            'required', p_amount,
            'current_balance', v_wallet.balance
        );
    END IF;

    -- 3. Nếu sản phẩm giao từ kho: lấy 1 dòng bằng FOR UPDATE SKIP LOCKED
    IF p_use_stock THEN
        SELECT * INTO v_stock_item
        FROM public.stock_items
        WHERE product_id = p_product_id
          AND (plan_id IS NULL OR plan_id = p_plan_id)
          AND status = 'available'
        ORDER BY (CASE WHEN plan_id = p_plan_id THEN 0 ELSE 1 END), created_at ASC
        LIMIT 1
        FOR UPDATE SKIP LOCKED;

        IF NOT FOUND THEN
            RETURN jsonb_build_object(
                'success', false,
                'out_of_stock', true,
                'error', 'Sản phẩm tạm thời hết hàng trong kho. Tiền trong ví chưa bị trừ!'
            );
        END IF;

        v_final_delivered := v_stock_item.content_encrypted;
    ELSE
        IF p_delivered_data_encrypted IS NULL OR trim(p_delivered_data_encrypted) = '' THEN
            RETURN jsonb_build_object('success', false, 'error', 'Thiếu dữ liệu bàn giao tự động!');
        END IF;
        v_final_delivered := p_delivered_data_encrypted;
    END IF;

    -- 4. Trừ tiền ví
    v_new_balance := v_wallet.balance - p_amount;
    UPDATE public.wallets
    SET balance = v_new_balance,
        updated_at = timezone('utc'::text, now())
    WHERE user_id = p_user_id;

    -- 5. Tạo đơn hàng với status = 'completed'
    INSERT INTO public.orders (
        user_id, plan_id, product_id, amount, status, payment_code, payment_method,
        delivery_type, delivered_data_encrypted, paid_at, completed_at
    )
    VALUES (
        p_user_id, p_plan_id, p_product_id, p_amount, 'completed', p_payment_code, 'wallet',
        'auto', v_final_delivered, timezone('utc'::text, now()), timezone('utc'::text, now())
    )
    RETURNING id INTO v_order_id;

    -- 6. Đánh dấu stock item đã bán (nếu lấy từ kho)
    IF p_use_stock AND v_stock_item.id IS NOT NULL THEN
        UPDATE public.stock_items
        SET status = 'sold',
            sold_to_order_id = v_order_id,
            sold_at = timezone('utc'::text, now())
        WHERE id = v_stock_item.id;
    END IF;

    -- 7. Ghi sổ cái bất biến (wallet_transactions)
    INSERT INTO public.wallet_transactions (
        user_id, type, amount, held_delta, balance_after, held_after, ref_type, ref_id, note
    )
    VALUES (
        p_user_id,
        'purchase',
        -p_amount,
        0,
        v_new_balance,
        v_wallet.held_amount,
        'order',
        v_order_id::text,
        'Thanh toán đơn hàng tự động #' || p_payment_code
    );

    -- 8. Ghi nhận doanh thu shop (khớp sổ cái đối soát)
    INSERT INTO public.shop_revenues (order_id, user_id, amount, source, note)
    VALUES (v_order_id, p_user_id, p_amount, 'auto_purchase', 'Doanh thu đơn giao tự động #' || p_payment_code);

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Thanh toán và giao hàng tự động thành công!',
        'order_id', v_order_id,
        'new_balance', v_new_balance,
        'delivered_data_encrypted', v_final_delivered
    );
END;
$$;

-- ========================================================
-- 15. HÀM RPC: MUA HÀNG GIAO THỦ CÔNG (MANUAL) BẰNG VÍ
-- ========================================================
CREATE OR REPLACE FUNCTION public.purchase_manual_order(
    p_user_id UUID,
    p_product_id UUID,
    p_plan_id UUID,
    p_amount BIGINT,
    p_payment_code TEXT,
    p_customer_data JSONB,
    p_handover_hours INT DEFAULT 24
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_wallet RECORD;
    v_new_balance BIGINT;
    v_new_held BIGINT;
    v_order_id UUID;
    v_deadline TIMESTAMPTZ;
BEGIN
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RETURN jsonb_build_object('success', false, 'error', 'Số tiền thanh toán không hợp lệ!');
    END IF;

    -- 1. Khóa ví của người dùng
    SELECT * INTO v_wallet
    FROM public.wallets
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Không tìm thấy ví của người dùng!');
    END IF;

    -- 2. Kiểm tra đủ tiền khả dụng
    IF v_wallet.balance < p_amount THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Số dư ví không đủ để đặt hàng',
            'required', p_amount,
            'current_balance', v_wallet.balance
        );
    END IF;

    -- 3. Trừ balance, cộng vào held_amount (tạm giữ)
    v_new_balance := v_wallet.balance - p_amount;
    v_new_held := v_wallet.held_amount + p_amount;
    v_deadline := timezone('utc'::text, now()) + make_interval(hours => GREATEST(1, COALESCE(p_handover_hours, 24)));

    UPDATE public.wallets
    SET balance = v_new_balance,
        held_amount = v_new_held,
        updated_at = timezone('utc'::text, now())
    WHERE user_id = p_user_id;

    -- 4. Tạo đơn hàng với status = 'pending_delivery'
    INSERT INTO public.orders (
        user_id, plan_id, product_id, amount, status, payment_code, payment_method,
        delivery_type, customer_data, deadline, paid_at
    )
    VALUES (
        p_user_id, p_plan_id, p_product_id, p_amount, 'pending_delivery', p_payment_code, 'wallet',
        'manual', COALESCE(p_customer_data, '{}'::jsonb), v_deadline, timezone('utc'::text, now())
    )
    RETURNING id INTO v_order_id;

    -- 5. Ghi sổ cái bất biến (wallet_transactions type = 'hold')
    INSERT INTO public.wallet_transactions (
        user_id, type, amount, held_delta, balance_after, held_after, ref_type, ref_id, note
    )
    VALUES (
        p_user_id,
        'hold',
        -p_amount,
        p_amount,
        v_new_balance,
        v_new_held,
        'order',
        v_order_id::text,
        'Tạm giữ tiền cho đơn hàng thủ công #' || p_payment_code || ' (Hạn giao: ' || to_char(v_deadline, 'HH24:MI DD/MM') || ')'
    );

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Đặt hàng thành công! Đơn đang chờ shop bàn giao.',
        'order_id', v_order_id,
        'deadline', v_deadline,
        'new_balance', v_new_balance,
        'new_held', v_new_held
    );
END;
$$;

-- ========================================================
-- 16. HÀM RPC: ADMIN BẤM "ĐÃ BÀN GIAO" ĐƠN THỦ CÔNG
-- ========================================================
CREATE OR REPLACE FUNCTION public.deliver_manual_order(
    p_order_id UUID,
    p_admin_id UUID,
    p_delivery_data_encrypted TEXT,
    p_confirm_hours INT DEFAULT 48
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order RECORD;
    v_confirm_deadline TIMESTAMPTZ;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND role = 'admin') THEN
        RAISE EXCEPTION 'Chỉ admin hợp lệ mới có quyền thực hiện bàn giao đơn hàng!';
    END IF;

    SELECT * INTO v_order
    FROM public.orders
    WHERE id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Không tìm thấy đơn hàng!');
    END IF;

    IF v_order.status NOT IN ('pending_delivery', 'disputed') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Đơn hàng không ở trạng thái chờ bàn giao hoặc khiếu nại!');
    END IF;

    v_confirm_deadline := timezone('utc'::text, now()) + make_interval(hours => GREATEST(1, COALESCE(p_confirm_hours, 48)));

    UPDATE public.orders
    SET status = 'delivered',
        delivered_at = timezone('utc'::text, now()),
        confirm_deadline = v_confirm_deadline,
        delivered_data_encrypted = COALESCE(p_delivery_data_encrypted, delivered_data_encrypted),
        updated_at = timezone('utc'::text, now())
    WHERE id = p_order_id;

    INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, metadata)
    VALUES (
        p_admin_id,
        'admin_deliver_manual_order',
        'order',
        p_order_id::text,
        jsonb_build_object('confirm_deadline', v_confirm_deadline)
    );

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Đã chuyển đơn hàng sang trạng thái Đã bàn giao!',
        'confirm_deadline', v_confirm_deadline
    );
END;
$$;

-- ========================================================
-- 17. HÀM RPC: KHÁCH BẤM "ĐÃ NHẬN HÀNG" HOẶC TỰ ĐỘNG CHỐT ĐƠN (COMPLETED)
-- Giải phóng held_amount và ghi doanh thu vào shop_revenues
-- ========================================================
CREATE OR REPLACE FUNCTION public.complete_manual_order(
    p_order_id UUID,
    p_actor_id UUID DEFAULT NULL,
    p_note TEXT DEFAULT 'Khách hàng xác nhận nhận hàng thành công'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order RECORD;
    v_wallet RECORD;
    v_new_held BIGINT;
    v_is_admin BOOLEAN := false;
BEGIN
    SELECT * INTO v_order
    FROM public.orders
    WHERE id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Không tìm thấy đơn hàng!');
    END IF;

    IF p_actor_id IS NOT NULL THEN
        SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_actor_id AND role = 'admin') INTO v_is_admin;
        IF v_order.user_id != p_actor_id AND NOT v_is_admin THEN
            RETURN jsonb_build_object('success', false, 'error', 'Không có quyền hoàn tất đơn hàng này!');
        END IF;
    END IF;

    IF v_order.status NOT IN ('delivered', 'disputed') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Đơn hàng phải ở trạng thái Đã bàn giao hoặc Khiếu nại mới có thể chốt hoàn tất!');
    END IF;

    IF v_order.status = 'disputed' AND NOT v_is_admin THEN
        RETURN jsonb_build_object('success', false, 'error', 'Đơn đang khiếu nại cần Admin xử lý!');
    END IF;

    SELECT * INTO v_wallet
    FROM public.wallets
    WHERE user_id = v_order.user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Không tìm thấy ví người dùng!');
    END IF;

    IF v_wallet.held_amount < v_order.amount THEN
        RETURN jsonb_build_object('success', false, 'error', 'Số tiền tạm giữ không đủ để giải phóng (dữ liệu bất thường)!');
    END IF;

    v_new_held := v_wallet.held_amount - v_order.amount;

    UPDATE public.wallets
    SET held_amount = v_new_held,
        updated_at = timezone('utc'::text, now())
    WHERE user_id = v_order.user_id;

    UPDATE public.orders
    SET status = 'completed',
        completed_at = timezone('utc'::text, now()),
        updated_at = timezone('utc'::text, now())
    WHERE id = p_order_id;

    -- Ghi sổ cái giải phóng tiền giữ (held_delta = -amount)
    INSERT INTO public.wallet_transactions (
        user_id, type, amount, held_delta, balance_after, held_after, ref_type, ref_id, note
    )
    VALUES (
        v_order.user_id,
        'release',
        0,
        -v_order.amount,
        v_wallet.balance,
        v_new_held,
        'order',
        p_order_id::text,
        'Giải phóng tiền tạm giữ sang doanh thu Shop: ' || p_note
    );

    -- Ghi nhận doanh thu Shop để đối soát khép kín 3 chiều
    INSERT INTO public.shop_revenues (order_id, user_id, amount, source, note)
    VALUES (p_order_id, v_order.user_id, v_order.amount, 'manual_release', 'Hoàn tất đơn thủ công #' || v_order.payment_code);

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Đơn hàng đã hoàn tất thành công!',
        'new_held', v_new_held
    );
END;
$$;

-- ========================================================
-- 18. HÀM RPC: KHÁCH BÁO "CÓ VẤN ĐỀ" (DISPUTED)
-- ========================================================
CREATE OR REPLACE FUNCTION public.dispute_manual_order(
    p_order_id UUID,
    p_user_id UUID,
    p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order RECORD;
    v_is_admin BOOLEAN := false;
BEGIN
    SELECT * INTO v_order
    FROM public.orders
    WHERE id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Không tìm thấy đơn hàng!');
    END IF;

    SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id AND role = 'admin') INTO v_is_admin;
    IF v_order.user_id != p_user_id AND NOT v_is_admin THEN
        RETURN jsonb_build_object('success', false, 'error', 'Bạn không có quyền khiếu nại đơn hàng này!');
    END IF;

    IF v_order.status != 'delivered' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Chỉ có thể khiếu nại khi đơn ở trạng thái Đã bàn giao!');
    END IF;

    UPDATE public.orders
    SET status = 'disputed',
        disputed_at = timezone('utc'::text, now()),
        dispute_reason = p_reason,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_order_id;

    INSERT INTO public.order_messages (order_id, sender_id, sender_role, message)
    VALUES (
        p_order_id,
        p_user_id,
        'user',
        '⚠️ Khách hàng đã mở khiếu nại: ' || p_reason
    );

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Đã ghi nhận khiếu nại của bạn. Admin sẽ xử lý ngay!'
    );
END;
$$;

-- ========================================================
-- 19. HÀM RPC: HOÀN TIỀN ĐƠN HÀNG THỦ CÔNG (REFUND)
-- ========================================================
CREATE OR REPLACE FUNCTION public.refund_manual_order(
    p_order_id UUID,
    p_actor_id UUID DEFAULT NULL,
    p_reason TEXT DEFAULT 'Hoàn tiền đơn hàng thủ công'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_order RECORD;
    v_wallet RECORD;
    v_new_balance BIGINT;
    v_new_held BIGINT;
BEGIN
    IF p_actor_id IS NOT NULL THEN
        IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_actor_id AND role = 'admin') THEN
            RAISE EXCEPTION 'Chỉ quản trị viên mới có quyền hoàn tiền thủ công!';
        END IF;
    END IF;

    SELECT * INTO v_order
    FROM public.orders
    WHERE id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Không tìm thấy đơn hàng!');
    END IF;

    IF v_order.delivery_type != 'manual' OR v_order.status IN ('completed', 'refunded', 'cancelled') THEN
        RETURN jsonb_build_object('success', false, 'error', 'Chỉ có thể hoàn tiền cho đơn thủ công chưa hoàn tất!');
    END IF;

    SELECT * INTO v_wallet
    FROM public.wallets
    WHERE user_id = v_order.user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Không tìm thấy ví người dùng!');
    END IF;

    IF v_wallet.held_amount < v_order.amount THEN
        RETURN jsonb_build_object('success', false, 'error', 'Số tiền tạm giữ không đủ để hoàn!');
    END IF;

    v_new_held := v_wallet.held_amount - v_order.amount;
    v_new_balance := v_wallet.balance + v_order.amount;

    UPDATE public.wallets
    SET balance = v_new_balance,
        held_amount = v_new_held,
        updated_at = timezone('utc'::text, now())
    WHERE user_id = v_order.user_id;

    UPDATE public.orders
    SET status = 'refunded',
        refunded_at = timezone('utc'::text, now()),
        refund_reason = p_reason,
        updated_at = timezone('utc'::text, now())
    WHERE id = p_order_id;

    INSERT INTO public.wallet_transactions (
        user_id, type, amount, held_delta, balance_after, held_after, ref_type, ref_id, note
    )
    VALUES (
        v_order.user_id,
        'refund',
        v_order.amount,
        -v_order.amount,
        v_new_balance,
        v_new_held,
        'order',
        p_order_id::text,
        'Hoàn tiền về ví: ' || p_reason
    );

    IF p_actor_id IS NOT NULL THEN
        INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, metadata)
        VALUES (
            p_actor_id,
            'admin_refund_order',
            'order',
            p_order_id::text,
            jsonb_build_object('amount', v_order.amount, 'reason', p_reason)
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Đã hoàn tiền về ví người dùng thành công!',
        'new_balance', v_new_balance,
        'new_held', v_new_held
    );
END;
$$;

-- ========================================================
-- 20. HÀM RPC: ADMIN ĐIỀU CHỈNH SỐ DƯ VÍ (BẮT BUỘC NHẬP LÝ DO)
-- ========================================================
CREATE OR REPLACE FUNCTION public.admin_adjust_wallet(
    p_target_user_id UUID,
    p_amount BIGINT,
    p_reason TEXT,
    p_admin_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_wallet RECORD;
    v_new_balance BIGINT;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_admin_id AND role = 'admin') THEN
        RAISE EXCEPTION 'Chỉ quản trị viên hợp lệ mới có quyền điều chỉnh số dư ví!';
    END IF;

    IF p_reason IS NULL OR trim(p_reason) = '' THEN
        RETURN jsonb_build_object('success', false, 'error', 'Bắt buộc phải nhập lý do khi điều chỉnh số dư ví!');
    END IF;

    SELECT * INTO v_wallet
    FROM public.wallets
    WHERE user_id = p_target_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Không tìm thấy ví người dùng!');
    END IF;

    v_new_balance := v_wallet.balance + p_amount;

    IF v_new_balance < 0 THEN
        RETURN jsonb_build_object('success', false, 'error', 'Số dư sau khi điều chỉnh không thể âm!');
    END IF;

    UPDATE public.wallets
    SET balance = v_new_balance,
        updated_at = timezone('utc'::text, now())
    WHERE user_id = p_target_user_id;

    INSERT INTO public.wallet_transactions (
        user_id, type, amount, held_delta, balance_after, held_after, ref_type, ref_id, note
    )
    VALUES (
        p_target_user_id,
        'admin_adjust',
        p_amount,
        0,
        v_new_balance,
        v_wallet.held_amount,
        'admin',
        p_admin_id::text,
        'Admin điều chỉnh: ' || p_reason
    );

    INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, metadata)
    VALUES (
        p_admin_id,
        'admin_adjust_wallet',
        'wallet',
        p_target_user_id::text,
        jsonb_build_object('adjustment_amount', p_amount, 'reason', p_reason, 'new_balance', v_new_balance)
    );

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Đã điều chỉnh số dư ví thành công!',
        'new_balance', v_new_balance
    );
END;
$$;

-- ========================================================
-- 21. HÀM RPC: ĐỐI SOÁT TÍNH TOÀN VẸN SỐ DƯ VÍ & TIỀN GIỮ VS SỔ CÁI
-- Kiểm tra đồng thời:
-- 1. wallets.balance == SUM(wallet_transactions.amount)
-- 2. wallets.held_amount == SUM(wallet_transactions.held_delta)
-- ========================================================
CREATE OR REPLACE FUNCTION public.verify_wallet_integrity()
RETURNS TABLE (
    user_id UUID,
    email TEXT,
    wallet_balance BIGINT,
    calculated_balance BIGINT,
    difference BIGINT,
    wallet_held BIGINT,
    calculated_held BIGINT,
    held_difference BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    WITH ledger_totals AS (
        SELECT
            wt.user_id,
            COALESCE(SUM(wt.amount), 0)::BIGINT AS total_balance,
            COALESCE(SUM(wt.held_delta), 0)::BIGINT AS total_held
        FROM public.wallet_transactions wt
        GROUP BY wt.user_id
    )
    SELECT
        w.user_id,
        p.email,
        w.balance AS wallet_balance,
        COALESCE(lt.total_balance, 0) AS calculated_balance,
        (w.balance - COALESCE(lt.total_balance, 0)) AS difference,
        w.held_amount AS wallet_held,
        COALESCE(lt.total_held, 0) AS calculated_held,
        (w.held_amount - COALESCE(lt.total_held, 0)) AS held_difference
    FROM public.wallets w
    JOIN public.profiles p ON p.id = w.user_id
    LEFT JOIN ledger_totals lt ON lt.user_id = w.user_id
    WHERE w.balance != COALESCE(lt.total_balance, 0)
       OR w.held_amount != COALESCE(lt.total_held, 0);
END;
$$;

-- ========================================================
-- 22. HÀM CRON: TỰ ĐỘNG HOÀN TIỀN ĐƠN QUÁ HẠN BÀN GIAO
-- ========================================================
CREATE OR REPLACE FUNCTION public.cron_auto_refund_overdue_orders()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    r RECORD;
    count_refunded INT := 0;
    refunded_ids UUID[] := '{}';
BEGIN
    FOR r IN
        SELECT id
        FROM public.orders
        WHERE delivery_type = 'manual'
          AND status = 'pending_delivery'
          AND deadline < timezone('utc'::text, now())
    LOOP
        PERFORM public.refund_manual_order(
            r.id,
            NULL,
            'Hệ thống tự động hoàn tiền do đơn quá hạn bàn giao (SLA Breach)'
        );
        count_refunded := count_refunded + 1;
        refunded_ids := array_append(refunded_ids, r.id);
    END LOOP;

    RETURN jsonb_build_object('success', true, 'refunded_count', count_refunded, 'order_ids', refunded_ids);
END;
$$;

-- ========================================================
-- 23. HÀM CRON: TỰ ĐỘNG CHỐT HOÀN TẤT ĐƠN ĐÃ GIAO QUÁ 48H
-- ========================================================
CREATE OR REPLACE FUNCTION public.cron_auto_complete_delivered_orders()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    r RECORD;
    count_completed INT := 0;
    completed_ids UUID[] := '{}';
BEGIN
    FOR r IN
        SELECT id
        FROM public.orders
        WHERE delivery_type = 'manual'
          AND status = 'delivered'
          AND confirm_deadline < timezone('utc'::text, now())
    LOOP
        PERFORM public.complete_manual_order(
            r.id,
            NULL,
            'Hệ thống tự động chốt hoàn tất sau 48h khách không phản hồi'
        );
        count_completed := count_completed + 1;
        completed_ids := array_append(completed_ids, r.id);
    END LOOP;

    RETURN jsonb_build_object('success', true, 'completed_count', count_completed, 'order_ids', completed_ids);
END;
$$;

-- ========================================================
-- 24. KHÓA QUYỀN GỌI RPC TỪ CLIENT (CHỈ CHO PHÉP SERVICE_ROLE)
-- ========================================================
REVOKE ALL ON FUNCTION public.generate_unique_deposit_code() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_unique_deposit_code() TO service_role;

REVOKE ALL ON FUNCTION public.credit_wallet_from_deposit(TEXT, UUID, BIGINT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.credit_wallet_from_deposit(TEXT, UUID, BIGINT, TEXT, JSONB) TO service_role;

REVOKE ALL ON FUNCTION public.credit_unmatched_deposit_manual(UUID, UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.credit_unmatched_deposit_manual(UUID, UUID, UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.purchase_auto_order(UUID, UUID, UUID, BIGINT, TEXT, BOOLEAN, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_auto_order(UUID, UUID, UUID, BIGINT, TEXT, BOOLEAN, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.purchase_manual_order(UUID, UUID, UUID, BIGINT, TEXT, JSONB, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purchase_manual_order(UUID, UUID, UUID, BIGINT, TEXT, JSONB, INT) TO service_role;

REVOKE ALL ON FUNCTION public.deliver_manual_order(UUID, UUID, TEXT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.deliver_manual_order(UUID, UUID, TEXT, INT) TO service_role;

REVOKE ALL ON FUNCTION public.complete_manual_order(UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.complete_manual_order(UUID, UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.dispute_manual_order(UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dispute_manual_order(UUID, UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.refund_manual_order(UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_manual_order(UUID, UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.admin_adjust_wallet(UUID, BIGINT, TEXT, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_adjust_wallet(UUID, BIGINT, TEXT, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.verify_wallet_integrity() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_wallet_integrity() TO service_role;

REVOKE ALL ON FUNCTION public.cron_auto_refund_overdue_orders() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cron_auto_refund_overdue_orders() TO service_role;

REVOKE ALL ON FUNCTION public.cron_auto_complete_delivered_orders() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cron_auto_complete_delivered_orders() TO service_role;

-- ========================================================
-- 25. CẤU HÌNH ROW LEVEL SECURITY (RLS) CHO TẤT CẢ BẢNG MỚI
-- ========================================================
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_revenues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_2fa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idempotency_keys ENABLE ROW LEVEL SECURITY;

-- Wallets: user chỉ đọc ví của mình, cấm client ghi
DROP POLICY IF EXISTS "Users can view their own wallet" ON public.wallets;
CREATE POLICY "Users can view their own wallet" ON public.wallets FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- Wallet transactions: user chỉ đọc sổ cái của mình, cấm client ghi
DROP POLICY IF EXISTS "Users can view their own transactions" ON public.wallet_transactions;
CREATE POLICY "Users can view their own transactions" ON public.wallet_transactions FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- Shop revenues: chỉ admin xem
DROP POLICY IF EXISTS "Admins can view shop revenues" ON public.shop_revenues;
CREATE POLICY "Admins can view shop revenues" ON public.shop_revenues FOR SELECT USING (public.is_admin());

-- Deposits
DROP POLICY IF EXISTS "Users can view their own deposits" ON public.deposits;
CREATE POLICY "Users can view their own deposits" ON public.deposits FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Admins can manage deposits" ON public.deposits;
CREATE POLICY "Admins can manage deposits" ON public.deposits FOR ALL USING (public.is_admin());

-- Stock items
DROP POLICY IF EXISTS "Admins can view and manage stock" ON public.stock_items;
CREATE POLICY "Admins can view and manage stock" ON public.stock_items FOR ALL USING (public.is_admin());

-- Order messages
DROP POLICY IF EXISTS "Order participants can view messages" ON public.order_messages;
CREATE POLICY "Order participants can view messages" ON public.order_messages FOR SELECT USING (
    sender_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_messages.order_id AND orders.user_id = auth.uid()) OR
    public.is_admin()
);

DROP POLICY IF EXISTS "Order participants can send messages" ON public.order_messages;
CREATE POLICY "Order participants can send messages" ON public.order_messages FOR INSERT WITH CHECK (
    sender_id = auth.uid() AND (
        EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_messages.order_id AND orders.user_id = auth.uid()) OR
        public.is_admin()
    )
);

-- Admin 2FA
DROP POLICY IF EXISTS "Admins can view their own 2fa" ON public.admin_2fa;
CREATE POLICY "Admins can view their own 2fa" ON public.admin_2fa FOR ALL USING (auth.uid() = user_id AND public.is_admin());

-- ========================================================
-- 26. SCRIPT MIGRATION DỮ LIỆU CŨ (DATA MIGRATION SCRIPT)
-- ========================================================
DO $$
DECLARE
    u RECORD;
    v_code TEXT;
BEGIN
    FOR u IN SELECT id FROM public.profiles LOOP
        IF NOT EXISTS (SELECT 1 FROM public.wallets WHERE user_id = u.id) THEN
            v_code := public.generate_unique_deposit_code();
            INSERT INTO public.wallets (user_id, balance, held_amount, deposit_code)
            VALUES (u.id, 0, 0, v_code)
            ON CONFLICT (user_id) DO NOTHING;
        END IF;
    END LOOP;
END;
$$;
