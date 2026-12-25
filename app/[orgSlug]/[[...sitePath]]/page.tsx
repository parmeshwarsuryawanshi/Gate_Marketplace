import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ShopWebsiteClient } from "@/components/storefront/shop-website-client";
import { DedicatedStoreClient } from "@/components/storefront/dedicated-store-client";
import { isReservedOrgSlug } from "@/lib/routing/public-routes";
import { readDb } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export default async function OrgWebsiteRoutePage({
  params,
}: {
  params: Promise<{ orgSlug: string; sitePath?: string[] }>;
}) {
  const { orgSlug, sitePath = [] } = await params;
  const cleanSlug = decodeURIComponent(orgSlug).trim().toLowerCase();

  if (!cleanSlug || isReservedOrgSlug(cleanSlug)) {
    notFound();
  }

  const db = await readDb();
  const org = (db.organizations ?? []).find((o) => o.slug.toLowerCase() === cleanSlug);
  const directShop = db.shops.find((s) => s.slug.toLowerCase() === cleanSlug);

  if (!org && !directShop) {
    notFound();
  }

  if (org?.status === "suspended") {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#FCF7EF] px-4 py-16 text-center">
        <div className="max-w-md rounded-2xl border border-[#ECE5D8] bg-white p-8 shadow-sm">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#E23744]">Workspace Paused</p>
          <h1 className="mt-2 text-2xl font-extrabold text-[#1C1C1C]">{org.name}</h1>
          <p className="mt-2 text-sm text-[#52525B]">
            This website is currently suspended by platform administration.
          </p>
          <Link
            href="/shops"
            className="mt-5 inline-flex items-center rounded-xl bg-[#E23744] px-5 py-2.5 text-xs font-bold text-white"
          >
            Browse Active Businesses
          </Link>
        </div>
      </div>
    );
  }

  // Event Organizer route: redirect cleanly to their host hub or events directory
  if (org && org.orgType === "organizer" && !org.linkedShopId) {
    if (org.linkedHostId) {
      redirect(`/hosts/${org.linkedHostId}`);
    }
    redirect("/events");
  }

  const targetShop =
    (org?.linkedShopId ? db.shops.find((s) => s.id === org.linkedShopId) : undefined) ??
    directShop;

  if (!targetShop) {
    notFound();
  }

  if (sitePath[0] === "store") {
    return <DedicatedStoreClient slugOverride={targetShop.slug} />;
  }

  const pageOverride =
    sitePath[0] === "website" ? sitePath[1] || "home" : sitePath[0] || "home";

  return <ShopWebsiteClient slugOverride={targetShop.slug} pageOverride={pageOverride} />;
}
