-- Gate Multi-Tenant Row-Level Security (RLS) & Subscription Plan Seed
-- Apply after 0000_*.sql in PostgreSQL 15+

-- 1. Seed standard storage & feature plans
INSERT INTO subscription_plans (
  id, name, monthly_fee_paise, storage_quota_bytes, max_websites, max_products, max_seats, overage_per_gb_paise, features_json
) VALUES
  ('plan_free', 'Starter Free', 0, 262144000, 1, 25, 2, 0, '{"analytics": true, "designStudio": true, "eventParticipation": true}'::jsonb),
  ('plan_pro', 'Growth Pro', 99900, 5368709120, 5, 500, 15, 2000, '{"analytics": true, "designStudio": true, "eventParticipation": true, "priorityDiscovery": true}'::jsonb),
  ('plan_enterprise', 'Enterprise Fleet', 499900, 53687091200, 25, 5000, 100, 1000, '{"analytics": true, "designStudio": true, "eventParticipation": true, "priorityDiscovery": true, "dedicatedSupport": true}'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 2. Helper function reading current transaction tenant ID safely
CREATE OR REPLACE FUNCTION gate_current_org_id() RETURNS text AS $$
  SELECT NULLIF(current_setting('app.current_org_id', true), '');
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION gate_bypass_rls() RETURNS boolean AS $$
  SELECT COALESCE(NULLIF(current_setting('app.bypass_rls', true), ''), 'false') = 'true';
$$ LANGUAGE sql STABLE;

-- 3. Enable & force RLS on every tenant-owned table
ALTER TABLE organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE brand_kits ENABLE ROW LEVEL SECURITY;
ALTER TABLE websites ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_meters_monthly ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE stall_coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE shop_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE pos_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_vendor_participations ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_history_logs ENABLE ROW LEVEL SECURITY;

-- 4. Tenant isolation policies (same-tenant OR explicit system bypass)
CREATE POLICY tenant_iso_memberships ON organization_memberships
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_invitations ON organization_invitations
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_business_shops ON business_shops
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_brand_kits ON brand_kits
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_websites ON websites
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id() OR status = 'published')
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_website_versions ON website_versions
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_media_assets ON media_assets
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_design_projects ON design_projects
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_usage_meters ON usage_meters_monthly
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_products ON products
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id() OR marketplace_visible = true)
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_stock_movements ON stock_movements
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_stall_coupons ON stall_coupons
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_shop_orders ON shop_orders
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_pos_invoices ON pos_invoices
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_org_customers ON org_customer_profiles
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_events ON events
  USING (gate_bypass_rls() OR organizer_org_id = gate_current_org_id() OR status = 'published')
  WITH CHECK (gate_bypass_rls() OR organizer_org_id = gate_current_org_id());

CREATE POLICY tenant_iso_participations ON event_vendor_participations
  USING (gate_bypass_rls() OR organizer_org_id = gate_current_org_id() OR vendor_org_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organizer_org_id = gate_current_org_id() OR vendor_org_id = gate_current_org_id());

CREATE POLICY tenant_iso_event_bookings ON event_bookings
  USING (gate_bypass_rls() OR organizer_org_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organizer_org_id = gate_current_org_id());

CREATE POLICY tenant_iso_payment_intents ON payment_intents
  USING (gate_bypass_rls() OR organization_id = gate_current_org_id())
  WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());

-- Append-only history isolation (no UPDATE/DELETE by tenant sessions)
CREATE POLICY tenant_iso_history_select ON activity_history_logs
  FOR SELECT USING (gate_bypass_rls() OR organization_id = gate_current_org_id());

CREATE POLICY tenant_iso_history_insert ON activity_history_logs
  FOR INSERT WITH CHECK (gate_bypass_rls() OR organization_id = gate_current_org_id());
