import fs from "node:fs";
import path from "node:path";
import { and, eq, isNull, notInArray } from "drizzle-orm";
import * as schema from "../../db/schema";
import type { ActivityHistoryEntry, MediaAsset, Organization, PaymentIntent } from "../types";
import type { Database } from "./db";
import { getPgPool, withSystemTx, withTenantTx } from "./postgres-tx";
import { computeOrgUsageSummary } from "./tenancy";

export function isRelationalPostgresEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim()) && process.env.USE_RELATIONAL_DB === "true";
}

/**
 * Applies SQL migrations (`db/migrations/*.sql`) in lexical order idempotently.
 */
export async function applyPostgresMigrations(): Promise<{ applied: string[] }> {
  const migrationsDir = path.join(process.cwd(), "db", "migrations");
  if (!fs.existsSync(migrationsDir)) return { applied: [] };
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  const pool = getPgPool();
  const applied: string[] = [];
  for (const file of files) {
    const sqlText = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    await pool.query(sqlText);
    applied.push(file);
  }
  return { applied };
}

/**
 * Syncs multi-tenant users, organizations, memberships, shops, products, orders,
 * media assets, design projects, and monthly usage meters into PostgreSQL tables
 * when `USE_RELATIONAL_DB=true`.
 */
export async function syncMultiTenantSnapshotToPostgres(db: Database): Promise<void> {
  if (!isRelationalPostgresEnabled()) return;
  const billingPeriod = new Date().toISOString().slice(0, 7);

  await withSystemTx("system_sync", async (tx) => {
    for (const u of db.users) {
      await tx
        .insert(schema.users)
        .values({
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          passwordHash: u.passwordHash,
          isPlatformAdmin: u.role === "admin",
          legacyRole: u.role,
          area: u.area || "",
          city: u.city || "Pune",
          address: u.address || "",
          bio: u.bio || "",
          settingsJson: u.settings,
          active: u.active,
        })
        .onConflictDoUpdate({
          target: schema.users.id,
          set: {
            name: u.name,
            phone: u.phone,
            active: u.active,
            updatedAt: new Date(),
          },
        });
    }

    for (const org of db.organizations ?? []) {
      await tx
        .insert(schema.organizations)
        .values({
          id: org.id,
          slug: org.slug,
          name: org.name,
          orgType: org.orgType,
          status: org.status,
          subscriptionPlanId: org.planId,
          storageQuotaBytes: org.storageQuotaBytes,
          storageUsedBytes: org.storageUsedBytes,
          createdByUserId: org.ownerUserId,
        })
        .onConflictDoUpdate({
          target: schema.organizations.slug,
          set: {
            name: org.name,
            status: org.status,
            subscriptionPlanId: org.planId,
            storageQuotaBytes: org.storageQuotaBytes,
            storageUsedBytes: org.storageUsedBytes,
            updatedAt: new Date(),
          },
        });

      const usage = computeOrgUsageSummary(db, org);
      await tx
        .insert(schema.usageMetersMonthly)
        .values({
          id: `um_${org.id}_${billingPeriod}`,
          organizationId: org.id,
          billingPeriod,
          peakStorageBytes: usage.storageUsedBytes,
          websitesCount: usage.websiteCount,
          productsCount: usage.productCount,
          ordersCount: usage.orderCount,
          computedOveragePaise: usage.overageFeeInr * 100,
        })
        .onConflictDoUpdate({
          target: [schema.usageMetersMonthly.organizationId, schema.usageMetersMonthly.billingPeriod],
          set: {
            peakStorageBytes: usage.storageUsedBytes,
            websitesCount: usage.websiteCount,
            productsCount: usage.productCount,
            ordersCount: usage.orderCount,
            computedOveragePaise: usage.overageFeeInr * 100,
            updatedAt: new Date(),
          },
        });
    }

    for (const mem of db.organizationMemberships ?? []) {
      await tx
        .insert(schema.organizationMemberships)
        .values({
          id: mem.id,
          organizationId: mem.organizationId,
          userId: mem.userId,
          role: mem.role,
          permissionsJson: mem.permissions,
          status: mem.status,
        })
        .onConflictDoUpdate({
          target: [schema.organizationMemberships.organizationId, schema.organizationMemberships.userId],
          set: {
            role: mem.role,
            permissionsJson: mem.permissions,
            status: mem.status,
          },
        });
    }

    for (const shop of db.shops) {
      if (!shop.organizationId) continue;
      await tx
        .insert(schema.businessShops)
        .values({
          id: shop.id,
          organizationId: shop.organizationId,
          slug: shop.slug,
          name: shop.name,
          category: shop.category,
          area: shop.area,
          city: shop.city,
          phone: shop.phone,
          about: shop.about,
          sign: shop.sign ?? "tomato",
          customCategoriesJson: shop.customCategories ?? [],
        })
        .onConflictDoUpdate({
          target: schema.businessShops.id,
          set: {
            name: shop.name,
            category: shop.category,
            area: shop.area,
            phone: shop.phone,
            about: shop.about,
            updatedAt: new Date(),
          },
        });
    }

    for (const p of db.products) {
      if (!p.organizationId) continue;
      await tx
        .insert(schema.products)
        .values({
          id: p.id,
          organizationId: p.organizationId,
          shopId: p.shopId,
          name: p.name,
          category: p.category ?? "Other Products",
          shelfId: p.shelfId ?? null,
          pricePaise: Math.round(p.price * 100),
          discountPricePaise: p.discountPrice ? Math.round(p.discountPrice * 100) : null,
          costPricePaise: p.costPrice ? Math.round(p.costPrice * 100) : null,
          stock: p.stock ?? 0,
          lowStockAlert: p.lowStockAlert ?? 5,
          sku: p.sku ?? null,
          barcode: p.barcode ?? null,
          detail: p.detail ?? "",
          imageUrl: p.image ?? null,
          attributesJson: p.attributes ?? {},
          marketplaceVisible: p.active !== false,
        })
        .onConflictDoUpdate({
          target: schema.products.id,
          set: {
            name: p.name,
            pricePaise: Math.round(p.price * 100),
            stock: p.stock ?? 0,
            imageUrl: p.image ?? null,
          },
        });
    }

    for (const ord of db.orders) {
      if (!ord.organizationId) continue;
      await tx
        .insert(schema.shopOrders)
        .values({
          id: ord.id,
          organizationId: ord.organizationId,
          shopId: ord.shopId,
          buyerUserId: ord.customerId ?? null,
          customerName: ord.customerName ?? "Customer",
          customerPhone: ord.customerPhone ?? "",
          address: ord.address,
          area: ord.area,
          note: ord.note ?? "",
          linesJson: ord.lines,
          couponCode: ord.couponCode ?? null,
          discountAmountPaise: Math.round((ord.discountAmount ?? 0) * 100),
          totalPaise: Math.round(ord.total * 100),
          status: ord.status,
          courierName: ord.courierName ?? null,
          trackingCode: ord.trackingCode ?? null,
          returnRequestJson: ord.returnRequest ?? null,
        })
        .onConflictDoUpdate({
          target: schema.shopOrders.id,
          set: {
            status: ord.status,
            courierName: ord.courierName ?? null,
            trackingCode: ord.trackingCode ?? null,
          },
        });
    }

    for (const d of db.designProjects ?? []) {
      await tx
        .insert(schema.designProjects)
        .values({
          id: d.id,
          organizationId: d.organizationId,
          title: d.title,
          formatKey: d.presetId,
          pagesJson: d.canvasState,
          updatedByUserId: d.createdByUserId ?? null,
        })
        .onConflictDoUpdate({
          target: schema.designProjects.id,
          set: {
            title: d.title,
            pagesJson: d.canvasState,
            updatedAt: new Date(),
          },
        });
    }

    const activeAssetIds = (db.mediaAssets ?? []).map((a) => a.id);
    for (const asset of db.mediaAssets ?? []) {
      await tx
        .insert(schema.mediaAssets)
        .values({
          id: asset.id,
          organizationId: asset.organizationId,
          uploadedByUserId: asset.uploadedByUserId ?? null,
          scope: asset.source === "website_studio" ? "website" : asset.source,
          fileName: asset.fileName,
          storageKey: asset.storageKey,
          publicUrl: asset.publicUrl,
          mimeType: asset.mimeType,
          sizeBytes: asset.byteSize,
        })
        .onConflictDoNothing();
    }
    if (activeAssetIds.length > 0) {
      await tx
        .update(schema.mediaAssets)
        .set({ deletedAt: new Date() })
        .where(and(isNull(schema.mediaAssets.deletedAt), notInArray(schema.mediaAssets.id, activeAssetIds)));
    }

    for (const pi of db.paymentIntents ?? []) {
      if (!pi.providerOrderId) continue;
      await tx
        .insert(schema.paymentIntents)
        .values({
          id: pi.id,
          organizationId: pi.organizationId,
          targetType: pi.targetType,
          targetId: pi.targetId,
          expectedAmountPaise: pi.expectedAmountPaise,
          razorpayOrderId: pi.providerOrderId,
          razorpayPaymentId: pi.providerPaymentId ?? null,
          status: pi.status,
        })
        .onConflictDoUpdate({
          target: schema.paymentIntents.id,
          set: {
            razorpayPaymentId: pi.providerPaymentId ?? null,
            status: pi.status,
            updatedAt: new Date(),
          },
        });
    }

    for (const evId of (db.razorpayWebhookEvents ?? []).slice(-200)) {
      await tx
        .insert(schema.razorpayWebhookEvents)
        .values({
          eventId: evId,
          eventType: evId.includes(":") ? evId.split(":")[0] : "webhook",
          payloadJson: {},
        })
        .onConflictDoNothing();
    }

    for (const plan of db.eventPlans ?? []) {
      await tx
        .insert(schema.eventPlans)
        .values({
          id: plan.id,
          ownerId: plan.ownerId,
          orgId: plan.orgId ?? null,
          linkedEventSlug: plan.linkedEventSlug ?? null,
          name: plan.name,
          type: plan.type,
          eventDate: plan.date,
          location: plan.location,
          status: plan.status ?? "draft",
          payloadJson: plan,
        })
        .onConflictDoUpdate({
          target: schema.eventPlans.id,
          set: {
            name: plan.name,
            status: plan.status ?? "draft",
            linkedEventSlug: plan.linkedEventSlug ?? null,
            payloadJson: plan,
            updatedAt: new Date(),
          },
        });
    }

    for (const item of db.layoutItems ?? []) {
      await tx
        .insert(schema.layoutItems)
        .values({
          id: item.id,
          planId: item.planId,
          kind: item.kind,
          label: item.label ?? null,
          status: item.status ?? "available",
          pricePaise: item.price ?? 0,
          paidPaise: item.paid ?? 0,
          vendorOrgId: item.vendorOrgId ?? null,
          payloadJson: item,
        })
        .onConflictDoUpdate({
          target: schema.layoutItems.id,
          set: {
            status: item.status ?? "available",
            paidPaise: item.paid ?? 0,
            payloadJson: item,
            updatedAt: new Date(),
          },
        });
    }

    for (const bk of db.bookings ?? []) {
      await tx
        .insert(schema.stallBookings)
        .values({
          id: bk.id,
          eventId: bk.eventId ?? "",
          eventSlug: bk.eventSlug ?? "",
          sellerId: bk.sellerId ?? "",
          vendorOrgId: bk.vendorOrgId ?? null,
          organizerOrgId: bk.organizerOrgId ?? null,
          status: bk.status,
          stallPrice: bk.stallPrice,
          payloadJson: bk,
        })
        .onConflictDoUpdate({
          target: schema.stallBookings.id,
          set: { status: bk.status, payloadJson: bk },
        });
    }

    for (const lead of db.leads ?? []) {
      await tx
        .insert(schema.crmLeads)
        .values({
          id: lead.id,
          shopId: lead.shopId,
          name: lead.name,
          phone: lead.phone,
          stage: lead.stage,
          source: lead.source,
          estimatedValue: lead.estimatedValue ?? null,
          payloadJson: lead,
        })
        .onConflictDoUpdate({
          target: schema.crmLeads.id,
          set: { stage: lead.stage, name: lead.name, phone: lead.phone, payloadJson: lead },
        });
    }

    for (const cd of db.customDomains ?? []) {
      await tx
        .insert(schema.customDomains)
        .values({
          domain: cd.domain,
          targetType: cd.targetType,
          targetSlug: cd.targetSlug,
          verified: cd.verified,
        })
        .onConflictDoUpdate({
          target: schema.customDomains.domain,
          set: { verified: cd.verified, targetType: cd.targetType, targetSlug: cd.targetSlug },
        });
    }
  });
}

export async function recordTenantActivityInPostgres(
  orgId: string,
  entry: ActivityHistoryEntry
): Promise<void> {
  if (!isRelationalPostgresEnabled()) return;
  await withTenantTx(
    { organizationId: orgId, userId: entry.actorUserId || "system" },
    async (tx) => {
      await tx.insert(schema.activityHistoryLogs).values({
        id: entry.id,
        organizationId: orgId,
        actorUserId: entry.actorUserId,
        actorName: entry.actorName,
        entityType: entry.entityType,
        entityId: entry.entityId,
        action: entry.action,
        summary: entry.summary,
        metadataJson: entry.diffPayload ?? {},
      });
    }
  );
}

export async function recordMediaAssetInPostgres(
  orgId: string,
  asset: MediaAsset
): Promise<void> {
  if (!isRelationalPostgresEnabled()) return;
  await withTenantTx(
    { organizationId: orgId, userId: asset.uploadedByUserId || "system" },
    async (tx) => {
      await tx.insert(schema.mediaAssets).values({
        id: asset.id,
        organizationId: orgId,
        uploadedByUserId: asset.uploadedByUserId ?? null,
        scope: asset.source === "website_studio" ? "website" : asset.source,
        fileName: asset.fileName,
        storageKey: asset.storageKey,
        publicUrl: asset.publicUrl,
        mimeType: asset.mimeType,
        sizeBytes: asset.byteSize,
      });
      await tx
        .update(schema.organizations)
        .set({ updatedAt: new Date() })
        .where(eq(schema.organizations.id, orgId));
    }
  );
}

export async function recordPaymentIntentInPostgres(
  orgId: string,
  intent: PaymentIntent
): Promise<void> {
  if (!isRelationalPostgresEnabled()) return;
  await withTenantTx({ organizationId: orgId, userId: "payment_gateway" }, async (tx) => {
    await tx.insert(schema.paymentIntents).values({
      id: intent.id,
      organizationId: orgId,
      targetType: intent.targetType,
      targetId: intent.targetId,
      expectedAmountPaise: intent.expectedAmountPaise,
      razorpayOrderId: intent.providerOrderId || intent.id,
      razorpayPaymentId: intent.providerPaymentId ?? null,
      status: intent.status,
    });
  });
}

export async function updateOrgStorageInPostgres(org: Organization): Promise<void> {
  if (!isRelationalPostgresEnabled()) return;
  await withTenantTx({ organizationId: org.id, userId: org.ownerUserId }, async (tx) => {
    await tx
      .update(schema.organizations)
      .set({
        storageUsedBytes: org.storageUsedBytes,
        storageQuotaBytes: org.storageQuotaBytes,
        subscriptionPlanId: org.planId,
        updatedAt: new Date(),
      })
      .where(eq(schema.organizations.id, org.id));
  });
}

/**
 * Hydrates multi-tenant collections from normalized PostgreSQL tables when `USE_RELATIONAL_DB=true`.
 * Merges cleanly onto a base snapshot so any non-migrated collections remain intact.
 */
export async function loadRelationalSnapshotFromPostgres(base: Database): Promise<Database> {
  if (!isRelationalPostgresEnabled()) return base;

  return withSystemTx("system_read", async (tx) => {
    const [orgRows, memRows, shopRows, prodRows, orderRows, mediaRows, designRows, histRows] =
      await Promise.all([
        tx.select().from(schema.organizations),
        tx.select().from(schema.organizationMemberships),
        tx.select().from(schema.businessShops),
        tx.select().from(schema.products),
        tx.select().from(schema.shopOrders),
        tx.select().from(schema.mediaAssets),
        tx.select().from(schema.designProjects),
        tx.select().from(schema.activityHistoryLogs),
      ]);

    if (orgRows.length === 0) return base;

    const shopByOrg = new Map(shopRows.map((s) => [s.organizationId, s.id]));
    base.organizations = orgRows.map((o) => ({
      id: o.id,
      slug: o.slug,
      name: o.name,
      orgType: o.orgType as Organization["orgType"],
      status: o.status as Organization["status"],
      planId: o.subscriptionPlanId as Organization["planId"],
      ownerUserId: o.createdByUserId,
      linkedShopId: shopByOrg.get(o.id),
      storageQuotaBytes: o.storageQuotaBytes,
      storageUsedBytes: o.storageUsedBytes,
      createdAt: o.createdAt.toISOString(),
    }));

    if (memRows.length > 0) {
      const userMap = new Map(base.users.map((u) => [u.id, u]));
      base.organizationMemberships = memRows.map((m) => {
        const u = userMap.get(m.userId);
        return {
          id: m.id,
          organizationId: m.organizationId,
          userId: m.userId,
          userName: u?.name || "Member",
          userEmail: u?.email || "",
          role: m.role as NonNullable<Database["organizationMemberships"]>[number]["role"],
          permissions: (m.permissionsJson || {}) as NonNullable<
            Database["organizationMemberships"]
          >[number]["permissions"],
          status: m.status as "active" | "suspended",
          createdAt: m.createdAt.toISOString(),
        };
      });
    }

    if (mediaRows.length > 0) {
      base.mediaAssets = mediaRows.map((a) => ({
        id: a.id,
        organizationId: a.organizationId,
        uploadedByUserId: a.uploadedByUserId ?? undefined,
        fileName: a.fileName,
        storageKey: a.storageKey,
        publicUrl: a.publicUrl,
        mimeType: a.mimeType,
        byteSize: a.sizeBytes,
        source: (a.scope === "website" ? "website_studio" : a.scope) as MediaAsset["source"],
        createdAt: a.createdAt.toISOString(),
      }));
    }

    if (designRows.length > 0) {
      base.designProjects = designRows.map((d) => ({
        id: d.id,
        organizationId: d.organizationId,
        createdByUserId: d.updatedByUserId ?? undefined,
        title: d.title,
        presetId: d.formatKey,
        width: 1080,
        height: 1080,
        canvasState: (d.pagesJson || {}) as Record<string, unknown>,
        updatedAt: d.updatedAt.toISOString(),
        createdAt: d.createdAt.toISOString(),
      }));
    }

    if (histRows.length > 0) {
      base.activityHistory = histRows.map((h) => ({
        id: h.id,
        organizationId: h.organizationId || "org_platform",
        actorUserId: h.actorUserId,
        actorName: h.actorName,
        entityType: h.entityType,
        entityId: h.entityId,
        action: h.action,
        summary: h.summary,
        diffPayload: (h.metadataJson || undefined) as Record<string, unknown> | undefined,
        createdAt: h.createdAt.toISOString(),
      }));
    }

    if (prodRows.length > 0) {
      const existingById = new Map(base.products.map((p) => [p.id, p]));
      for (const p of prodRows) {
        const prev = existingById.get(p.id);
        if (prev) {
          prev.price = Math.round(p.pricePaise / 100);
          prev.stock = p.stock;
          if (p.imageUrl) prev.image = p.imageUrl;
        }
      }
    }

    if (orderRows.length > 0) {
      const existingById = new Map(base.orders.map((o) => [o.id, o]));
      for (const o of orderRows) {
        const prev = existingById.get(o.id);
        if (prev) {
          prev.status = o.status as typeof prev.status;
          if (o.courierName) prev.courierName = o.courierName;
          if (o.trackingCode) prev.trackingCode = o.trackingCode;
        }
      }
    }

    return base;
  });
}
