import { randomUUID } from "node:crypto";
import path from "node:path";
import { changeDb, readDb } from "@/lib/server/db";
import { createPresignedOrgUploadUrl, deleteOrgObject, isS3StorageConfigured, putOrgObject } from "@/lib/server/object-storage";
import { assertSameOrigin, checkRateLimit, clientIpFromRequest } from "@/lib/server/rate-limit";
import { currentUser } from "@/lib/server/session";
import {
  computeOrgStorageBytes,
  computeOrgUsageSummary,
  hasOrgPermission,
  recordActivityHistory,
  userOrgMembership,
} from "@/lib/server/tenancy";
import type { MediaAsset } from "@/lib/types";

export const runtime = "nodejs";

const ALLOWED_MIME = new Map<string, string>([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

function hasValidImageMagicBytes(ext: string, buf: Buffer): boolean {
  if (buf.byteLength < 12) return false;
  if (ext === "png") {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (ext === "jpg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === "gif") {
    const hdr = buf.subarray(0, 6).toString("ascii");
    return hdr === "GIF87a" || hdr === "GIF89a";
  }
  if (ext === "webp") {
    return (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

const MAX_SINGLE_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function GET(
  request: Request,
  context: { params: Promise<{ orgSlug: string }> }
) {
  const { orgSlug } = await context.params;
  const [user, db] = await Promise.all([currentUser(), readDb()]);
  if (!user) {
    return Response.json({ ok: false, message: "Authentication required." }, { status: 401 });
  }
  const org = (db.organizations ?? []).find((o) => o.slug === orgSlug);
  if (!org) {
    return Response.json({ ok: false, message: "Organization not found." }, { status: 404 });
  }
  const mem = userOrgMembership(db, user.id, org.id);
  if (user.role !== "admin" && !mem) {
    return Response.json({ ok: false, message: "Forbidden." }, { status: 403 });
  }

  const url = new URL(request.url);
  if (url.searchParams.get("presign") === "1") {
    if (
      !hasOrgPermission(user, mem, "canEditDesign") &&
      !hasOrgPermission(user, mem, "canManageProducts")
    ) {
      return Response.json(
        { ok: false, message: "Permission denied: media upload requires design or catalog access." },
        { status: 403 }
      );
    }
    const mimeType = url.searchParams.get("mimeType") || "image/png";
    const byteSize = Number(url.searchParams.get("byteSize") || 0);
    const ext = ALLOWED_MIME.get(mimeType.toLowerCase());
    if (!ext) {
      return Response.json({ ok: false, message: "Unsupported image MIME type." }, { status: 400 });
    }
    if (!Number.isFinite(byteSize) || byteSize <= 0) {
      return Response.json({ ok: false, message: "byteSize must be greater than 0." }, { status: 400 });
    }
    if (byteSize > MAX_SINGLE_FILE_BYTES) {
      return Response.json({ ok: false, message: "Image exceeds 5 MB single-file upload limit." }, { status: 413 });
    }
    const currentUsed = computeOrgStorageBytes(db, org.id);
    if (currentUsed + byteSize > org.storageQuotaBytes) {
      return Response.json({ ok: false, code: "STORAGE_QUOTA_EXCEEDED", message: "Storage quota exceeded." }, { status: 413 });
    }
    if (!isS3StorageConfigured()) {
      return Response.json({ ok: true, mode: "direct", uploadPath: `/api/v1/orgs/${org.slug}/media` });
    }
    const presigned = await createPresignedOrgUploadUrl({ orgId: org.id, ext, mimeType, byteSize });
    return Response.json({ ok: true, mode: "presigned_s3", presigned });
  }

  const assets = (db.mediaAssets ?? []).filter((a) => a.organizationId === org.id);
  const usage = computeOrgUsageSummary(db, org);
  return Response.json({ ok: true, assets, usage, storageProvider: isS3StorageConfigured() ? "s3" : "local" });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ orgSlug: string }> }
) {
  if (!assertSameOrigin(request)) {
    return Response.json({ ok: false, message: "Forbidden origin." }, { status: 403 });
  }
  const ip = clientIpFromRequest(request);
  const rl = checkRateLimit(`media:${ip}`, { limit: 40, windowMs: 60_000 });
  if (!rl.allowed) {
    return Response.json({ ok: false, message: "Too many uploads. Wait a moment." }, { status: 429 });
  }

  const user = await currentUser();
  if (!user) {
    return Response.json({ ok: false, message: "Sign in to upload media." }, { status: 401 });
  }
  const { orgSlug } = await context.params;

  let fileName = "asset.png";
  let mimeType = "image/png";
  let buffer: Buffer | null = null;
  let source: MediaAsset["source"] = "website_studio";

  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const file = form.get("file");
    const rawSource = form.get("source");
    if (
      rawSource === "website_studio" ||
      rawSource === "design_studio" ||
      rawSource === "product" ||
      rawSource === "event"
    ) {
      source = rawSource;
    }
    if (!(file instanceof File)) {
      return Response.json({ ok: false, message: "Missing file field." }, { status: 400 });
    }
    fileName = file.name || "upload.png";
    mimeType = file.type || "image/png";
    const ab = await file.arrayBuffer();
    buffer = Buffer.from(ab);
  } else {
    const body = (await request.json()) as {
      fileName?: string;
      mimeType?: string;
      dataUrl?: string;
      source?: MediaAsset["source"];
    };
    fileName = String(body.fileName || "asset.png");
    if (
      body.source === "website_studio" ||
      body.source === "design_studio" ||
      body.source === "product" ||
      body.source === "event"
    ) {
      source = body.source;
    }
    const rawUrl = String(body.dataUrl || "");
    const match = rawUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!match) {
      return Response.json({ ok: false, message: "Invalid image payload." }, { status: 400 });
    }
    mimeType = body.mimeType || match[1];
    buffer = Buffer.from(match[2], "base64");
  }

  const ext = ALLOWED_MIME.get(mimeType.toLowerCase());
  if (!ext) {
    return Response.json(
      { ok: false, message: "Unsupported image format. Use PNG, JPG, WebP, or GIF." },
      { status: 400 }
    );
  }
  if (!buffer || buffer.byteLength === 0) {
    return Response.json({ ok: false, message: "Empty image upload." }, { status: 400 });
  }
  if (!hasValidImageMagicBytes(ext, buffer)) {
    return Response.json(
      { ok: false, message: "File contents do not match the declared image format." },
      { status: 400 }
    );
  }
  if (buffer.byteLength > MAX_SINGLE_FILE_BYTES) {
    return Response.json(
      { ok: false, message: "Image exceeds 5 MB single-file upload limit." },
      { status: 413 }
    );
  }

  const byteSize = buffer.byteLength;
  const cleanBaseName = path.basename(fileName).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || `asset.${ext}`;

  const precheck = await readDb();
  const targetOrg = (precheck.organizations ?? []).find((o) => o.slug === orgSlug);
  if (!targetOrg) {
    return Response.json({ ok: false, message: "Organization not found." }, { status: 404 });
  }
  if (targetOrg.status === "suspended") {
    return Response.json({ ok: false, message: "Organization is suspended." }, { status: 403 });
  }
  const membership = userOrgMembership(precheck, user.id, targetOrg.id);
  if (
    !hasOrgPermission(user, membership, "canEditDesign") &&
    !hasOrgPermission(user, membership, "canManageProducts")
  ) {
    return Response.json(
      { ok: false, message: "Permission denied: media upload requires design or catalog access." },
      { status: 403 }
    );
  }

  const currentUsed = computeOrgStorageBytes(precheck, targetOrg.id);
  if (currentUsed + byteSize > targetOrg.storageQuotaBytes) {
    const quotaMb = Math.round(targetOrg.storageQuotaBytes / (1024 * 1024));
    return Response.json(
      {
        ok: false,
        code: "STORAGE_QUOTA_EXCEEDED",
        message: `Storage quota exceeded (${quotaMb} MB limit). Upgrade your Gate plan or delete unused assets.`,
      },
      { status: 413 }
    );
  }

  const { storageKey, publicUrl } = await putOrgObject({
    orgId: targetOrg.id,
    ext,
    mimeType,
    buffer,
  });

  const result = await changeDb((db) => {
    const org = (db.organizations ?? []).find((o) => o.id === targetOrg.id);
    if (!org) return { ok: false as const, status: 404 as const, message: "Organization not found." };
    const usedInsideLock = computeOrgStorageBytes(db, org.id);
    if (usedInsideLock + byteSize > org.storageQuotaBytes) {
      const quotaMb = Math.round(org.storageQuotaBytes / (1024 * 1024));
      return {
        ok: false as const,
        status: 413 as const,
        code: "STORAGE_QUOTA_EXCEEDED",
        message: `Storage quota exceeded (${quotaMb} MB limit). Upgrade your Gate plan or delete unused assets.`,
      };
    }
    db.mediaAssets ??= [];
    const asset: MediaAsset = {
      id: `ast_${randomUUID().slice(0, 10)}`,
      organizationId: org.id,
      uploadedByUserId: user.id,
      fileName: cleanBaseName,
      storageKey,
      publicUrl,
      mimeType,
      byteSize,
      source,
      createdAt: new Date().toISOString(),
    };
    db.mediaAssets.unshift(asset);
    org.storageUsedBytes = computeOrgStorageBytes(db, org.id);
    recordActivityHistory(db, {
      organizationId: org.id,
      actorUserId: user.id,
      actorName: user.name,
      entityType: "media_asset",
      entityId: asset.id,
      action: "uploadMedia",
      summary: `Uploaded ${cleanBaseName} (${Math.max(1, Math.round(byteSize / 1024))} KB)`,
    });
    return { ok: true as const, asset, usage: computeOrgUsageSummary(db, org) };
  });

  if (!result.ok) {
    await deleteOrgObject(storageKey).catch(() => null);
    return Response.json(result, { status: result.status });
  }
  return Response.json(result, { status: 201 });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ orgSlug: string }> }
) {
  if (!assertSameOrigin(request)) {
    return Response.json({ ok: false, message: "Forbidden origin." }, { status: 403 });
  }
  const user = await currentUser();
  if (!user) {
    return Response.json({ ok: false, message: "Sign in to register uploaded media." }, { status: 401 });
  }
  const { orgSlug } = await context.params;
  const body = (await request.json()) as {
    storageKey?: string;
    publicUrl?: string;
    fileName?: string;
    mimeType?: string;
    byteSize?: number;
    source?: MediaAsset["source"];
  };

  const storageKey = String(body.storageKey || "").trim();
  const publicUrl = String(body.publicUrl || "").trim();
  const mimeType = String(body.mimeType || "image/png").toLowerCase();
  const byteSize = Number(body.byteSize || 0);
  const ext = ALLOWED_MIME.get(mimeType);
  if (!ext || !storageKey.startsWith("uploads/orgs/") || !publicUrl || !Number.isFinite(byteSize) || byteSize <= 0 || byteSize > MAX_SINGLE_FILE_BYTES) {
    return Response.json({ ok: false, message: "Invalid presigned media metadata." }, { status: 400 });
  }

  const cleanBaseName = path.basename(String(body.fileName || `asset.${ext}`)).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || `asset.${ext}`;
  const source: MediaAsset["source"] =
    body.source === "website_studio" ||
    body.source === "design_studio" ||
    body.source === "product" ||
    body.source === "event"
      ? body.source
      : "website_studio";

  const result = await changeDb((db) => {
    const org = (db.organizations ?? []).find((o) => o.slug === orgSlug);
    if (!org) return { ok: false as const, status: 404 as const, message: "Organization not found." };
    const mem = userOrgMembership(db, user.id, org.id);
    if (!hasOrgPermission(user, mem, "canEditDesign") && !hasOrgPermission(user, mem, "canManageProducts")) {
      return { ok: false as const, status: 403 as const, message: "Permission denied." };
    }
    const usedInsideLock = computeOrgStorageBytes(db, org.id);
    if (usedInsideLock + byteSize > org.storageQuotaBytes) {
      return { ok: false as const, status: 413 as const, code: "STORAGE_QUOTA_EXCEEDED", message: "Storage quota exceeded." };
    }
    db.mediaAssets ??= [];
    const asset: MediaAsset = {
      id: `ast_${randomUUID().slice(0, 10)}`,
      organizationId: org.id,
      uploadedByUserId: user.id,
      fileName: cleanBaseName,
      storageKey,
      publicUrl,
      mimeType,
      byteSize,
      source,
      createdAt: new Date().toISOString(),
    };
    db.mediaAssets.unshift(asset);
    org.storageUsedBytes = computeOrgStorageBytes(db, org.id);
    recordActivityHistory(db, {
      organizationId: org.id,
      actorUserId: user.id,
      actorName: user.name,
      entityType: "media_asset",
      entityId: asset.id,
      action: "uploadMedia",
      summary: `Registered presigned ${cleanBaseName} (${Math.max(1, Math.round(byteSize / 1024))} KB)`,
    });
    return { ok: true as const, asset, usage: computeOrgUsageSummary(db, org) };
  });

  if (!result.ok) {
    return Response.json(result, { status: result.status });
  }
  return Response.json(result, { status: 201 });
}
