import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

function s3Config() {
  const bucket = process.env.S3_BUCKET?.trim() || "";
  const accessKeyId = process.env.S3_ACCESS_KEY_ID?.trim() || "";
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY?.trim() || "";
  if (!bucket || !accessKeyId || !secretAccessKey) return null;
  return {
    bucket,
    region: process.env.S3_REGION?.trim() || "auto",
    endpoint: process.env.S3_ENDPOINT?.trim() || undefined,
    publicBaseUrl: process.env.S3_PUBLIC_URL?.trim().replace(/\/+$/, "") || "",
    accessKeyId,
    secretAccessKey,
  };
}

let cachedS3: S3Client | null = null;
function getS3Client(): S3Client | null {
  const cfg = s3Config();
  if (!cfg) return null;
  if (cachedS3) return cachedS3;
  cachedS3 = new S3Client({
    region: cfg.region,
    endpoint: cfg.endpoint,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
    forcePathStyle: Boolean(cfg.endpoint),
  });
  return cachedS3;
}

export function isS3StorageConfigured(): boolean {
  return Boolean(s3Config());
}

export async function createPresignedOrgUploadUrl(opts: {
  orgId: string;
  ext: string;
  mimeType: string;
  byteSize?: number;
}): Promise<{ uploadUrl: string; storageKey: string; publicUrl: string } | null> {
  const cfg = s3Config();
  const client = getS3Client();
  if (!cfg || !client) return null;

  const safeOrg = opts.orgId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const storageKey = `uploads/orgs/${safeOrg}/${randomUUID().slice(0, 12)}.${opts.ext}`;
  const cmd = new PutObjectCommand({
    Bucket: cfg.bucket,
    Key: storageKey,
    ContentType: opts.mimeType,
    ...(opts.byteSize && opts.byteSize > 0 ? { ContentLength: opts.byteSize } : {}),
  });
  const uploadUrl = await getSignedUrl(client, cmd, { expiresIn: 300 });
  const publicUrl = cfg.publicBaseUrl
    ? `${cfg.publicBaseUrl}/${storageKey}`
    : `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com/${storageKey}`;
  return { uploadUrl, storageKey, publicUrl };
}

export async function putOrgObject(opts: {
  orgId: string;
  ext: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<{ storageKey: string; publicUrl: string }> {
  const safeOrg = opts.orgId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const fileName = `${randomUUID().slice(0, 12)}.${opts.ext}`;
  const storageKey = `uploads/orgs/${safeOrg}/${fileName}`;

  const cfg = s3Config();
  const client = getS3Client();
  if (cfg && client) {
    await client.send(
      new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: storageKey,
        Body: opts.buffer,
        ContentType: opts.mimeType,
      })
    );
    const publicUrl = cfg.publicBaseUrl
      ? `${cfg.publicBaseUrl}/${storageKey}`
      : `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com/${storageKey}`;
    return { storageKey, publicUrl };
  }

  const absDir = path.join(process.cwd(), "public", "uploads", "orgs", safeOrg);
  fs.mkdirSync(absDir, { recursive: true });
  fs.writeFileSync(path.join(absDir, fileName), opts.buffer);
  return { storageKey, publicUrl: `/${storageKey}` };
}

export async function deleteOrgObject(storageKey: string): Promise<void> {
  if (!storageKey) return;
  const cfg = s3Config();
  const client = getS3Client();
  if (cfg && client) {
    await client
      .send(
        new DeleteObjectCommand({
          Bucket: cfg.bucket,
          Key: storageKey,
        })
      )
      .catch(() => null);
  }
  const normalized = storageKey.replace(/^\/+/, "");
  const absPath = path.join(process.cwd(), "public", normalized);
  if (absPath.startsWith(path.join(process.cwd(), "public", "uploads")) && fs.existsSync(absPath)) {
    fs.unlinkSync(absPath);
  }
}
