"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { BannerStudio } from "@/components/banner-studio/banner-studio";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";

function MarketingContent() {
  const searchParams = useSearchParams();
  const scopeParam = searchParams.get("scope");
  const initialScope = scopeParam === "event" ? "event" : scopeParam === "stall" ? "stall" : undefined;
  const eventSlug = searchParams.get("slug") || undefined;

  const isEventScope = initialScope === "event";

  return (
    <DashboardLayout
      title={isEventScope ? "Event Digital Studio" : "Digital Creative Studio"}
      subtitle={
        isEventScope
          ? "Create high-impact promotional collateral for your event: official posters, vendor calling notices, artist schedules, and entrance signage."
          : "Create high-converting social media creatives for your stall: new product drops, weekend flea location pins, flash offers, and UPI standees."
      }
    >
      <BannerStudio initialScope={initialScope} eventSlug={eventSlug} />
    </DashboardLayout>
  );
}

export default function MarketingPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-zinc-500">Loading Creative Studio...</div>}>
      <MarketingContent />
    </Suspense>
  );
}
