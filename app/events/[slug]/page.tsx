"use client";

import { BookPanel } from "@/components/book-panel";
import { SectionRenderer } from "@/components/builder/section-registry";
import { ArtistApplicationModal } from "@/components/events/artist-application-modal";
import { getEventHeroImage } from "@/components/events/bms-hero-carousel";
import { CalendarReminder } from "@/components/events/calendar-reminder";
import { CommunityReviewsWall } from "@/components/events/community-reviews-wall";
import { EventTicketTiers } from "@/components/events/event-ticket-tiers";
import {
  BriefcaseIcon,
  BuildingOfficeIcon,
  CalendarIcon,
  CarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  ExternalLinkIcon,
  HeartIcon,
  InfoIcon,
  LockClosedIcon,
  MapPinIcon,
  MicrophoneIcon,
  MusicNoteIcon,
  Share2Icon,
  ShieldCheckIcon,
  SparklesIcon,
  StarIcon,
  StoreIcon,
  TicketIcon,
  UsersIcon,
} from "@/components/events/icons";
import { SponsorInquiryModal } from "@/components/events/sponsor-inquiry-modal";
import { useMarket } from "@/components/market-provider";
import { allShops, productsFor } from "@/lib/shops";
import { productImage } from "@/lib/media";
import { DocumentsComplianceVault } from "@/components/documents/documents-compliance-vault";
import { inr, longDate, whenLabel } from "@/lib/format";
import { rosterRows, seatsLeft } from "@/lib/inventory";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import React, { Suspense, useEffect, useMemo, useState } from "react";
import { resolveWebsiteForEnvironment } from "@/lib/builder/versioning";
import type { WebsiteEnvironment } from "@/lib/builder/types";

function EventEnvReader({ onEnvChange }: { onEnvChange: (env: WebsiteEnvironment) => void }) {
  const sp = useSearchParams();
  const envParam = sp.get("env");
  useEffect(() => {
    const nextEnv: WebsiteEnvironment =
      envParam === "dev" || envParam === "uat" ? envParam : "prod";
    onEnvChange(nextEnv);
  }, [envParam, onEnvChange]);
  return null;
}

export default function EventPage() {
  const params = useParams<{ slug: string }>();
  const { events, state } = useMarket();
  const allEvents = [...events, ...state.customEvents];
  const event = allEvents.find((item) => item.slug === params.slug);

  const [copiedLink, setCopiedLink] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [showArtistModal, setShowArtistModal] = useState(false);
  const [showSponsorModal, setShowSponsorModal] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeBookingTab, setActiveBookingTab] = useState<"passes" | "stalls">("passes");
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [showCustomEventWebsite, setShowCustomEventWebsite] = useState(true);
  const [customEventPageId, setCustomEventPageId] = useState<string>("");
  const [activeEnv, setActiveEnv] = useState<WebsiteEnvironment>("prod");

  const canPreviewStaging = Boolean(
    state.role === "admin" ||
      (event &&
        (state.account?.hostId === event.host.id ||
          (event.organizationId &&
            state.myOrganizations?.some((o) => o.id === event.organizationId))))
  );
  const effectiveEnv: WebsiteEnvironment = canPreviewStaging ? activeEnv : "prod";

  const resolvedEventWebsite = useMemo(
    () => resolveWebsiteForEnvironment(event?.websiteConfig, effectiveEnv),
    [event?.websiteConfig, effectiveEnv]
  );
  const effectiveEventWebsite = resolvedEventWebsite.config;

  useEffect(() => {
    const handleScroll = () => {
      setShowStickyBar(window.scrollY > 400);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!event) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-zinc-50 px-4 py-16 text-center text-zinc-900">
        <div className="max-w-md space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-zinc-100 border border-zinc-200 flex items-center justify-center mx-auto text-zinc-500">
            <CalendarIcon className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-zinc-900">Event Not Found</h1>
          <p className="text-sm text-zinc-600">
            This event may have concluded, changed dates, or is no longer listed.
          </p>
          <Link
            href="/events"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs transition"
          >
            <span>Browse All Live Markets</span>
            <span>→</span>
          </Link>
        </div>
      </div>
    );
  }

  const siblings = allEvents.filter((item) => item.series && item.series === event.series && item.id !== event.id);
  const open = event.stallTypes.reduce((sum, stall) => sum + seatsLeft(event, stall, state), 0);
  const from = Math.min(...event.stallTypes.map((stall) => stall.price));
  const isHost = state.role === "host" || state.role === "admin";
  const rows = rosterRows(event, state);
  const confirmedVendors = rows.filter((r) => r.status === "confirmed");
  const allStoreShops = allShops(state);
  const exhibitorShops = allStoreShops.filter((s) => {
    const sellerMatch = confirmedVendors.some((v) => v.businessName.toLowerCase() === s.name.toLowerCase());
    const areaMatch = s.area.toLowerCase().includes(event.venue.area.toLowerCase());
    return sellerMatch || areaMatch;
  });
  const activeShopPool = exhibitorShops.length > 0 ? exhibitorShops : allStoreShops.slice(0, 6);
  const eventExhibitorProducts = activeShopPool
    .flatMap((shop) => productsFor(state, shop.id).map((p) => ({ ...p, shop })))
    .slice(0, 6);
  const heroImage = getEventHeroImage(event);

  const publicUrl = typeof window !== "undefined" ? window.location.href : `https://gate.market/events/${event.slug}`;

  const copyEventLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const whatsappShareUrl = (() => {
    const text = `You're invited to ${event.title}!

Venue: ${event.venue.name}, ${event.venue.area}
Date & Time: ${whenLabel(event.date, event.start, event.end)}
Entry: Free Visitor Pass with Instant QR

Get your pass or book a stall here:
${publicUrl}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  })();

  const googleCalendarUrl = (() => {
    const title = encodeURIComponent(event.title);
    const details = encodeURIComponent(
      `${event.summary}\n\nVenue: ${event.venue.name}, ${event.venue.area}\nSetup/Entry: ${event.setup}\n\nEvent Hub: ${publicUrl}`
    );
    const location = encodeURIComponent(`${event.venue.name}, ${event.venue.area}, Pune`);
    const cleanDate = event.date.replace(/-/g, "");
    const [startH, startM] = event.start.split(":");
    const [endH, endM] = event.end.split(":");
    const startIso = `${cleanDate}T${(startH || "11").padStart(2, "0")}${(startM || "00").padStart(2, "0")}00`;
    const endIso = `${cleanDate}T${(endH || "20").padStart(2, "0")}${(endM || "00").padStart(2, "0")}00`;
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startIso}/${endIso}&details=${details}&location=${location}`;
  })();

  const faqs = [
    {
      q: "Is visitor entry free, and how do I receive my pass?",
      a: "Yes, general entry is completely free for all township residents and corporate employees. When you register online, a dynamic 2D QR access pass is immediately generated and saved to your phone. Present this pass at Entry Gate 1 or 2 for fast contactless entry.",
    },
    {
      q: "Can I pay stall owners directly with UPI or Card?",
      a: "Yes. All vendors on Gate accept direct UPI payments (Google Pay, PhonePe, Paytm, BHIM), debit/credit cards via POS, and cash. You will receive an instant digital receipt with itemized lines via SMS/WhatsApp.",
    },
    {
      q: "Where is visitor parking located at the venue?",
      a: `Designated visitor parking is provided on campus at ${event.venue.name}. Follow directional signs to Visitor Surface Parking and Basement Level B1. Free parking is included for all registered pass holders.`,
    },
    {
      q: "How do stall owners reserve slots and get confirmed?",
      a: "Sellers can select their booth slot on the Interactive Floor Map below. Once booked, the slot is locked on a First-Come-First-Served (FCFS) basis. You will immediately receive a digital gate inward pass and setup credentials.",
    },
    {
      q: "What is the cancellation and refund policy?",
      a: "All events listed on Gate carry verified campus permissions and security clearance. In the event of rescheduling or cancellation by the organizer, 100% of stall fees and paid pass amounts are automatically refunded via Gate Escrow Protection.",
    },
  ];

  // RENDER CUSTOM HOST-DESIGNED EVENT WEBSITE IF CONFIGURED IN STUDIO
  if (effectiveEventWebsite && showCustomEventWebsite) {
    const activeEventPage =
      effectiveEventWebsite.pages.find((p) => p.id === customEventPageId) || effectiveEventWebsite.pages[0];

    const hasExplicitPageHeader = activeEventPage?.sections.some(
      (s) => (s.typeKey === "main_header" || s.typeKey === "desktop_nav" || s.typeKey === "mobile_nav") && s.enabled
    );
    const globalHeaderSec = !hasExplicitPageHeader
      ? effectiveEventWebsite.pages
          .flatMap((p) => p.sections)
          .find((s) => (s.typeKey === "main_header" || s.typeKey === "desktop_nav" || s.typeKey === "mobile_nav") && s.enabled)
      : undefined;

    return (
      <div className="min-h-screen bg-[#F8F6F2] pb-20 font-sans text-zinc-900">
        <Suspense fallback={null}>
          <EventEnvReader onEnvChange={setActiveEnv} />
        </Suspense>
        {activeEnv !== "prod" && (
          <div
            className={`px-4 py-1.5 text-xs font-bold text-white flex flex-wrap items-center justify-between gap-2 ${
              activeEnv === "dev" ? "bg-sky-700" : "bg-[#CB202D]"
            }`}
          >
            <span>
              ENV: {activeEnv.toUpperCase()} Preview · {resolvedEventWebsite.deployment?.shortHash || "draft"}
            </span>
            <div className="flex items-center gap-1.5">
              {(["dev", "uat", "prod"] as const).map((envKey) => (
                <button
                  key={envKey}
                  type="button"
                  onClick={() => setActiveEnv(envKey)}
                  className={`rounded px-2 py-0.5 text-[10px] uppercase cursor-pointer ${
                    activeEnv === envKey ? "bg-white text-zinc-900" : "bg-black/20 text-white"
                  }`}
                >
                  {envKey}
                </button>
              ))}
            </div>
          </div>
        )}
        {/* Top Event Utility & Switcher Ribbon */}
        <div className="border-b border-zinc-800 bg-zinc-950 px-4 py-2 text-xs text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-bold text-white/95">Official Event Website</span>
              <span className="hidden sm:inline text-zinc-400">· {event.title}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/events/${event.slug}/tickets`}
                className="rounded-lg bg-[#E23744] px-3 py-1 font-bold text-white hover:bg-[#c92a36] transition"
              >
                🎟️ Book Entry Passes
              </Link>
              <Link
                href={`/events/${event.slug}/map`}
                className="rounded-lg bg-zinc-800 px-3 py-1 font-semibold text-zinc-200 hover:text-white transition"
              >
                🧭 Live Booth Map
              </Link>
              {isHost && (
                <Link
                  href={`/studio?type=host&slug=${event.slug}`}
                  className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1 font-semibold text-zinc-200 hover:text-white transition"
                >
                  ✎ Edit in Studio
                </Link>
              )}
              <button
                type="button"
                onClick={() => setShowCustomEventWebsite(false)}
                className="text-zinc-300 hover:text-white underline text-[11px] ml-1 cursor-pointer"
              >
                Switch to Event Hub &amp; Stall Booking
              </button>
            </div>
          </div>
        </div>

        {/* Storefront/Event Navigation Bar */}
        {!hasExplicitPageHeader ? (
          <SectionRenderer
            section={
              globalHeaderSec || {
                id: "fallback-event-header",
                typeId: 2,
                typeKey: "main_header",
                variant: "standard",
                enabled: true,
                content: {
                  brandName: event.title,
                  subtitle: `${event.venue.name}, ${event.venue.area}`,
                  showCart: false,
                  showWhatsApp: Boolean(effectiveEventWebsite.socialLinks?.whatsapp),
                  showCall: false,
                  showSearch: false,
                },
                styles: {
                  backgroundType: "color",
                  backgroundColor: "#ffffff",
                  textColor: "#1C1C1C",
                  paddingY: "compact",
                  sticky: true,
                },
              }
            }
            socials={effectiveEventWebsite.socialLinks}
            pages={effectiveEventWebsite.pages}
            activePageId={activeEventPage?.id}
            onSelectPage={(id) => setCustomEventPageId(id)}
            shopName={event.title}
          />
        ) : null}

        {/* Rendered Custom Sections */}
        <div className="divide-y divide-zinc-200/70">
          {activeEventPage?.sections.map((section) => (
            <SectionRenderer
              key={section.id}
              section={section}
              socials={effectiveEventWebsite?.socialLinks}
              pages={effectiveEventWebsite?.pages}
              activePageId={activeEventPage?.id}
              onSelectPage={(id) => setCustomEventPageId(id)}
              shopName={event.title}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 pb-28 font-sans text-zinc-900 selection:bg-zinc-900 selection:text-white">
      {/* 1. HOST / ORGANIZER ADMIN STRIP */}
      {isHost ? (
        <aside aria-label="Host management ribbon" className="border-b border-zinc-800 bg-zinc-950 px-4 py-2 text-xs text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-emerald-400" />
              <span className="font-semibold text-white">Host Organizer Center</span>
              <span className="text-zinc-400">· {event.venue.name} ({event.title})</span>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={`/host/${event.slug}`}
                className="rounded-lg bg-zinc-800 px-3 py-1 font-medium text-zinc-200 hover:text-white hover:bg-zinc-700 transition"
              >
                Event Operations →
              </Link>
              <Link
                href={`/marketing?scope=event&slug=${event.slug}`}
                className="rounded-lg bg-[#E23744] px-3 py-1 font-medium text-white hover:bg-[#CB202D] transition shadow-xs"
              >
                Banner Studio
              </Link>
              <Link
                href={`/studio?type=host&slug=${event.slug}`}
                className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1 font-medium text-zinc-200 hover:text-white transition"
              >
                Website Studio
              </Link>
            </div>
          </div>
        </aside>
      ) : null}

      {/* 2. TOP BREADCRUMB & UTILITY BAR */}
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-zinc-500">
            <Link href="/" className="hover:text-zinc-900 transition">Home</Link>
            <span>/</span>
            <Link href="/events" className="hover:text-zinc-900 transition">Events in Pune</Link>
            <span>/</span>
            <span className="text-zinc-700 font-medium">{event.venue.area}</span>
            <span>/</span>
            <span className="text-zinc-900 font-semibold truncate max-w-xs">{event.title}</span>
          </nav>

          <div className="flex items-center gap-2">
            {event.websiteConfig ? (
              <button
                type="button"
                onClick={() => setShowCustomEventWebsite(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-black text-white text-xs font-bold transition cursor-pointer"
              >
                <span>🌐 Official Event Website</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setIsSaved(!isSaved)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                isSaved
                  ? "bg-red-50 text-[#E23744] border-red-200"
                  : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50"
              }`}
            >
              <HeartIcon className={`w-3.5 h-3.5 ${isSaved ? "fill-current text-[#E23744]" : "text-zinc-500"}`} />
              <span>{isSaved ? "Saved" : "Save"}</span>
            </button>

            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium transition"
            >
              <Share2Icon className="w-3.5 h-3.5 text-zinc-500" />
              <span>Share</span>
            </a>

            <Link
              href={`/events/${params.slug}/map`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition shadow-xs"
            >
              <span>🗺️</span>
              <span>Live Festival Map</span>
            </Link>

            <button
              type="button"
              onClick={copyEventLink}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-medium transition cursor-pointer"
            >
              <span>{copiedLink ? "Copied Link ✓" : "Copy"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* 3. EVENT HERO BANNER & HEADER */}
      <section className="bg-white border-b border-zinc-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          {/* Real High-Resolution Cinema Banner */}
          <div className="relative w-full h-64 sm:h-80 md:h-96 rounded-2xl overflow-hidden bg-zinc-900 shadow-xs border border-zinc-200">
            <img
              src={heroImage}
              alt={event.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />

            {/* Top Badges */}
            <div className="absolute top-4 inset-x-4 flex items-center justify-between gap-2 z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-xs font-medium border border-white/10 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Live Event Booking</span>
              </span>

              <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-zinc-900 text-xs font-bold shadow-xs">
                {event.venue.kind === "corporate" ? "Corporate Campus Flea" : "Township Flea Festival"}
              </span>
            </div>

            {/* Bottom Info Overlay */}
            <div className="absolute bottom-4 inset-x-4 sm:bottom-6 sm:inset-x-6 text-white z-10">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-white/20 backdrop-blur-md text-xs font-semibold">
                  <StarIcon className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span>4.8</span>
                  <span className="text-white/80">(380+ ratings)</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-white/20 backdrop-blur-md text-xs font-medium">
                  <UsersIcon className="w-3.5 h-3.5 text-white/90" />
                  <span>{event.footfall}</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-600/90 text-white text-xs font-semibold">
                  Free Visitor Pass
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight drop-shadow-xs">
                {event.title}
              </h1>
            </div>
          </div>

          {/* Quick Logistics Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <div className="flex items-start gap-3 p-3.5 rounded-xl border border-zinc-200 bg-zinc-50/60">
              <CalendarIcon className="w-5 h-5 text-zinc-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-zinc-500 font-medium">Date</p>
                <p className="text-sm font-bold text-zinc-900 mt-0.5">{longDate(event.date)}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-xl border border-zinc-200 bg-zinc-50/60">
              <ClockIcon className="w-5 h-5 text-zinc-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-zinc-500 font-medium">Time &amp; Schedule</p>
                <p className="text-sm font-bold text-zinc-900 mt-0.5">{whenLabel(event.date, event.start, event.end)}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-xl border border-zinc-200 bg-zinc-50/60">
              <MapPinIcon className="w-5 h-5 text-zinc-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-zinc-500 font-medium">Venue Location</p>
                <p className="text-sm font-bold text-zinc-900 mt-0.5 truncate">{event.venue.name}</p>
                <p className="text-xs text-zinc-600">{event.venue.area}, Pune</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-xl border border-zinc-200 bg-zinc-50/60">
              <ShieldCheckIcon className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs text-zinc-500 font-medium">Gate Verification</p>
                <p className="text-sm font-bold text-zinc-900 mt-0.5">100% Verified Event</p>
                <a href="#documents" className="text-xs text-emerald-700 font-semibold hover:underline block mt-0.5">
                  View NOC &amp; Permissions →
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. MAIN COMMERCIAL 2-COLUMN LAYOUT */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* ========================================================
              LEFT COLUMN (65% / lg:col-span-8) — CONTENT & DETAILS
             ======================================================== */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* A. ABOUT THE EVENT */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
              <h2 className="text-xl font-bold text-zinc-900">About the Event</h2>
              <p className="text-sm text-zinc-600 leading-relaxed font-normal">
                {event.summary}
              </p>

              {/* At a Glance Quick Facts Chips */}
              <div className="pt-3 border-t border-zinc-100">
                <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2.5">
                  At a Glance
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs text-zinc-700">
                  <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/80">
                    <span className="text-zinc-500 block">Duration</span>
                    <span className="font-semibold text-zinc-900 mt-0.5 block">6 Hours (12 PM – 6 PM)</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/80">
                    <span className="text-zinc-500 block">Entry Mode</span>
                    <span className="font-semibold text-zinc-900 mt-0.5 block">Digital QR Scan</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/80">
                    <span className="text-zinc-500 block">Audience</span>
                    <span className="font-semibold text-zinc-900 mt-0.5 block">Corporate &amp; Residents</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/80">
                    <span className="text-zinc-500 block">Parking</span>
                    <span className="font-semibold text-zinc-900 mt-0.5 block">Free Visitor Parking</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/80">
                    <span className="text-zinc-500 block">Payments</span>
                    <span className="font-semibold text-zinc-900 mt-0.5 block">UPI, Cards &amp; Cash</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200/80">
                    <span className="text-zinc-500 block">Host Rating</span>
                    <span className="font-semibold text-zinc-900 mt-0.5 block">4.8 / 5.0 (Verified)</span>
                  </div>
                </div>
              </div>
            </section>

            {/* B. EVENT PASSES & TICKETING TIERS */}
            <section id="passes" className="scroll-mt-6">
              <EventTicketTiers event={event} />
            </section>

            {/* C. INTERACTIVE VENUE FLOOR PLAN & STALL BOOKING (SINGLE UNIFIED PLAN + CHECKOUT) */}
            <section id="stalls" className="scroll-mt-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-4">
                <div>
                  <h2 className="text-xl font-bold text-zinc-900">Live 2D Venue Map &amp; Stall Booking</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    One synchronized live plan for {event.title}. Tap any booth on the map to update the checkout card &amp; reserve instantly.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <Link
                    href={`/events/${event.slug}/map`}
                    className="px-3 py-1.5 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 text-xs font-semibold transition"
                  >
                    🧭 Full-Screen Booth Map ↗
                  </Link>
                  {isHost && (
                    <Link
                      href={`/host/${event.slug}?tab=cad`}
                      className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-[#E23744] text-white text-xs font-semibold transition"
                    >
                      📐 Edit 2D Layout →
                    </Link>
                  )}
                </div>
              </div>

              {/* Single Unified Interactive Map + Booking Checkout Card */}
              <div id="book" className="scroll-mt-6">
                <BookPanel event={event} />
              </div>
            </section>

            {/* D. CONFIRMED EXHIBITORS & ARTISAN BRANDS DIRECTORY */}
            {confirmedVendors.length > 0 && (
              <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                  <div>
                    <h2 className="text-xl font-bold text-zinc-900">
                      Confirmed Exhibitors ({confirmedVendors.length})
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Explore participating artisan brands and browse their digital storefronts.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                    Verified Merchants
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
                  {confirmedVendors.map((row) => (
                    <div
                      key={row.id}
                      className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/50 hover:bg-white hover:border-zinc-300 transition flex flex-col justify-between space-y-3"
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono font-bold text-zinc-600 bg-white px-2 py-0.5 rounded border border-zinc-200">
                            Slot {row.stallNumber || row.stallName}
                          </span>
                          <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                            Confirmed
                          </span>
                        </div>

                        <h3 className="font-bold text-sm text-zinc-900 mt-2.5">
                          {row.businessName}
                        </h3>
                        <p className="text-xs text-zinc-500">{row.category}</p>
                      </div>

                      <Link
                        href={`/shops/${row.businessName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                        className="inline-flex items-center justify-between text-xs font-semibold text-zinc-700 hover:text-[#E23744] pt-2 border-t border-zinc-200/60"
                      >
                        <span>View Online Catalogue</span>
                        <span>→</span>
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* E. EVENT SCHEDULE & RUN-OF-SHOW */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-5">
              <div className="border-b border-zinc-100 pb-3">
                <h2 className="text-xl font-bold text-zinc-900">Event Run-of-Show</h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Setup begins at {event.setup} · Event closes at {event.teardown || "6:30 PM"}
                </p>
              </div>

              {/* Clean Vertical Timeline */}
              <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-200">
                <div className="relative">
                  <div className="absolute -left-[27px] top-1.5 w-3 h-3 rounded-full bg-zinc-400 ring-4 ring-white" />
                  <p className="text-xs font-mono font-semibold text-zinc-500">{event.setup}</p>
                  <h4 className="text-sm font-bold text-zinc-900 mt-0.5">Staller Inward &amp; Setup</h4>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Security check-in at Entry Gate 1, table inward, and electrical point testing.
                  </p>
                </div>

                <div className="relative">
                  <div className="absolute -left-[27px] top-1.5 w-3 h-3 rounded-full bg-[#E23744] ring-4 ring-white" />
                  <p className="text-xs font-mono font-semibold text-[#E23744]">12:00 PM – 02:30 PM</p>
                  <h4 className="text-sm font-bold text-zinc-900 mt-0.5">Lunch Rush &amp; Grand Opening</h4>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Gates open for corporate employees and visitors. Gourmet food and snack popups go live.
                  </p>
                </div>

                <div className="relative">
                  <div className="absolute -left-[27px] top-1.5 w-3 h-3 rounded-full bg-zinc-400 ring-4 ring-white" />
                  <p className="text-xs font-mono font-semibold text-zinc-500">02:30 PM – 04:30 PM</p>
                  <h4 className="text-sm font-bold text-zinc-900 mt-0.5">Artisan Demos &amp; Acoustic Sets</h4>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Interactive artisan showcases, live background music, and booth consultations.
                  </p>
                </div>

                <div className="relative">
                  <div className="absolute -left-[27px] top-1.5 w-3 h-3 rounded-full bg-emerald-600 ring-4 ring-white" />
                  <p className="text-xs font-mono font-semibold text-emerald-700">04:30 PM – {event.end}</p>
                  <h4 className="text-sm font-bold text-zinc-900 mt-0.5">Evening Flea &amp; Lucky Draw</h4>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Evening crowd shopping, final orders, campus raffle announcements, and pack-down.
                  </p>
                </div>
              </div>
            </section>

            {/* F. VENUE, PARKING & ACCESS DIRECTIONS */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
              <div className="border-b border-zinc-100 pb-3">
                <h2 className="text-xl font-bold text-zinc-900">Venue &amp; Campus Access</h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Complete directions, gate access guidelines, and parking instructions.
                </p>
              </div>

              <div className="space-y-3 text-xs text-zinc-600">
                <div className="flex items-start gap-3">
                  <MapPinIcon className="w-4 h-4 text-zinc-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm text-zinc-900">{event.venue.name}</p>
                    <p className="text-zinc-600 mt-0.5">
                      {event.venue.address || `${event.venue.name}, ${event.venue.area}, Pune, Maharashtra`}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1">
                  <p className="font-semibold text-zinc-900 flex items-center gap-1.5">
                    <ShieldCheckIcon className="w-4 h-4 text-emerald-600" />
                    <span>Security Check-in Procedure:</span>
                  </p>
                  <p className="text-zinc-600 leading-relaxed">
                    {event.entryNote || "Present your Gate digital pass at the Entry Gate 1 visitor desk. Security will verify your 2D dynamic QR code for entry. Commercial loading vehicles must clear bays before 11:30 AM."}
                  </p>
                </div>

                {event.rules && event.rules.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <p className="font-semibold text-zinc-800">Campus Guidelines:</p>
                    <ul className="list-disc list-inside space-y-0.5 text-zinc-600">
                      {event.rules.map((rule, idx) => (
                        <li key={idx}>{rule}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="pt-2">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.venue.name}, ${event.venue.area}, Pune`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs transition"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLinkIcon className="w-3.5 h-3.5" />
                </a>
              </div>
            </section>

            {/* F2. LIVE EVENT E-COMMERCE STOREFRONT */}
            {eventExhibitorProducts.length > 0 && (
              <section id="shop" className="scroll-mt-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                  <div>
                    <h2 className="text-xl font-bold text-zinc-900">
                      Shop Products from This Event&apos;s Stalls
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Order online for home delivery or express pickup directly from exhibiting brands at {event.venue.name}.
                    </p>
                  </div>
                  <Link
                    href={`/marketplace?event=${encodeURIComponent(event.slug)}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition"
                  >
                    <span>Open Event Store</span>
                    <span>→</span>
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {eventExhibitorProducts.map((prod) => (
                    <Link
                      key={prod.id}
                      href={`/shops/${prod.shop.slug}`}
                      className="group rounded-xl border border-zinc-200 bg-zinc-50/50 hover:bg-white hover:border-[#E23744]/50 p-3 transition flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={productImage(prod.shop.category, prod.id)}
                          alt={prod.name}
                          className="w-16 h-16 rounded-lg object-cover border border-zinc-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-[#E23744] truncate">
                            {prod.shop.name}
                          </p>
                          <h3 className="text-xs font-bold text-zinc-900 line-clamp-2 group-hover:text-[#E23744] transition">
                            {prod.name}
                          </h3>
                          <p className="text-[11px] text-zinc-500 truncate mt-0.5">{prod.detail}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-zinc-200/70 text-xs">
                        <span className="font-black text-zinc-900">{inr(prod.price)}</span>
                        <span className="text-[11px] font-bold text-zinc-700 group-hover:text-[#E23744]">
                          Buy from Stall →
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* G. ORGANIZER & HOST CREDENTIALS */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-zinc-900 text-white flex items-center justify-center font-bold text-base shrink-0">
                  {event.host.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-base text-zinc-900">{event.host.name}</h3>
                    <CheckCircleIcon className="w-4 h-4 text-[#E23744]" />
                  </div>
                  <p className="text-xs text-zinc-500 capitalize">
                    {event.host.kind.replace("_", " ")} · {event.host.eventsHosted || "20+"} Successful Editions
                  </p>
                  <p className="text-xs text-zinc-600 mt-1">
                    Official township host managing venue safety, vendor allocations, and gate pass verification.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowSponsorModal(true)}
                className="px-4 py-2 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 font-semibold text-xs transition shrink-0 cursor-pointer"
              >
                Contact Organizer
              </button>
            </section>

            {/* H. OFFICIAL PERMISSIONS, NOC & COMPLIANCE DOCUMENTS */}
            <section id="documents" className="scroll-mt-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
              <DocumentsComplianceVault
                title="Official Permissions, NOC & Safety Documents"
                subtitle="All campus permissions, police NOC, fire safety clearances, and event insurance policies are publicly verified."
                entityName={`${event.venue.name} (${event.title})`}
                entityType="event"
                allowUpload={true}
              />
            </section>

            {/* I. CALENDAR REMINDER */}
            <CalendarReminder event={event} />

            {/* I. COMMUNITY REVIEWS & PAST EDITIONS */}
            <CommunityReviewsWall event={event} />

            {/* J. FREQUENTLY ASKED QUESTIONS */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
              <div className="border-b border-zinc-100 pb-3">
                <h2 className="text-xl font-bold text-zinc-900">Frequently Asked Questions</h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Common questions regarding passes, stall bookings, payments, and security.
                </p>
              </div>

              <div className="divide-y divide-zinc-100">
                {faqs.map((faq, index) => {
                  const isOpen = openFaq === index;
                  return (
                    <div key={index} className="py-3">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : index)}
                        className="w-full flex items-center justify-between text-left font-semibold text-sm text-zinc-900 hover:text-[#E23744] transition cursor-pointer gap-4"
                      >
                        <span>{faq.q}</span>
                        <ChevronDownIcon className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                      {isOpen && (
                        <p className="mt-2 text-xs text-zinc-600 leading-relaxed pr-4">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* K. OTHER EVENTS IN THIS SERIES */}
            {siblings.length > 0 && (
              <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-3">
                <h3 className="font-bold text-sm text-zinc-900">
                  More Dates in this Series ({event.seriesLabel || "Flea Markets"})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {siblings.map((item) => (
                    <Link
                      key={item.id}
                      href={`/events/${item.slug}`}
                      className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:border-zinc-400 hover:bg-white transition"
                    >
                      {longDate(item.date)} · {item.venue.area}
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* ========================================================
              RIGHT COLUMN (35% / lg:col-span-4) — STICKY BOOKING CARD
             ======================================================== */}
          <div className="lg:col-span-4">
            <div className="sticky top-20 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-5">
              
              {/* Card Header Status */}
              <div className="border-b border-zinc-100 pb-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Booking Open</span>
                  </span>
                  <span className="text-xs text-zinc-500">
                    {open > 0 ? `${open} Stalls Left` : "Waitlist Active"}
                  </span>
                </div>
                <h3 className="font-bold text-base text-zinc-900">
                  Select Booking Type
                </h3>
              </div>

              {/* Booking Tab Switcher */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-100 border border-zinc-200">
                <button
                  type="button"
                  onClick={() => setActiveBookingTab("passes")}
                  className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeBookingTab === "passes"
                      ? "bg-white text-zinc-950 shadow-2xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  <TicketIcon className="w-3.5 h-3.5" />
                  <span>Visitor Passes</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveBookingTab("stalls")}
                  className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    activeBookingTab === "stalls"
                      ? "bg-white text-zinc-950 shadow-2xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  <StoreIcon className="w-3.5 h-3.5" />
                  <span>Stall Booking</span>
                </button>
              </div>

              {/* TAB 1: VISITOR PASSES */}
              {activeBookingTab === "passes" ? (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-900">General Visitor Admission</span>
                      <span className="text-xs font-extrabold text-emerald-700">FREE</span>
                    </div>
                    <p className="text-[11px] text-emerald-800">
                      Standard contactless 2D dynamic QR pass for township entry &amp; flea market access.
                    </p>
                  </div>

                  <a
                    href="#passes"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-extrabold shadow-xs transition active:scale-98 cursor-pointer"
                  >
                    <TicketIcon className="w-4 h-4" />
                    <span>Claim Free Visitor Pass</span>
                  </a>

                  <p className="text-[11px] text-zinc-500 text-center font-normal">
                    Instant confirmation delivered via SMS &amp; WhatsApp.
                  </p>
                </div>
              ) : (
                /* TAB 2: STALL BOOKING */
                <div className="space-y-4">
                  <div className="space-y-2">
                    {event.stallTypes.map((stall) => (
                      <div
                        key={stall.id}
                        className="p-3 rounded-xl border border-zinc-200 bg-zinc-50/70 flex items-center justify-between"
                      >
                        <div>
                          <p className="text-xs font-bold text-zinc-900">{stall.name}</p>
                          <p className="text-[11px] text-zinc-500">{stall.size} · Standard Canopy</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-extrabold text-zinc-900">{inr(stall.price)}</p>
                          <p className="text-[10px] text-zinc-500">per day</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <a
                    href="#stalls"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-extrabold shadow-xs transition active:scale-98 cursor-pointer"
                  >
                    <StoreIcon className="w-4 h-4" />
                    <span>Select Slot on Floor Map</span>
                  </a>

                  <p className="text-[11px] text-zinc-500 text-center font-normal">
                    FCFS instant reservation with official GST tax invoice.
                  </p>
                </div>
              )}

              {/* Trust & Guarantee Box */}
              <div className="pt-4 border-t border-zinc-100 space-y-2 text-xs text-zinc-600">
                <div className="flex items-center gap-2">
                  <LockClosedIcon className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  <span>100% Genuine Township Pass</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheckIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Gate Escrow &amp; Host Protection</span>
                </div>
                <div className="flex items-center gap-2">
                  <BuildingOfficeIcon className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  <a href="#documents" className="hover:text-zinc-900 transition underline underline-offset-2">
                    Campus NOC &amp; Guard Clearance
                  </a>
                </div>
              </div>

              {/* Partnership Banners in Sidebar */}
              <div className="pt-3 border-t border-zinc-100 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowArtistModal(true)}
                  className="w-full py-2 px-3 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 text-xs font-semibold transition text-left flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <MicrophoneIcon className="w-3.5 h-3.5 text-zinc-600" />
                    <span>Apply for Live Stage</span>
                  </span>
                  <span>→</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowSponsorModal(true)}
                  className="w-full py-2 px-3 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 text-xs font-semibold transition text-left flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <BriefcaseIcon className="w-3.5 h-3.5 text-zinc-600" />
                    <span>Corporate Brand Partnership</span>
                  </span>
                  <span>→</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* 5. FLOATING BOTTOM BOOKING BAR ON SCROLL (MOBILE & DESKTOP) */}
      {showStickyBar && (
        <div className="fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-zinc-200 px-4 py-3 text-zinc-900 shadow-xl transition-all duration-200">
          <div className="mx-auto max-w-7xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-100 shrink-0 border border-zinc-200 hidden sm:block">
                <img src={heroImage} alt="" className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm text-zinc-900 truncate">{event.title}</p>
                <p className="text-[11px] text-zinc-500 truncate">
                  {whenLabel(event.date, event.start, event.end)} · {event.venue.name}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href="#passes"
                className="px-4 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold shadow-2xs transition active:scale-95"
              >
                Free Pass
              </a>
              <a
                href="#stalls"
                className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold shadow-2xs transition active:scale-95"
              >
                Book Stall ({inr(from)})
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 6. MODALS */}
      <ArtistApplicationModal
        event={event}
        isOpen={showArtistModal}
        onClose={() => setShowArtistModal(false)}
      />

      <SponsorInquiryModal
        event={event}
        isOpen={showSponsorModal}
        onClose={() => setShowSponsorModal(false)}
      />

      {/* Instagram Story Card Modal */}
      {showStoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl space-y-4 text-center">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <span className="font-semibold text-xs uppercase text-zinc-600">Story Card Poster</span>
              <button
                type="button"
                onClick={() => setShowStoryModal(false)}
                className="text-zinc-400 hover:text-zinc-700 font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="aspect-[9/16] w-full rounded-xl bg-zinc-900 p-6 text-white flex flex-col justify-between shadow-md text-left relative overflow-hidden">
              <div>
                <span className="rounded-full bg-[#E23744] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  {event.venue.kind === "corporate" ? "Corporate Flea" : "Weekend Flea"}
                </span>
                <h3 className="font-bold text-xl mt-2 leading-tight text-white">
                  {event.title}
                </h3>
                <p className="text-xs text-zinc-300 mt-1">{event.venue.name}, {event.venue.area}</p>
              </div>

              <div className="my-auto py-4 text-center">
                <div className="h-28 w-28 mx-auto rounded-xl overflow-hidden shadow-lg border border-white/20 mb-2">
                  <img src={heroImage} alt="" className="h-full w-full object-cover" />
                </div>
                <p className="font-bold text-sm text-white">40+ Curated Stalls</p>
                <p className="text-xs text-zinc-400">Gourmet Food · Handcrafted Bakes · Live Sets</p>
              </div>

              <div className="border-t border-white/10 pt-3">
                <p className="text-xs font-semibold text-white">{whenLabel(event.date, event.start, event.end)}</p>
                <p className="text-[11px] text-emerald-400 font-medium mt-0.5">Free Entry for Visitors · RSVP on Gate</p>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Link
                href="/marketing"
                className="flex-1 rounded-xl bg-zinc-900 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800 transition"
              >
                Open Banner Studio
              </Link>
              <button
                type="button"
                onClick={() => setShowStoryModal(false)}
                className="rounded-xl border border-zinc-200 px-4 py-2.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
