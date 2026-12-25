/**
 * Sliding-window rate limiter (in-memory single-node store with Redis-ready interface).
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  opts: { limit: number; windowMs: number }
): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + opts.windowMs });
    if (buckets.size > 5000) {
      for (const [k, v] of buckets.entries()) {
        if (v.resetAt <= now) buckets.delete(k);
      }
    }
    return {
      allowed: true,
      remaining: Math.max(0, opts.limit - 1),
      resetAfterSeconds: Math.ceil(opts.windowMs / 1000),
    };
  }

  existing.count += 1;
  const allowed = existing.count <= opts.limit;
  return {
    allowed,
    remaining: Math.max(0, opts.limit - existing.count),
    resetAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function clientIpFromRequest(request: Request): string {
  const trustProxy =
    process.env.TRUST_PROXY_HEADERS === "true" ||
    process.env.VERCEL === "1" ||
    Boolean(process.env.RAILWAY_ENVIRONMENT);
  if (trustProxy) {
    const cfIp = request.headers.get("cf-connecting-ip")?.trim();
    if (cfIp) return cfIp;
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
    const realIp = request.headers.get("x-real-ip")?.trim();
    if (realIp) return realIp;
  }
  return "local";
}

/**
 * Optional distributed rate limiter backed by Upstash Redis REST API when
 * UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN are configured; falls back to local Map.
 */
export async function checkRateLimitDistributed(
  key: string,
  opts: { limit: number; windowMs: number }
): Promise<RateLimitResult> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!redisUrl || !redisToken) {
    return checkRateLimit(key, opts);
  }
  try {
    const windowSec = Math.max(1, Math.ceil(opts.windowMs / 1000));
    const bucketKey = `gate:rl:${key}`;
    const res = await fetch(`${redisUrl.replace(/\/+$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", bucketKey],
        ["EXPIRE", bucketKey, windowSec, "NX"],
      ]),
    });
    if (!res.ok) return checkRateLimit(key, opts);
    const json = (await res.json()) as Array<{ result?: number }>;
    const count = Number(json?.[0]?.result ?? 1);
    return {
      allowed: count <= opts.limit,
      remaining: Math.max(0, opts.limit - count),
      resetAfterSeconds: windowSec,
    };
  } catch {
    return checkRateLimit(key, opts);
  }
}

export function assertSameOrigin(request: Request): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method.toUpperCase())) {
    return true;
  }
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite === "cross-site") {
    return false;
  }
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return true;
  const requestHost = host.trim().toLowerCase();

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === requestHost;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === requestHost;
    } catch {
      return false;
    }
  }

  return true;
}
