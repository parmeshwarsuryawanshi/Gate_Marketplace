"use client";

import { Suspense, useState, useMemo, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { newId } from "@/components/market-store";
import { useMarket } from "@/components/market-provider";
import { BrandLogo } from "@/components/brand-logo";
import { field, btnPrimary, btnSecondary } from "@/components/ui";
import { addCalendarDays, kolkataToday } from "@/lib/dates";
import { slugify, inr } from "@/lib/format";
import { STANDARD_POLICY } from "@/lib/catalog";
import type {
  MarketEvent,
  StallType,
  EventPassTier,
  Theme,
  VenueKind,
  CadStallItem,
  CadStageItem,
  CadRoadItem,
  CadGateItem,
  CadDecorItem,
  FloorLayout,
} from "@/lib/types";
import type { VenueLayoutBlueprint, FullEventPlanData } from "@/lib/event-planner/types";
import { buildSyncedEventWebsiteConfig, convertFloorLayoutToLayoutItems, computeGstInvoiceBreakdown } from "@/lib/event-planner/website-sync";
import { formatPaise } from "@/lib/event-planner/calculations";
import {
  SMART_LAYOUT_PRESETS,
  generateSmartEventLayout,
  tidyAndAlignCadStalls,
  type SmartLayoutStyleId,
} from "@/lib/event-planner/smart-layouts";
import { CadFloorPlanner } from "@/components/cad-floor-planner";
import { SuiteIcon } from "@/components/event-planner/suite-icons";
import { SvgQrCode } from "@/components/gate-access-scanner";
import { CameraGateScanner } from "@/components/event-planner/camera-gate-scanner";
import { EventPlannerSuite } from "@/components/event-planner/event-planner-suite";
import {
  DocumentsComplianceVault,
  DEFAULT_EVENT_DOCUMENTS,
  type ComplianceDocument,
} from "@/components/documents/documents-compliance-vault";

type ViewMode = "wizard" | "cad" | "event_suite" | "bookings" | "traffic" | "reports";
type WizardStep = 1 | 2 | 3 | 4 | 5;

function CadStudioIcon({ name, className = "w-4 h-4" }: { name: string; className?: string }) {
  switch (name) {
    case "sparkles":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
        </svg>
      );
    case "align":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
        </svg>
      );
    case "ticket":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-5.25h5.25M7.5 15h3M3.375 5.25c-.621 0-1.125.504-1.125 1.125v3.026a2.999 2.999 0 010 5.198v3.026c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-3.026a2.999 2.999 0 010-5.198V6.375c0-.621-.504-1.125-1.125-1.125H3.375z" />
        </svg>
      );
    case "globe":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
        </svg>
      );
    case "save":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z" />
        </svg>
      );
    case "grand_promenade_flea":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z" />
        </svg>
      );
    case "holi_concert_arena":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z" />
        </svg>
      );
    case "night_food_bazaar":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
        </svg>
      );
    case "royal_courtyard_u":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z" />
        </svg>
      );
    case "expo_cross_axis":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
        </svg>
      );
    case "b2b_trade_expo":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
        </svg>
      );
    case "dandiya_garba_arena":
    case "diwali_mela_bazaar":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
        </svg>
      );
    default:
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" />
        </svg>
      );
  }
}

type BookingEntry = {
  id: string;
  stallCode: string;
  sizeLabel: string;
  zone: string;
  vendorName: string;
  vendorPhone: string;
  category: string;
  amount: number;
  status: "confirmed" | "advance" | "reserved" | "open";
  checkedIn: boolean;
};

type VenuePreset = {
  id: string;
  name: string;
  area: string;
  city: string;
  kind: VenueKind;
  widthFt: number;
  lengthFt: number;
  cadPreset: "amanora_mall" | "society_lawn" | "corporate_techpark" | "custom";
};

const VENUE_PRESETS: VenuePreset[] = [
  {
    id: "amanora",
    name: "Amanora Mall Central Courtyard",
    area: "Hadapsar",
    city: "Pune",
    kind: "mall",
    widthFt: 200,
    lengthFt: 150,
    cadPreset: "amanora_mall",
  },
  {
    id: "seasons",
    name: "Seasons Mall Sky Promenade",
    area: "Magarpatta City",
    city: "Pune",
    kind: "mall",
    widthFt: 180,
    lengthFt: 120,
    cadPreset: "amanora_mall",
  },
  {
    id: "eon",
    name: "EON Free Zone Central Amphitheatre",
    area: "Kharadi",
    city: "Pune",
    kind: "corporate",
    widthFt: 220,
    lengthFt: 160,
    cadPreset: "society_lawn",
  },
  {
    id: "golf",
    name: "Golf Course Lawns & Clubhouse",
    area: "Viman Nagar",
    city: "Pune",
    kind: "lawn",
    widthFt: 250,
    lengthFt: 200,
    cadPreset: "society_lawn",
  },
  {
    id: "blueridge",
    name: "Blue Ridge Township Arena Ground",
    area: "Hinjawadi Phase 1",
    city: "Pune",
    kind: "society",
    widthFt: 190,
    lengthFt: 140,
    cadPreset: "society_lawn",
  },
];

function HostNewEventContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { events, state, publish, logout } = useMarket();

  // Active View & Creation Wizard Step
  const [viewMode, setViewMode] = useState<ViewMode>("wizard");
  const [wizardStep, setWizardStep] = useState<WizardStep>(1);

  // Event Basic Identity
  const [title, setTitle] = useState("Sunday Sunset Flea & Exhibition");
  const [themeStyle, setThemeStyle] = useState<Theme>("weekly");
  const [selectedPresetId, setSelectedPresetId] = useState<string>("amanora");
  const [venueName, setVenueName] = useState("Amanora Mall Central Courtyard");
  const [area, setArea] = useState("Hadapsar");
  const [kind, setKind] = useState<VenueKind>("mall");
  const [date, setDate] = useState(kolkataToday());
  const [recurrenceCadence, setRecurrenceCadence] = useState<"single" | "weekly_4" | "weekly_8">("single");
  const [start, setStart] = useState("15:00");
  const [end, setEnd] = useState("22:00");
  const [setupWindow, setSetupWindow] = useState("08:00 AM - 11:30 AM (Strict vendor unloading)");
  const [teardownWindow, setTeardownWindow] = useState("10:30 PM - 12:00 AM (Clean departure)");
  const [ingressNote, setIngressNote] = useState(
    "Vendor ingress strictly from Service Ramp Gate 3. Maximum 20 minutes dock unloading. Vehicle height clearance 3.6m. Display passes mandatory."
  );
  const [footfallEstimate, setFootfallEstimate] = useState("3,500+ weekend visitors and township residents");

  // Venue & Plot Dimensions (ft)
  const [venueWidthFt, setVenueWidthFt] = useState<number>(200);
  const [venueLengthFt, setVenueLengthFt] = useState<number>(150);

  // Stall Tiers Configuration
  const [stallTiers, setStallTiers] = useState<StallType[]>([
    {
      id: "row-1",
      code: "A",
      name: "Zone A - North Wing (Standard)",
      size: "10×10 ft",
      price: 2500,
      quantity: 6,
      includes: ["1 Banquet table (6×2.5 ft)", "2 Cushioned chairs", "5A Dedicated Power Socket"],
      power: true,
      food: false,
      maxPerCategory: 2,
    },
    {
      id: "row-2",
      code: "FC",
      name: "Food Court Avenue (Cooking Bay)",
      size: "20×15 ft",
      price: 5000,
      quantity: 2,
      includes: ["FSSAI-compliant prep counter", "15A Power socket", "Wash basin & water line access"],
      power: true,
      food: true,
      maxPerCategory: 1,
    },
    {
      id: "row-3",
      code: "C",
      name: "Artisan Canopy Row",
      size: "6×6 ft",
      price: 1500,
      quantity: 6,
      includes: ["Display table & 2 stools", "Weatherproof canopy cover", "Twin 18W warm spotlights"],
      power: false,
      food: false,
      maxPerCategory: 3,
    },
  ]);

  // Category Curation Quotas (Max per category to avoid clutter)
  const [categoryQuotas, setCategoryQuotas] = useState<Record<string, number>>({
    Jewellery: 2,
    "Fashion & Lifestyle": 4,
    "Food & Confectionery": 2,
    "Home & Decor": 3,
    "Tech & Accessories": 2,
  });

  // Stall Inclusions Checklist (Host Amenities)
  const [tableCountPerStall, setTableCountPerStall] = useState<number>(1);
  const [chairCountPerStall, setChairCountPerStall] = useState<number>(2);
  const [include5ASocket, setInclude5ASocket] = useState<boolean>(true);
  const [include15ASocketFood, setInclude15ASocketFood] = useState<boolean>(true);
  const [includeTwinSpotlights, setIncludeTwinSpotlights] = useState<boolean>(true);
  const [includeStallholderBadges, setIncludeStallholderBadges] = useState<boolean>(true);
  const [includeDailyHousekeeping, setIncludeDailyHousekeeping] = useState<boolean>(true);
  const [includeWeatherCanopy, setIncludeWeatherCanopy] = useState<boolean>(true);

  // Host Financials & P&L Forecaster
  const [venueRentCost, setVenueRentCost] = useState<number>(15000);
  const [soundProductionCost, setSoundProductionCost] = useState<number>(7500);
  const [securityStaffCost, setSecurityStaffCost] = useState<number>(5000);
  const [marketingPromoCost, setMarketingPromoCost] = useState<number>(4500);
  const [complianceNocCost, setComplianceNocCost] = useState<number>(3000);
  const [projectedTicketsCount, setProjectedTicketsCount] = useState<number>(800);
  const [ticketPrice, setTicketPrice] = useState<number>(50);

  // Compliance & Regulatory Vault
  const [complianceDocs, setComplianceDocs] = useState<ComplianceDocument[]>(DEFAULT_EVENT_DOCUMENTS);
  const [permissionAttestation, setPermissionAttestation] = useState<boolean>(true);

  // Publishing State
  const [publishing, setPublishing] = useState<boolean>(false);
  const [note, setNote] = useState<string | null>(null);

  // 2D CAD Layout State
  const [cadStalls, setCadStalls] = useState<CadStallItem[]>([]);
  const [cadStages, setCadStages] = useState<CadStageItem[]>([]);
  const [cadRoads, setCadRoads] = useState<CadRoadItem[]>([]);
  const [cadGates, setCadGates] = useState<CadGateItem[]>([]);
  const [cadDecorations, setCadDecorations] = useState<CadDecorItem[]>([]);
  const [cadLayout, setCadLayout] = useState<FloorLayout>({
    venuePreset: "amanora_mall",
    walkwayLabel: "Central Visitor Promenade",
    venueWidthFt: 200,
    venueLengthFt: 150,
  });

  // Multi-Hall / Pavilion Switcher for large B2B Expos & Multi-Zone Venues
  const [hallsList, setHallsList] = useState<Array<{ id: string; name: string; floorLayout: FloorLayout }>>([
    {
      id: "hall-a",
      name: "Hall A · Main Ground",
      floorLayout: { venueWidthFt: 200, venueLengthFt: 150 },
    },
  ]);
  const [activeHallId, setActiveHallId] = useState<string>("hall-a");

  function snapshotActiveHall(): Array<{ id: string; name: string; floorLayout: FloorLayout }> {
    return hallsList.map((h) =>
      h.id === activeHallId
        ? {
          ...h,
          floorLayout: {
            ...cadLayout,
            venueWidthFt,
            venueLengthFt,
            cadStalls,
            stages: cadStages,
            roads: cadRoads,
            gates: cadGates,
            decorations: cadDecorations,
          },
        }
        : h
    );
  }

  function handleSwitchHall(nextHallId: string) {
    if (nextHallId === activeHallId) return;
    const saved = snapshotActiveHall();
    setHallsList(saved);
    const target = saved.find((h) => h.id === nextHallId);
    if (!target) return;
    setActiveHallId(nextHallId);
    const fl = target.floorLayout || {};
    setVenueWidthFt(fl.venueWidthFt || 200);
    setVenueLengthFt(fl.venueLengthFt || 150);
    setCadStalls(fl.cadStalls || []);
    setCadStages(fl.stages || []);
    setCadRoads(fl.roads || []);
    setCadGates(fl.gates || []);
    setCadDecorations(fl.decorations || []);
    setCadLayout({ ...cadLayout, ...fl });
    setCadVersion((v) => v + 1);
  }

  function handleAddHall() {
    const letters = ["A", "B", "C", "D", "E", "F"];
    const nextIdx = hallsList.length;
    const nextLetter = letters[nextIdx] || String(nextIdx + 1);
    const nextId = `hall-${nextLetter.toLowerCase()}-${Date.now().toString().slice(-3)}`;
    const generated = generateSmartEventLayout({
      style: "b2b_trade_expo",
      venueWidthFt: 220,
      venueLengthFt: 150,
    });
    const saved = snapshotActiveHall();
    const newHall = {
      id: nextId,
      name: `Hall ${nextLetter} · Pavilion ${nextLetter}`,
      floorLayout: generated.floorLayout,
    };
    setHallsList([...saved, newHall]);
    setActiveHallId(nextId);
    setVenueWidthFt(generated.floorLayout.venueWidthFt || 220);
    setVenueLengthFt(generated.floorLayout.venueLengthFt || 150);
    setCadStalls(generated.floorLayout.cadStalls || []);
    setCadStages(generated.floorLayout.stages || []);
    setCadRoads(generated.floorLayout.roads || []);
    setCadGates(generated.floorLayout.gates || []);
    setCadDecorations(generated.floorLayout.decorations || []);
    setCadLayout(generated.floorLayout);
    setCadVersion((v) => v + 1);
  }

  // Reusable 2D Venue Blueprints & Event Pass Tiers
  const [savedBlueprints, setSavedBlueprints] = useState<VenueLayoutBlueprint[]>([]);
  const [selectedBlueprintId, setSelectedBlueprintId] = useState<string>("");
  const [blueprintNameInput, setBlueprintNameInput] = useState<string>("");
  const [savingBlueprint, setSavingBlueprint] = useState<boolean>(false);
  const [blueprintNotice, setBlueprintNotice] = useState<string | null>(null);
  const [cadVersion, setCadVersion] = useState<number>(0);
  const [showMagicBuilder, setShowMagicBuilder] = useState<boolean>(true);
  const [smartStyle, setSmartStyle] = useState<SmartLayoutStyleId>("grand_promenade_flea");
  const [smartStallCount, setSmartStallCount] = useState<number>(20);
  const [smartFoodCount, setSmartFoodCount] = useState<number>(4);
  const [smartIncludeStage, setSmartIncludeStage] = useState<boolean>(true);
  const [smartGateCount, setSmartGateCount] = useState<number>(3);
  const [smartIncludeComfort, setSmartIncludeComfort] = useState<boolean>(true);
  const [eventPassTiers, setEventPassTiers] = useState<EventPassTier[]>([
    {
      id: "pass-ga",
      name: "General Visitor Entry Pass",
      price: 0,
      quantity: 500,
      description: "Free digital QR entry pass for all exhibition aisles and main stage performances.",
    },
    {
      id: "pass-vip",
      name: "VIP Lounge & Priority Pass",
      price: 299,
      quantity: 100,
      description: "Fast-track entry lane, shaded stage seating, and complimentary refreshment voucher.",
    },
  ]);

  const uniquePastEvents = useMemo(() => {
    const seen = new Set<string>();
    return [...events, ...state.customEvents].filter((ev) => {
      if (seen.has(ev.id)) return false;
      seen.add(ev.id);
      return true;
    });
  }, [events, state.customEvents]);

  useEffect(() => {
    fetch("/api/event-planner")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.blueprints)) {
          setSavedBlueprints(d.blueprints);
        }
      })
      .catch(() => {
        // non-fatal
      });
  }, []);

  function applySavedBlueprintOrEvent(selectionKey: string) {
    if (!selectionKey) return;
    if (selectionKey.startsWith("event:")) {
      const evSlug = selectionKey.slice("event:".length);
      const sourceEv = uniquePastEvents.find((e) => e.slug === evSlug);
      if (!sourceEv) return;
      const fl = sourceEv.floorLayout;
      const wFt = fl?.venueWidthFt || 200;
      const lFt = fl?.venueLengthFt || 150;
      const resetStalls: CadStallItem[] = (fl?.cadStalls || []).map((s) => ({
        ...s,
        status: "open",
        notes: undefined,
      }));
      setVenueName(sourceEv.venue.name);
      setArea(sourceEv.venue.area);
      setKind(sourceEv.venue.kind);
      setVenueWidthFt(wFt);
      setVenueLengthFt(lFt);
      if (sourceEv.stallTypes?.length) setStallTiers(sourceEv.stallTypes);
      if (sourceEv.passes?.length) setEventPassTiers(sourceEv.passes);
      setCadStalls(resetStalls);
      setCadStages(fl?.stages || []);
      setCadRoads(fl?.roads || []);
      setCadGates(fl?.gates || []);
      setCadDecorations(fl?.decorations || []);
      setCadLayout({
        ...(fl || {}),
        venuePreset: fl?.venuePreset || "custom",
        layoutName: `${sourceEv.venue.name} Reused Layout`,
        venueWidthFt: wFt,
        venueLengthFt: lFt,
        cadStalls: resetStalls,
      });
      setSelectedBlueprintId("");
      setBlueprintNameInput(`${sourceEv.venue.name} 2D Plan`);
      setCadVersion((v) => v + 1);
      setBlueprintNotice(`Loaded 2D layout & stall setup from "${sourceEv.title}" (all stalls reset to Open).`);
      return;
    }

    const bp = savedBlueprints.find((b) => b.id === selectionKey);
    if (!bp) return;
    const fl = bp.floorLayout;
    const resetStalls: CadStallItem[] = (fl?.cadStalls || []).map((s) => ({
      ...s,
      status: "open",
      notes: undefined,
    }));
    setSelectedBlueprintId(bp.id);
    setBlueprintNameInput(bp.name);
    if (bp.venueName) setVenueName(bp.venueName);
    if (bp.venueLocation) setArea(bp.venueLocation);
    setVenueWidthFt(bp.venueWidthFt || 200);
    setVenueLengthFt(bp.venueDepthFt || 150);
    setCadStalls(resetStalls);
    setCadStages(fl?.stages || []);
    setCadRoads(fl?.roads || []);
    setCadGates(fl?.gates || []);
    setCadDecorations(fl?.decorations || []);
    setCadLayout({
      ...(fl || {}),
      blueprintId: bp.id,
      blueprintName: bp.name,
      venueWidthFt: bp.venueWidthFt || 200,
      venueLengthFt: bp.venueDepthFt || 150,
      cadStalls: resetStalls,
    });
    if (bp.passes && bp.passes.length > 0) {
      setEventPassTiers(
        bp.passes.map((p, idx) => ({
          id: `bp-pass-${idx + 1}`,
          name: p.name,
          price: Math.round((p.price || 0) / 100),
          quantity: p.quantity,
          description: p.description,
        }))
      );
    }
    setCadVersion((v) => v + 1);
    setBlueprintNotice(`Reusing saved blueprint "${bp.name}" (${resetStalls.length} stalls, ${fl?.stages?.length || 0} stages, ${fl?.gates?.length || 0} gates).`);
  }

  async function saveCurrentCadAsBlueprint(overwriteSelected = false) {
    const bpName = blueprintNameInput.trim() || `${venueName.trim() || title.trim() || "Venue"} 2D Blueprint`;
    setSavingBlueprint(true);
    setBlueprintNotice(null);
    try {
      const currentFloorLayout: FloorLayout = {
        ...cadLayout,
        venueWidthFt,
        venueLengthFt,
        cadStalls: cadStalls.length > 0 ? cadStalls : cadLayout.cadStalls,
        stages: cadStages.length > 0 ? cadStages : cadLayout.stages,
        roads: cadRoads.length > 0 ? cadRoads : cadLayout.roads,
        gates: cadGates.length > 0 ? cadGates : cadLayout.gates,
        decorations: cadDecorations.length > 0 ? cadDecorations : cadLayout.decorations,
      };
      const layoutItems = convertFloorLayoutToLayoutItems(currentFloorLayout, stallTiers, "blueprint");
      const res = await fetch("/api/event-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveVenueBlueprint",
          blueprintId: overwriteSelected && selectedBlueprintId ? selectedBlueprintId : undefined,
          name: bpName,
          venueName: venueName.trim() || "Venue",
          venueLocation: area.trim() || "Pune",
          eventType: themeStyle,
          venueWidthFt,
          venueDepthFt: venueLengthFt,
          items: layoutItems,
          floorLayout: currentFloorLayout,
          stallTypes: stallTiers,
          passes: eventPassTiers.map((p) => ({
            name: p.name,
            price: Math.round((p.price || 0) * 100),
            quantity: p.quantity,
            description: p.description,
          })),
        }),
      });
      const json = await res.json();
      if (json.ok && json.data) {
        const listRes = await fetch("/api/event-planner").then((r) => r.json());
        if (Array.isArray(listRes?.blueprints)) {
          setSavedBlueprints(listRes.blueprints);
        }
        setSelectedBlueprintId(json.data.id);
        setBlueprintNotice(json.message || `Saved 2D layout "${bpName}" for future reuse!`);
      } else {
        setBlueprintNotice(json.message || "Could not save blueprint.");
      }
    } catch (err: any) {
      setBlueprintNotice(err?.message || "Failed to save blueprint.");
    } finally {
      setSavingBlueprint(false);
    }
  }

  function applyMagicSmartLayout(
    targetStyle: SmartLayoutStyleId = smartStyle,
    usePresetDefaults = false
  ) {
    const preset = SMART_LAYOUT_PRESETS.find((p) => p.id === targetStyle) || SMART_LAYOUT_PRESETS[0];
    const nextWidth = usePresetDefaults ? preset.defaultWidthFt : venueWidthFt;
    const nextLength = usePresetDefaults ? preset.defaultLengthFt : venueLengthFt;
    const nextStalls = usePresetDefaults ? preset.defaultStalls : smartStallCount;
    const nextFood = usePresetDefaults ? preset.defaultFoodBays : smartFoodCount;
    const nextGates = usePresetDefaults ? preset.defaultGates : smartGateCount;

    if (usePresetDefaults) {
      setSmartStyle(targetStyle);
      setVenueWidthFt(nextWidth);
      setVenueLengthFt(nextLength);
      setSmartStallCount(nextStalls);
      setSmartFoodCount(nextFood);
      setSmartGateCount(nextGates);
      setSmartIncludeStage(true);
      setSmartIncludeComfort(true);
    }

    const generated = generateSmartEventLayout({
      style: targetStyle,
      venueWidthFt: nextWidth,
      venueLengthFt: nextLength,
      stallCount: nextStalls,
      foodBayCount: nextFood,
      includeStage: usePresetDefaults ? true : smartIncludeStage,
      gateCount: nextGates,
      includeLoungeAndFacilities: usePresetDefaults ? true : smartIncludeComfort,
    });

    setCadStalls(generated.floorLayout.cadStalls || []);
    setCadStages(generated.floorLayout.stages || []);
    setCadRoads(generated.floorLayout.roads || []);
    setCadGates(generated.floorLayout.gates || []);
    setCadDecorations(generated.floorLayout.decorations || []);
    setCadLayout(generated.floorLayout);
    if (generated.stallTypes.length > 0) {
      setStallTiers(generated.stallTypes);
    }
    setBlueprintNameInput(preset.name);
    setCadVersion((v) => v + 1);
    setBlueprintNotice(
      `Generated "${preset.name}" (${generated.summary.stallsCount} stalls, ${generated.summary.stagesCount} stage, ${generated.summary.gatesCount} gates, ${generated.summary.decorCount} facilities)!`
    );
  }

  function handleAutoTidyCadStalls() {
    const source = cadStalls.length > 0 ? cadStalls : cadLayout.cadStalls || [];
    if (source.length === 0) {
      applyMagicSmartLayout(smartStyle, true);
      return;
    }
    const aligned = tidyAndAlignCadStalls(source, venueWidthFt, venueLengthFt);
    setCadStalls(aligned);
    setCadLayout((prev) => ({ ...prev, cadStalls: aligned }));
    setCadVersion((v) => v + 1);
    setBlueprintNotice(`Auto-aligned ${aligned.length} stalls cleanly into parallel aisles!`);
  }

  // Linked canonical EventPlan in /api/event-planner (unifies Event Suite, Roster, Gate Scanner & Publish)
  const [linkedPlanId, setLinkedPlanId] = useState<string | null>(null);
  const [linkedPlanData, setLinkedPlanData] = useState<FullEventPlanData | null>(null);
  const [syncingSuite, setSyncingSuite] = useState<boolean>(false);
  const [suiteSyncVersion, setSuiteSyncVersion] = useState<number>(0);
  const draftInitPromiseRef = useRef<Promise<string | null> | null>(null);

  // Dynamic Roster & Bookings State (backed by CAD stalls / stall tiers / linked plan)
  const [bookings, setBookings] = useState<BookingEntry[]>([]);
  const [bookingFilter, setBookingFilter] = useState<string>("all");
  const [showAssignModal, setShowAssignModal] = useState<boolean>(false);
  const [selectedStallForAssign, setSelectedStallForAssign] = useState<string>("");
  const [assignVendorName, setAssignVendorName] = useState<string>("");
  const [assignVendorPhone, setAssignVendorPhone] = useState<string>("");
  const [assignCategory, setAssignCategory] = useState<string>("Fashion & Lifestyle");
  const [assignAmount, setAssignAmount] = useState<string>("2500");
  const [assignPaymentStatus, setAssignPaymentStatus] = useState<"confirmed" | "advance">("confirmed");

  // Hydrate or generate unified stall roster whenever stall tiers, CAD stalls, or linked plan updates
  useEffect(() => {
    const tierPriceByCode = new Map<string, number>();
    const tierSizeByCode = new Map<string, string>();
    const tierZoneByCode = new Map<string, string>();
    for (const tier of stallTiers) {
      tierPriceByCode.set(tier.code.toUpperCase(), tier.price);
      tierSizeByCode.set(tier.code.toUpperCase(), tier.size);
      tierZoneByCode.set(tier.code.toUpperCase(), tier.name);
    }

    const planStallItems = linkedPlanData?.items?.filter((it) => it.kind === "stall") || [];
    const sourceStalls: BookingEntry[] =
      cadStalls.length > 0
        ? cadStalls.map((cs, idx) => {
          const prefix = cs.code.split("-")[0]?.toUpperCase() || "A";
          const planMatch = planStallItems.find((pi) => pi.id === cs.id || pi.label === cs.code);
          const fallbackFee = tierPriceByCode.get(prefix) ?? cs.price ?? 2500;
          const amountRs = planMatch?.price ? Math.round(planMatch.price / 100) : fallbackFee;
          const status: BookingEntry["status"] =
            planMatch?.status === "booked"
              ? (planMatch.paid || 0) >= (planMatch.price || 1)
                ? "confirmed"
                : "advance"
              : planMatch?.status === "reserved"
                ? "reserved"
                : cs.status === "booked"
                  ? "confirmed"
                  : cs.status === "reserved"
                    ? "reserved"
                    : "open";
          return {
            id: cs.id || `stall-${idx}`,
            stallCode: cs.code,
            sizeLabel: cs.sizeLabel || `${cs.width}×${cs.height} ft`,
            zone: cs.zone || tierZoneByCode.get(prefix) || "Exhibition Zone",
            vendorName: planMatch?.vendorName || (status === "open" ? "Vacant (Open for booking)" : cs.notes || "Reserved Stallholder"),
            vendorPhone: planMatch?.vendorPhone || "—",
            category: planMatch?.vendorCategory || (cs.food ? "Food & Beverages" : "Open Category"),
            amount: amountRs,
            status,
            checkedIn: Boolean(planMatch && (planMatch.paid || 0) > 0 && status === "confirmed"),
          };
        })
        : stallTiers.flatMap((tier) =>
          Array.from({ length: Math.max(0, tier.quantity || 0) }, (_, idx) => {
            const code = `${tier.code}-${String(idx + 1).padStart(2, "0")}`;
            const planMatch = planStallItems.find((pi) => pi.label === code);
            const existingLocal = bookings.find((b) => b.stallCode === code && b.status !== "open");
            if (existingLocal) return existingLocal;
            const status: BookingEntry["status"] =
              planMatch?.status === "booked"
                ? (planMatch.paid || 0) >= (planMatch.price || 1)
                  ? "confirmed"
                  : "advance"
                : planMatch?.status === "reserved"
                  ? "reserved"
                  : "open";
            return {
              id: planMatch?.id || `tier-${tier.id}-${idx + 1}`,
              stallCode: code,
              sizeLabel: tier.size || "10×10 ft",
              zone: tier.name,
              vendorName: planMatch?.vendorName || "Vacant (Open for booking)",
              vendorPhone: planMatch?.vendorPhone || "—",
              category: planMatch?.vendorCategory || (tier.food ? "Food & Beverages" : "All Categories"),
              amount: tier.price || 2500,
              status,
              checkedIn: false,
            };
          })
        );

    setBookings((prev) => {
      const prevMap = new Map(prev.map((b) => [b.stallCode, b]));
      return sourceStalls.map((entry) => {
        const local = prevMap.get(entry.stallCode);
        if (local && local.status !== "open" && entry.status === "open") {
          return { ...entry, ...local };
        }
        if (local && local.checkedIn) {
          return { ...entry, checkedIn: local.checkedIn };
        }
        return entry;
      });
    });

    if (!selectedStallForAssign && sourceStalls.length > 0) {
      const firstOpen = sourceStalls.find((s) => s.status === "open") || sourceStalls[0];
      setSelectedStallForAssign(firstOpen.stallCode);
      setAssignAmount(String(firstOpen.amount || 2500));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cadStalls, stallTiers, linkedPlanData]);

  // Read clone URL query params if present
  useEffect(() => {
    if (!searchParams) return;
    const qTitle = searchParams.get("title");
    const qVenue = searchParams.get("venue");
    const qArea = searchParams.get("area");
    const qDate = searchParams.get("date");
    if (qTitle) setTitle(qTitle);
    if (qVenue) setVenueName(qVenue);
    if (qArea) setArea(qArea);
    if (qDate) setDate(qDate);
  }, [searchParams]);

  // Ensure a canonical backend EventPlan exists and stays synced with /host/new state
  const ensureOrSyncLinkedPlan = useCallback(
    async (opts?: { forceCreate?: boolean }): Promise<string | null> => {
      setSyncingSuite(true);
      try {
        let targetId = linkedPlanId;
        if (!targetId && typeof window !== "undefined") {
          const cachedId = sessionStorage.getItem("gate_host_new_draft_plan_id");
          if (cachedId) {
            const checkRes = await fetch(`/api/event-planner?planId=${encodeURIComponent(cachedId)}`);
            if (checkRes.ok) {
              const checkJson = await checkRes.json();
              if (checkJson?.plan?.id) {
                targetId = checkJson.plan.id;
                setLinkedPlanId(targetId);
              }
            }
          }
        }

        if (!targetId) {
          if (!draftInitPromiseRef.current || opts?.forceCreate) {
            draftInitPromiseRef.current = (async () => {
              const templateId =
                themeStyle === "expo"
                  ? "expo"
                  : themeStyle === "night"
                    ? "food_fest"
                    : themeStyle === "concert" || themeStyle === "holi" || themeStyle === "dandiya"
                      ? "music_concert"
                      : "flea_market";
              const res = await fetch("/api/event-planner", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "createFromTemplate",
                  templateId,
                  name: title.trim() || "Untitled Event",
                }),
              });
              const json = await res.json();
              const newPlanId = json?.plan?.id || json?.data?.plan?.id || null;
              if (newPlanId && typeof window !== "undefined") {
                sessionStorage.setItem("gate_host_new_draft_plan_id", newPlanId);
              }
              return newPlanId;
            })();
          }
          targetId = await draftInitPromiseRef.current;
          if (!targetId) return null;
          setLinkedPlanId(targetId);
        }

        // Sync basic EventPlan metadata
        await fetch("/api/event-planner", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "savePlan",
            planId: targetId,
            patch: {
              name: title.trim() || "Untitled Event",
              location: `${venueName.trim()}${area.trim() ? `, ${area.trim()}` : ""}`,
              date,
              startTime: start,
              endTime: end,
              venueWidthFt,
              venueDepthFt: venueLengthFt,
              expectedAttendees: projectedTicketsCount,
            },
          }),
        });

        // Sync 2D Layout items if CAD stalls have been generated or edited
        const effectiveFloorLayout: FloorLayout = {
          ...cadLayout,
          venueWidthFt,
          venueLengthFt,
          cadStalls: cadStalls.length > 0 ? cadStalls : cadLayout.cadStalls,
          stages: cadStages.length > 0 ? cadStages : cadLayout.stages,
          roads: cadRoads.length > 0 ? cadRoads : cadLayout.roads,
          gates: cadGates.length > 0 ? cadGates : cadLayout.gates,
          decorations: cadDecorations.length > 0 ? cadDecorations : cadLayout.decorations,
        };

        if ((effectiveFloorLayout.cadStalls?.length || 0) > 0) {
          const layoutItems = convertFloorLayoutToLayoutItems(effectiveFloorLayout, stallTiers, targetId);
          // Merge existing vendor allocations from bookings into layoutItems
          const bookingByCode = new Map(bookings.map((b) => [b.stallCode, b]));
          const mergedItems = layoutItems.map((it) => {
            if (it.kind !== "stall") return it;
            const bk = bookingByCode.get(it.label);
            if (bk && bk.status !== "open") {
              return {
                ...it,
                status: bk.status === "reserved" ? ("reserved" as const) : ("booked" as const),
                vendorName: bk.vendorName,
                vendorPhone: bk.vendorPhone,
                vendorCategory: bk.category,
                price: (bk.amount || 2500) * 100,
                paid: bk.status === "confirmed" ? (bk.amount || 2500) * 100 : Math.round((bk.amount || 2500) * 50),
              };
            }
            return it;
          });
          await fetch("/api/event-planner", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "saveLayoutItems",
              planId: targetId,
              items: mergedItems,
            }),
          });
        }

        // Reload canonical FullEventPlanData
        const fullRes = await fetch(`/api/event-planner?planId=${encodeURIComponent(targetId)}`);
        if (fullRes.ok) {
          const fullJson = await fullRes.json();
          if (fullJson?.plan) {
            setLinkedPlanData(fullJson);
            setSuiteSyncVersion((v) => v + 1);
          }
        }
        return targetId;
      } catch {
        return linkedPlanId;
      } finally {
        setSyncingSuite(false);
      }
    },
    [
      linkedPlanId,
      themeStyle,
      title,
      venueName,
      area,
      date,
      start,
      end,
      venueWidthFt,
      venueLengthFt,
      projectedTicketsCount,
      cadLayout,
      cadStalls,
      cadStages,
      cadRoads,
      cadGates,
      cadDecorations,
      stallTiers,
      bookings,
    ]
  );

  // Sync Stall Tiers (Wizard Step 2) directly into 2D CAD Map
  function syncTiersToCadStalls() {
    const generatedStalls: CadStallItem[] = [];
    const marginX = 16;
    const gapFt = 4;
    let cursorX = marginX;
    let cursorY = 34;
    let rowMaxH = 10;

    for (const tier of stallTiers) {
      const parts = tier.size.match(/(\d+)\s*[×xX]\s*(\d+)/);
      const wFt = parts ? Math.max(6, parseInt(parts[1], 10)) : 10;
      const hFt = parts ? Math.max(6, parseInt(parts[2], 10)) : 10;
      const qty = Math.max(1, tier.quantity || 1);

      for (let idx = 1; idx <= qty; idx++) {
        if (cursorX + wFt > venueWidthFt - 14) {
          cursorX = marginX;
          cursorY += rowMaxH + gapFt + (cursorY < 75 && cursorY + rowMaxH > 65 ? 16 : 0);
          rowMaxH = hFt;
        }
        rowMaxH = Math.max(rowMaxH, hFt);
        generatedStalls.push({
          id: `cad-${tier.code}-${idx}`,
          code: `${tier.code}-${String(idx).padStart(2, "0")}`,
          zone: tier.name,
          zoneColor: tier.food ? "#D97706" : tier.power ? "#F59E0B" : "#E23744",
          width: wFt,
          height: hFt,
          sizeLabel: tier.size || `${wFt}×${hFt} ft`,
          price: tier.price || 2500,
          x: cursorX,
          y: Math.min(venueLengthFt - hFt - 6, cursorY),
          food: tier.food,
          power: tier.power,
          status: "open",
        });
        cursorX += wFt + gapFt;
      }
      // Start next tier cleanly on a new row
      cursorX = marginX;
      cursorY += rowMaxH + 10;
      rowMaxH = 10;
    }

    const gatesToUse: CadGateItem[] =
      cadGates.length > 0
        ? cadGates
        : [
          { id: "g-1", name: "Main Entry Gate 1", label: "Main Entry Gate 1", x: Math.round(venueWidthFt / 2) - 8, y: 0, width: 16, height: 5, type: "entry" },
          { id: "g-2", name: "East Plaza Gate 2", label: "East Plaza Gate 2", x: venueWidthFt - 5, y: Math.round(venueLengthFt / 2) - 8, width: 5, height: 16, type: "entry" },
          { id: "g-3", name: "Emergency Exit", label: "Emergency Exit", x: 0, y: Math.round(venueLengthFt * 0.72), width: 5, height: 14, type: "emergency" },
        ];
    const roadsToUse: CadRoadItem[] =
      cadRoads.length > 0
        ? cadRoads
        : [
          { id: "r-1", name: "Central Visitor Promenade", label: "Central Visitor Promenade", x: 12, y: 18, width: venueWidthFt - 24, height: 12 },
        ];

    setCadStalls(generatedStalls);
    setCadGates(gatesToUse);
    setCadRoads(roadsToUse);
    setCadLayout((prev) => ({
      ...prev,
      venueWidthFt,
      venueLengthFt,
      cadStalls: generatedStalls,
      gates: gatesToUse,
      roads: roadsToUse,
    }));
    setCadVersion((v) => v + 1);
    setBlueprintNotice(`Synced ${generatedStalls.length} stalls from Wizard Tiers onto your 2D CAD floor plan!`);
  }

  // Handle view switching cleanly with backend sync
  function handleSwitchView(nextView: ViewMode) {
    setViewMode(nextView);
    if (nextView === "cad" && cadStalls.length === 0) {
      syncTiersToCadStalls();
    }
    if (nextView === "event_suite" || nextView === "traffic" || nextView === "reports" || nextView === "bookings") {
      void ensureOrSyncLinkedPlan();
    }
  }

  // Venue Preset Selection Handler
  function handlePresetChange(presetId: string) {
    setSelectedPresetId(presetId);
    const p = VENUE_PRESETS.find((item) => item.id === presetId);
    if (!p) return;
    setVenueName(p.name);
    setArea(p.area);
    setKind(p.kind);
    setVenueWidthFt(p.widthFt);
    setVenueLengthFt(p.lengthFt);
    setCadLayout((prev) => ({
      ...prev,
      venuePreset: p.cadPreset,
      venueWidthFt: p.widthFt,
      venueLengthFt: p.lengthFt,
    }));
    setCadVersion((v) => v + 1);
  }

  // Financial Calculations (Unifies CAD stalls + Wizard tiers)
  const totalStallsCount = useMemo(() => {
    if (cadStalls.length > 0) return cadStalls.length;
    return stallTiers.reduce((acc, tier) => acc + (tier.quantity || 0), 0);
  }, [cadStalls.length, stallTiers]);

  const potentialStallsGross = useMemo(() => {
    if (cadStalls.length > 0 && bookings.length > 0) {
      return bookings.reduce((acc, b) => acc + (b.amount || 2500), 0);
    }
    return stallTiers.reduce((acc, tier) => acc + (tier.quantity || 0) * (tier.price || 0), 0);
  }, [cadStalls.length, bookings, stallTiers]);

  const effectiveTicketPrice = useMemo(() => {
    const paidTiers = eventPassTiers.filter((p) => (p.price || 0) > 0);
    if (ticketPrice > 0) return ticketPrice;
    if (paidTiers.length > 0) {
      return Math.round(paidTiers.reduce((s, p) => s + p.price, 0) / paidTiers.length);
    }
    return 0;
  }, [ticketPrice, eventPassTiers]);

  const projectedTicketGross = useMemo(
    () => projectedTicketsCount * effectiveTicketPrice,
    [projectedTicketsCount, effectiveTicketPrice]
  );

  const totalProjectedRevenue = useMemo(
    () => potentialStallsGross + projectedTicketGross,
    [potentialStallsGross, projectedTicketGross]
  );

  const totalProductionExpenses = useMemo(
    () => venueRentCost + soundProductionCost + securityStaffCost + marketingPromoCost + complianceNocCost,
    [venueRentCost, soundProductionCost, securityStaffCost, marketingPromoCost, complianceNocCost]
  );

  const netProjectedProfit = totalProjectedRevenue - totalProductionExpenses;
  const netMarginPercent = totalProjectedRevenue > 0 ? Math.round((netProjectedProfit / totalProjectedRevenue) * 100) : 0;

  // Average Stall Price for break-even calc
  const avgStallPrice = totalStallsCount > 0 ? potentialStallsGross / totalStallsCount : 2500;
  const breakEvenStallsNeeded = Math.min(
    totalStallsCount,
    Math.ceil(Math.max(0, totalProductionExpenses - projectedTicketGross) / Math.max(1, avgStallPrice))
  );
  const breakEvenOccupancyPercent = totalStallsCount > 0 ? Math.round((breakEvenStallsNeeded / totalStallsCount) * 100) : 0;

  // Realized stats from live bookings
  const bookedCount = bookings.filter((b) => b.status === "confirmed" || b.status === "advance").length;
  const totalRevenueCollected = useMemo(
    () =>
      bookings.reduce(
        (sum, b) => (b.status === "confirmed" ? sum + b.amount : b.status === "advance" ? sum + Math.round(b.amount * 0.3) : sum),
        0
      ),
    [bookings]
  );
  const totalBalanceDue = useMemo(
    () =>
      bookings.reduce(
        (sum, b) => (b.status === "advance" ? sum + Math.round(b.amount * 0.7) : sum),
        0
      ),
    [bookings]
  );

  // Add / Remove Stall Tier
  function addStallTier() {
    const nextCode = String.fromCharCode(65 + stallTiers.length);
    setStallTiers((prev) => [
      ...prev,
      {
        id: `row-${Date.now()}`,
        code: nextCode,
        name: `Zone ${nextCode} - Custom Stall Tier`,
        size: "10×10 ft",
        price: 3000,
        quantity: 4,
        includes: ["1 Banquet table", "2 Chairs", "5A socket"],
        power: true,
        food: false,
        maxPerCategory: 2,
      },
    ]);
  }

  function removeStallTier(id: string) {
    if (stallTiers.length <= 1) return;
    setStallTiers((prev) => prev.filter((t) => t.id !== id));
  }

  function updateTierField(id: string, fieldName: keyof StallType, val: unknown) {
    setStallTiers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, [fieldName]: val } : t))
    );
  }

  // Publish Event (works seamlessly for signed-in hosts AND guest/preview organizers via /api/event-planner fallback)
  async function submitPublish(openStudioAfter = false) {
    if (!permissionAttestation) {
      setNote("Please check the statutory permission & township NOC attestation in Step 5 before publishing.");
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const hostName = state.hostProfile.name.trim() || state.account?.name || "Event Organizer";
    if (!title.trim()) {
      setNote("Please enter an event title in Step 1 before publishing.");
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setPublishing(true);
    setNote(null);
    try {
      const activePlanId = await ensureOrSyncLinkedPlan();

      const venue = {
        id: newId("venue"),
        name: venueName.trim() || "Amanora Central Courtyard",
        kind,
        area: area.trim() || "Hadapsar",
        city: state.hostProfile.city.trim() || "Pune",
        address: `${venueName.trim()}, ${area.trim() || "Pune"}`,
        about: "Premier outdoor event courtyard and exhibition grounds.",
      };

      let slug = slugify(`${title}-${date}`);
      if (events.some((event) => event.slug === slug)) slug = `${slug}-${newId("x").slice(-4)}`;
      const id = newId("mkt");

      const activeBlueprint = savedBlueprints.find((b) => b.id === selectedBlueprintId);
      const updatedHalls = snapshotActiveHall();
      const finalFloorLayout: FloorLayout = {
        venuePreset: kind === "mall" ? "amanora_mall" : "society_lawn",
        layoutName: blueprintNameInput.trim() || cadLayout.layoutName || `${venue.name} 2D Layout`,
        blueprintId: activeBlueprint?.id || cadLayout.blueprintId,
        blueprintName: activeBlueprint?.name || cadLayout.blueprintName,
        linkedPlanId: activePlanId || undefined,
        walkwayLabel: cadLayout.walkwayLabel || "Central Visitor Promenade",
        venueWidthFt,
        venueLengthFt,
        cadStalls: cadStalls.length > 0 ? cadStalls : cadLayout.cadStalls,
        stages: cadStages.length > 0 ? cadStages : cadLayout.stages,
        roads: cadRoads.length > 0 ? cadRoads : cadLayout.roads,
        gates: cadGates.length > 0 ? cadGates : cadLayout.gates,
        decorations: cadDecorations.length > 0 ? cadDecorations : cadLayout.decorations,
        halls: updatedHalls.length > 1 ? updatedHalls : undefined,
      };

      const isSignedInHost =
        Boolean(state.account) && (state.account?.role === "host" || state.account?.role === "admin");

      if (!isSignedInHost && activePlanId) {
        // Guest / preview organizer path: publish cleanly via /api/event-planner
        const pubRes = await fetch("/api/event-planner", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "publishPlanToLiveEvent",
            planId: activePlanId,
            title: title.trim(),
            date,
            start,
            end,
          }),
        });
        const pubJson = await pubRes.json();
        if (!pubJson.ok) {
          setNote(pubJson.message || "Could not publish event. Log in as a Host or retry.");
          if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        const targetSlug = pubJson.eventSlug || pubJson.data?.eventSlug || slug;
        router.push(openStudioAfter ? `/studio?type=host&slug=${targetSlug}` : `/events/${targetSlug}`);
        return;
      }

      const seriesCount =
        recurrenceCadence === "weekly_8" ? 8 : recurrenceCadence === "weekly_4" ? 4 : 1;
      const seriesId = seriesCount > 1 ? `series_${slug}` : undefined;
      let firstPublishedSlug = slug;
      const verifiedDocsSummary =
        complianceDocs.length > 0
          ? `Verified Compliance Clearances (${complianceDocs.length}): ${complianceDocs.map((d) => d.title).slice(0, 4).join(", ")}.`
          : "Host confirmed ground permission, fire safety, and municipal compliance.";

      for (let editionIdx = 0; editionIdx < seriesCount; editionIdx += 1) {
        const editionDate = editionIdx === 0 ? date : addCalendarDays(date, editionIdx * 7);
        const editionTitle =
          seriesCount > 1 ? `${title.trim()} · Week ${editionIdx + 1}` : title.trim();
        const editionSlug =
          seriesCount > 1 ? `${slug}-w${editionIdx + 1}` : slug;
        const editionId = editionIdx === 0 ? id : `${id}-w${editionIdx + 1}`;
        if (editionIdx === 0) firstPublishedSlug = editionSlug;

        let editionFloorLayout = finalFloorLayout;
        if (editionIdx > 0 && finalFloorLayout?.linkedPlanId) {
          try {
            const dupRes = await fetch("/api/event-planner", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "duplicatePlan",
                planId: finalFloorLayout.linkedPlanId,
                newName: editionTitle,
                newDate: editionDate,
              }),
            });
            const dupJson = (await dupRes.json()) as { ok?: boolean; data?: { id?: string } };
            editionFloorLayout = {
              ...finalFloorLayout,
              linkedPlanId: dupJson.ok && dupJson.data?.id ? dupJson.data.id : undefined,
            };
          } catch {
            editionFloorLayout = { ...finalFloorLayout, linkedPlanId: undefined };
          }
        }

        const baseEvent: MarketEvent = {
          id: editionId,
          slug: editionSlug,
          title: editionTitle,
          theme: themeStyle,
          summary: `${venue.name} is hosting ${editionTitle} on ${editionDate}. Explore the 2D visual layout, choose your stall or book attendee passes with FCFS lock.`,
          venue,
          host: {
            id: state.account?.hostId || "host_you",
            name: hostName,
            kind: state.hostProfile.kind,
            rating: 4.9,
            eventsHosted: events.filter((item) => item.host.id === "host_you").length + editionIdx + 1,
            verified: true,
          },
          date: editionDate,
          start,
          end,
          setup: setupWindow,
          teardown: teardownWindow,
          footfall: footfallEstimate,
          expectedBuyers: 120,
          entryNote: ingressNote.trim(),
          rules: [
            "One primary business category per stall allocation.",
            "Strict adherence to ingress and egress timings.",
            "All electrical connections must comply with 5A/15A socket safety quotas.",
            verifiedDocsSummary,
          ],
          board: [],
          stallTypes: stallTiers,
          passes: eventPassTiers,
          shows: [],
          policy: STANDARD_POLICY,
          series: seriesId,
          seriesLabel: seriesCount > 1 ? `Weekly Series (${seriesCount} Editions)` : undefined,
          roster: [],
          fcfsEnabled: true,
          recurrence: {
            cadence: seriesCount > 1 ? "weekly" : "single",
            seriesCount,
            seriesId,
          },
          floorLayout: editionFloorLayout,
        };

        const event: MarketEvent = {
          ...baseEvent,
          websiteConfig: buildSyncedEventWebsiteConfig({
            event: baseEvent,
            passes: eventPassTiers,
          }),
        };

        const result = await publish(event, venue);
        if (!result.ok) {
          setNote(result.message);
          if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
      }
      router.push(openStudioAfter ? `/studio?type=host&slug=${firstPublishedSlug}` : `/events/${firstPublishedSlug}`);
    } catch (err: any) {
      setNote(err?.message || "Failed to publish event. Please try again.");
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setPublishing(false);
    }
  }

  // Filtered Bookings for Table
  const filteredBookings = useMemo(() => {
    if (bookingFilter === "all") return bookings;
    return bookings.filter((b) => b.status === bookingFilter);
  }, [bookings, bookingFilter]);

  async function handleAssignVendor() {
    if (!assignVendorName.trim() || !selectedStallForAssign) return;
    const parsedAmt = parseInt(assignAmount, 10) || 2500;
    const nextVendor = assignVendorName.trim();
    const nextPhone = assignVendorPhone.trim() || "+91 98000 00000";

    setBookings((prev) =>
      prev.map((b) =>
        b.stallCode === selectedStallForAssign
          ? {
            ...b,
            vendorName: nextVendor,
            vendorPhone: nextPhone,
            category: assignCategory,
            amount: parsedAmt,
            status: assignPaymentStatus,
          }
          : b
      )
    );

    // Reflect allocation directly onto 2D CAD stalls
    setCadStalls((prev) =>
      prev.map((cs) =>
        cs.code === selectedStallForAssign
          ? {
            ...cs,
            status: "booked",
            notes: nextVendor,
          }
          : cs
      )
    );

    // Persist to backend EventPlan item if linked
    if (linkedPlanId) {
      const targetItem = linkedPlanData?.items?.find(
        (it) => it.kind === "stall" && it.label === selectedStallForAssign
      );
      if (targetItem) {
        await fetch("/api/event-planner", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "updateStallBooking",
            planId: linkedPlanId,
            itemId: targetItem.id,
            input: {
              status: "booked",
              vendorName: nextVendor,
              vendorPhone: nextPhone,
              vendorCategory: assignCategory,
              price: parsedAmt * 100,
              paid: assignPaymentStatus === "confirmed" ? parsedAmt * 100 : Math.round(parsedAmt * 30),
            },
          }),
        }).catch(() => null);
        await ensureOrSyncLinkedPlan();
      }
    }

    setShowAssignModal(false);
    setAssignVendorName("");
    setAssignVendorPhone("");
  }

  return (
    <div className="min-h-screen bg-[#FCF7EF] text-slate-900 flex flex-col font-sans">
      {/* 1. TOP NAVBAR */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md text-slate-900 border-b border-[#ECE5D8] shadow-xs">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 min-h-[60px] py-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <Link href="/host" className="flex items-center gap-2.5 font-bold tracking-tight shrink-0">
              <BrandLogo variant="mark" size="md" className="w-8 h-8 shadow-xs" />
              <div className="flex flex-col leading-tight whitespace-nowrap">
                <span className="font-bold text-slate-900 text-sm">Gate Event Studio</span>
                <span className="text-[10px] text-slate-500 font-mono tracking-wider uppercase">
                  Host Launchpad
                </span>
              </div>
            </Link>

            <span className="hidden 2xl:inline-block h-4 w-px bg-slate-200 mx-1 shrink-0" />

            <div className="hidden 2xl:flex items-center gap-2 text-xs whitespace-nowrap">
              <span className="text-slate-500">Event:</span>
              <span className="text-slate-900 font-semibold truncate max-w-[190px]">{title}</span>
              <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-mono font-semibold text-emerald-700">
                {totalStallsCount} Stalls · {inr(potentialStallsGross)}
              </span>
            </div>
          </div>

          {/* Navigation Mode Switcher & Quick Launch */}
          <div className="flex items-center gap-2 text-xs shrink-0">
            <div className="hidden lg:flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => handleSwitchView("wizard")}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${viewMode === "wizard" ? "bg-gradient-to-r from-[#C81E2B] to-[#E23744] text-white font-bold shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                1. Wizard
              </button>
              <button
                type="button"
                onClick={() => handleSwitchView("cad")}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${viewMode === "cad" ? "bg-gradient-to-r from-[#C81E2B] to-[#E23744] text-white font-bold shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                2. 2D CAD
              </button>
              <button
                type="button"
                onClick={() => handleSwitchView("event_suite")}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 whitespace-nowrap ${viewMode === "event_suite"
                    ? "bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white font-bold shadow-sm shadow-orange-500/20"
                    : "bg-gradient-to-r from-[#FFF1F2] to-[#FFF7ED] text-[#9A3412] border border-[#FDBA74]/50 hover:from-[#FFE4E6] hover:to-[#FFEDD5] font-semibold"
                  }`}
              >
                <SuiteIcon name="sparkles" className="w-3.5 h-3.5" />
                <span>Event Suite</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchView("bookings")}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${viewMode === "bookings" ? "bg-gradient-to-r from-[#C81E2B] to-[#E23744] text-white font-bold shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                3. Bookings ({bookedCount})
              </button>
              <button
                type="button"
                onClick={() => handleSwitchView("traffic")}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${viewMode === "traffic" ? "bg-gradient-to-r from-[#C81E2B] to-[#E23744] text-white font-bold shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                4. Gate Scan
              </button>
              <button
                type="button"
                onClick={() => handleSwitchView("reports")}
                className={`px-2.5 py-1.5 rounded-lg font-medium transition whitespace-nowrap ${viewMode === "reports" ? "bg-gradient-to-r from-[#C81E2B] to-[#E23744] text-white font-bold shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                5. GST Audit
              </button>
            </div>

            <button
              type="button"
              disabled={publishing}
              onClick={() => submitPublish(false)}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#C81E2B] via-[#E23744] to-[#F43F5E] hover:from-[#B81D2A] hover:via-[#CB202D] hover:to-[#E11D48] text-white text-xs font-bold transition shadow-sm shadow-rose-500/20 disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <span>{publishing ? "Publishing…" : syncingSuite ? "Syncing…" : "Publish & Go Live"}</span>
              {!publishing && !syncingSuite && <SuiteIcon name="arrowUpRight" className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Clean Event Status Strip (shown below navbar cleanly on desktop < 2xl without crowding header) */}
        <div className="hidden lg:flex 2xl:hidden bg-[#FCF7EF] border-t border-[#ECE5D8] px-6 py-1.5">
          <div className="max-w-[1440px] mx-auto w-full flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-slate-500 font-medium">Current Event:</span>
              <span className="font-bold text-slate-900 truncate">{title}</span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600 truncate">{venueName}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-mono font-semibold text-emerald-700">
                {totalStallsCount} Stalls · {inr(potentialStallsGross)} Cap
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* 2. SUB-HEADER FOR MOBILE / VIEW SELECTION */}
      <div className="lg:hidden bg-slate-50 border-b border-slate-200 px-4 py-2 flex items-center justify-between overflow-x-auto gap-2">
        <button
          type="button"
          onClick={() => handleSwitchView("wizard")}
          className={`px-2.5 py-1 text-xs rounded whitespace-nowrap ${viewMode === "wizard" ? "bg-[#E23744] text-white font-bold" : "text-slate-600 hover:text-slate-900"
            }`}
        >
          Wizard
        </button>
        <button
          type="button"
          onClick={() => handleSwitchView("cad")}
          className={`px-2.5 py-1 text-xs rounded whitespace-nowrap ${viewMode === "cad" ? "bg-[#E23744] text-white font-bold" : "text-slate-600 hover:text-slate-900"
            }`}
        >
          2D CAD
        </button>
        <button
          type="button"
          onClick={() => handleSwitchView("event_suite")}
          className={`px-2.5 py-1 text-xs rounded whitespace-nowrap inline-flex items-center gap-1 ${viewMode === "event_suite" ? "bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white font-bold shadow-2xs" : "bg-gradient-to-r from-[#FFF1F2] to-[#FFF7ED] text-[#9A3412] border border-[#FDBA74]/50 font-bold"
            }`}
        >
          <SuiteIcon name="sparkles" className="w-3 h-3" />
          <span>Event Suite</span>
        </button>
        <button
          type="button"
          onClick={() => handleSwitchView("bookings")}
          className={`px-2.5 py-1 text-xs rounded whitespace-nowrap ${viewMode === "bookings" ? "bg-[#E23744] text-white font-bold" : "text-slate-600 hover:text-slate-900"
            }`}
        >
          Bookings ({bookedCount})
        </button>
        <button
          type="button"
          onClick={() => handleSwitchView("traffic")}
          className={`px-2.5 py-1 text-xs rounded whitespace-nowrap ${viewMode === "traffic" ? "bg-[#E23744] text-white font-bold" : "text-slate-600 hover:text-slate-900"
            }`}
        >
          Gate Scan
        </button>
        <button
          type="button"
          onClick={() => handleSwitchView("reports")}
          className={`px-2.5 py-1 text-xs rounded whitespace-nowrap ${viewMode === "reports" ? "bg-[#E23744] text-white font-bold" : "text-slate-600 hover:text-slate-900"
            }`}
        >
          GST Audit
        </button>
      </div>

      {/* 3. MAIN WORKSPACE CONTAINER */}
      <main
        className={`flex-1 w-full mx-auto space-y-4 ${viewMode === "cad" ? "max-w-[1640px] px-3 sm:px-6 py-4" : "max-w-7xl px-4 sm:px-6 py-6 space-y-6"
          }`}
      >
        {note && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold text-rose-800 flex items-center justify-between">
            <span>{note}</span>
            <button type="button" onClick={() => setNote(null)} className="text-rose-700 hover:text-rose-900">
              ✕
            </button>
          </div>
        )}

        {/* VIEW 1: CREATION WIZARD */}
        {viewMode === "wizard" && (
          <div className="space-y-6">
            {/* EVENT MANAGEMENT SUITE PROMO BANNER */}
            <div className="bg-gradient-to-r from-[#FFF5F5] via-white to-[#FFFBEB] rounded-2xl p-4 sm:p-5 text-slate-900 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 border border-[#F3D8C8]">
              <div className="flex items-center gap-3.5">
                <span className="p-3 bg-gradient-to-br from-[#FFF0F1] to-[#FFF7ED] border border-[#FDBA74]/50 rounded-2xl shrink-0 shadow-2xs text-[#E23744]">
                  <SuiteIcon name="festival" className="w-6 h-6" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gradient-to-r from-[#FFF0F1] to-[#FEF3C7] text-[#C81E2B] border border-[#FDBA74]/60">
                      Unified Event Suite
                    </span>
                    <h3 className="font-bold text-sm sm:text-base text-slate-900">Complete Event Management Suite</h3>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 max-w-2xl">
                    Synced live with &ldquo;{title}&rdquo; — open to-scale 2D venue CAD, visitor passes, POS ticket sales, P&amp;L balance sheets, vendor operations, and 10-point safety checklists.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleSwitchView("event_suite")}
                className="px-5 py-2.5 bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] hover:from-[#CB202D] hover:via-[#C2410C] hover:to-[#B45309] text-white rounded-xl text-xs font-bold transition shadow-sm shadow-orange-500/20 whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer active:scale-[0.98]"
              >
                <span>{syncingSuite ? "Syncing Suite…" : "Launch Event Suite"}</span>
                <span>→</span>
              </button>
            </div>

            {/* STEP PROGRESS BAR */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {[
                  { step: 1, label: "Identity & Ingress", desc: "Venue, Date & Logistics" },
                  { step: 2, label: "Stalls & Quotas", desc: "Tiers, Sizes & Category Caps" },
                  { step: 3, label: "Amenities & Power", desc: "Tables, Chairs & 5A/15A" },
                  { step: 4, label: "P&L Break-Even", desc: "Production Cost vs Gross" },
                  { step: 5, label: "Compliance & NOC", desc: "Police NOC & Fire Clearances" },
                ].map((item) => {
                  const isActive = wizardStep === item.step;
                  const isDone = wizardStep > item.step;
                  return (
                    <button
                      key={item.step}
                      type="button"
                      onClick={() => setWizardStep(item.step as WizardStep)}
                      className={`text-left p-3 rounded-xl border transition flex items-start gap-3 ${isActive
                          ? "border-[#E23744] bg-red-50/50"
                          : isDone
                            ? "border-emerald-200 bg-emerald-50/40 text-slate-700"
                            : "border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300"
                        }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${isActive
                            ? "bg-[#E23744] text-white"
                            : isDone
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-200 text-slate-600"
                          }`}
                      >
                        {isDone ? "✓" : item.step}
                      </div>
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-bold truncate ${isActive ? "text-[#E23744]" : isDone ? "text-emerald-900" : "text-slate-700"
                            }`}
                        >
                          {item.label}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* STEP 1: IDENTITY & INGRESS LOGISTICS */}
            {wizardStep === 1 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
                <div className="border-b border-slate-200 pb-4">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E23744]">
                    Step 1 of 5 · Event Fundamentals
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-1">Event Identity, Venue &amp; Ingress Logistics</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Define the core event identity, reuse a saved 2D venue layout blueprint (stalls, stage, gates &amp; passes), or customize a new ground setup.
                  </p>
                </div>

                {/* REUSABLE 2D VENUE LAYOUT PICKER */}
                <div className="rounded-2xl border border-[#ECE5D8] bg-gradient-to-br from-[#FCF7EF] via-white to-[#FFF7ED] p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <SuiteIcon name="blueprint" className="w-3.5 h-3.5 text-[#EA580C]" />
                        <span>Reuse or Modify Saved 2D Venue Blueprint (Same Place / Past Setup)</span>
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Load pre-designed stalls, main stage, entry/exit gates, and visitor passes into this event cleanly, then adjust in the 2D CAD Studio.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSwitchView("cad")}
                      className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 hover:from-[#FFE4E6] hover:via-[#FFEDD5] hover:to-[#FDE68A]/80 text-[#9A3412] border border-[#FDBA74]/60 text-xs font-bold transition whitespace-nowrap self-start sm:self-auto shadow-2xs cursor-pointer"
                    >
                      Open 2D CAD Studio →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
                    <select
                      className={`${field} bg-white`}
                      value={selectedBlueprintId}
                      onChange={(e) => applySavedBlueprintOrEvent(e.target.value)}
                    >
                      <option value="">-- Select a Saved 2D Venue Blueprint or Past Event Setup --</option>
                      {savedBlueprints.length > 0 && (
                        <optgroup label="Saved Reusable 2D Blueprints">
                          {savedBlueprints.map((bp) => (
                            <option key={bp.id} value={bp.id}>
                              Blueprint: {bp.name} ({bp.venueWidthFt}×{bp.venueDepthFt} ft · {bp.items.filter((i) => i.kind === "stall").length} stalls, {bp.passes.length} passes)
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label="Clone 2D Setup from Past / Live Events">
                        {uniquePastEvents.map((ev) => (
                          <option key={ev.id} value={`event:${ev.slug}`}>
                            Event: {ev.title} ({ev.venue.name} · {ev.floorLayout?.cadStalls?.length || ev.stallTypes.reduce((a, s) => a + s.quantity, 0)} stalls)
                          </option>
                        ))}
                      </optgroup>
                    </select>
                    {selectedBlueprintId && (
                      <button
                        type="button"
                        onClick={() => setViewMode("cad")}
                        className="px-3.5 py-2 rounded-xl border border-[#E23744]/30 bg-white text-[#E23744] text-xs font-bold hover:bg-[#FFF0F1] transition"
                      >
                        Modify Loaded Layout ✎
                      </button>
                    )}
                  </div>
                  {blueprintNotice && (
                    <p className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                      ✓ {blueprintNotice}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-slate-700">Event Title &amp; Edition</label>
                    <input
                      type="text"
                      className={`${field} mt-1`}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Sunday Sunset Flea & Exhibition"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Theme &amp; Market Style</label>
                    <select
                      className={`${field} mt-1`}
                      value={themeStyle}
                      onChange={(e) => setThemeStyle(e.target.value as Theme)}
                    >
                      <option value="weekly">Weekly Sunday Flea &amp; Farmers Market</option>
                      <option value="expo">B2B Trade &amp; Industrial Expo</option>
                      <option value="holi">Holi Rangotsav &amp; Music Festival</option>
                      <option value="dandiya">Dandiya &amp; Garba Navratri Night</option>
                      <option value="diwali">Diwali Mela &amp; Festive Bazaar</option>
                      <option value="concert">Live Concert &amp; Arena Show</option>
                      <option value="night">Evening Sunset &amp; Night Food Festival</option>
                      <option value="society">Township Society Pop-Up &amp; Bazaar</option>
                      <option value="corporate">Corporate Tech Park Bazaar (Midweek)</option>
                      <option value="winter">Festive Artisan &amp; Handloom Carnival</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Venue Preset</label>
                    <select
                      className={`${field} mt-1`}
                      value={selectedPresetId}
                      onChange={(e) => handlePresetChange(e.target.value)}
                    >
                      {VENUE_PRESETS.map((vp) => (
                        <option key={vp.id} value={vp.id}>
                          {vp.name} ({vp.area}) · {vp.widthFt}×{vp.lengthFt} ft
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Venue Commercial Name</label>
                    <input
                      type="text"
                      className={`${field} mt-1`}
                      value={venueName}
                      onChange={(e) => setVenueName(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Township / Area Location</label>
                    <input
                      type="text"
                      className={`${field} mt-1`}
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Event Scheduled Date</label>
                    <input
                      type="date"
                      className={`${field} mt-1`}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Series / Recurring Schedule</label>
                    <select
                      className={`${field} mt-1`}
                      value={recurrenceCadence}
                      onChange={(e) => setRecurrenceCadence(e.target.value as "single" | "weekly_4" | "weekly_8")}
                    >
                      <option value="single">Single Event Date</option>
                      <option value="weekly_4">Weekly Flea Series (Auto-Create Next 4 Weeks)</option>
                      <option value="weekly_8">Weekly Flea Series (Auto-Create Next 8 Weeks)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Public Open Time</label>
                      <input
                        type="time"
                        className={`${field} mt-1`}
                        value={start}
                        onChange={(e) => setStart(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Public Close Time</label>
                      <input
                        type="time"
                        className={`${field} mt-1`}
                        value={end}
                        onChange={(e) => setEnd(e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Stallholder Setup / Ingress Window</label>
                    <input
                      type="text"
                      className={`${field} mt-1`}
                      value={setupWindow}
                      onChange={(e) => setSetupWindow(e.target.value)}
                      placeholder="e.g. 08:00 AM - 11:30 AM"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Teardown &amp; Egress Window</label>
                    <input
                      type="text"
                      className={`${field} mt-1`}
                      value={teardownWindow}
                      onChange={(e) => setTeardownWindow(e.target.value)}
                      placeholder="e.g. 10:30 PM - 12:00 AM"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-slate-700">
                      Loading Dock, Service Ramp &amp; Ingress Instructions
                    </label>
                    <textarea
                      rows={2}
                      className={`${field} mt-1`}
                      value={ingressNote}
                      onChange={(e) => setIngressNote(e.target.value)}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-slate-700">Expected Public Footfall</label>
                    <input
                      type="text"
                      className={`${field} mt-1`}
                      value={footfallEstimate}
                      onChange={(e) => setFootfallEstimate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-slate-200">
                  <span className="text-xs text-slate-500">Plot Footprint: {venueWidthFt}×{venueLengthFt} ft ({(venueWidthFt * venueLengthFt).toLocaleString()} sqft)</span>
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="px-5 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <span>Next: Stalls &amp; Category Quotas →</span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: STALLS INVENTORY & CATEGORY QUOTAS */}
            {wizardStep === 2 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
                <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E23744]">
                      Step 2 of 5 · Inventory &amp; Curation
                    </span>
                    <h2 className="text-xl font-bold text-slate-900 mt-1">Stall Inventory, Dimensions &amp; Category Quotas</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Configure stall sizes, rental pricing, and enforce strict category caps to guarantee variety and avoid vendor cannibalization.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => {
                        syncTiersToCadStalls();
                        setViewMode("cad");
                      }}
                      className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 hover:from-[#FFE4E6] hover:via-[#FFEDD5] hover:to-[#FDE68A]/80 border border-[#FDBA74]/60 text-[#9A3412] text-xs font-bold transition inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                      <SuiteIcon name="cad" className="w-3.5 h-3.5 text-[#EA580C]" />
                      <span>Sync Tiers → 2D CAD Map</span>
                    </button>
                    <button
                      type="button"
                      onClick={addStallTier}
                      className="px-3.5 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition"
                    >
                      + Add Stall Tier
                    </button>
                  </div>
                </div>

                {/* STALL TIERS LIST */}
                <div className="space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Configured Stall Tiers ({stallTiers.length})</p>
                  <div className="grid gap-3">
                    {stallTiers.map((tier) => (
                      <div
                        key={tier.id}
                        className="rounded-xl border border-slate-200 p-4 bg-slate-50 hover:border-slate-300 transition space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded bg-[#E23744] text-white font-mono text-xs font-bold flex items-center justify-center">
                              {tier.code}
                            </span>
                            <input
                              type="text"
                              value={tier.name}
                              onChange={(e) => updateTierField(tier.id, "name", e.target.value)}
                              className="font-bold text-sm text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-[#E23744] focus:outline-hidden px-1"
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-slate-600">
                              Subtotal: {inr((tier.quantity || 0) * (tier.price || 0))}
                            </span>
                            {stallTiers.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeStallTier(tier.id)}
                                className="text-slate-400 hover:text-rose-600 text-xs font-bold px-1"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                          <div>
                            <label className="text-slate-500 font-medium">Dimensions</label>
                            <input
                              type="text"
                              value={tier.size}
                              onChange={(e) => updateTierField(tier.id, "size", e.target.value)}
                              className={`${field} mt-1`}
                            />
                          </div>
                          <div>
                            <label className="text-slate-500 font-medium">Stall Fee (₹)</label>
                            <input
                              type="number"
                              value={tier.price}
                              onChange={(e) => updateTierField(tier.id, "price", parseInt(e.target.value, 10) || 0)}
                              className={`${field} mt-1 font-bold`}
                            />
                          </div>
                          <div>
                            <label className="text-slate-500 font-medium">Total Quantity</label>
                            <input
                              type="number"
                              value={tier.quantity}
                              onChange={(e) => updateTierField(tier.id, "quantity", parseInt(e.target.value, 10) || 0)}
                              className={`${field} mt-1 font-bold`}
                            />
                          </div>
                          <div>
                            <label className="text-slate-500 font-medium">Max per Category</label>
                            <input
                              type="number"
                              value={tier.maxPerCategory}
                              onChange={(e) => updateTierField(tier.id, "maxPerCategory", parseInt(e.target.value, 10) || 1)}
                              className={`${field} mt-1`}
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={tier.power}
                              onChange={(e) => updateTierField(tier.id, "power", e.target.checked)}
                              className="rounded text-[#E23744]"
                            />
                            <span className="font-medium text-slate-700">Dedicated Power Point</span>
                          </label>

                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={tier.food}
                              onChange={(e) => updateTierField(tier.id, "food", e.target.checked)}
                              className="rounded text-[#E23744]"
                            />
                            <span className="font-medium text-slate-700">Food / Live Cooking Approved</span>
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* EVENT VISITOR PASSES & TICKETING TIERS */}
                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Visitor Passes &amp; Entry Tiers ({eventPassTiers.length})
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Pre-configure attendee passes (Free Entry, Holi Splash Pass, VIP Lounge) — synced directly into your Event Website and reusable blueprints.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setEventPassTiers((prev) => [
                          ...prev,
                          {
                            id: `pass-${Date.now()}`,
                            name: "Early Bird Festival Pass",
                            price: 199,
                            quantity: 200,
                            description: "Full venue entry + live stage zone access.",
                          },
                        ])
                      }
                      className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 hover:from-[#FFE4E6] hover:via-[#FFEDD5] hover:to-[#FDE68A]/80 border border-[#FDBA74]/60 text-[#9A3412] text-xs font-bold transition self-start sm:self-auto shadow-2xs cursor-pointer"
                    >
                      + Add Visitor Pass Tier
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {eventPassTiers.map((passTier) => (
                      <div key={passTier.id} className="rounded-xl border border-slate-200 p-3.5 bg-slate-50 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            value={passTier.name}
                            onChange={(e) =>
                              setEventPassTiers((prev) =>
                                prev.map((p) => (p.id === passTier.id ? { ...p, name: e.target.value } : p))
                              )
                            }
                            className="font-bold text-slate-900 bg-white border border-slate-200 rounded-lg px-2.5 py-1 flex-1"
                          />
                          {eventPassTiers.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setEventPassTiers((prev) => prev.filter((p) => p.id !== passTier.id))}
                              className="text-slate-400 hover:text-rose-600 font-bold px-1.5"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[11px] text-slate-500 font-medium">Pass Price (₹ · 0 = Free)</label>
                            <input
                              type="number"
                              min={0}
                              value={passTier.price}
                              onChange={(e) =>
                                setEventPassTiers((prev) =>
                                  prev.map((p) =>
                                    p.id === passTier.id ? { ...p, price: parseInt(e.target.value, 10) || 0 } : p
                                  )
                                )
                              }
                              className={`${field} mt-0.5 font-bold`}
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-slate-500 font-medium">Quota / Qty</label>
                            <input
                              type="number"
                              min={1}
                              value={passTier.quantity}
                              onChange={(e) =>
                                setEventPassTiers((prev) =>
                                  prev.map((p) =>
                                    p.id === passTier.id ? { ...p, quantity: parseInt(e.target.value, 10) || 1 } : p
                                  )
                                )
                              }
                              className={`${field} mt-0.5 font-bold`}
                            />
                          </div>
                        </div>
                        <input
                          type="text"
                          value={passTier.description}
                          onChange={(e) =>
                            setEventPassTiers((prev) =>
                              prev.map((p) => (p.id === passTier.id ? { ...p, description: e.target.value } : p))
                            )
                          }
                          placeholder="Pass perks & gate instructions"
                          className={`${field} text-[11px]`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* CATEGORY CURATION QUOTA CONTROLS */}
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                      !
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-amber-900">Event-Wide Category Exclusivity &amp; Balance Quotas</h4>
                      <p className="text-[11px] text-amber-800 mt-0.5">
                        Flea market visitors dislike having 8 jewellery stalls next to each other. Capping category counts ensures balanced curation and higher sales per stallholder.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                    {Object.entries(categoryQuotas).map(([cat, max]) => (
                      <div key={cat} className="bg-white rounded-lg p-2.5 border border-amber-200 text-xs">
                        <span className="text-[11px] font-semibold text-slate-700 block truncate">{cat}</span>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-slate-400">Max Stalls:</span>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={max}
                            onChange={(e) =>
                              setCategoryQuotas((prev) => ({
                                ...prev,
                                [cat]: parseInt(e.target.value, 10) || 1,
                              }))
                            }
                            className="w-12 px-1.5 py-0.5 rounded border border-slate-300 font-bold text-center text-slate-900 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition"
                  >
                    ← Back: Identity &amp; Ingress
                  </button>
                  <button
                    type="button"
                    onClick={() => setWizardStep(3)}
                    className="px-5 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <span>Next: Amenities &amp; Power Inclusions →</span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: AMENITIES & POWER INCLUSIONS */}
            {wizardStep === 3 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
                <div className="border-b border-slate-200 pb-4">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E23744]">
                    Step 3 of 5 · Ground Provisioning
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-1">Stall Amenities &amp; Electrical Load Specifications</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Avoid day-of-event chaos by explicitly setting what furniture, electrical sockets, and passes are supplied with each stall.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {/* Furniture Inclusions */}
                  <div className="rounded-xl border border-slate-200 p-4 bg-slate-50 space-y-3">
                    <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900">Standard Furniture Provision</h3>

                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-slate-200">
                        <div>
                          <strong className="text-slate-900 block">Tables Included per Stall</strong>
                          <span className="text-[11px] text-slate-500">6×2.5 ft commercial folding banquet table with skirt</span>
                        </div>
                        <select
                          className="px-2.5 py-1 rounded border border-slate-300 text-xs font-bold"
                          value={tableCountPerStall}
                          onChange={(e) => setTableCountPerStall(parseInt(e.target.value, 10))}
                        >
                          <option value={1}>1 Table</option>
                          <option value={2}>2 Tables</option>
                          <option value={0}>0 (Bring Own)</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-slate-200">
                        <div>
                          <strong className="text-slate-900 block">Chairs Included per Stall</strong>
                          <span className="text-[11px] text-slate-500">Cushioned banquet seating</span>
                        </div>
                        <select
                          className="px-2.5 py-1 rounded border border-slate-300 text-xs font-bold"
                          value={chairCountPerStall}
                          onChange={(e) => setChairCountPerStall(parseInt(e.target.value, 10))}
                        >
                          <option value={2}>2 Chairs</option>
                          <option value={4}>4 Chairs</option>
                          <option value={1}>1 Chair</option>
                        </select>
                      </div>

                      <label className="flex items-start gap-2.5 bg-white p-3 rounded-lg border border-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeWeatherCanopy}
                          onChange={(e) => setIncludeWeatherCanopy(e.target.checked)}
                          className="mt-0.5 rounded text-[#E23744]"
                        />
                        <div className="text-xs">
                          <strong className="text-slate-900 block">Weatherproof Canopy / Shell Scheme</strong>
                          <span className="text-slate-500 text-[11px]">Overhead waterproof canopy with 3 roll-down sun/rain flaps</span>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Electrical & Utility */}
                  <div className="rounded-xl border border-slate-200 p-4 bg-slate-50 space-y-3">
                    <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900">Power &amp; Lighting Load</h3>

                    <div className="space-y-3 text-xs">
                      <label className="flex items-start gap-2.5 bg-white p-3 rounded-lg border border-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={include5ASocket}
                          onChange={(e) => setInclude5ASocket(e.target.checked)}
                          className="mt-0.5 rounded text-[#E23744]"
                        />
                        <div className="text-xs">
                          <strong className="text-slate-900 block">Standard 5A Socket (500W Max)</strong>
                          <span className="text-slate-500 text-[11px]">For mobile chargers, card swipe/POS machines &amp; ambient LED strips</span>
                        </div>
                      </label>

                      <label className="flex items-start gap-2.5 bg-white p-3 rounded-lg border border-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={include15ASocketFood}
                          onChange={(e) => setInclude15ASocketFood(e.target.checked)}
                          className="mt-0.5 rounded text-[#E23744]"
                        />
                        <div className="text-xs">
                          <strong className="text-slate-900 block">Heavy 15A Power (2500W Max for Food Stalls)</strong>
                          <span className="text-slate-500 text-[11px]">Required for induction hobs, deep fryers, espresso machines &amp; ovens</span>
                        </div>
                      </label>

                      <label className="flex items-start gap-2.5 bg-white p-3 rounded-lg border border-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeTwinSpotlights}
                          onChange={(e) => setIncludeTwinSpotlights(e.target.checked)}
                          className="mt-0.5 rounded text-[#E23744]"
                        />
                        <div className="text-xs">
                          <strong className="text-slate-900 block">Twin 18W Warm-White Spotlights</strong>
                          <span className="text-slate-500 text-[11px]">Track-mounted directional lighting for retail merchandise display</span>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Badges & Operations */}
                  <div className="sm:col-span-2 rounded-xl border border-slate-200 p-4 bg-slate-50">
                    <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900 mb-3">Gate Access &amp; Housekeeping Inclusions</h3>
                    <div className="grid sm:grid-cols-2 gap-3 text-xs">
                      <label className="flex items-start gap-2.5 bg-white p-3 rounded-lg border border-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeStallholderBadges}
                          onChange={(e) => setIncludeStallholderBadges(e.target.checked)}
                          className="mt-0.5 rounded text-[#E23744]"
                        />
                        <div>
                          <strong className="text-slate-900 block">2 Official Gate Access Passes per Stall</strong>
                          <span className="text-slate-500 text-[11px]">Includes Gate SafePass™ QR code credentials for stall assistants</span>
                        </div>
                      </label>

                      <label className="flex items-start gap-2.5 bg-white p-3 rounded-lg border border-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeDailyHousekeeping}
                          onChange={(e) => setIncludeDailyHousekeeping(e.target.checked)}
                          className="mt-0.5 rounded text-[#E23744]"
                        />
                        <div>
                          <strong className="text-slate-900 block">Daily Housekeeping &amp; Bin Waste Clearances</strong>
                          <span className="text-slate-500 text-[11px]">Dedicated waste bins and routine sweeping around each stall alley</span>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setWizardStep(2)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition"
                  >
                    ← Back: Stalls &amp; Quotas
                  </button>
                  <button
                    type="button"
                    onClick={() => setWizardStep(4)}
                    className="px-5 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <span>Next: P&amp;L Break-Even Forecaster →</span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: P&L BREAK-EVEN FORECASTER */}
            {wizardStep === 4 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
                <div className="border-b border-slate-200 pb-4">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E23744]">
                    Step 4 of 5 · Financial Simulation
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-1">Real-time P&amp;L Forecaster &amp; Break-Even Simulator</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Calculate your exact financial viability, track production expenses, and know how many stalls you must book to break even.
                  </p>
                </div>

                {/* 3 KPI Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase">Gross Potential Revenue</span>
                    <p className="text-2xl font-black text-slate-900">{inr(totalProjectedRevenue)}</p>
                    <p className="text-[11px] text-slate-500">
                      {inr(potentialStallsGross)} stalls + {inr(projectedTicketGross)} tickets
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase">Total Production Expenses</span>
                    <p className="text-2xl font-black text-rose-700">{inr(totalProductionExpenses)}</p>
                    <p className="text-[11px] text-slate-500">Rent, stage, security, marketing, NOC</p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-1">
                    <span className="text-[11px] font-bold text-emerald-800 uppercase">Projected Net Margin</span>
                    <p className="text-2xl font-black text-emerald-700">{inr(netProjectedProfit)}</p>
                    <p className="text-[11px] font-semibold text-emerald-800">
                      {netMarginPercent}% Net Host Profit Margin
                    </p>
                  </div>
                </div>

                {/* BREAK-EVEN CALLOUT */}
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F59E0B] text-white flex items-center justify-center font-bold text-sm">
                      {breakEvenOccupancyPercent}%
                    </div>
                    <div>
                      <strong className="text-slate-900 text-sm block">Break-Even Point: {breakEvenStallsNeeded} Stalls</strong>
                      <span className="text-xs text-slate-700">
                        At an average fee of {inr(Math.round(avgStallPrice))}, you need {breakEvenStallsNeeded} out of {totalStallsCount} stalls booked to cover all event production expenses.
                      </span>
                    </div>
                  </div>
                  <span className="hidden sm:inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-mono font-bold">
                    Safe Margin: +{Math.max(0, totalStallsCount - breakEvenStallsNeeded)} stalls
                  </span>
                </div>

                {/* EXPENSE INPUTS */}
                <div className="space-y-3">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-700">Host Expense Breakdown (₹)</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="text-slate-600 font-medium">Venue Ground Rent / Royalty</label>
                      <input
                        type="number"
                        value={venueRentCost}
                        onChange={(e) => setVenueRentCost(parseInt(e.target.value, 10) || 0)}
                        className={`${field} mt-1 font-bold`}
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium">Sound, Stage &amp; Trussing</label>
                      <input
                        type="number"
                        value={soundProductionCost}
                        onChange={(e) => setSoundProductionCost(parseInt(e.target.value, 10) || 0)}
                        className={`${field} mt-1 font-bold`}
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium">Security &amp; Housekeeping Staff</label>
                      <input
                        type="number"
                        value={securityStaffCost}
                        onChange={(e) => setSecurityStaffCost(parseInt(e.target.value, 10) || 0)}
                        className={`${field} mt-1 font-bold`}
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium">Marketing, Social Ads &amp; Standees</label>
                      <input
                        type="number"
                        value={marketingPromoCost}
                        onChange={(e) => setMarketingPromoCost(parseInt(e.target.value, 10) || 0)}
                        className={`${field} mt-1 font-bold`}
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-medium">Police &amp; Municipal NOC Clearance</label>
                      <input
                        type="number"
                        value={complianceNocCost}
                        onChange={(e) => setComplianceNocCost(parseInt(e.target.value, 10) || 0)}
                        className={`${field} mt-1 font-bold`}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-slate-600 font-medium">Projected Tickets</label>
                        <input
                          type="number"
                          min={0}
                          value={projectedTicketsCount}
                          onChange={(e) => setProjectedTicketsCount(parseInt(e.target.value, 10) || 0)}
                          className={`${field} mt-1 font-bold`}
                        />
                      </div>
                      <div>
                        <label className="text-slate-600 font-medium">Avg Ticket Fee (₹)</label>
                        <input
                          type="number"
                          min={0}
                          value={ticketPrice}
                          onChange={(e) => setTicketPrice(parseInt(e.target.value, 10) || 0)}
                          className={`${field} mt-1 font-bold`}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setWizardStep(3)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition"
                  >
                    ← Back: Amenities &amp; Power
                  </button>
                  <button
                    type="button"
                    onClick={() => setWizardStep(5)}
                    className="px-5 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <span>Next: Compliance &amp; Publish →</span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 5: COMPLIANCE & NOC VAULT + PRE-FLIGHT AUDIT */}
            {wizardStep === 5 && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
                  <div className="border-b border-slate-200 pb-4">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E23744]">
                      Step 5 of 5 · Official Verification
                    </span>
                    <h2 className="text-xl font-bold text-slate-900 mt-1">Statutory NOC, Fire Clearance &amp; Compliance Vault</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Upload or confirm official licenses, police permissions, and food safety standards. These will be publicly accessible on the event page for maximum credibility.
                    </p>
                  </div>

                  {/* COMPLIANCE VAULT INTEGRATION */}
                  <DocumentsComplianceVault
                    documents={complianceDocs}
                    onDocumentsChange={(docs) => setComplianceDocs(docs)}
                    entityName={venueName}
                    entityType="event"
                    title="Event Statutory Permissions & Clearances"
                    subtitle="Certified NOCs from Police, Fire Brigade, and Township Administration."
                  />

                  {/* HOST LEGAL ATTESTATION */}
                  <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-1 rounded text-[#E23744]"
                      checked={permissionAttestation}
                      onChange={(e) => setPermissionAttestation(e.target.checked)}
                    />
                    <div className="text-xs text-slate-700">
                      <strong className="block text-slate-900 font-bold">
                        Statutory Permission &amp; Town Council NOC Attestation
                      </strong>
                      <span className="text-slate-600 block mt-0.5">
                        I confirm that all administrative approvals, police bandobast notifications, sound decibel limits, and fire clearance standards have been fulfilled for this layout.
                      </span>
                    </div>
                  </label>

                  {/* PRE-FLIGHT AUDIT SCORECARD */}
                  <div className="rounded-xl border border-slate-200 bg-white text-slate-900 p-5 space-y-4 shadow-xs">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm tracking-tight text-slate-900">Pre-Flight Readiness Audit</h4>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-mono font-bold">
                        100% Ready for Publication
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-emerald-700 font-bold block">✓ 1. Identity</span>
                        <span className="text-slate-600 truncate block mt-0.5">{title}</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-emerald-700 font-bold block">✓ 2. Capacity</span>
                        <span className="text-slate-600 block mt-0.5">{totalStallsCount} Stalls ({inr(potentialStallsGross)})</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-emerald-700 font-bold block">✓ 3. Power Specs</span>
                        <span className="text-slate-600 block mt-0.5">5A Standard · 15A Food</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-emerald-700 font-bold block">✓ 4. Break-Even</span>
                        <span className="text-slate-600 block mt-0.5">{breakEvenStallsNeeded} Stalls ({breakEvenOccupancyPercent}%)</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-emerald-700 font-bold block">✓ 5. Clearances</span>
                        <span className="text-slate-600 block mt-0.5">{complianceDocs.length} Verified Docs</span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() => setWizardStep(4)}
                        className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
                      >
                        ← Back: P&amp;L Simulator
                      </button>

                      <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          disabled={publishing}
                          onClick={() => submitPublish(true)}
                          className="w-full sm:w-auto px-5 py-3 rounded-xl bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 hover:from-[#FFE4E6] hover:via-[#FFEDD5] hover:to-[#FDE68A]/80 border border-[#FDBA74]/70 text-[#9A3412] text-xs font-bold transition shadow-xs disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <SuiteIcon name="sparkles" className="w-4 h-4 text-[#EA580C]" />
                          <span>Publish &amp; Customize Website in Studio</span>
                        </button>
                        <button
                          type="button"
                          disabled={publishing}
                          onClick={() => submitPublish(false)}
                          className="w-full sm:w-auto px-7 py-3 rounded-xl bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] hover:from-[#CB202D] hover:via-[#C2410C] hover:to-[#B45309] text-white text-xs font-bold transition shadow-md shadow-orange-500/20 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>{publishing ? "Publishing Event…" : "Publish Event & Launch Live Portal"}</span>
                          {!publishing && <SuiteIcon name="rocket" className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {note && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-bold text-rose-800 flex items-center justify-between">
                        <span>{note}</span>
                        <button type="button" onClick={() => setNote(null)} className="text-rose-700 hover:text-rose-900">✕</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 2: 2D CAD LAYOUT PLANNER (CLEAN NEUTRAL STUDIO WORKSPACE) */}
        {viewMode === "cad" && (
          <div className="space-y-3">
            {/* UNIFIED STUDIO COMMAND BAR */}
            <div className="bg-white rounded-2xl border border-zinc-200 px-4 py-3 shadow-2xs space-y-3">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                {/* Left: Title & Live Map Summary */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#E23744] text-white flex items-center justify-center font-mono text-xs font-bold shrink-0">
                    2D
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-zinc-900">2D Venue Blueprint Studio</h2>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {venueName || title} · {venueWidthFt}×{venueLengthFt} ft · {cadStalls.length || totalStallsCount} stalls · {cadStages.length} stages · {cadGates.length} gates · {eventPassTiers.length} passes
                    </p>
                  </div>
                </div>

                {/* Right: Calm Neutral Actions + Unified Gate Crimson CTA */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowMagicBuilder((v) => !v)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${showMagicBuilder
                        ? "bg-red-50 border-[#E23744]/40 text-[#E23744]"
                        : "bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-50"
                      }`}
                  >
                    <CadStudioIcon name="sparkles" className="w-3.5 h-3.5" />
                    <span>Quick Layout Presets {showMagicBuilder ? "▾" : "▸"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoTidyCadStalls}
                    className="px-3 py-1.5 rounded-xl border border-zinc-300 bg-white text-zinc-700 text-xs font-semibold hover:bg-zinc-50 transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <CadStudioIcon name="align" className="w-3.5 h-3.5" />
                    <span>Auto-Align Rows</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchView("wizard")}
                    className="px-3 py-1.5 rounded-xl border border-zinc-300 bg-white text-zinc-700 text-xs font-semibold hover:bg-zinc-50 transition cursor-pointer"
                  >
                    ← Event Wizard
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchView("event_suite")}
                    className="px-3 py-1.5 rounded-xl border border-zinc-300 bg-white text-zinc-700 text-xs font-semibold hover:bg-zinc-50 transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <CadStudioIcon name="ticket" className="w-3.5 h-3.5" />
                    <span>Passes &amp; Suite</span>
                  </button>
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => submitPublish(true)}
                    className="px-3.5 py-1.5 rounded-xl border border-zinc-300 bg-zinc-50 hover:bg-zinc-100 text-zinc-900 text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <CadStudioIcon name="globe" className="w-3.5 h-3.5" />
                    <span>Publish &amp; Edit Website</span>
                  </button>
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => submitPublish(false)}
                    className="px-4 py-1.5 rounded-xl bg-[#E23744] text-white text-xs font-bold hover:bg-[#CB202D] transition cursor-pointer shadow-2xs"
                  >
                    Publish Event
                  </button>
                </div>
              </div>

              {/* Multi-Hall Switcher (For Large Expos: Hall A, B, C, Outdoor) */}
              <div className="pt-2.5 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mr-1">
                    Halls / Zones:
                  </span>
                  {hallsList.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => handleSwitchHall(h.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${activeHallId === h.id
                          ? "bg-red-50 text-[#E23744] border-[#E23744]/40"
                          : "bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100"
                        }`}
                    >
                      {h.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleAddHall}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-dashed border-zinc-300 text-zinc-700 hover:border-[#E23744] hover:text-[#E23744] transition cursor-pointer"
                  >
                    + Add Hall / Ground
                  </button>
                </div>
                <span className="text-[10px] text-zinc-400 font-mono">
                  {hallsList.length} {hallsList.length === 1 ? "Hall" : "Halls"} in Event
                </span>
              </div>

              {/* Integrated Reusable Blueprint Row */}
              <div className="pt-2.5 border-t border-zinc-100 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <select
                    value={selectedBlueprintId}
                    onChange={(e) => applySavedBlueprintOrEvent(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-800 max-w-xs"
                  >
                    <option value="">Load / Reuse Saved 2D Blueprint…</option>
                    {savedBlueprints.map((bp) => (
                      <option key={bp.id} value={bp.id}>
                        {bp.name} ({bp.items.filter((i) => i.kind === "stall").length} stalls)
                      </option>
                    ))}
                    {uniquePastEvents.map((ev) => (
                      <option key={`cad-${ev.id}`} value={`event:${ev.slug}`}>
                        Past Event: {ev.title}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={blueprintNameInput}
                    onChange={(e) => setBlueprintNameInput(e.target.value)}
                    placeholder="Blueprint Name (e.g. Amanora Courtyard Standard)"
                    className="px-3 py-1.5 rounded-xl border border-zinc-200 bg-zinc-50 text-xs flex-1 min-w-[210px] text-zinc-900"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={savingBlueprint}
                    onClick={() => saveCurrentCadAsBlueprint(false)}
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] hover:from-[#CB202D] hover:via-[#C2410C] hover:to-[#B45309] disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 shadow-sm shadow-orange-500/20"
                  >
                    <CadStudioIcon name="save" className="w-3.5 h-3.5" />
                    <span>{savingBlueprint ? "Saving…" : "Save New Blueprint"}</span>
                  </button>
                  {selectedBlueprintId && (
                    <button
                      type="button"
                      disabled={savingBlueprint}
                      onClick={() => saveCurrentCadAsBlueprint(true)}
                      className="px-3 py-1.5 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-800 text-xs font-semibold transition cursor-pointer"
                    >
                      Update Loaded Blueprint
                    </button>
                  )}
                </div>
              </div>
            </div>

            {showMagicBuilder && (
              <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-zinc-500">
                      Quick Architectural Generator
                    </span>
                    <h3 className="text-sm font-bold text-zinc-900">
                      Choose a Venue Layout Preset or Adjust Counts Below
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyMagicSmartLayout(smartStyle, false)}
                    className="px-4 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition shadow-2xs cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                  >
                    <CadStudioIcon name="sparkles" className="w-3.5 h-3.5" />
                    <span>Generate Custom Plan ({smartStallCount + smartFoodCount} Stalls)</span>
                  </button>
                </div>

                {/* 1-Click Architectural Pattern Gallery */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
                  {SMART_LAYOUT_PRESETS.map((preset) => {
                    const isPicked = smartStyle === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyMagicSmartLayout(preset.id, true)}
                        className={`text-left p-3 rounded-xl border transition cursor-pointer flex flex-col justify-between gap-2 ${isPicked
                            ? "border-[#E23744] bg-red-50/40 ring-1 ring-[#E23744]/25 shadow-2xs"
                            : "border-zinc-200 bg-zinc-50/60 hover:bg-white hover:border-zinc-300"
                          }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-1">
                            <div
                              className={`w-7 h-7 rounded-lg flex items-center justify-center border ${isPicked
                                  ? "bg-[#E23744] border-[#E23744] text-white"
                                  : "bg-white border-zinc-200 text-zinc-700"
                                }`}
                            >
                              <CadStudioIcon name={preset.id} className="w-4 h-4" />
                            </div>
                            <span className="px-1.5 py-0.5 rounded-full bg-white border border-zinc-200 text-[9px] font-semibold text-zinc-600">
                              {preset.badge}
                            </span>
                          </div>
                          <p className="font-bold text-xs text-zinc-900 leading-snug">{preset.name}</p>
                          <p className="text-[10px] text-zinc-500 line-clamp-2 leading-relaxed">{preset.tagline}</p>
                        </div>
                        <div
                          className={`pt-1.5 border-t border-zinc-200/70 flex items-center justify-between text-[10px] font-mono font-semibold ${isPicked ? "text-[#E23744]" : "text-zinc-600"
                            }`}
                        >
                          <span>{preset.defaultStalls + preset.defaultFoodBays} stalls</span>
                          <span>Apply →</span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Uniform Monochrome Customization Sliders */}
                <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-center text-xs">
                  <div>
                    <div className="flex justify-between font-semibold text-zinc-700 mb-1">
                      <span>Retail / Artisan Stalls</span>
                      <span className="font-mono text-zinc-900 font-bold">{smartStallCount}</span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={40}
                      step={2}
                      value={smartStallCount}
                      onChange={(e) => setSmartStallCount(parseInt(e.target.value, 10))}
                      className="w-full accent-zinc-900 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-semibold text-zinc-700 mb-1">
                      <span>Food &amp; Drinks Bays</span>
                      <span className="font-mono text-zinc-900 font-bold">{smartFoodCount}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={1}
                      value={smartFoodCount}
                      onChange={(e) => setSmartFoodCount(parseInt(e.target.value, 10))}
                      className="w-full accent-zinc-900 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between font-semibold text-zinc-700 mb-1">
                      <span>Entry / Exit Gates</span>
                      <span className="font-mono text-zinc-900 font-bold">{smartGateCount} Gates</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={4}
                      step={1}
                      value={smartGateCount}
                      onChange={(e) => setSmartGateCount(parseInt(e.target.value, 10))}
                      className="w-full accent-zinc-900 cursor-pointer"
                    />
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-zinc-700 bg-white px-3 py-2 rounded-lg border border-zinc-200">
                    <input
                      type="checkbox"
                      checked={smartIncludeStage}
                      onChange={(e) => setSmartIncludeStage(e.target.checked)}
                      className="rounded accent-[#E23744]"
                    />
                    <span>Include Performance Stage</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-zinc-700 bg-white px-3 py-2 rounded-lg border border-zinc-200">
                    <input
                      type="checkbox"
                      checked={smartIncludeComfort}
                      onChange={(e) => setSmartIncludeComfort(e.target.checked)}
                      className="rounded accent-[#E23744]"
                    />
                    <span>Lounge, Water, WC &amp; Arch</span>
                  </label>
                </div>
              </div>
            )}

            {blueprintNotice && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800">
                ✓ {blueprintNotice}
              </div>
            )}

            <CadFloorPlanner
              key={`cad-${cadVersion}-${activeHallId}-${selectedBlueprintId || "custom"}`}
              initialLayout={cadLayout}
              onChange={(stalls: CadStallItem[], newLayout: FloorLayout) => {
                setCadLayout(newLayout);
                if (stalls) setCadStalls(stalls);
                if (newLayout.stages) setCadStages(newLayout.stages);
                if (newLayout.roads) setCadRoads(newLayout.roads);
                if (newLayout.gates) setCadGates(newLayout.gates);
                if (newLayout.decorations) setCadDecorations(newLayout.decorations);
              }}
            />
          </div>
        )}

        {/* VIEW: COMPLETE EVENT MANAGEMENT SUITE (Embedded unified plan, single header) */}
        {viewMode === "event_suite" && (
          <div className="space-y-4">
            {linkedPlanId && linkedPlanData ? (
              <EventPlannerSuite
                initialPlanId={linkedPlanId}
                initialPlanData={linkedPlanData}
                hideHeader
                externalSyncVersion={suiteSyncVersion}
                onPlanSynced={(data) => {
                  setLinkedPlanData((prev) =>
                    prev?.plan?.id === data.plan?.id && prev?.plan?.updatedAt === data.plan?.updatedAt
                      ? prev
                      : data
                  );
                  if (data?.plan?.id && data.plan.id !== linkedPlanId) setLinkedPlanId(data.plan.id);
                  if (data?.plan?.name && data.plan.name !== title) setTitle(data.plan.name);
                }}
                onExit={() => handleSwitchView("wizard")}
              />
            ) : (
              <div className="min-h-[420px] rounded-2xl border border-[#ECE5D8] bg-white flex items-center justify-center p-10 shadow-xs">
                <div className="text-center space-y-3">
                  <div className="w-9 h-9 border-4 border-[#E23744] border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">
                    Syncing &ldquo;{title}&rdquo; into Event Suite…
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: STALL APPLICATIONS & BOOKINGS ROSTER (Synced with CAD Stalls & Event Plan) */}
        {viewMode === "bookings" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E23744]">
                  Real-time Merchant Inventory ({cadStalls.length > 0 ? "Synced from 2D CAD" : "Derived from Wizard Tiers"})
                </span>
                <h2 className="text-xl font-bold text-slate-900 mt-1">Stall Allocations &amp; Vendor Roster</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Occupancy: {bookedCount}/{bookings.length} stalls booked ({Math.round((bookedCount / Math.max(1, bookings.length)) * 100)}%) · Collected: <strong className="text-emerald-700">{inr(totalRevenueCollected)}</strong> · Balance Due: <strong className="text-amber-700">{inr(totalBalanceDue)}</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSwitchView("cad")}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition inline-flex items-center gap-1.5"
                >
                  <SuiteIcon name="cad" className="w-3.5 h-3.5" />
                  <span>Edit Stalls on Map</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const firstOpen = bookings.find((b) => b.status === "open") || bookings[0];
                    if (firstOpen) {
                      setSelectedStallForAssign(firstOpen.stallCode);
                      setAssignAmount(String(firstOpen.amount || 2500));
                    }
                    setShowAssignModal(true);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition"
                >
                  + Allocate Vendor
                </button>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {["all", "confirmed", "advance", "reserved", "open"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setBookingFilter(tab)}
                  className={`px-3 py-1 rounded-lg capitalize font-medium transition ${bookingFilter === tab
                      ? "bg-[#E23744] text-white font-bold"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                >
                  {tab} ({tab === "all" ? bookings.length : bookings.filter((b) => b.status === tab).length})
                </button>
              ))}
            </div>

            {/* Bookings Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-mono text-[11px]">
                  <tr>
                    <th className="py-2.5 px-3">Stall Code</th>
                    <th className="py-2.5 px-3">Size &amp; Zone</th>
                    <th className="py-2.5 px-3">Merchant / Brand</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Fee (₹)</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/60 transition">
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{b.stallCode}</td>
                      <td className="py-2.5 px-3">
                        <span className="font-semibold text-slate-800">{b.sizeLabel}</span>
                        <span className="block text-[11px] text-slate-400">{b.zone}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-semibold text-slate-900 block">{b.vendorName}</span>
                        <span className="text-[11px] text-slate-400">{b.vendorPhone}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                          {b.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{inr(b.amount)}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${b.status === "confirmed"
                              ? "bg-emerald-100 text-emerald-800"
                              : b.status === "advance"
                                ? "bg-amber-100 text-amber-800"
                                : b.status === "reserved"
                                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                        >
                          {b.status === "advance" ? "30% Advance" : b.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {b.status === "open" ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedStallForAssign(b.stallCode);
                                setAssignAmount(String(b.amount || 2500));
                                setShowAssignModal(true);
                              }}
                              className="px-2.5 py-1 rounded border border-[#E23744]/25 bg-[#FFF0F1] text-[#C81E2B] hover:bg-[#FFE2E4] text-[11px] font-bold transition"
                            >
                              Assign
                            </button>
                          ) : (
                            <>
                              {b.status === "advance" && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBookings((prev) =>
                                      prev.map((item) =>
                                        item.id === b.id ? { ...item, status: "confirmed" } : item
                                      )
                                    );
                                  }}
                                  className="px-2 py-1 rounded border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 text-[11px] font-bold transition"
                                >
                                  Mark Paid
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setBookings((prev) =>
                                    prev.map((item) =>
                                      item.id === b.id ? { ...item, checkedIn: !item.checkedIn } : item
                                    )
                                  );
                                }}
                                className={`px-2.5 py-1 rounded border text-[11px] font-semibold transition ${b.checkedIn
                                    ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                                    : "border-slate-300 hover:bg-slate-100 text-slate-700"
                                  }`}
                              >
                                {b.checkedIn ? "✓ Checked-in" : "Check-in"}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* VIEW 4: LIVE GATE SCANNER (Backed by CameraGateScanner + EventPlan passes & check-ins) */}
        {viewMode === "traffic" && (
          <div className="space-y-6">
            {linkedPlanData ? (
              <CameraGateScanner
                planData={linkedPlanData}
                onCheckInSuccess={() => {
                  void ensureOrSyncLinkedPlan();
                }}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3 shadow-xs">
                <div className="w-8 h-8 border-4 border-[#E23744] border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-semibold text-slate-600">Connecting Gate Scanner to event turnstile database…</p>
              </div>
            )}

            {/* Quick Gate Poster & Direct Check-in QR */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-4">
                <SvgQrCode
                  value={`${typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"}/events/${slugify(`${title}-${date}`)}/checkin`}
                  size={84}
                />
                <div className="space-y-1">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                    Visitor Walk-in Gate QR Poster
                  </span>
                  <h4 className="font-bold text-sm text-slate-900">{title} · {venueName}</h4>
                  <p className="text-xs text-slate-500">
                    Scan points to <span className="font-mono text-slate-700">/events/{slugify(`${title}-${date}`)}/checkin</span> for instant walk-in pass generation.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition shrink-0 inline-flex items-center gap-1.5"
              >
                <SuiteIcon name="printer" className="w-3.5 h-3.5" />
                <span>Print Gate Standee</span>
              </button>
            </div>
          </div>
        )}

        {/* VIEW 5: GST AUDIT STATEMENT (Realized Collections + Balance Due + Projected vs Net) */}
        {viewMode === "reports" && (() => {
          const actualStallsBookedGross = bookings
            .filter((b) => b.status === "confirmed" || b.status === "advance")
            .reduce((s, b) => s + (b.amount || 0), 0);
          const stallGst = computeGstInvoiceBreakdown(
            actualStallsBookedGross > 0 ? actualStallsBookedGross * 100 : potentialStallsGross * 100,
            totalRevenueCollected > 0 ? totalRevenueCollected * 100 : potentialStallsGross * 100
          );
          const actualTicketPaise = (linkedPlanData?.bookings || []).reduce((s, b) => s + (b.paid || 0), 0);
          const actualTicketRs = Math.round(actualTicketPaise / 100);
          const effectiveTicketRevenue = actualTicketRs > 0 ? actualTicketRs : projectedTicketGross;
          const grossRealizedOrProjected = (actualStallsBookedGross > 0 ? totalRevenueCollected : potentialStallsGross) + effectiveTicketRevenue;
          const netSurplus = grossRealizedOrProjected - totalProductionExpenses;

          return (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E23744]">
                    Statutory Tax Compliance · SAC 998596
                  </span>
                  <h2 className="font-bold text-xl text-slate-900">Event Financial &amp; GST Audit Statement</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {actualStallsBookedGross > 0
                      ? `Live ledger across ${bookedCount} booked stalls & ${linkedPlanData?.bookings?.length || 0} ticket orders.`
                      : "Pre-launch projection based on Wizard Stall Tiers, Ticket Prices & Production Costs."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-lg bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <SuiteIcon name="printer" className="w-3.5 h-3.5" />
                  <span>Print Audit Sheet</span>
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 bg-slate-50 space-y-3">
                <h3 className="font-bold text-xs text-slate-900 uppercase">Financial &amp; GST Schedule</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-600">
                      {actualStallsBookedGross > 0 ? `Booked Stall Rentals (${bookedCount} Stalls):` : "Projected Total Stall Capacity:"}
                    </span>
                    <strong className="text-slate-900">
                      {inr(actualStallsBookedGross > 0 ? actualStallsBookedGross : potentialStallsGross)}
                    </strong>
                  </div>
                  {actualStallsBookedGross > 0 && (
                    <>
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span className="text-slate-600">Stall Fees Collected to Date:</span>
                        <strong className="text-emerald-700">{inr(totalRevenueCollected)}</strong>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span className="text-slate-600">Pending 70% Balance Receivables:</span>
                        <strong className="text-amber-700">{inr(totalBalanceDue)}</strong>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-600">
                      {actualTicketRs > 0 ? "Collected Visitor Ticket Sales:" : `Projected Ticket Revenue (${projectedTicketsCount} × ${inr(effectiveTicketPrice)}):`}
                    </span>
                    <strong className="text-slate-900">{inr(effectiveTicketRevenue)}</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-600">Taxable Base Value (ex-GST @ 18%):</span>
                    <strong className="font-mono text-slate-800">{formatPaise(stallGst.taxableBasePaise)}</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-600">CGST @ 9% (SAC 998596):</span>
                    <strong className="font-mono text-slate-700">{formatPaise(stallGst.cgstPaise)}</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-600">SGST @ 9% (SAC 998596):</span>
                    <strong className="font-mono text-slate-700">{formatPaise(stallGst.sgstPaise)}</strong>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-600">Less: Production Expenses:</span>
                    <strong className="text-rose-700">- {inr(totalProductionExpenses)}</strong>
                  </div>
                  <div className="flex justify-between py-1 pt-1 font-bold text-sm text-slate-900">
                    <span>Net Host Surplus (After Production Costs):</span>
                    <span className={`font-black ${netSurplus >= 0 ? "text-emerald-700" : "text-[#E23744]"}`}>
                      {inr(netSurplus)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </main>

      {/* MODAL: ALLOCATE VENDOR */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4 border border-slate-200">
            <h3 className="font-bold text-base text-slate-900">Allocate Merchant to Stall</h3>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700">Target Stall</label>
                <select
                  value={selectedStallForAssign}
                  onChange={(e) => {
                    const code = e.target.value;
                    setSelectedStallForAssign(code);
                    const match = bookings.find((b) => b.stallCode === code);
                    if (match) setAssignAmount(String(match.amount || 2500));
                  }}
                  className={`${field} mt-1`}
                >
                  {bookings.map((b) => (
                    <option key={b.id} value={b.stallCode}>
                      {b.stallCode} ({b.sizeLabel}) · {b.status.toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Business / Brand Name</label>
                <input
                  type="text"
                  placeholder="e.g. Maharashtrian Organic Spices"
                  value={assignVendorName}
                  onChange={(e) => setAssignVendorName(e.target.value)}
                  className={`${field} mt-1`}
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Contact Phone</label>
                <input
                  type="text"
                  placeholder="+91 98000 00000"
                  value={assignVendorPhone}
                  onChange={(e) => setAssignVendorPhone(e.target.value)}
                  className={`${field} mt-1`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Category</label>
                  <input
                    type="text"
                    value={assignCategory}
                    onChange={(e) => setAssignCategory(e.target.value)}
                    className={`${field} mt-1`}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Payment Mode</label>
                  <select
                    value={assignPaymentStatus}
                    onChange={(e) => setAssignPaymentStatus(e.target.value as "confirmed" | "advance")}
                    className={`${field} mt-1`}
                  >
                    <option value="confirmed">100% Confirmed Paid</option>
                    <option value="advance">30% Advance Lock</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Agreed Stall Fee (₹)</label>
                <input
                  type="number"
                  value={assignAmount}
                  onChange={(e) => setAssignAmount(e.target.value)}
                  className={`${field} mt-1`}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <button type="button" onClick={() => setShowAssignModal(false)} className={btnSecondary}>
                Cancel
              </button>
              <button type="button" onClick={handleAssignVendor} className={btnPrimary}>
                Confirm Allocation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function NewMarketPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500">Loading Event Creation Engine…</div>}>
      <HostNewEventContent />
    </Suspense>
  );
}
