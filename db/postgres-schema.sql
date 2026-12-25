-- Gate Platform Production PostgreSQL Schema (Compatible with PostgreSQL 15+ / Supabase / Neon / Prisma)
-- Covers Multi-Tenant Custom Domains, Commerce Stores, Events/Expos, Multi-Hall CAD Layouts,
-- Atomic 8-Minute Stall Holds, GST B2B Invoicing, Passes & Razorpay Webhook Idempotency.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. USERS & ACCOUNTS
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('customer', 'seller', 'host', 'admin')),
  area TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT 'Pune',
  business_name TEXT DEFAULT '',
  gstin TEXT,
  host_kind TEXT CHECK (host_kind IN ('agency', 'venue_team')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CUSTOM DOMAINS & SUBDOMAINS (MULTI-TENANT ROUTING)
CREATE TABLE IF NOT EXISTS custom_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain TEXT NOT NULL UNIQUE,
  target_type TEXT NOT NULL CHECK (target_type IN ('host', 'event', 'shop')),
  target_slug TEXT NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_custom_domains_domain ON custom_domains (domain);

-- 3. STALL BRANDS / SHOPS (E-COMMERCE)
CREATE TABLE IF NOT EXISTS shops (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  area TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT 'Pune',
  phone TEXT NOT NULL,
  bio TEXT DEFAULT '',
  address_mode TEXT NOT NULL DEFAULT 'gate',
  subdomain TEXT,
  custom_domain TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price_paise INTEGER NOT NULL CHECK (price_paise >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  detail TEXT DEFAULT '',
  image_url TEXT,
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_products_shop ON products (shop_id);

CREATE TABLE IF NOT EXISTS shop_orders (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES shops(id),
  customer_id TEXT REFERENCES users(id),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  event_slug TEXT,
  delivery_mode TEXT NOT NULL DEFAULT 'home' CHECK (delivery_mode IN ('home', 'pickup_at_stall')),
  total_paise INTEGER NOT NULL,
  paid_paise INTEGER NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded')),
  status TEXT NOT NULL DEFAULT 'new',
  items_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. EVENTS, EXPOS & WEEKLY RECURRING FLEA MARKETS
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  host_id TEXT NOT NULL,
  title TEXT NOT NULL,
  theme TEXT NOT NULL,
  venue_name TEXT NOT NULL,
  venue_area TEXT NOT NULL,
  venue_city TEXT NOT NULL DEFAULT 'Pune',
  event_date DATE NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  recurrence_cadence TEXT DEFAULT 'single' CHECK (recurrence_cadence IN ('single', 'weekly', 'monthly')),
  series_id TEXT,
  website_config_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_events_series ON events (series_id);

-- 5. CAD EVENT PLANS & MULTI-HALL SUPPORT
CREATE TABLE IF NOT EXISTS event_plans (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  linked_event_slug TEXT REFERENCES events(slug) ON DELETE SET NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  venue_width_ft INTEGER NOT NULL DEFAULT 200,
  venue_depth_ft INTEGER NOT NULL DEFAULT 150,
  gst_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 18.00,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'completed', 'archived')),
  blueprint_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_halls (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL REFERENCES event_plans(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  venue_width_ft INTEGER NOT NULL DEFAULT 200,
  venue_depth_ft INTEGER NOT NULL DEFAULT 150,
  floor_layout_json JSONB NOT NULL
);

-- 6. LAYOUT ITEMS (STALLS WITH CONCURRENCY LOCK & B2B BOOTH SPECS)
CREATE TABLE IF NOT EXISTS layout_items (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL REFERENCES event_plans(id) ON DELETE CASCADE,
  hall_id TEXT REFERENCES event_halls(id) ON DELETE SET NULL,
  kind TEXT NOT NULL,
  label TEXT NOT NULL,
  x_ft NUMERIC(8,2) NOT NULL,
  y_ft NUMERIC(8,2) NOT NULL,
  w_ft NUMERIC(8,2) NOT NULL,
  h_ft NUMERIC(8,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'booked', 'blocked')),
  hold_expires_at TIMESTAMPTZ,
  held_by TEXT,
  scheme TEXT DEFAULT 'canopy' CHECK (scheme IN ('shell', 'bare', 'canopy')),
  fascia_name TEXT,
  vendor_name TEXT,
  vendor_phone TEXT,
  vendor_email TEXT,
  vendor_gstin TEXT,
  deposit_percent INTEGER DEFAULT 100,
  price_paise BIGINT NOT NULL DEFAULT 0,
  paid_paise BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_layout_items_hold ON layout_items (plan_id, status, hold_expires_at);

-- 7. TICKET PASSES, OFFERS & VISITOR REGISTRATIONS
CREATE TABLE IF NOT EXISTS event_passes (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL REFERENCES event_plans(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price_paise INTEGER NOT NULL DEFAULT 0 CHECK (price_paise >= 0),
  quantity INTEGER NOT NULL CHECK (quantity >= 0),
  description TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS event_bookings (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL REFERENCES event_plans(id) ON DELETE CASCADE,
  pass_id TEXT NOT NULL REFERENCES event_passes(id),
  ticket_no TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  buyer_phone TEXT NOT NULL,
  buyer_company TEXT,
  buyer_email TEXT,
  is_free_registration BOOLEAN NOT NULL DEFAULT FALSE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  total_paise BIGINT NOT NULL DEFAULT 0,
  paid_paise BIGINT NOT NULL DEFAULT 0,
  checked_in_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. PAYMENT RECORDS & RAZORPAY WEBHOOK IDEMPOTENCY
CREATE TABLE IF NOT EXISTS payment_records (
  id TEXT PRIMARY KEY,
  plan_id TEXT REFERENCES event_plans(id) ON DELETE SET NULL,
  booking_id TEXT REFERENCES event_bookings(id) ON DELETE SET NULL,
  layout_item_id TEXT REFERENCES layout_items(id) ON DELETE SET NULL,
  shop_order_id TEXT REFERENCES shop_orders(id) ON DELETE SET NULL,
  gateway TEXT NOT NULL DEFAULT 'razorpay',
  gateway_order_id TEXT,
  gateway_payment_id TEXT UNIQUE,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  mode TEXT NOT NULL,
  reference TEXT NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS razorpay_webhook_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
