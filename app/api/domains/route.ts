import { readDb, changeDb } from "@/lib/server/db";
import { assertSameOrigin, checkRateLimit, clientIpFromRequest } from "@/lib/server/rate-limit";
import { currentUser } from "@/lib/server/session";
import { withCustomEvents } from "@/lib/catalog";
import { userCanManagePlan } from "@/lib/server/event-planner-act";
import {
  normalizeHostname,
  resolveCustomHostnameRoute,
  targetBasePathForMapping,
  type CustomDomainMapping,
} from "@/lib/routing/custom-domains";

export const runtime = "nodejs";

function collectAllDomainMappings(db: Awaited<ReturnType<typeof readDb>>): CustomDomainMapping[] {
  const mappings: CustomDomainMapping[] = [];

  for (const d of db.customDomains || []) {
    mappings.push(d);
  }

  for (const s of db.shops || []) {
    if ((s.addressMode === "connect" || s.addressMode === "request") && s.customDomain) {
      mappings.push({
        domain: s.customDomain,
        targetType: "shop",
        targetSlug: s.slug,
        verified: s.addressMode === "connect",
      });
    } else if (s.addressMode === "subdomain") {
      mappings.push({
        domain: `${s.slug}.gate.in`,
        targetType: "shop",
        targetSlug: s.slug,
        verified: true,
      });
    }
  }

  return mappings;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawHost = searchParams.get("host");
  const pathname = searchParams.get("path") || "/";
  const db = await readDb();
  const mappings = collectAllDomainMappings(db);

  if (rawHost) {
    const resolved = resolveCustomHostnameRoute(rawHost, pathname, mappings);
    return Response.json({
      ok: true,
      matched: Boolean(resolved),
      host: normalizeHostname(rawHost),
      rewritePath: resolved?.rewritePath || null,
      targetType: resolved?.mapping?.targetType || null,
      targetSlug: resolved?.mapping?.targetSlug || null,
    });
  }

  const user = await currentUser();
  if (!user || user.role !== "admin") {
    return Response.json({ ok: false, message: "Admin access required." }, { status: user ? 403 : 401 });
  }

  return Response.json({
    ok: true,
    domains: mappings,
  });
}

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) {
    return Response.json({ ok: false, message: "Forbidden origin." }, { status: 403 });
  }
  const ip = clientIpFromRequest(request);
  const rl = checkRateLimit(`domains:${ip}`, { limit: 20, windowMs: 60_000 });
  if (!rl.allowed) {
    return Response.json({ ok: false, message: "Too many domain requests. Retry shortly." }, { status: 429 });
  }
  if (process.env.ENABLE_CUSTOM_DOMAIN_PROXY !== "true") {
    return Response.json(
      {
        ok: false,
        deprecated: true,
        message:
          "External custom domains are disabled. Gate provides shareable path routes (gate.com/<orgSlug>/website) directly under your organization workspace.",
      },
      { status: 410 }
    );
  }
  const user = await currentUser();
  if (!user) {
    return Response.json({ ok: false, message: "Log in required to bind custom domains." }, { status: 401 });
  }

  const body = (await request.json()) as {
    domain?: string;
    targetType?: "host" | "event" | "shop";
    targetSlug?: string;
  };

  const normalized = normalizeHostname(body.domain);
  if (!normalized || !normalized.includes(".")) {
    return Response.json({ ok: false, message: "Enter a valid domain (e.g. booking.myexpo.com)." }, { status: 400 });
  }
  const targetType = body.targetType === "host" || body.targetType === "shop" ? body.targetType : "event";
  const targetSlug = (body.targetSlug || "").trim();
  if (!targetSlug) {
    return Response.json({ ok: false, message: "targetSlug is required." }, { status: 400 });
  }

  const res = await changeDb((db) => {
    // Enforce target resource ownership before mutating domain bindings
    if (user.role !== "admin") {
      if (targetType === "shop") {
        const ownsTargetShop = (db.shops || []).some(
          (s) => s.slug === targetSlug && s.ownerId === user.id
        );
        if (user.role !== "seller" || !ownsTargetShop) {
          return {
            ok: false,
            forbidden: true,
            message: "You can only bind a custom domain to a shop you own.",
          };
        }
      } else if (targetType === "event") {
        const matchingEvent = withCustomEvents(db.customEvents || []).find(
          (ev) => ev.slug === targetSlug
        );
        const matchingPlan = (db.eventPlans || []).find(
          (p) => !p.deletedAt && p.linkedEventSlug === targetSlug
        );
        const ownsEvent =
          user.role === "host" &&
          ((matchingEvent && matchingEvent.host.id === user.hostId) ||
            (matchingPlan && userCanManagePlan(user, matchingPlan)));
        if (!ownsEvent) {
          return {
            ok: false,
            forbidden: true,
            message: "You can only bind a custom domain to an event you host.",
          };
        }
      } else if (targetType === "host") {
        const hostSlugNormalized = user.hostId?.replace(/_/g, "-");
        const ownsHostPage =
          user.role === "host" &&
          (user.hostId === targetSlug || hostSlugNormalized === targetSlug || user.id === targetSlug);
        if (!ownsHostPage) {
          return {
            ok: false,
            forbidden: true,
            message: "You can only bind a custom domain to your own host page.",
          };
        }
      }
    }

    db.customDomains = db.customDomains || [];
    const existing = db.customDomains.find((d) => normalizeHostname(d.domain) === normalized);
    const entry = {
      domain: normalized,
      targetType,
      targetSlug,
      verified: true,
      createdAt: new Date().toISOString(),
    } as const;
    if (existing) {
      existing.targetType = targetType;
      existing.targetSlug = targetSlug;
      existing.verified = true;
    } else {
      db.customDomains.push(entry);
    }
    return {
      ok: true,
      forbidden: false,
      message: `Bound ${normalized} -> ${targetBasePathForMapping(entry)}`,
      data: entry,
    };
  });

  if (!res.ok) {
    return Response.json(
      { ok: false, message: res.message },
      { status: res.forbidden ? 403 : 400 }
    );
  }
  return Response.json(res);
}
