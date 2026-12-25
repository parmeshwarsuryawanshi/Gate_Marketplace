"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { StudioCustomizer } from "@/components/builder/studio-customizer";
import { useMarket } from "@/components/market-provider";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";
import { getPresetForIndustry } from "@/lib/builder/presets";
import type { CommerceIndustry, WebsiteConfig } from "@/lib/builder/types";
import { btnAccent } from "@/components/ui";
import { postJson } from "@/components/market-store";
import { whenLabel, longDate } from "@/lib/format";
import { hydrateStudioWorkingConfig, prepareServerPayloadForSave } from "@/lib/builder/versioning";
import { buildSyncedEventWebsiteConfig } from "@/lib/event-planner/website-sync";

export default function StudioPage() {
  return (
    <DashboardLayout
      title="Website Studio"
      subtitle="Manage and customize your live commercial storefront or dedicated event website with section builder, mobile preview, and 2D layout plan."
    >
      <Suspense fallback={<div className="p-12 text-center text-xs text-zinc-500">Loading Studio…</div>}>
        <StudioContent />
      </Suspense>
    </DashboardLayout>
  );
}

function StudioContent() {
  const { state, events, saveWebsiteConfig, saveShop, booted } = useMarket();
  const [hydrated, setHydrated] = React.useState(false);
  const [studioResetTick, setStudioResetTick] = React.useState(0);
  const [syncedOverrideConfig, setSyncedOverrideConfig] = React.useState<WebsiteConfig | null>(null);
  React.useEffect(() => {
    setHydrated(true);
  }, []);
  const searchParams = useSearchParams();
  const typeParam = searchParams.get("type"); // "host" or "seller"
  const slugParam = searchParams.get("slug"); // Event slug for event website

  async function handleFastLogin(email: string) {
    await postJson("/api/auth", { kind: "login", email, password: "gate123" });
  }

  const userRole = state.account?.role ?? state.role;
  const isHost = typeParam === "host" || userRole === "host";
  const isSeller = typeParam === "seller" || userRole === "seller" || Boolean(state.shop);

  const allEvents = [...events, ...state.customEvents];
  const hostEvents = allEvents.filter((e) => e.host.id === (state.account?.hostId || "host_amanora"));
  const selectedEvent = slugParam ? allEvents.find((e) => e.slug === slugParam) : null;

  // Prevent SSR/Client hydration mismatch while store boots
  if (!hydrated || !booted) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-4xl items-center justify-center p-12 text-center text-xs font-semibold text-zinc-500">
        Loading Website Studio…
      </div>
    );
  }

  // 1. GATEWAY: If not logged in -> enforce Staller or Hoster account requirement
  if (!state.account) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 py-12">
        <div className="rounded-3xl border border-zinc-200/90 bg-white p-8 sm:p-10 shadow-sm text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-[#E23744] border border-red-100 shadow-xs">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>

          <h2 className="mt-5 text-2xl sm:text-3xl font-extrabold text-zinc-900 tracking-tight">
            Staller or Hoster Account Required
          </h2>
          <p className="mt-3 text-sm text-zinc-600 max-w-md mx-auto leading-relaxed">
            Website Studio is an exclusive enterprise tool for verified commercial entities. You must have an active <strong>Staller Account</strong> (to manage your Stall Storefront) or a <strong>Hoster Account</strong> (to manage your Event Websites).
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
            {/* Staller Option Card */}
            <div className="rounded-2xl border border-zinc-200 p-5 bg-zinc-50/50 hover:border-[#E23744] transition flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 rounded-xl bg-red-100 text-[#E23744] flex items-center justify-center font-bold text-sm mb-3">
                  ST
                </div>
                <h3 className="font-bold text-base text-zinc-900">Stall Business Owner</h3>
                <p className="mt-1.5 text-xs text-zinc-500 leading-relaxed">
                  Sell handcrafted goods, publish your digital boutique website with live stock, and take orders online.
                </p>
              </div>
              <div className="mt-5 flex flex-col gap-2">
                <Link
                  href="/login?role=seller"
                  className="w-full text-center py-2 px-3 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition shadow-xs"
                >
                  Log in as Staller
                </Link>
                <Link
                  href="/signup?role=seller"
                  className="w-full text-center py-2 px-3 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold transition"
                >
                  Register Stall Business
                </Link>
              </div>
            </div>

            {/* Hoster Option Card */}
            <div className="rounded-2xl border border-zinc-200 p-5 bg-zinc-50/50 hover:border-amber-500 transition flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm mb-3">
                  HO
                </div>
                <h3 className="font-bold text-base text-zinc-900">Event Host Organizer</h3>
                <p className="mt-1.5 text-xs text-zinc-500 leading-relaxed">
                  Host flea markets, publish dedicated event websites with 2D floor maps, and issue visitor QR passes.
                </p>
              </div>
              <div className="mt-5 flex flex-col gap-2">
                <Link
                  href="/login?role=host"
                  className="w-full text-center py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shadow-xs"
                >
                  Log in as Hoster
                </Link>
                <Link
                  href="/signup?role=host"
                  className="w-full text-center py-2 px-3 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold transition"
                >
                  Register Hoster Org
                </Link>
              </div>
            </div>
          </div>

          {/* Quick Demo Access */}
          <div className="mt-8 pt-6 border-t border-zinc-100">
            <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">Fast Demo Access</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleFastLogin("kaju@gate.test")}
                className="px-3.5 py-2 rounded-xl border border-red-200 bg-red-50/60 hover:bg-red-100 text-xs font-bold text-[#E23744] transition"
              >
                1-Click Staller Login (Kaju Katli Co)
              </button>
              <button
                type="button"
                onClick={() => handleFastLogin("amanora@gate.test")}
                className="px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50/60 hover:bg-amber-100 text-xs font-bold text-amber-800 transition"
              >
                1-Click Hoster Login (Amanora Events)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. GATEWAY: If logged in as customer -> prompt to register stall or host profile
  if (booted && userRole === "customer") {
    return (
      <div className="mx-auto w-full max-w-lg px-5 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 border border-amber-200">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 className="mt-4 text-2xl font-bold text-zinc-900">Shopper Account Detected</h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
          You are currently signed in with a marketplace shopper account ({state.account?.name || "Customer"}). To build and publish websites on Gate, you must have an active Staller Account or a Hoster Account.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/sell" className={btnAccent}>
            Open a Stall Business
          </Link>
          <Link
            href="/host/profile"
            className="px-4 py-2.5 rounded-xl border border-zinc-200 bg-white text-zinc-800 text-sm font-semibold hover:bg-zinc-50 transition"
          >
            Create Host Organization
          </Link>
        </div>
      </div>
    );
  }

  // 3. HOST EVENT PICKER: If host and NO slug specified -> show list of events to design
  if (isHost && !selectedEvent) {
    const eventsToDisplay = hostEvents.length > 0 ? hostEvents : allEvents.slice(0, 4);
    return (
      <div className="max-w-4xl mx-auto py-8 px-4 space-y-6">
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-[#E23744] text-[10px] font-black uppercase">
              Host Module · Event Websites
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            Select an Event to Customize Its Dedicated Website
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-xl leading-relaxed">
            In Gate, every exhibition has its own unique, independent website with an embedded 2D CAD layout, instant QR gate passes, and confirmed exhibitor directory.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {eventsToDisplay.map((ev) => (
            <div
              key={ev.id}
              className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-[#E23744] transition shadow-2xs space-y-4 flex flex-col justify-between"
            >
              <div>
                <span className="text-[10px] font-mono font-bold text-slate-400 block uppercase">
                  {longDate(ev.date)} · {ev.venue.area}
                </span>
                <h3 className="font-black text-lg text-slate-900 mt-1">{ev.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{ev.venue.name} · {whenLabel(ev.date, ev.start, ev.end)}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <Link
                  href={`/events/${ev.slug}`}
                  target="_blank"
                  className="text-xs text-slate-500 hover:text-slate-900 font-bold"
                >
                  View Live ↗
                </Link>
                <Link
                  href={`/studio?type=host&slug=${ev.slug}`}
                  className="px-4 py-2 rounded-xl bg-[#E23744] text-white text-xs font-bold hover:bg-[#CB202D] transition shadow-xs"
                >
                  Open Website Studio →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Helper: Map stall category to commerce industry
  function getIndustryFromCategory(cat?: string): CommerceIndustry {
    if (cat === "Jewellery") return "jewellery";
    if (cat === "Clothing" || cat === "Accessories") return "fashion";
    if (cat === "Chocolates" || cat === "Home food" || cat === "Plants") return "retail";
    return "general_commerce";
  }

  // BUILD CONFIGURATION: Check existing or generate dynamically
  let initialPreset: WebsiteConfig;

  if (isHost && selectedEvent) {
    // A. Dedicated Event Microsite Preset
    if (selectedEvent.websiteConfig) {
      initialPreset = hydrateStudioWorkingConfig(
        selectedEvent.websiteConfig,
        state.account?.name || selectedEvent.title
      );
    } else {
      initialPreset = buildSyncedEventWebsiteConfig({
        event: selectedEvent,
        passes: selectedEvent.passes,
      });
    }
  } else {
    // B. Dedicated Stall Storefront Preset
    const existingStallConfig = state.shop?.websiteConfig;
    if (existingStallConfig) {
      initialPreset = hydrateStudioWorkingConfig(
        existingStallConfig,
        state.account?.name || state.shop?.name || "Merchant"
      );
    } else {
      const stallProducts = state.products.filter((p) => p.shopId === state.shop?.id);
      const productsToUse = stallProducts.length > 0 ? stallProducts : state.products.slice(0, 6);

      const basePreset = getPresetForIndustry(
        getIndustryFromCategory(state.shop?.category),
        state.shop?.name || "My Digital Stall"
      );

      const stallItems = productsToUse.map((p) => ({
        name: p.name,
        title: p.name,
        price: `₹${p.price.toLocaleString("en-IN")}`,
        detail: p.detail || "Artisan handcrafted product",
        image: p.image || "/media/jewellery.jpg",
      }));

      const stallShelves =
        state.shop?.shelves && state.shop.shelves.length > 0
          ? state.shop.shelves.map((s) => ({ title: s.name, count: "Available", image: "/media/jewellery.jpg" }))
          : [
              {
                title: state.shop?.category || "Artisanal",
                count: `${stallItems.length} items`,
                image: "/media/jewellery.jpg",
              },
            ];

      const customizedPages = basePreset.pages.map((page) => {
        const updatedSections = page.sections.map((sec) => {
          if (sec.typeKey === "announcement_bar") {
            return {
              ...sec,
              content: {
                ...sec.content,
                heading: `Welcome to the official online storefront of ${state.shop?.name || "our stall"}!`,
              },
            };
          }
          if (sec.typeKey === "hero_banner") {
            return {
              ...sec,
              content: {
                ...sec.content,
                heading: state.shop?.name || sec.content.heading,
                subheading:
                  state.shop?.about ||
                  `Explore genuine ${state.shop?.category || "artisanal"} products delivered directly to your doorstep in Pune.`,
              },
            };
          }
          if (sec.typeKey === "product_grid" || sec.typeKey === "best_sellers") {
            return {
              ...sec,
              content: {
                ...sec.content,
                heading: `${state.shop?.name || "Stall"} Featured Menu`,
                items: stallItems,
              },
            };
          }
          if (sec.typeKey === "shop_by_category" || sec.typeKey === "featured_collections") {
            return {
              ...sec,
              content: {
                ...sec.content,
                items: stallShelves,
              },
            };
          }
          return sec;
        });
        return { ...page, sections: updatedSections };
      });

      initialPreset = {
        ...basePreset,
        businessName: state.shop?.name || "My Digital Stall",
        ownerType: "seller",
        ownerId: state.shop?.id || "stall-1",
        socialLinks: {
          ...basePreset.socialLinks,
          whatsapp: state.shop?.phone
            ? `https://wa.me/91${state.shop.phone.replace(/[^0-9]/g, "").slice(-10)}`
            : undefined,
        },
        pages: customizedPages,
      };
    }
  }

  initialPreset = hydrateStudioWorkingConfig(
    initialPreset,
    state.account?.name || state.shop?.name || "Merchant"
  );

  const publicUrl = isHost && selectedEvent
    ? `/events/${selectedEvent.slug}`
    : `/shops/${state.shop?.slug || "kaju-katli-co"}`;

  async function handleSave(config: WebsiteConfig) {
    const serverConfig = prepareServerPayloadForSave(
      config,
      state.account?.name || state.shop?.name || "Merchant"
    );

    if (isHost && selectedEvent) {
      const res = await saveWebsiteConfig(serverConfig, undefined, selectedEvent.slug);
      return res;
    }

    if (!isHost && state.shop) {
      await saveShop({
        name: serverConfig.businessName,
        category: state.shop.category,
        area: state.shop.area,
        city: "Pune",
        phone: state.shop.phone,
        about: state.shop.about,
        websiteConfig: serverConfig,
      });
      const res = await saveWebsiteConfig(serverConfig, state.shop.id);
      return res;
    }

    const targetId = isHost ? (state.account?.hostId || "host_amanora") : state.shop?.id;
    const res = await saveWebsiteConfig(serverConfig, targetId);
    return res;
  }

  const storeSubtitle =
    !isHost && state.shop
      ? `${state.shop.area}, Pune · ${state.shop.category}`
      : isHost && selectedEvent
        ? `${selectedEvent.venue.area}, Pune · Live Event`
        : "";

  const storePhone = !isHost ? state.shop?.phone : undefined;

  const activeStudioConfig = syncedOverrideConfig || initialPreset;

  const handlePullLatestEventPlan = () => {
    if (!selectedEvent) return;
    const synced = buildSyncedEventWebsiteConfig({
      event: selectedEvent,
      passes: selectedEvent.passes,
      existingConfig: activeStudioConfig,
    });
    setSyncedOverrideConfig(synced);
    setStudioResetTick((t) => t + 1);
  };

  return (
    <div className="w-full space-y-3">
      {isHost && selectedEvent && (
        <div className="mx-auto max-w-[1600px] px-3 pt-2">
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-indigo-950">
              <span className="font-bold">2D Event Layout &amp; Passes Connected:</span>
              <span className="text-slate-700">
                {selectedEvent.floorLayout?.blueprintName || selectedEvent.venue.name} ({selectedEvent.floorLayout?.cadStalls?.length || selectedEvent.stallTypes.reduce((a, s) => a + s.quantity, 0)} stalls, {selectedEvent.floorLayout?.stages?.length || 0} stages, {selectedEvent.floorLayout?.gates?.length || 0} gates, {selectedEvent.passes?.length || 0} pass tiers)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePullLatestEventPlan}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] hover:from-[#CB202D] hover:via-[#C2410C] hover:to-[#B45309] text-white font-bold text-xs transition shadow-sm shadow-orange-500/20"
              >
                ↻ Sync Latest 2D Plan &amp; Passes Into Website
              </button>
              <Link
                href={`/host/new`}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 hover:from-[#FFE4E6] hover:via-[#FFEDD5] hover:to-[#FDE68A]/80 border border-[#FDBA74]/60 text-[#9A3412] font-bold text-xs transition"
              >
                Open 2D Planner ↗
              </Link>
            </div>
          </div>
        </div>
      )}
      <StudioCustomizer
        key={`${isHost && selectedEvent ? selectedEvent.slug : (state.shop?.id || "stall")}-${studioResetTick}`}
        initialConfig={activeStudioConfig}
        onSave={handleSave}
        publicUrl={publicUrl}
        storeSubtitle={storeSubtitle}
        storePhone={storePhone}
      />
    </div>
  );
}
