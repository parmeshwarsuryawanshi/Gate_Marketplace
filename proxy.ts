import { NextResponse, type NextRequest } from "next/server";
import { resolveCustomHostnameRoute, normalizeHostname, isPrimaryPlatformHost } from "@/lib/routing/custom-domains";

/**
 * Next.js 16 Proxy (`proxy.ts`) for Multi-Tenant Custom Domain & Subdomain Routing.
 * Routes white-label organizer domains (e.g. `booking.myexpo.com`, `<slug>.gate.in`)
 * seamlessly onto internal Gate Host Hubs (`/hosts/[id]`), Event Sites (`/events/[slug]`),
 * and Stall Storefronts (`/shops/[slug]`).
 */
export async function proxy(request: NextRequest) {
  if (process.env.ENABLE_CUSTOM_DOMAIN_PROXY !== "true") {
    return NextResponse.next();
  }

  const hostHeader = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const hostname = normalizeHostname(hostHeader);
  const { pathname, search } = request.nextUrl;

  if (!hostname || isPrimaryPlatformHost(hostname)) {
    return NextResponse.next();
  }

  // 1. Dynamic DB lookup via /api/domains (handles custom CNAME domains & registered shop subdomains)
  try {
    const lookupUrl = new URL(
      `/api/domains?host=${encodeURIComponent(hostname)}&path=${encodeURIComponent(pathname)}`,
      request.url
    );
    const res = await fetch(lookupUrl, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { matched?: boolean; rewritePath?: string | null };
      if (data.matched && data.rewritePath) {
        const rewriteUrl = new URL(`${data.rewritePath}${search}`, request.url);
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set("x-gate-tenant-host", hostname);
        return NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } });
      }
    }
  } catch {
    // Fallback cleanly to static subdomain routing if domain lookup fails
  }

  // 2. Fast static / subdomain check (handles <event-slug>.gate.in, <slug>.localhost)
  const fastMatch = resolveCustomHostnameRoute(hostname, pathname);
  if (fastMatch) {
    const rewriteUrl = new URL(`${fastMatch.rewritePath}${search}`, request.url);
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-gate-tenant-host", hostname);
    return NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|media/|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)",
  ],
};
