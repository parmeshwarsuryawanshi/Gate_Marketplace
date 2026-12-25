import {
  pgTable,
  text,
  integer,
  bigint,
  boolean,
  timestamp,
  jsonb,
  numeric,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

// =============================================================================
// 1. IDENTITY, SESSIONS, ORGANIZATIONS & MULTI-TENANT RBAC
// =============================================================================

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull().default(""),
  passwordHash: text("password_hash").notNull(),
  isPlatformAdmin: boolean("is_platform_admin").notNull().default(false),
  legacyRole: text("legacy_role").notNull().default("customer"),
  area: text("area").notNull().default(""),
  city: text("city").notNull().default("Pune"),
  address: text("address").notNull().default(""),
  bio: text("bio").notNull().default(""),
  settingsJson: jsonb("settings_json").notNull().default({ orderAlerts: true, offers: false, sms: true }),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    token: text("token").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    activeOrganizationId: text("active_organization_id"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_sessions_user").on(t.userId)]
);

export const userTokens = pgTable(
  "user_tokens",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: text("purpose").notNull(), // 'email_verify' | 'password_reset'
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_user_tokens_user").on(t.userId)]
);

export const subscriptionPlans = pgTable("subscription_plans", {
  id: text("id").primaryKey(), // 'free' | 'pro' | 'enterprise'
  name: text("name").notNull(),
  monthlyFeePaise: bigint("monthly_fee_paise", { mode: "number" }).notNull().default(0),
  storageQuotaBytes: bigint("storage_quota_bytes", { mode: "number" }).notNull(),
  maxWebsites: integer("max_websites").notNull().default(1),
  maxProducts: integer("max_products").notNull().default(25),
  maxSeats: integer("max_seats").notNull().default(2),
  overagePerGbPaise: bigint("overage_per_gb_paise", { mode: "number" }).notNull().default(9900),
  featuresJson: jsonb("features_json").notNull().default({}),
});

export const organizations = pgTable(
  "organizations",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    orgType: text("org_type").notNull(), // 'business' | 'organizer' | 'hybrid'
    status: text("status").notNull().default("active"), // 'active' | 'suspended' | 'archived'
    subscriptionPlanId: text("subscription_plan_id")
      .notNull()
      .default("free")
      .references(() => subscriptionPlans.id),
    storageQuotaBytes: bigint("storage_quota_bytes", { mode: "number" }).notNull().default(262144000),
    storageUsedBytes: bigint("storage_used_bytes", { mode: "number" }).notNull().default(0),
    payoutConfigJson: jsonb("payout_config_json"),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_orgs_status").on(t.status)]
);

export const organizationMemberships = pgTable(
  "organization_memberships",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // 'owner' | 'admin' | 'manager' | 'cashier' | 'inventory_clerk' | 'designer' | 'gate_scanner'
    permissionsJson: jsonb("permissions_json").notNull().default({}),
    status: text("status").notNull().default("active"), // 'active' | 'suspended'
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("uq_org_membership_user").on(t.organizationId, t.userId),
    index("idx_membership_user").on(t.userId, t.status),
  ]
);

export const organizationInvitations = pgTable(
  "organization_invitations",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    name: text("name").notNull(),
    role: text("role").notNull(),
    permissionsJson: jsonb("permissions_json").notNull().default({}),
    tokenHash: text("token_hash").notNull().unique(),
    invitedByUserId: text("invited_by_user_id")
      .notNull()
      .references(() => users.id),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_org_invites_email").on(t.email, t.organizationId)]
);

// =============================================================================
// 2. WEBSITES, DESIGN STUDIO & BINARY MEDIA STORAGE METERING
// =============================================================================

export const businessShops = pgTable(
  "business_shops",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    category: text("category").notNull(),
    area: text("area").notNull().default(""),
    city: text("city").notNull().default("Pune"),
    phone: text("phone").notNull().default(""),
    about: text("about").notNull().default(""),
    sign: text("sign").notNull().default("tomato"),
    customCategoriesJson: jsonb("custom_categories_json").notNull().default([]),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_shops_org").on(t.organizationId)]
);

export const brandKits = pgTable(
  "brand_kits",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    dataJson: jsonb("data_json").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_brand_kit_org").on(t.organizationId)]
);

export const websites = pgTable(
  "websites",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    siteKind: text("site_kind").notNull(), // 'business' | 'event'
    shopId: text("shop_id").references(() => businessShops.id, { onDelete: "cascade" }),
    eventId: text("event_id"),
    routeSlug: text("route_slug").notNull().unique(),
    title: text("title").notNull(),
    status: text("status").notNull().default("published"), // 'draft' | 'published' | 'suspended'
    publishedVersionId: text("published_version_id"),
    storageBytes: bigint("storage_bytes", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_websites_org").on(t.organizationId)]
);

export const websiteVersions = pgTable(
  "website_versions",
  {
    id: text("id").primaryKey(),
    websiteId: text("website_id")
      .notNull()
      .references(() => websites.id, { onDelete: "cascade" }),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    shortHash: text("short_hash").notNull(),
    env: text("env").notNull().default("prod"), // 'dev' | 'uat' | 'prod'
    commitMessage: text("commit_message").notNull().default("Checkpoint"),
    snapshotJson: jsonb("snapshot_json").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull().default(0),
    createdByUserId: text("created_by_user_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_website_versions_site").on(t.websiteId, t.versionNumber)]
);

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    uploadedByUserId: text("uploaded_by_user_id").references(() => users.id),
    scope: text("scope").notNull(), // 'website' | 'design_studio' | 'product' | 'event' | 'compliance'
    fileName: text("file_name").notNull(),
    storageKey: text("storage_key").notNull().unique(),
    publicUrl: text("public_url").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    sha256: text("sha256"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_media_org").on(t.organizationId, t.createdAt)]
);

export const designProjects = pgTable(
  "design_projects",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    eventId: text("event_id"),
    websiteId: text("website_id").references(() => websites.id, { onDelete: "set null" }),
    scope: text("scope").notNull().default("stall"), // 'stall' | 'event'
    title: text("title").notNull(),
    formatKey: text("format_key").notNull().default("instagram_post"),
    pagesJson: jsonb("pages_json").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull().default(0),
    updatedByUserId: text("updated_by_user_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_design_projects_org").on(t.organizationId)]
);

export const usageMetersMonthly = pgTable(
  "usage_meters_monthly",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    billingPeriod: text("billing_period").notNull(), // YYYY-MM
    peakStorageBytes: bigint("peak_storage_bytes", { mode: "number" }).notNull().default(0),
    websitesCount: integer("websites_count").notNull().default(0),
    productsCount: integer("products_count").notNull().default(0),
    ordersCount: integer("orders_count").notNull().default(0),
    ticketsIssuedCount: integer("tickets_issued_count").notNull().default(0),
    computedOveragePaise: bigint("computed_overage_paise", { mode: "number" }).notNull().default(0),
    invoiceStatus: text("invoice_status").notNull().default("open"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_usage_org_period").on(t.organizationId, t.billingPeriod)]
);

// =============================================================================
// 3. PRODUCTS, INVENTORY, ORDERS, POS INVOICES & TENANT CRM
// =============================================================================

export const products = pgTable(
  "products",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    shopId: text("shop_id")
      .notNull()
      .references(() => businessShops.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    category: text("category").notNull().default("Other Products"),
    shelfId: text("shelf_id"),
    pricePaise: bigint("price_paise", { mode: "number" }).notNull(),
    discountPricePaise: bigint("discount_price_paise", { mode: "number" }),
    costPricePaise: bigint("cost_price_paise", { mode: "number" }),
    stock: integer("stock").notNull().default(0),
    lowStockAlert: integer("low_stock_alert").notNull().default(5),
    sku: text("sku"),
    barcode: text("barcode"),
    detail: text("detail").notNull().default(""),
    imageUrl: text("image_url"),
    attributesJson: jsonb("attributes_json").notNull().default({}),
    marketplaceVisible: boolean("marketplace_visible").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_products_org_shop").on(t.organizationId, t.shopId)]
);

export const stockMovements = pgTable(
  "stock_movements",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    shopId: text("shop_id")
      .notNull()
      .references(() => businessShops.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    delta: integer("delta").notNull(),
    movementType: text("movement_type").notNull(),
    reason: text("reason").notNull().default(""),
    actorUserId: text("actor_user_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_stock_movements_org").on(t.organizationId, t.createdAt)]
);

export const stallCoupons = pgTable(
  "stall_coupons",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    shopId: text("shop_id")
      .notNull()
      .references(() => businessShops.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    title: text("title").notNull(),
    discountType: text("discount_type").notNull(), // 'percentage' | 'flat'
    discountValue: integer("discount_value").notNull(),
    minOrderValuePaise: bigint("min_order_value_paise", { mode: "number" }).notNull().default(0),
    active: boolean("active").notNull().default(true),
    usedCount: integer("used_count").notNull().default(0),
    validUntil: timestamp("valid_until", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_coupon_shop_code").on(t.shopId, t.code)]
);

export const shopOrders = pgTable(
  "shop_orders",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id),
    shopId: text("shop_id")
      .notNull()
      .references(() => businessShops.id),
    buyerUserId: text("buyer_user_id").references(() => users.id),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    address: text("address").notNull(),
    area: text("area").notNull(),
    note: text("note").notNull().default(""),
    linesJson: jsonb("lines_json").notNull(),
    couponCode: text("coupon_code"),
    discountAmountPaise: bigint("discount_amount_paise", { mode: "number" }).notNull().default(0),
    totalPaise: bigint("total_paise", { mode: "number" }).notNull(),
    status: text("status").notNull().default("placed"),
    courierName: text("courier_name"),
    trackingCode: text("tracking_code"),
    returnRequestJson: jsonb("return_request_json"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("idx_orders_org_date").on(t.organizationId, t.createdAt),
    index("idx_orders_buyer").on(t.buyerUserId, t.createdAt),
  ]
);

export const posInvoices = pgTable(
  "pos_invoices",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id),
    shopId: text("shop_id")
      .notNull()
      .references(() => businessShops.id),
    invoiceNumber: text("invoice_number").notNull().unique(),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone"),
    itemsJson: jsonb("items_json").notNull(),
    subtotalPaise: bigint("subtotal_paise", { mode: "number" }).notNull(),
    taxTotalPaise: bigint("tax_total_paise", { mode: "number" }).notNull(),
    grandTotalPaise: bigint("grand_total_paise", { mode: "number" }).notNull(),
    paymentMode: text("payment_mode").notNull(),
    status: text("status").notNull().default("paid"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_pos_org").on(t.organizationId, t.createdAt)]
);

export const orgCustomerProfiles = pgTable(
  "org_customer_profiles",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    customerUserId: text("customer_user_id").references(() => users.id),
    phone: text("phone").notNull(),
    name: text("name").notNull(),
    tagsJson: jsonb("tags_json").notNull().default([]),
    notes: text("notes").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_org_customer_phone").on(t.organizationId, t.phone)]
);

// =============================================================================
// 4. EVENTS, VENDOR PARTICIPATION & PAYMENTS
// =============================================================================

export const events = pgTable(
  "events",
  {
    id: text("id").primaryKey(),
    organizerOrgId: text("organizer_org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    theme: text("theme").notNull().default("flea"),
    venueName: text("venue_name").notNull(),
    venueArea: text("venue_area").notNull(),
    venueCity: text("venue_city").notNull().default("Pune"),
    eventDate: text("event_date").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull(),
    seriesId: text("series_id"),
    planDataJson: jsonb("plan_data_json").notNull().default({}),
    status: text("status").notNull().default("published"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_events_org").on(t.organizerOrgId, t.eventDate)]
);

export const eventVendorParticipations = pgTable(
  "event_vendor_participations",
  {
    id: text("id").primaryKey(),
    organizerOrgId: text("organizer_org_id")
      .notNull()
      .references(() => organizations.id),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    vendorOrgId: text("vendor_org_id")
      .notNull()
      .references(() => organizations.id),
    status: text("status").notNull().default("applied"), // 'invited' | 'applied' | 'approved' | 'waitlisted' | 'rejected' | 'checked_in' | 'blocked'
    stallNumber: text("stall_number"),
    layoutItemId: text("layout_item_id"),
    stallFeePaise: bigint("stall_fee_paise", { mode: "number" }).notNull().default(0),
    gateCommissionPaise: bigint("gate_commission_paise", { mode: "number" }).notNull().default(0),
    paidPaise: bigint("paid_paise", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_event_vendor_org").on(t.eventId, t.vendorOrgId)]
);

export const eventBookings = pgTable(
  "event_bookings",
  {
    id: text("id").primaryKey(),
    organizerOrgId: text("organizer_org_id")
      .notNull()
      .references(() => organizations.id),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    buyerUserId: text("buyer_user_id").references(() => users.id),
    passId: text("pass_id").notNull(),
    ticketNo: text("ticket_no").notNull(),
    buyerName: text("buyer_name").notNull(),
    buyerPhone: text("buyer_phone").notNull(),
    quantity: integer("quantity").notNull(),
    totalPaise: bigint("total_paise", { mode: "number" }).notNull().default(0),
    paidPaise: bigint("paid_paise", { mode: "number" }).notNull().default(0),
    checkedInCount: integer("checked_in_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_event_ticket_no").on(t.eventId, t.ticketNo)]
);

export const paymentIntents = pgTable(
  "payment_intents",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").references(() => organizations.id),
    userId: text("user_id").references(() => users.id),
    targetType: text("target_type").notNull(), // 'stall' | 'stall_balance' | 'ticket' | 'order' | 'subscription'
    targetId: text("target_id").notNull(),
    planId: text("plan_id"),
    expectedAmountPaise: bigint("expected_amount_paise", { mode: "number" }).notNull(),
    razorpayOrderId: text("razorpay_order_id").notNull().unique(),
    razorpayPaymentId: text("razorpay_payment_id"),
    status: text("status").notNull().default("created"), // 'created' | 'captured' | 'failed' | 'refunded'
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_payment_intents_org").on(t.organizationId, t.createdAt)]
);

export const activityHistoryLogs = pgTable(
  "activity_history_logs",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").references(() => organizations.id, { onDelete: "set null" }),
    actorUserId: text("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    actorName: text("actor_name").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    action: text("action").notNull(),
    summary: text("summary").notNull(),
    metadataJson: jsonb("metadata_json").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("idx_activity_org_time").on(t.organizationId, t.createdAt),
    index("idx_activity_entity").on(t.entityType, t.entityId),
  ]
);

export const razorpayWebhookEvents = pgTable("razorpay_webhook_events", {
  eventId: text("event_id").primaryKey(),
  eventType: text("event_type").notNull(),
  payloadJson: jsonb("payload_json").notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const eventPlans = pgTable("event_plans", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull(),
  orgId: text("org_id"),
  linkedEventSlug: text("linked_event_slug"),
  name: text("name").notNull(),
  type: text("type").notNull(),
  eventDate: text("event_date").notNull(),
  location: text("location").notNull(),
  status: text("status").notNull().default("draft"),
  payloadJson: jsonb("payload_json").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const layoutItems = pgTable("layout_items", {
  id: text("id").primaryKey(),
  planId: text("plan_id").notNull().references(() => eventPlans.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  label: text("label"),
  status: text("status").notNull().default("available"),
  pricePaise: bigint("price_paise", { mode: "number" }).notNull().default(0),
  paidPaise: bigint("paid_paise", { mode: "number" }).notNull().default(0),
  vendorOrgId: text("vendor_org_id"),
  payloadJson: jsonb("payload_json").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const eventPasses = pgTable("event_passes", {
  id: text("id").primaryKey(),
  planId: text("plan_id").notNull().references(() => eventPlans.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  pricePaise: bigint("price_paise", { mode: "number" }).notNull().default(0),
  quantity: integer("quantity").notNull().default(0),
  payloadJson: jsonb("payload_json").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const eventPayments = pgTable("event_payments", {
  id: text("id").primaryKey(),
  planId: text("plan_id").notNull().references(() => eventPlans.id, { onDelete: "cascade" }),
  bookingId: text("booking_id"),
  layoutItemId: text("layout_item_id"),
  amountPaise: bigint("amount_paise", { mode: "number" }).notNull(),
  mode: text("mode").notNull(),
  reference: text("reference").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});

export const stallBookings = pgTable("stall_bookings", {
  id: text("id").primaryKey(),
  eventId: text("event_id").notNull(),
  eventSlug: text("event_slug").notNull(),
  sellerId: text("seller_id").notNull(),
  vendorOrgId: text("vendor_org_id"),
  organizerOrgId: text("organizer_org_id"),
  status: text("status").notNull(),
  stallPrice: integer("stall_price").notNull().default(0),
  payloadJson: jsonb("payload_json").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const supportTickets = pgTable("support_tickets", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  shopId: text("shop_id"),
  status: text("status").notNull(),
  subject: text("subject").notNull(),
  payloadJson: jsonb("payload_json").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const reviews = pgTable("reviews", {
  id: text("id").primaryKey(),
  kind: text("kind").notNull(),
  userId: text("user_id").notNull(),
  shopId: text("shop_id"),
  hostId: text("host_id"),
  rating: integer("rating").notNull(),
  text: text("text").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const crmLeads = pgTable("crm_leads", {
  id: text("id").primaryKey(),
  shopId: text("shop_id").notNull(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  stage: text("stage").notNull().default("new"),
  source: text("source").notNull().default("stall_visit"),
  estimatedValue: integer("estimated_value"),
  payloadJson: jsonb("payload_json").notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const customDomains = pgTable("custom_domains", {
  domain: text("domain").primaryKey(),
  targetType: text("target_type").notNull(),
  targetSlug: text("target_slug").notNull(),
  verified: boolean("verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
