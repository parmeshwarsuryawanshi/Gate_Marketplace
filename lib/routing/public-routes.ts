/**
 * Canonical Path-Based URL Helpers & Reserved Root Slug Guard
 * Gate hosts all business websites & event portals on a single shared origin (gate.com)
 * without requiring custom DNS or external domain management.
 */

export const SYSTEM_RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "app",
  "auth",
  "account",
  "accounts",
  "bookings",
  "catalogue",
  "catalog",
  "crm",
  "dashboard",
  "design",
  "docs",
  "entertainment",
  "event",
  "events",
  "explore",
  "favicon.ico",
  "finance",
  "gate",
  "help",
  "host",
  "hosts",
  "how-it-works",
  "icon.svg",
  "inventory",
  "legal",
  "login",
  "logout",
  "manage",
  "marketing",
  "marketplace",
  "media",
  "notifications",
  "orders",
  "org",
  "orgs",
  "passes",
  "payments",
  "places",
  "pos",
  "pricing",
  "privacy",
  "products",
  "public",
  "receipts",
  "register",
  "reports",
  "s",
  "search",
  "sell",
  "settings",
  "shop",
  "shops",
  "signin",
  "signup",
  "site",
  "sites",
  "static",
  "store",
  "stores",
  "studio",
  "support",
  "team",
  "terms",
  "u",
  "uploads",
  "user",
  "users",
  "w",
  "website",
  "websites",
  "workspace",
  "www",
]);

export function normalizeOrgSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function isReservedOrgSlug(slug: string): boolean {
  return SYSTEM_RESERVED_SLUGS.has(normalizeOrgSlug(slug));
}

export function validateOrganizationSlug(raw: string): { ok: true; slug: string } | { ok: false; message: string } {
  const slug = normalizeOrgSlug(raw);
  if (slug.length < 3) {
    return { ok: false, message: "Organization URL slug must be at least 3 characters (letters, numbers, hyphens)." };
  }
  if (SYSTEM_RESERVED_SLUGS.has(slug)) {
    return { ok: false, message: `"${slug}" is a reserved Gate route name. Please choose another business URL.` };
  }
  return { ok: true, slug };
}

/** Canonical shareable Business Website URL under gate.com (e.g. /chocoelite/website) */
export function businessWebsiteUrl(slug: string, subPage?: string): string {
  const clean = normalizeOrgSlug(slug);
  if (!clean) return "/shops";
  if (!subPage || subPage === "home" || subPage === "website") {
    return `/${clean}/website`;
  }
  return `/${clean}/${subPage.replace(/^\/+/, "")}`;
}

/** Dedicated Digital Store URL under gate.com (e.g. /chocoelite/store) */
export function businessStoreUrl(slug: string): string {
  const clean = normalizeOrgSlug(slug);
  return clean ? `/${clean}/store` : "/shops";
}

/** Marketplace Storefront URL alias (/shops/chocoelite) */
export function storefrontShopUrl(slug: string): string {
  const clean = normalizeOrgSlug(slug);
  return clean ? `/shops/${clean}` : "/shops";
}

/** Public Event Website URL (/events/<slug>) */
export function eventWebsiteUrl(slug: string): string {
  return `/events/${encodeURIComponent(slug)}`;
}

/** Canonical Tenant Workspace URL (/workspace/<orgSlug>/...) */
export function workspaceUrl(orgSlug: string, section = ""): string {
  const clean = normalizeOrgSlug(orgSlug);
  const suffix = section ? `/${section.replace(/^\/+/, "")}` : "";
  return `/workspace/${clean}${suffix}`;
}
