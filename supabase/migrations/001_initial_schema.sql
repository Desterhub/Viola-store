-- ==============================================================================
-- VIOLA E-COMMERCE ENGINE - MIGRATION 001_INITIAL_SCHEMA.SQL
-- Production-grade PostgreSQL Schema with Strict RLS, Triggers & Search Indexing
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. CUSTOM ENUMS
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('customer', 'staff', 'admin');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'product_status') THEN
        CREATE TYPE product_status AS ENUM ('draft', 'published');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
        CREATE TYPE order_status AS ENUM (
            'pending_payment',
            'new',
            'processing',
            'shipped',
            'out_for_delivery',
            'delivered',
            'cancelled',
            'returned',
            'refunded'
        );
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
        CREATE TYPE payment_status AS ENUM ('pending', 'paid', 'failed', 'refunded');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'review_status') THEN
        CREATE TYPE review_status AS ENUM ('pending', 'approved', 'rejected');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'discount_type') THEN
        CREATE TYPE discount_type AS ENUM ('percentage', 'fixed');
    END IF;
END $$;

-- 3. UPDATED_AT TRIGGER FUNCTION
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==============================================================================
-- 4. CORE TABLES
-- ==============================================================================

-- 4.1 Profiles (linked to auth.users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    phone TEXT,
    role user_role NOT NULL DEFAULT 'customer',
    is_blocked BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_profiles_updated_at ON profiles;
CREATE TRIGGER set_profiles_updated_at BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Helper security functions with explicit search_path
CREATE OR REPLACE FUNCTION auth_user_role()
RETURNS user_role AS $$
    SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin' AND is_blocked = false);
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION is_staff_or_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'staff') AND is_blocked = false);
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

-- Trigger: Only admins can change profiles.role or is_blocked
CREATE OR REPLACE FUNCTION enforce_profile_role_update()
RETURNS TRIGGER AS $$
BEGIN
    IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.is_blocked IS DISTINCT FROM OLD.is_blocked) THEN
        IF auth.uid() IS NOT NULL AND NOT is_admin() THEN
            RAISE EXCEPTION 'Only administrators can update profile roles or block status';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS check_profile_role_update ON profiles;
CREATE TRIGGER check_profile_role_update BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION enforce_profile_role_update();

-- 4.2 Categories
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    icon_key TEXT NOT NULL, -- 'amplifier', 'turntable', 'speaker', 'woofer', 'subwoofer'
    description TEXT,
    banner_url TEXT,
    sort_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_categories_updated_at ON categories;
CREATE TRIGGER set_categories_updated_at BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 4.3 Subcategories
CREATE TABLE IF NOT EXISTS subcategories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (category_id, slug)
);

DROP TRIGGER IF EXISTS set_subcategories_updated_at ON subcategories;
CREATE TRIGGER set_subcategories_updated_at BEFORE UPDATE ON subcategories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 4.4 Brands (logo_url is nullable per requirement #7)
CREATE TABLE IF NOT EXISTS brands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    logo_url TEXT, -- Nullable
    show_on_home BOOLEAN NOT NULL DEFAULT false,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_brands_updated_at ON brands;
CREATE TRIGGER set_brands_updated_at BEFORE UPDATE ON brands
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 4.5 Products (Draft flexibility: sku, brand_id, category_id, price_mrp nullable for drafts; enforced on publish per requirement #6)
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    sku TEXT UNIQUE,                                   -- Nullable for drafts
    category_id UUID REFERENCES categories(id) ON DELETE RESTRICT, -- Nullable for drafts
    subcategory_id UUID REFERENCES subcategories(id) ON DELETE RESTRICT,
    brand_id UUID REFERENCES brands(id) ON DELETE RESTRICT,        -- Nullable for drafts
    price_mrp NUMERIC(12, 2),                          -- Nullable for drafts
    price_discounted NUMERIC(12, 2),
    stock_qty INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
    low_stock_threshold INT NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
    status product_status NOT NULL DEFAULT 'draft',
    is_featured BOOLEAN NOT NULL DEFAULT false,
    short_description TEXT,
    description_html TEXT,
    tags TEXT[] DEFAULT '{}',
    specs JSONB NOT NULL DEFAULT '[]'::jsonb, -- Ordered array of [{"key": "Type", "value": "Bookshelf"}]
    main_image_url TEXT,
    seo_title TEXT,
    seo_description TEXT,
    search_vector TSVECTOR GENERATED ALWAYS AS (
        setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
        setweight(to_tsvector('english', coalesce(sku, '')), 'B') ||
        setweight(to_tsvector('english', coalesce(short_description, '')), 'C')
    ) STORED,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Constraints
    CONSTRAINT check_discount_less_than_mrp CHECK (
        price_discounted IS NULL OR (price_mrp IS NOT NULL AND price_discounted > 0 AND price_discounted < price_mrp)
    ),
    CONSTRAINT check_published_product_requirements CHECK (
        status != 'published' OR (
            sku IS NOT NULL AND
            brand_id IS NOT NULL AND
            category_id IS NOT NULL AND
            price_mrp IS NOT NULL AND price_mrp > 0
        )
    )
);

CREATE INDEX IF NOT EXISTS products_search_vector_idx ON products USING GIN(search_vector);
CREATE INDEX IF NOT EXISTS products_category_idx ON products(category_id);
CREATE INDEX IF NOT EXISTS products_subcategory_idx ON products(subcategory_id);
CREATE INDEX IF NOT EXISTS products_brand_idx ON products(brand_id);
CREATE INDEX IF NOT EXISTS products_status_idx ON products(status);
CREATE INDEX IF NOT EXISTS products_featured_idx ON products(is_featured) WHERE is_featured = true AND status = 'published';

DROP TRIGGER IF EXISTS set_products_updated_at ON products;
CREATE TRIGGER set_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 4.6 Product Images
CREATE TABLE IF NOT EXISTS product_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    public_id TEXT NOT NULL,
    alt TEXT,
    sort_order INT NOT NULL DEFAULT 0,
    is_main BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS product_images_product_idx ON product_images(product_id);

-- 4.7 Carts & Cart Items
CREATE TABLE IF NOT EXISTS carts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
    session_id TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_carts_updated_at ON carts;
CREATE TRIGGER set_carts_updated_at BEFORE UPDATE ON carts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE IF NOT EXISTS cart_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_label TEXT,
    qty INT NOT NULL DEFAULT 1 CHECK (qty > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (cart_id, product_id, variant_label)
);

-- 4.8 Wishlists
CREATE TABLE IF NOT EXISTS wishlists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, product_id)
);

-- 4.9 Addresses
CREATE TABLE IF NOT EXISTS addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    line1 TEXT NOT NULL,
    line2 TEXT,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    pincode VARCHAR(6) NOT NULL CHECK (length(pincode) = 6),
    landmark TEXT,
    is_default BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS set_addresses_updated_at ON addresses;
CREATE TRIGGER set_addresses_updated_at BEFORE UPDATE ON addresses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE UNIQUE INDEX IF NOT EXISTS one_default_address_per_user ON addresses (user_id) WHERE is_default = true;

-- 4.10 Orders
CREATE SEQUENCE IF NOT EXISTS order_number_seq START WITH 10001;

CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number INT NOT NULL UNIQUE DEFAULT nextval('order_number_seq'),
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    status order_status NOT NULL DEFAULT 'pending_payment',
    subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
    shipping_fee NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
    discount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
    tax NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (tax >= 0),
    total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
    payment_method TEXT NOT NULL DEFAULT 'razorpay',
    payment_status payment_status NOT NULL DEFAULT 'pending',
    razorpay_order_id TEXT UNIQUE,
    razorpay_payment_id TEXT,
    shipping_address JSONB NOT NULL,
    tracking_number TEXT,
    courier TEXT,
    notes TEXT,
    placed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS orders_user_id_idx ON orders(user_id);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);

DROP TRIGGER IF EXISTS set_orders_updated_at ON orders;
CREATE TRIGGER set_orders_updated_at BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 4.11 Order Items
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    name_snapshot TEXT NOT NULL,
    sku_snapshot TEXT NOT NULL,
    image_snapshot TEXT,
    variant_label TEXT,
    unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
    qty INT NOT NULL CHECK (qty > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items(order_id);

-- 4.12 Order Status History
CREATE TABLE IF NOT EXISTS order_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    status order_status NOT NULL,
    note TEXT,
    changed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS order_status_history_order_id_idx ON order_status_history(order_id);

-- 4.13 Reviews (Forced 'pending' on insert & users blocked from changing status per requirement #3)
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    order_item_id UUID REFERENCES order_items(id) ON DELETE SET NULL,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    status review_status NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS reviews_product_status_idx ON reviews(product_id, status);

DROP TRIGGER IF EXISTS set_reviews_updated_at ON reviews;
CREATE TRIGGER set_reviews_updated_at BEFORE UPDATE ON reviews
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger to enforce review status integrity
CREATE OR REPLACE FUNCTION enforce_review_status()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        NEW.status = 'pending';
    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.status IS DISTINCT FROM OLD.status AND NOT is_staff_or_admin() THEN
            NEW.status = OLD.status; -- Block non-staff from modifying approval status
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS check_review_status ON reviews;
CREATE TRIGGER check_review_status BEFORE INSERT OR UPDATE ON reviews
    FOR EACH ROW EXECUTE FUNCTION enforce_review_status();

-- 4.14 Stock Adjustments Log
CREATE TABLE IF NOT EXISTS stock_adjustments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    delta INT NOT NULL,
    reason TEXT NOT NULL,
    changed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS stock_adjustments_product_idx ON stock_adjustments(product_id);

-- 4.15 Audit Log Table (Added per request)
CREATE TABLE IF NOT EXISTS audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    details JSONB,
    ip_address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS audit_log_user_id_idx ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS audit_log_action_idx ON audit_log(action);

-- 4.16 Stock Notifications Table ("Notify me" for out-of-stock items, added per request)
CREATE TABLE IF NOT EXISTS stock_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    notified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS stock_notifications_product_idx ON stock_notifications(product_id);

-- 4.17 Homepage Banners & Site Content
CREATE TABLE IF NOT EXISTS site_content (
    key TEXT PRIMARY KEY,
    content JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.18 Content Pages
CREATE TABLE IF NOT EXISTS pages (
    slug TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content_html TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.19 Settings (CRITICAL: NEVER STORE SECRETS IN THIS TABLE per requirement #5)
-- Razorpay Key Secret, Cloudinary Secret, Supabase Service Key are stored ONLY in server environment variables.
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.20 Serviceable Pincodes & ETA
CREATE TABLE IF NOT EXISTS pincodes (
    pincode VARCHAR(6) PRIMARY KEY CHECK (length(pincode) = 6),
    zone TEXT NOT NULL,
    eta_days INT NOT NULL DEFAULT 4,
    is_serviceable BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.21 Coupons (Phase 2 flagged, no public read per requirement #4)
CREATE TABLE IF NOT EXISTS coupons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    discount_type discount_type NOT NULL,
    discount_value NUMERIC(12, 2) NOT NULL CHECK (discount_value > 0),
    min_order_amount NUMERIC(12, 2) DEFAULT 0,
    max_discount NUMERIC(12, 2),
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT true,
    usage_limit INT,
    times_used INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4.22 Contact Messages
CREATE TABLE IF NOT EXISTS contact_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 5. DATABASE FUNCTIONS & PROCEDURES
-- ==============================================================================

-- 5.1 Automatic Profile Creation on Supabase Auth Signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO profiles (id, full_name, phone, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
        COALESCE(NEW.raw_user_meta_data->>'phone', ''),
        'customer'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 5.2 Atomic Stock Decrement on Order Payment
-- SECURITY: Revoked from PUBLIC, granted to service_role only per requirement #1
CREATE OR REPLACE FUNCTION decrement_stock_atomic(p_product_id UUID, p_qty INT)
RETURNS INT AS $$
DECLARE
    v_new_stock INT;
BEGIN
    UPDATE products
    SET stock_qty = stock_qty - p_qty
    WHERE id = p_product_id AND stock_qty >= p_qty
    RETURNING stock_qty INTO v_new_stock;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Insufficient stock for product ID %', p_product_id;
    END IF;

    INSERT INTO stock_adjustments (product_id, delta, reason)
    VALUES (p_product_id, -p_qty, 'Order purchase decrement');

    RETURN v_new_stock;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE EXECUTE ON FUNCTION decrement_stock_atomic(UUID, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION decrement_stock_atomic(UUID, INT) TO service_role;

-- 5.3 Admin Dashboard Stats with Previous-Period Comparison & Asia/Kolkata timezone (per requirement #8)
CREATE OR REPLACE FUNCTION get_admin_dashboard_stats(p_days INT DEFAULT 30)
RETURNS JSONB AS $$
DECLARE
    v_ist_now TIMESTAMPTZ := CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata';
    v_cur_start TIMESTAMPTZ := date_trunc('day', v_ist_now) - ((p_days - 1) || ' days')::INTERVAL;
    v_prev_start TIMESTAMPTZ := v_cur_start - (p_days || ' days')::INTERVAL;

    -- Current Period
    v_cur_sales NUMERIC(12, 2) := 0;
    v_cur_orders INT := 0;
    v_cur_customers INT := 0;

    -- Previous Period
    v_prev_sales NUMERIC(12, 2) := 0;
    v_prev_orders INT := 0;
    v_prev_customers INT := 0;

    -- Percentage Deltas
    v_sales_delta NUMERIC(6, 2) := 0;
    v_orders_delta NUMERIC(6, 2) := 0;
    v_customers_delta NUMERIC(6, 2) := 0;

    v_low_stock_count INT := 0;
    v_sales_chart JSONB;
BEGIN
    IF NOT is_staff_or_admin() THEN
        RAISE EXCEPTION 'Unauthorized';
    END IF;

    -- Current period sales & orders
    SELECT
        COALESCE(SUM(total), 0),
        COUNT(*)
    INTO v_cur_sales, v_cur_orders
    FROM orders
    WHERE placed_at >= v_cur_start AND payment_status = 'paid';

    -- Current period new customers
    SELECT COUNT(*) INTO v_cur_customers
    FROM profiles
    WHERE created_at >= v_cur_start AND role = 'customer';

    -- Previous period sales & orders
    SELECT
        COALESCE(SUM(total), 0),
        COUNT(*)
    INTO v_prev_sales, v_prev_orders
    FROM orders
    WHERE placed_at >= v_prev_start AND placed_at < v_cur_start AND payment_status = 'paid';

    -- Previous period customers
    SELECT COUNT(*) INTO v_prev_customers
    FROM profiles
    WHERE created_at >= v_prev_start AND created_at < v_cur_start AND role = 'customer';

    -- Calculate Percentage Changes
    IF v_prev_sales > 0 THEN
        v_sales_delta := ROUND(((v_cur_sales - v_prev_sales) / v_prev_sales) * 100, 1);
    ELSIF v_cur_sales > 0 THEN
        v_sales_delta := 100;
    END IF;

    IF v_prev_orders > 0 THEN
        v_orders_delta := ROUND(((v_cur_orders::NUMERIC - v_prev_orders) / v_prev_orders) * 100, 1);
    ELSIF v_cur_orders > 0 THEN
        v_orders_delta := 100;
    END IF;

    IF v_prev_customers > 0 THEN
        v_customers_delta := ROUND(((v_cur_customers::NUMERIC - v_prev_customers) / v_prev_customers) * 100, 1);
    ELSIF v_cur_customers > 0 THEN
        v_customers_delta := 100;
    END IF;

    -- Low stock items (published products)
    SELECT COUNT(*) INTO v_low_stock_count
    FROM products
    WHERE stock_qty <= low_stock_threshold AND status = 'published';

    -- Daily sales array bucketed by Asia/Kolkata dates
    SELECT jsonb_agg(d) INTO v_sales_chart
    FROM (
        SELECT
            to_char(series.day, 'YYYY-MM-DD') AS date,
            COALESCE(SUM(o.total), 0) AS amount
        FROM generate_series(v_cur_start, date_trunc('day', v_ist_now), '1 day'::INTERVAL) AS series(day)
        LEFT JOIN orders o ON date_trunc('day', o.placed_at AT TIME ZONE 'Asia/Kolkata') = series.day AND o.payment_status = 'paid'
        GROUP BY series.day
        ORDER BY series.day ASC
    ) d;

    RETURN jsonb_build_object(
        'total_sales', v_cur_sales,
        'total_sales_delta', v_sales_delta,
        'orders_count', v_cur_orders,
        'orders_delta', v_orders_delta,
        'customers_count', v_cur_customers,
        'customers_delta', v_customers_delta,
        'low_stock_count', v_low_stock_count,
        'sales_chart', COALESCE(v_sales_chart, '[]'::jsonb)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ==============================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE subcategories ENABLE ROW LEVEL SECURITY;
ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE pincodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

-- 6.1 Profiles: Users can update their own name/phone, but cannot change role/is_blocked (handled by trigger + policy)
CREATE POLICY "Users read own profile" ON profiles
    FOR SELECT USING (auth.uid() = id OR is_staff_or_admin());
CREATE POLICY "Users update own profile info" ON profiles
    FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Admin full manage profiles" ON profiles
    FOR ALL USING (is_admin());
CREATE POLICY "Staff read profiles" ON profiles
    FOR SELECT USING (is_staff_or_admin());

-- 6.2 Categories & Subcategories
CREATE POLICY "Public read active categories" ON categories
    FOR SELECT USING (is_active = true OR is_staff_or_admin());
CREATE POLICY "Staff/Admin manage categories" ON categories
    FOR ALL USING (is_staff_or_admin());

CREATE POLICY "Public read active subcategories" ON subcategories
    FOR SELECT USING (is_active = true OR is_staff_or_admin());
CREATE POLICY "Staff/Admin manage subcategories" ON subcategories
    FOR ALL USING (is_staff_or_admin());

-- 6.3 Brands
CREATE POLICY "Public read brands" ON brands
    FOR SELECT USING (true);
CREATE POLICY "Staff/Admin manage brands" ON brands
    FOR ALL USING (is_staff_or_admin());

-- 6.4 Products & Product Images
CREATE POLICY "Public read published products" ON products
    FOR SELECT USING (status = 'published' OR is_staff_or_admin());
CREATE POLICY "Staff/Admin manage products" ON products
    FOR ALL USING (is_staff_or_admin());

CREATE POLICY "Public read product images" ON product_images
    FOR SELECT USING (EXISTS (
        SELECT 1 FROM products WHERE products.id = product_images.product_id AND (products.status = 'published' OR is_staff_or_admin())
    ));
CREATE POLICY "Staff/Admin manage product images" ON product_images
    FOR ALL USING (is_staff_or_admin());

-- 6.5 Carts & Cart Items
CREATE POLICY "Users manage own cart" ON carts
    FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users manage own cart items" ON cart_items
    FOR ALL USING (EXISTS (SELECT 1 FROM carts WHERE carts.id = cart_items.cart_id AND carts.user_id = auth.uid()));

-- 6.6 Wishlists
CREATE POLICY "Users manage own wishlist" ON wishlists
    FOR ALL USING (auth.uid() = user_id);

-- 6.7 Addresses
CREATE POLICY "Users manage own addresses" ON addresses
    FOR ALL USING (auth.uid() = user_id);

-- 6.8 Orders & Order Items
CREATE POLICY "Users read own orders" ON orders
    FOR SELECT USING (auth.uid() = user_id OR is_staff_or_admin());
CREATE POLICY "Users read own order items" ON order_items
    FOR SELECT USING (EXISTS (
        SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND (orders.user_id = auth.uid() OR is_staff_or_admin())
    ));
CREATE POLICY "Staff/Admin manage orders" ON orders
    FOR ALL USING (is_staff_or_admin());
CREATE POLICY "Staff/Admin manage order items" ON order_items
    FOR ALL USING (is_staff_or_admin());

-- 6.9 Order Status History
CREATE POLICY "Users read own order status history" ON order_status_history
    FOR SELECT USING (EXISTS (
        SELECT 1 FROM orders WHERE orders.id = order_status_history.order_id AND (orders.user_id = auth.uid() OR is_staff_or_admin())
    ));
CREATE POLICY "Staff/Admin manage order history" ON order_status_history
    FOR ALL USING (is_staff_or_admin());

-- 6.10 Reviews: forced to 'pending' on insert, users blocked from changing approval status
CREATE POLICY "Public read approved reviews" ON reviews
    FOR SELECT USING (status = 'approved' OR auth.uid() = user_id OR is_staff_or_admin());
CREATE POLICY "Users insert own reviews" ON reviews
    FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own reviews text" ON reviews
    FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Staff/Admin manage reviews" ON reviews
    FOR ALL USING (is_staff_or_admin());

-- 6.11 Stock Adjustments & Audit Log
CREATE POLICY "Staff/Admin read stock adjustments" ON stock_adjustments
    FOR SELECT USING (is_staff_or_admin());

CREATE POLICY "Staff/Admin read audit log" ON audit_log
    FOR SELECT USING (is_staff_or_admin());

-- 6.12 Stock Notifications
CREATE POLICY "Public insert stock notification" ON stock_notifications
    FOR INSERT WITH CHECK (true);
CREATE POLICY "Staff/Admin manage stock notifications" ON stock_notifications
    FOR ALL USING (is_staff_or_admin());

-- 6.13 Site Content, Pages, Settings, Pincodes
CREATE POLICY "Public read site content" ON site_content FOR SELECT USING (true);
CREATE POLICY "Staff/Admin manage site content" ON site_content FOR ALL USING (is_staff_or_admin());

CREATE POLICY "Public read pages" ON pages FOR SELECT USING (true);
CREATE POLICY "Staff/Admin manage pages" ON pages FOR ALL USING (is_staff_or_admin());

CREATE POLICY "Public read settings" ON settings FOR SELECT USING (true);
CREATE POLICY "Admin manage settings" ON settings FOR ALL USING (is_admin());

CREATE POLICY "Public read pincodes" ON pincodes FOR SELECT USING (true);
CREATE POLICY "Staff/Admin manage pincodes" ON pincodes FOR ALL USING (is_staff_or_admin());

-- 6.14 Coupons: REMOVED PUBLIC READ per requirement #4. Validate server-side only.
CREATE POLICY "Staff/Admin manage coupons" ON coupons
    FOR ALL USING (is_staff_or_admin());

-- 6.15 Contact Messages
CREATE POLICY "Public insert contact message" ON contact_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "Staff/Admin read contact messages" ON contact_messages FOR ALL USING (is_staff_or_admin());

-- ==============================================================================
-- 7. INITIAL BASE SEED (Empty store ready for insertions)
-- ==============================================================================

-- 7.1 Seed the 5 Root Categories
INSERT INTO categories (id, name, slug, icon_key, description, sort_order) VALUES
('11111111-1111-1111-1111-111111111101', 'Amplifiers', 'amplifiers', 'amplifier', 'High-fidelity stereo and AV power for purist audio delivery.', 1),
('11111111-1111-1111-1111-111111111102', 'Turntables', 'turntables', 'turntable', 'Precision vinyl playback systems engineered for warm analog richness.', 2),
('11111111-1111-1111-1111-111111111103', 'Speakers', 'speakers', 'speaker', 'Explore our range of premium speakers for every listening space.', 3),
('11111111-1111-1111-1111-111111111104', 'Woofers', 'woofers', 'woofer', 'Acoustically tuned drivers for punchy, dynamic mid-bass performance.', 4),
('11111111-1111-1111-1111-111111111105', 'Subwoofers', 'subwoofers', 'subwoofer', 'Deep low-end extension and cinematic bass impact.', 5)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    icon_key = EXCLUDED.icon_key,
    description = EXCLUDED.description;

-- 7.2 Seed the Subcategories defined in AGENTS.md lines 132-137
INSERT INTO subcategories (category_id, name, slug, sort_order) VALUES
-- Amplifiers
('11111111-1111-1111-1111-111111111101', 'Integrated Amplifiers', 'integrated-amplifiers', 1),
('11111111-1111-1111-1111-111111111101', 'Power Amplifiers', 'power-amplifiers', 2),
('11111111-1111-1111-1111-111111111101', 'Pre-Amplifiers', 'pre-amplifiers', 3),
('11111111-1111-1111-1111-111111111101', 'Stereo / AV Receivers', 'stereo-av-receivers', 4),
('11111111-1111-1111-1111-111111111101', 'Tube Amplifiers', 'tube-amplifiers', 5),
('11111111-1111-1111-1111-111111111101', 'Phono Stages', 'phono-stages', 6),

-- Turntables
('11111111-1111-1111-1111-111111111102', 'Belt-Drive', 'belt-drive', 1),
('11111111-1111-1111-1111-111111111102', 'Direct-Drive', 'direct-drive', 2),
('11111111-1111-1111-1111-111111111102', 'Automatic', 'automatic', 3),
('11111111-1111-1111-1111-111111111102', 'DJ Turntables', 'dj-turntables', 4),
('11111111-1111-1111-1111-111111111102', 'Turntable Accessories', 'turntable-accessories', 5),

-- Speakers
('11111111-1111-1111-1111-111111111103', 'Bookshelf', 'bookshelf', 1),
('11111111-1111-1111-1111-111111111103', 'Floor-standing (Tower)', 'floor-standing', 2),
('11111111-1111-1111-1111-111111111103', 'Center Channel', 'center-channel', 3),
('11111111-1111-1111-1111-111111111103', 'Surround / Satellite', 'surround-satellite', 4),
('11111111-1111-1111-1111-111111111103', 'In-Wall / In-Ceiling', 'in-wall-in-ceiling', 5),
('11111111-1111-1111-1111-111111111103', 'Outdoor', 'outdoor', 6),
('11111111-1111-1111-1111-111111111103', 'Portable / Bluetooth', 'portable-bluetooth', 7),

-- Woofers
('11111111-1111-1111-1111-111111111104', 'Component Woofers', 'component-woofers', 1),
('11111111-1111-1111-1111-111111111104', 'Coaxial Woofers', 'coaxial-woofers', 2),
('11111111-1111-1111-1111-111111111104', 'Car Woofers', 'car-woofers', 3),
('11111111-1111-1111-1111-111111111104', 'Home Theater Woofers', 'home-theater-woofers', 4),

-- Subwoofers
('11111111-1111-1111-1111-111111111105', 'Powered / Active', 'powered-active', 1),
('11111111-1111-1111-1111-111111111105', 'Passive', 'passive', 2),
('11111111-1111-1111-1111-111111111105', 'Car Subwoofers', 'car-subwoofers', 3),
('11111111-1111-1111-1111-111111111105', 'Home Theater Subwoofers', 'home-theater-subwoofers', 4),
('11111111-1111-1111-1111-111111111105', 'Compact / Slim', 'compact-slim', 5)
ON CONFLICT (category_id, slug) DO NOTHING;

-- 7.3 Default Store Settings with realistic formatted GSTIN & Address placeholders
INSERT INTO settings (key, value) VALUES
('general', '{
    "store_name": "VIOLA",
    "tagline": "Premium Audio. For a More Meaningful Everyday.",
    "email": "support@violaaudio.in",
    "phone": "+91 98765 43210",
    "address": "VIOLA Acoustic Studio, Ground Floor, Linking Road, Bandra West, Mumbai, Maharashtra 400050, India",
    "social": {
        "instagram": "https://instagram.com/violaaudio",
        "youtube": "https://youtube.com/@violaaudio",
        "facebook": "https://facebook.com/violaaudio"
    }
}'::jsonb),
('shipping', '{
    "flat_rate": 0,
    "free_shipping_threshold": 5000,
    "cod_enabled": false
}'::jsonb),
('tax', '{
    "gst_rate": 18,
    "gstin": "27AABCU9603R1ZM"
}'::jsonb)
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- 7.4 Initial Homepage Site Content Blueprint
INSERT INTO site_content (key, content) VALUES
('hero', '{
    "headline": "SOUND THAT LIVES WITH YOU",
    "subline": "Premium Audio. For a More Meaningful Everyday.",
    "cta_text": "View all Brands →",
    "cta_link": "/brands",
    "banner_image": ""
}'::jsonb),
('split_section', '{
    "headline": "Smarter, Simpler Sound",
    "subline": "From your first turntable to a complete home audio setup, VIOLA brings you the world’s finest audio brands, curated for a richer listening experience.",
    "cta_text": "Explore →",
    "cta_link": "/shop",
    "lifestyle_image": ""
}'::jsonb),
('stats', '[
    {"icon": "package", "label": "500+ Products"},
    {"icon": "tag", "label": "50+ Brands"},
    {"icon": "users", "label": "10,000+ Happy Customers"},
    {"icon": "truck", "label": "Pan-India Delivery"}
]'::jsonb)
ON CONFLICT (key) DO UPDATE SET content = EXCLUDED.content;

-- ==============================================================================
-- 8. HOW TO CREATE THE FIRST ADMIN (DOCUMENTATION & HELPER)
-- ==============================================================================
-- Once you sign up an account in Supabase (e.g. admin@violaaudio.in), run:
--
-- UPDATE profiles
-- SET role = 'admin'
-- WHERE id = (SELECT id FROM auth.users WHERE email = 'admin@violaaudio.in');
--
-- Alternatively, use the automated command:
-- npm run create-admin -- email=admin@violaaudio.in password=StrongAdminPassword!
-- ==============================================================================
