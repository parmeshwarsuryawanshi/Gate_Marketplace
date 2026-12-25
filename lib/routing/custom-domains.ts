export interface CustomDomainMapping {
  domain: string;
  targetType: "host" | "event" | "shop";
  targetSlug: string;
  verified?: boolean;
}

const PRIMARY_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "gate.in",
  "www.gate.in",
  "gate.market",
  "www.gate.market",
]);

export function normalizeHostname(rawHost: string | null | undefined): string {
  if (!rawHost) return "";
  return rawHost.split(":")[0].trim().toLowerCase();
}

export function isPrimaryPlatformHost(hostname: string): boolean {
  if (!hostname) return true;
  if (PRIMARY_HOSTS.has(hostname)) return true;
  if (hostname.endsWith(".vercel.app") || hostname.endsWith(".localhost")) {
    // Allow explicit tenant subdomain like "amanora.localhost" if multi-level, block bare "localhost"
    return hostname === "localhost" || hostname.endsWith(".vercel.app");
  }
  return false;
}

export function targetBasePathForMapping(mapping: CustomDomainMapping): string {
  if (mapping.targetType === "host") return `/hosts/${mapping.targetSlug}`;
  if (mapping.targetType === "event") return `/events/${mapping.targetSlug}`;
  return `/shops/${mapping.targetSlug}`;
}

/**
 * Pure Edge-safe resolver mapping a custom tenant hostname + request pathname
 * to the internal Gate rewrite path.
 * Returns null if the request should pass through unchanged.
 */
export function resolveCustomHostnameRoute(
  rawHost: string | null | undefined,
  pathname: string,
  mappings: CustomDomainMapping[] = []
): { rewritePath: string; host: string; mapping?: CustomDomainMapping } | null {
  const host = normalizeHostname(rawHost);
  if (!host || isPrimaryPlatformHost(host)) return null;

  // 1. Exact custom domain match (e.g. booking.myexpo.com or shop.artisan.in)
  const exact = mappings.find((m) => normalizeHostname(m.domain) === host);
  if (exact) {
    const base = targetBasePathForMapping(exact);
    // Avoid infinite double-prefixing if caller already hit /events/... or /shops/...
    if (
      pathname.startsWith("/events/") ||
      pathname.startsWith("/shops/") ||
      pathname.startsWith("/hosts/") ||
      pathname.startsWith("/marketplace")
    ) {
      return null;
    }
    const cleanSuffix = pathname === "/" ? "" : pathname;
    return {
      rewritePath: `${base}${cleanSuffix}`,
      host,
      mapping: exact,
    };
  }

  // 2. Wildcard Gate subdomain convention: <slug>.gate.in or <slug>.localhost
  const wildcardSuffixes = [".gate.in", ".gate.market", ".localhost"];
  for (const suffix of wildcardSuffixes) {
    if (host.endsWith(suffix)) {
      const sub = host.slice(0, -suffix.length);
      if (!sub || sub === "www" || sub === "app") return null;
      if (
        pathname.startsWith("/events/") ||
        pathname.startsWith("/shops/") ||
        pathname.startsWith("/hosts/")
      ) {
        return null;
      }
      const cleanSuffix = pathname === "/" ? "" : pathname;
      // Support shop- prefix -> /shops/<slug>, host- prefix -> /hosts/<id>, otherwise /events/<slug>
      if (sub.startsWith("shop-")) {
        return { rewritePath: `/shops/${sub.slice(5)}${cleanSuffix}`, host };
      }
      if (sub.startsWith("host-")) {
        return { rewritePath: `/hosts/${sub}${cleanSuffix}`, host };
      }
      return { rewritePath: `/events/${sub}${cleanSuffix}`, host };
    }
  }

  return null;
}
