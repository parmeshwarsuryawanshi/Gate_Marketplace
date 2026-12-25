-- Gate Domain Entity Tables (Event Planner, Bookings, Support, Reviews, CRM, Custom Domains)
-- Apply after 0001_rls_policies.sql in PostgreSQL 15+

CREATE TABLE IF NOT EXISTS event_plans (
  id text PRIMARY KEY,
  owner_id text NOT NULL,
  org_id text,
  linked_event_slug text,
  name text NOT NULL,
  type text NOT NULL,
  event_date text NOT NULL,
  location text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS layout_items (
  id text PRIMARY KEY,
  plan_id text NOT NULL REFERENCES event_plans(id) ON DELETE CASCADE,
  kind text NOT NULL,
  label text,
  status text NOT NULL DEFAULT 'available',
  price_paise bigint NOT NULL DEFAULT 0,
  paid_paise bigint NOT NULL DEFAULT 0,
  vendor_org_id text,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS event_passes (
  id text PRIMARY KEY,
  plan_id text NOT NULL REFERENCES event_plans(id) ON DELETE CASCADE,
  name text NOT NULL,
  price_paise bigint NOT NULL DEFAULT 0,
  quantity integer NOT NULL DEFAULT 0,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS event_payments (
  id text PRIMARY KEY,
  plan_id text NOT NULL REFERENCES event_plans(id) ON DELETE CASCADE,
  booking_id text,
  layout_item_id text,
  amount_paise bigint NOT NULL,
  mode text NOT NULL,
  reference text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stall_bookings (
  id text PRIMARY KEY,
  event_id text NOT NULL,
  event_slug text NOT NULL,
  seller_id text NOT NULL,
  vendor_org_id text,
  organizer_org_id text,
  status text NOT NULL,
  stall_price integer NOT NULL DEFAULT 0,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  shop_id text,
  status text NOT NULL,
  subject text NOT NULL,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reviews (
  id text PRIMARY KEY,
  kind text NOT NULL,
  user_id text NOT NULL,
  shop_id text,
  host_id text,
  rating integer NOT NULL,
  text text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS crm_leads (
  id text PRIMARY KEY,
  shop_id text NOT NULL,
  name text NOT NULL,
  phone text NOT NULL,
  stage text NOT NULL DEFAULT 'new',
  source text NOT NULL DEFAULT 'stall_visit',
  estimated_value integer,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS custom_domains (
  domain text PRIMARY KEY,
  target_type text NOT NULL,
  target_slug text NOT NULL,
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
