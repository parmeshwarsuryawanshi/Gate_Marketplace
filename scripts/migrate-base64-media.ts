import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { changeDb } from "../lib/server/db";
import { computeOrgStorageBytes } from "../lib/server/tenancy";
import type { MediaAsset } from "../lib/types";

const MIME_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

function extractAndSaveDataUrl(
  value: string,
  orgId: string,
  source: MediaAsset["source"],
  mediaAssets: MediaAsset[]
): { url: string; migrated: boolean; bytes: number } {
  const match = value.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) return { url: value, migrated: false, bytes: 0 };

  const mimeType = match[1].toLowerCase();
  const ext = MIME_EXT[mimeType] || "png";
  const buf = Buffer.from(match[2], "base64");
  const digest = createHash("sha1").update(buf).digest("hex").slice(0, 14);
  const safeOrg = orgId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const relDir = path.join("uploads", "orgs", safeOrg);
  const fileName = `migrated-${digest}.${ext}`;
  const absDir = path.join(process.cwd(), "public", relDir);
  fs.mkdirSync(absDir, { recursive: true });
  const absFile = path.join(absDir, fileName);
  if (!fs.existsSync(absFile)) {
    fs.writeFileSync(absFile, buf);
  }
  const storageKey = `${relDir.replace(/\\/g, "/")}/${fileName}`;
  const publicUrl = `/${storageKey}`;

  if (!mediaAssets.some((m) => m.organizationId === orgId && m.storageKey === storageKey)) {
    mediaAssets.push({
      id: `ast_mig_${digest}`,
      organizationId: orgId,
      fileName,
      storageKey,
      publicUrl,
      mimeType,
      byteSize: buf.byteLength,
      source,
      createdAt: new Date().toISOString(),
    });
  }
  return { url: publicUrl, migrated: true, bytes: buf.byteLength };
}

function walkAndMigrate(
  node: unknown,
  orgId: string,
  source: MediaAsset["source"],
  mediaAssets: MediaAsset[],
  stats: { count: number; bytes: number }
): unknown {
  if (typeof node === "string") {
    const res = extractAndSaveDataUrl(node, orgId, source, mediaAssets);
    if (res.migrated) {
      stats.count += 1;
      stats.bytes += res.bytes;
    }
    return res.url;
  }
  if (Array.isArray(node)) {
    return node.map((item) => walkAndMigrate(item, orgId, source, mediaAssets, stats));
  }
  if (node && typeof node === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node)) {
      out[k] = walkAndMigrate(v, orgId, source, mediaAssets, stats);
    }
    return out;
  }
  return node;
}

async function main() {
  const summary = await changeDb((db) => {
    db.mediaAssets ??= [];
    const stats = { count: 0, bytes: 0 };

    for (const shop of db.shops) {
      const orgId = shop.organizationId || `org_${shop.id}`;
      if (shop.websiteConfig) {
        shop.websiteConfig = walkAndMigrate(
          shop.websiteConfig,
          orgId,
          "website_studio",
          db.mediaAssets,
          stats
        ) as typeof shop.websiteConfig;
      }
    }

    for (const product of db.products) {
      if (product.image?.startsWith("data:image/")) {
        const orgId = product.organizationId || `org_${product.shopId}`;
        const res = extractAndSaveDataUrl(product.image, orgId, "product", db.mediaAssets);
        if (res.migrated) {
          product.image = res.url;
          stats.count += 1;
          stats.bytes += res.bytes;
        }
      }
    }

    for (const ev of db.customEvents) {
      if (ev.websiteConfig) {
        const orgId = ev.organizationId || `org_${ev.host.id}`;
        ev.websiteConfig = walkAndMigrate(
          ev.websiteConfig,
          orgId,
          "event",
          db.mediaAssets,
          stats
        ) as typeof ev.websiteConfig;
      }
    }

    for (const org of db.organizations ?? []) {
      org.storageUsedBytes = computeOrgStorageBytes(db, org.id);
    }
    return stats;
  });

  console.log(`MIGRATED_IMAGES:${summary.count} TOTAL_BYTES:${summary.bytes}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
