import { createHostPreset } from "../builder/presets";
import type { SectionInstance, WebsiteConfig } from "../builder/types";
import { stallSlots } from "../inventory";
import type {
  CadDecorItem,
  CadGateItem,
  CadRoadItem,
  CadStageItem,
  CadStallItem,
  EventPassTier,
  FloorLayout,
  MarketEvent,
  PreviewState,
  StallType,
} from "../types";
import type {
  BlueprintOfferTemplate,
  BlueprintPassTemplate,
  EventPlan,
  FullEventPlanData,
  LayoutItem,
  Offer,
  Pass,
  VenueLayoutBlueprint,
} from "./types";

const ZONE_PALETTE = ["#E23744", "#D97706", "#059669", "#4F46E5", "#0EA5E9", "#8B5CF6"];

/**
 * Strip event-specific bookings/holds/payments from layout items so a 2D venue layout
 * (stalls, stage, entry/exit gates, walkways, facilities) can be reused cleanly.
 */
export function sanitizeLayoutItemsForBlueprint(
  items: LayoutItem[],
  targetPlanId = "blueprint",
  nowIso: string = new Date().toISOString()
): LayoutItem[] {
  return items.map((item, idx) => ({
    ...item,
    id: `bp-item-${idx + 1}-${item.kind}`,
    planId: targetPlanId,
    status: item.kind === "stall" ? "available" : item.status,
    vendorName: undefined,
    vendorPhone: undefined,
    vendorCategory: undefined,
    vendorEmail: undefined,
    holdExpiresAt: undefined,
    heldBy: undefined,
    crewPasses: undefined,
    paid: 0,
    createdAt: item.createdAt || nowIso,
    updatedAt: nowIso,
  }));
}

/**
 * Convert an EventPlan's CAD layout items into MarketEvent FloorLayout + grouped StallTypes.
 */
export function convertLayoutItemsToFloorLayout(
  plan: Pick<EventPlan, "name" | "venueWidthFt" | "venueDepthFt" | "location" | "blueprintId">,
  items: LayoutItem[],
  blueprintName?: string
): { floorLayout: FloorLayout; stallTypes: StallType[] } {
  const cadStalls: CadStallItem[] = [];
  const stages: CadStageItem[] = [];
  const gates: CadGateItem[] = [];
  const roads: CadRoadItem[] = [];
  const decorations: CadDecorItem[] = [];

  const tierMap = new Map<
    string,
    { code: string; name: string; size: string; price: number; count: number; food: boolean; power: boolean }
  >();

  let stallCounter = 1;
  for (const item of items) {
    if (item.kind === "stall") {
      const codeMatch = item.label.match(/^([A-Za-z]{1,4}-?\d{1,3})/);
      const code = codeMatch ? codeMatch[1] : `S-${String(stallCounter).padStart(2, "0")}`;
      stallCounter += 1;
      const prefix = code.replace(/[-\d]+$/, "") || "S";
      const zoneColor = item.colour || ZONE_PALETTE[tierMap.size % ZONE_PALETTE.length];
      const priceInr = Math.round((item.price || 0) / 100) || 2500;
      const sizeLabel = `${item.w}×${item.h} ft`;
      const isFood = (item.vendorCategory || "").toLowerCase().includes("food") || item.label.toLowerCase().includes("food");

      cadStalls.push({
        id: item.id,
        code,
        zone: `Zone ${prefix}`,
        zoneColor,
        width: item.w,
        height: item.h,
        sizeLabel,
        price: priceInr,
        x: item.x,
        y: item.y,
        categoryRestriction: item.vendorCategory,
        food: isFood,
        power: Boolean(item.powerLoad) || true,
        status: item.status === "booked" ? "booked" : item.status === "reserved" ? "reserved" : "open",
        notes: item.vendorName ? `Vendor: ${item.vendorName}` : undefined,
      });

      const key = `${prefix}:${sizeLabel}:${priceInr}`;
      const existing = tierMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        tierMap.set(key, {
          code: prefix,
          name: `Zone ${prefix} (${sizeLabel})`,
          size: sizeLabel,
          price: priceInr,
          count: 1,
          food: isFood,
          power: Boolean(item.powerLoad) || true,
        });
      }
    } else if (item.kind === "stage") {
      stages.push({
        id: item.id,
        name: item.label || "Main Stage",
        type: item.label.toLowerCase().includes("vip") ? "vip" : "main",
        width: item.w,
        height: item.h,
        x: item.x,
        y: item.y,
        label: item.label || "Main Stage",
        color: item.colour || "#6366F1",
      });
    } else if (item.kind === "gate" || item.kind === "exit") {
      gates.push({
        id: item.id,
        name: item.label || (item.kind === "exit" ? "Emergency Exit" : "Entry Gate"),
        type: item.kind === "exit" ? "emergency" : item.label.toLowerCase().includes("vip") ? "vip" : "entry",
        width: item.w,
        height: item.h,
        x: item.x,
        y: item.y,
        label: item.label || (item.kind === "exit" ? "EXIT" : "ENTRY"),
      });
    } else if (item.kind === "road") {
      roads.push({
        id: item.id,
        name: item.label || "Walkway Promenade",
        orientation: item.w >= item.h ? "horizontal" : "vertical",
        width: item.w,
        height: item.h,
        x: item.x,
        y: item.y,
        label: item.label || "Walkway",
        color: item.colour || "#475569",
      });
    } else {
      const decorType: CadDecorItem["type"] =
        item.kind === "food" || item.kind === "seat"
          ? "dining"
          : item.kind === "wc"
          ? "restroom"
          : item.kind === "park"
          ? "help_desk"
          : "lights_tree";
      decorations.push({
        id: item.id,
        name: item.label || item.kind,
        type: decorType,
        width: item.w,
        height: item.h,
        x: item.x,
        y: item.y,
        label: item.label || item.kind.toUpperCase(),
      });
    }
  }

  const stallTypes: StallType[] = Array.from(tierMap.values()).map((tier, idx) => ({
    id: `tier-${tier.code.toLowerCase()}-${idx + 1}`,
    code: tier.code,
    name: tier.name,
    size: tier.size,
    price: tier.price,
    quantity: tier.count,
    includes: ["Display table & 2 chairs", tier.food ? "15A Heavy Power & Water" : "5A Dedicated Power Socket"],
    power: tier.power,
    food: tier.food,
    maxPerCategory: Math.max(2, Math.ceil(tier.count / 2)),
    zoneName: `Zone ${tier.code}`,
  }));

  return {
    floorLayout: {
      venuePreset: "custom",
      layoutName: plan.name,
      blueprintId: plan.blueprintId,
      blueprintName,
      walkwayLabel: roads[0]?.label || "Central Visitor Promenade",
      venueWidthFt: plan.venueWidthFt || 200,
      venueLengthFt: plan.venueDepthFt || 150,
      cadStalls: cadStalls.length > 0 ? cadStalls : undefined,
      stages: stages.length > 0 ? stages : undefined,
      gates: gates.length > 0 ? gates : undefined,
      roads: roads.length > 0 ? roads : undefined,
      decorations: decorations.length > 0 ? decorations : undefined,
    },
    stallTypes,
  };
}

function normalizeCadPxOrFtToFt(val: number | undefined, axisMaxFt: number, fallbackFt: number): number {
  if (!Number.isFinite(val)) return fallbackFt;
  const v = Number(val);
  // CadFloorPlanner stores pixels with OFFSET=60 and SCALE=7 when coordinates exceed plot ft
  if (v > axisMaxFt) {
    return Math.max(2, Math.min(axisMaxFt - 8, Math.round((v - 60) / 7)));
  }
  return Math.max(0, v);
}

/**
 * Convert MarketEvent CAD FloorLayout items back into EventPlan LayoutItems
 * so /host/new CAD designs can be saved as reusable VenueLayoutBlueprints.
 */
export function convertFloorLayoutToLayoutItems(
  floorLayout: FloorLayout,
  stallTypes: StallType[] = [],
  planId = "blueprint",
  nowIso: string = new Date().toISOString()
): LayoutItem[] {
  const items: LayoutItem[] = [];
  const vW = floorLayout.venueWidthFt || 200;
  const vL = floorLayout.venueLengthFt || 150;

  for (const [idx, s] of (floorLayout.cadStalls || []).entries()) {
    items.push({
      id: s.id || `stall-${idx + 1}`,
      planId,
      kind: "stall",
      label: s.code || `S-${idx + 1}`,
      x: normalizeCadPxOrFtToFt(s.x, vW, 10 + (idx % 6) * 16),
      y: normalizeCadPxOrFtToFt(s.y, vL, 20 + Math.floor(idx / 6) * 16),
      w: s.width || 10,
      h: s.height || 10,
      colour: s.zoneColor || "#F59E0B",
      locked: false,
      vendorCategory: s.categoryRestriction,
      powerLoad: s.power ? "5A Standard Socket (Free)" : undefined,
      status: s.status === "booked" ? "booked" : s.status === "reserved" ? "reserved" : "available",
      price: Math.max(0, Math.round((s.price || 2500) * 100)),
      paid: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  // If no explicit CAD stalls exist yet, auto-generate grid stalls from tiers
  if ((floorLayout.cadStalls || []).length === 0 && stallTypes.length > 0) {
    let cursorX = 18;
    let cursorY = 44;
    for (const tier of stallTypes) {
      const qty = Math.min(24, Math.max(1, tier.quantity || 4));
      for (let i = 0; i < qty; i += 1) {
        items.push({
          id: `tier-stall-${tier.code}-${i + 1}`,
          planId,
          kind: "stall",
          label: `${tier.code}-${String(i + 1).padStart(2, "0")}`,
          x: cursorX,
          y: cursorY,
          w: 10,
          h: 10,
          colour: "#F59E0B",
          locked: false,
          powerLoad: tier.power ? "5A Standard Socket (Free)" : undefined,
          status: "available",
          price: Math.max(0, Math.round((tier.price || 2500) * 100)),
          paid: 0,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        cursorX += 16;
        if (cursorX > (floorLayout.venueWidthFt || 200) - 24) {
          cursorX = 18;
          cursorY += 18;
        }
      }
    }
  }

  for (const [idx, st] of (floorLayout.stages || []).entries()) {
    items.push({
      id: st.id || `stage-${idx + 1}`,
      planId,
      kind: "stage",
      label: st.label || st.name || "Performance Stage",
      x: normalizeCadPxOrFtToFt(st.x, vW, 60),
      y: normalizeCadPxOrFtToFt(st.y, vL, 10),
      w: st.width || 40,
      h: st.height || 18,
      colour: st.color || "#6366F1",
      locked: false,
      price: 0,
      paid: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  for (const [idx, g] of (floorLayout.gates || []).entries()) {
    items.push({
      id: g.id || `gate-${idx + 1}`,
      planId,
      kind: g.type === "emergency" ? "exit" : "gate",
      label: g.label || g.name || (g.type === "emergency" ? "Emergency Exit" : "Entry Gate"),
      x: normalizeCadPxOrFtToFt(g.x, vW, 10),
      y: normalizeCadPxOrFtToFt(g.y, vL, 0),
      w: g.width || 12,
      h: g.height || 4,
      colour: g.type === "emergency" ? "#EF4444" : "#10B981",
      locked: false,
      price: 0,
      paid: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  for (const [idx, r] of (floorLayout.roads || []).entries()) {
    items.push({
      id: r.id || `road-${idx + 1}`,
      planId,
      kind: "road",
      label: r.label || r.name || "Walkway Promenade",
      x: normalizeCadPxOrFtToFt(r.x, vW, 15),
      y: normalizeCadPxOrFtToFt(r.y, vL, 32),
      w: r.width || 140,
      h: r.height || 10,
      colour: r.color || "#475569",
      locked: false,
      price: 0,
      paid: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  for (const [idx, d] of (floorLayout.decorations || []).entries()) {
    items.push({
      id: d.id || `deco-${idx + 1}`,
      planId,
      kind: d.type === "restroom" ? "wc" : d.type === "dining" ? "food" : "deco",
      label: d.label || d.name || "Facility",
      x: normalizeCadPxOrFtToFt(d.x, vW, 10),
      y: normalizeCadPxOrFtToFt(d.y, vL, 80),
      w: d.width || 8,
      h: d.height || 8,
      colour: "#EC4899",
      locked: false,
      price: 0,
      paid: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  return items;
}

/**
 * Package an active EventPlan (items + passes + offers + dimensions) into a reusable VenueLayoutBlueprint.
 */
export function buildVenueBlueprintFromPlan(
  data: Pick<FullEventPlanData, "plan" | "items" | "passes" | "offers">,
  opts: {
    id: string;
    ownerId: string;
    name: string;
    venueName?: string;
    venueLocation?: string;
    notes?: string;
    nowIso?: string;
  }
): VenueLayoutBlueprint {
  const nowIso = opts.nowIso || new Date().toISOString();
  const cleanItems = sanitizeLayoutItemsForBlueprint(data.items, opts.id, nowIso);
  const { floorLayout } = convertLayoutItemsToFloorLayout(
    {
      name: opts.name,
      venueWidthFt: data.plan.venueWidthFt,
      venueDepthFt: data.plan.venueDepthFt,
      location: opts.venueLocation || data.plan.location,
      blueprintId: opts.id,
    },
    cleanItems,
    opts.name
  );

  const passes: BlueprintPassTemplate[] = (data.passes || []).map((p) => ({
    name: p.name,
    price: p.price,
    quantity: p.quantity,
    description: p.description,
  }));

  const offers: BlueprintOfferTemplate[] = (data.offers || []).map((o) => ({
    code: o.code,
    type: o.type,
    value: o.value,
    maxUses: o.maxUses,
  }));

  return {
    id: opts.id,
    ownerId: opts.ownerId,
    name: opts.name.trim() || `${data.plan.name} Layout`,
    venueName: (opts.venueName || data.plan.location || data.plan.name || "Event Venue").trim(),
    venueLocation: (opts.venueLocation || data.plan.location || "Pune").trim(),
    eventType: data.plan.type || "flea",
    venueWidthFt: data.plan.venueWidthFt || 200,
    venueDepthFt: data.plan.venueDepthFt || 150,
    snapFt: data.plan.snapFt ?? 2,
    items: cleanItems,
    passes,
    offers,
    floorLayout,
    sourcePlanId: data.plan.id,
    notes: opts.notes,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Instantiate fresh layout items (with stalls reset to available), passes, offers,
 * and plan geometry from a saved VenueLayoutBlueprint so a host can reuse or modify it cleanly.
 */
export function applyBlueprintToPlanState(
  blueprint: VenueLayoutBlueprint,
  targetPlanId: string,
  opts: { includePasses?: boolean; includeOffers?: boolean; nowIso?: string } = {}
): {
  planPatch: Partial<EventPlan>;
  items: LayoutItem[];
  passes: Pass[];
  offers: Offer[];
} {
  const nowIso = opts.nowIso || new Date().toISOString();
  const includePasses = opts.includePasses !== false;
  const includeOffers = opts.includeOffers !== false;

  const items: LayoutItem[] = blueprint.items.map((item, idx) => ({
    ...item,
    id: `item-${targetPlanId}-${idx + 1}`,
    planId: targetPlanId,
    status: item.kind === "stall" ? "available" : item.status,
    vendorName: undefined,
    vendorPhone: undefined,
    vendorCategory: undefined,
    vendorEmail: undefined,
    holdExpiresAt: undefined,
    heldBy: undefined,
    crewPasses: undefined,
    paid: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const passes: Pass[] = includePasses
    ? (blueprint.passes || []).map((p, idx) => ({
        id: `pass-${targetPlanId}-${idx + 1}`,
        planId: targetPlanId,
        name: p.name,
        price: p.price,
        quantity: p.quantity,
        description: p.description,
        createdAt: nowIso,
        updatedAt: nowIso,
      }))
    : [];

  const offers: Offer[] = includeOffers
    ? (blueprint.offers || []).map((o, idx) => ({
        id: `offer-${targetPlanId}-${idx + 1}`,
        planId: targetPlanId,
        code: o.code,
        type: o.type,
        value: o.value,
        passId: null,
        maxUses: o.maxUses,
        usedCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      }))
    : [];

  return {
    planPatch: {
      location: blueprint.venueLocation || blueprint.venueName,
      venueWidthFt: blueprint.venueWidthFt,
      venueDepthFt: blueprint.venueDepthFt,
      snapFt: blueprint.snapFt,
      blueprintId: blueprint.id,
      updatedAt: nowIso,
    },
    items,
    passes,
    offers,
  };
}

/**
 * Generate or sync a dedicated event WebsiteConfig directly from an event's 2D FloorLayout,
 * Stalls, Stages, Gates, and Visitor Passes so the host website immediately reflects the plan
 * while preserving any custom Studio edits or DEV/UAT/PROD checkpoints.
 */
export function buildSyncedEventWebsiteConfig(input: {
  event: Pick<
    MarketEvent,
    "id" | "slug" | "title" | "summary" | "date" | "start" | "end" | "venue" | "footfall" | "floorLayout" | "stallTypes" | "passes" | "websiteConfig"
  >;
  passes?: EventPassTier[];
  existingConfig?: WebsiteConfig;
}): WebsiteConfig {
  const { event } = input;
  const existing = input.existingConfig || event.websiteConfig;
  const passes = input.passes || event.passes || [];
  const floorLayout = event.floorLayout;

  const stallCount =
    floorLayout?.cadStalls?.length ||
    event.stallTypes.reduce((sum, st) => sum + (st.quantity || 0), 0);
  const stageCount = floorLayout?.stages?.length || 1;
  const gateCount = floorLayout?.gates?.length || 2;
  const venueDims = `${floorLayout?.venueWidthFt || 200}×${floorLayout?.venueLengthFt || 150} ft`;

  const passSummaryItems =
    passes.length > 0
      ? passes.map((p) => ({
          icon: p.price === 0 ? "🎟️" : "⭐",
          title: `${p.name} · ${p.price === 0 ? "Free Entry" : `₹${p.price.toLocaleString("en-IN")}`}`,
          desc: p.description || `${p.quantity} passes available · Instant Gate QR`,
          badge: `${p.quantity} qty`,
        }))
      : [
          {
            icon: "🎟️",
            title: "General Visitor Pass · Free Entry",
            desc: "Instant contactless QR gate access across all walkways & stages.",
            badge: "Open",
          },
          {
            icon: "🎪",
            title: `${stallCount} Curated Exhibitor Stalls`,
            desc: `Live 2D floor allocation (${venueDims}) with ${gateCount} entry/exit gates.`,
            badge: "FCFS",
          },
        ];

  const floorSectionCustomFields = {
    eventSlug: event.slug,
    blueprintName: floorLayout?.blueprintName || floorLayout?.layoutName || `${event.venue.name} 2D Plan`,
    venueWidthFt: floorLayout?.venueWidthFt || 200,
    venueLengthFt: floorLayout?.venueLengthFt || 150,
    walkwayLabel: floorLayout?.walkwayLabel || "Central Visitor Promenade",
    cadStalls: (floorLayout?.cadStalls || []).slice(0, 60),
    stages: (floorLayout?.stages || []).slice(0, 12),
    gates: (floorLayout?.gates || []).slice(0, 16),
    roads: (floorLayout?.roads || []).slice(0, 16),
    decorations: (floorLayout?.decorations || []).slice(0, 24),
    passes,
    stallCount,
    stageCount,
    gateCount,
  };

  const mapSubheading = `Venue Dimensions: ${venueDims} · ${stallCount} Stalls · ${stageCount} Stage${
    stageCount === 1 ? "" : "s"
  } · ${gateCount} Entry/Exit Gates. Tap any stall to inspect details or book.`;

  if (existing && Array.isArray(existing.pages) && existing.pages.length > 0) {
    let hasFloorSection = false;
    const syncedPages = existing.pages.map((page, pageIdx) => {
      if (pageIdx !== 0) return page;
      const updatedSections: SectionInstance[] = page.sections.map((sec) => {
        if (sec.typeKey === "interactive_floor_plan" || sec.typeKey === "floor_plan") {
          hasFloorSection = true;
          return {
            ...sec,
            content: {
              ...sec.content,
              heading: sec.content.heading || `${event.title} · 2D Floor & Stall Plan`,
              subheading: mapSubheading,
              customFields: {
                ...(sec.content.customFields || {}),
                ...floorSectionCustomFields,
              },
            },
          };
        }
        return sec;
      });

      if (!hasFloorSection) {
        updatedSections.splice(Math.min(2, updatedSections.length), 0, {
          id: `sec-floor-${event.id}`,
          typeId: 76,
          typeKey: "interactive_floor_plan",
          variant: "standard",
          enabled: true,
          styles: {
            backgroundType: "color",
            backgroundColor: "#ffffff",
            textColor: "#0F172A",
            paddingY: "normal",
            borderRadius: "none",
            animation: "fade-up",
            fullWidth: false,
          },
          content: {
            badge: floorLayout?.blueprintName ? `Blueprint: ${floorLayout.blueprintName}` : "2D Venue Layout",
            heading: "Interactive 2D Venue Plan & Stalls",
            subheading: mapSubheading,
            customFields: floorSectionCustomFields,
          },
        });
      }

      return { ...page, sections: updatedSections };
    });

    return {
      ...existing,
      businessName: existing.businessName || event.title,
      pages: syncedPages,
    };
  }

  // Fresh event website built directly from createHostPreset + 2D Layout + Passes
  const hostPreset = createHostPreset(event.title);
  const customPages = hostPreset.pages.map((p, pageIdx) => {
    if (pageIdx !== 0) return p;
    const nextSections: SectionInstance[] = p.sections.map((sec) => {
      if (sec.typeKey === "hero_banner") {
        return {
          ...sec,
          content: {
            ...sec.content,
            badge: `${event.venue.name} · ${event.venue.area}`,
            heading: event.title,
            subheading:
              event.summary ||
              `${event.venue.name}, ${event.venue.area} · ${event.date} (${event.start}–${event.end}). Explore ${stallCount} curated stalls, ${stageCount} performance stage, and instant passes.`,
            ctaButtons: [
              { id: "ev-pass", label: "Book Visitor Passes", href: `/events/${event.slug}#passes`, variant: "primary" },
              { id: "ev-map", label: "Explore 2D Floor Plan", href: `/events/${event.slug}/map`, variant: "secondary" },
            ],
          },
        };
      }
      if (sec.typeKey === "why_choose_us") {
        return {
          ...sec,
          content: {
            ...sec.content,
            badge: "Passes & Event Highlights",
            heading: passes.length > 0 ? "Visitor Passes & Venue Highlights" : "Event Highlights & Stall Overview",
            subheading: `${event.footfall || "High-footfall"} · ${venueDims} layout with ${gateCount} entry/exit gates.`,
            items: passSummaryItems,
          },
        };
      }
      if (sec.typeKey === "our_stores" || sec.typeKey === "shop_by_category") {
        return {
          ...sec,
          typeId: 76,
          typeKey: "interactive_floor_plan",
          variant: "standard",
          content: {
            badge: floorLayout?.blueprintName ? `Blueprint: ${floorLayout.blueprintName}` : "Live 2D Venue Layout",
            heading: "Interactive 2D Layout, Stalls, Stage & Gates",
            subheading: mapSubheading,
            customFields: floorSectionCustomFields,
          },
        };
      }
      if (sec.typeKey === "call_to_action") {
        return {
          ...sec,
          content: {
            ...sec.content,
            badge: "Stalls & Gate Passes",
            heading: `Join ${event.title} at ${event.venue.name}`,
            subheading: `${stallCount} planned stalls across ${event.stallTypes.length || 1} zones. Book your booth or reserve visitor passes now.`,
            ctaButtons: [
              { id: "ev-stall-book", label: "Book Stall Slot", href: `/events/${event.slug}#book`, variant: "primary" },
              { id: "ev-checkin", label: "Gate Check-In QR", href: `/events/${event.slug}/checkin`, variant: "outline" },
            ],
          },
        };
      }
      return sec;
    });

    return { ...p, sections: nextSections };
  });

  return {
    ...hostPreset,
    ownerType: "host",
    ownerId: event.id,
    businessName: event.title,
    navigation: {
      ...hostPreset.navigation,
      announcementBar: {
        enabled: true,
        text: `🎪 ${event.title} · ${event.venue.name} · ${stallCount} Stalls & Live Passes Open!`,
        backgroundColor: "#E23744",
        textColor: "#ffffff",
      },
    },
    pages: customPages,
  };
}

function emptyPreviewStateForSync(): PreviewState {
  return {
    role: "host",
    actorId: null,
    account: null,
    shops: [],
    people: [],
    audit: [],
    profile: { businessName: "", category: "Handmade", city: "Pune", knownHostIds: [] },
    hostProfile: { name: "", city: "Pune", bio: "", kind: "agency" },
    customer: { name: "", phone: "", area: "" },
    shop: null,
    products: [],
    orders: [],
    reviews: [],
    tickets: [],
    places: [],
    bookings: [],
    customEvents: [],
    announcements: [],
    seedStatus: {},
    arrivals: {},
    blocked: {},
    showBooked: {},
    staff: [],
    stockMovements: [],
    invoices: [],
    leads: [],
  };
}

function normalizeStallCodeKey(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = cleaned.match(/^([A-Z]+)0*(\d+)$/);
  return m ? `${m[1]}-${Number(m[2])}` : cleaned;
}

/**
 * Resolve ONE canonical, live 2D FullEventPlanData for a specific MarketEvent.
 * Used across /events/[slug], /events/[slug]#book, /events/[slug]/map,
 * /events/[slug]/stalls, and /events/[slug]/tickets so every page displays
 * and mutates the exact same event layout, stalls, stages, gates, and passes.
 */
export function buildUnifiedPlanForMarketEvent(
  event: MarketEvent,
  opts: {
    state?: PreviewState;
    linkedPlanData?: FullEventPlanData | null;
  } = {}
): FullEventPlanData {
  const previewState = opts.state || emptyPreviewStateForSync();
  const linked = opts.linkedPlanData || null;
  const venueWidthFt = event.floorLayout?.venueWidthFt || linked?.plan?.venueWidthFt || 200;
  const venueDepthFt = event.floorLayout?.venueLengthFt || linked?.plan?.venueDepthFt || 150;
  const nowIso = linked?.plan?.updatedAt || new Date().toISOString();
  const planId = linked?.plan?.id || `plan-${event.id}`;

  const basePlan: EventPlan = linked?.plan
    ? {
        ...linked.plan,
        name: event.title || linked.plan.name,
        location: `${event.venue.name}, ${event.venue.area}`,
        date: event.date || linked.plan.date,
        venueWidthFt,
        venueDepthFt,
        linkedEventSlug: event.slug,
      }
    : {
        id: planId,
        ownerId: event.host.id || "user_host_amanora",
        name: event.title,
        type: event.theme || "flea",
        date: event.date,
        location: `${event.venue.name}, ${event.venue.area}`,
        venueWidthFt,
        venueDepthFt,
        snapFt: 2,
        showGrid: true,
        expectedAttendees: Number.parseInt(event.footfall.replace(/[^0-9]/g, ""), 10) || 1200,
        entryThroughputPerGatePerHour: 350,
        simpleMode: false,
        gstRatePct: 18,
        pricesIncludeGst: false,
        status: "published",
        linkedEventSlug: event.slug,
        blueprintId: event.floorLayout?.blueprintId,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

  // Index existing linked plan items by normalized stall code when available
  const linkedStallsByCode = new Map<string, LayoutItem>();
  const linkedNonStalls: LayoutItem[] = [];
  for (const item of linked?.items || []) {
    if (item.kind === "stall") {
      linkedStallsByCode.set(normalizeStallCodeKey(item.label), item);
    } else {
      linkedNonStalls.push(item);
    }
  }

  // Index explicit event.floorLayout.cadStalls by normalized stall code
  const cadStallByCode = new Map<string, CadStallItem>();
  for (const c of event.floorLayout?.cadStalls || []) {
    cadStallByCode.set(normalizeStallCodeKey(c.code), c);
  }

  const unifiedStallItems: LayoutItem[] = [];
  const usedLinkedKeys = new Set<string>();

  // Deterministic grid layout parameters so every tier has clean aisles without overlapping the promenade/stage
  let rowIndex = 0;
  for (const tier of event.stallTypes) {
    const slots = stallSlots(event, tier, previewState);
    const colsPerRow = Math.max(4, Math.min(8, Math.floor((venueWidthFt - 32) / 22)));

    slots.forEach((slot, idx) => {
      const normKey = normalizeStallCodeKey(slot.number);
      const linkedMatch = linkedStallsByCode.get(normKey) || linkedStallsByCode.get(normalizeStallCodeKey(slot.label));
      const cadMatch = cadStallByCode.get(normKey) || cadStallByCode.get(normalizeStallCodeKey(slot.label));

      if (linkedMatch) {
        usedLinkedKeys.add(normKey);
      }

      const col = idx % colsPerRow;
      const subRow = Math.floor(idx / colsPerRow);
      // Place Row 0 (e.g. A-1..A-6) along North Wing above promenade; subsequent rows cleanly south of promenade
      const defaultX = 16 + col * 24;
      const defaultY = rowIndex === 0 ? 16 + subRow * 18 : 66 + (rowIndex - 1) * 20 + subRow * 18;
      const wFt = linkedMatch?.w || cadMatch?.width || (tier.food ? 16 : 12);
      const hFt = linkedMatch?.h || cadMatch?.height || (tier.food ? 12 : 10);

      let status: LayoutItem["status"] = "available";
      if (slot.state === "booked" || slot.state === "yours" || linkedMatch?.status === "booked") {
        status = "booked";
      } else if (slot.state === "blocked" || linkedMatch?.status === "reserved") {
        status = "reserved";
      }

      unifiedStallItems.push({
        id: linkedMatch?.id || `slot-${tier.id}::${slot.number}`,
        planId,
        kind: "stall",
        label: slot.number,
        x: linkedMatch?.x ?? cadMatch?.x ?? defaultX,
        y: linkedMatch?.y ?? cadMatch?.y ?? Math.min(venueDepthFt - 26, defaultY),
        w: wFt,
        h: hFt,
        colour: linkedMatch?.colour || cadMatch?.zoneColor || (tier.food ? "#D97706" : "#059669"),
        locked: false,
        vendorName: slot.businessName || linkedMatch?.vendorName,
        vendorCategory: slot.category || slot.reservedForCategory || tier.name || linkedMatch?.vendorCategory,
        storefrontSlug: linkedMatch?.storefrontSlug,
        powerLoad: linkedMatch?.powerLoad || (tier.power ? "5A Dedicated Socket" : undefined),
        status,
        holdExpiresAt: linkedMatch?.holdExpiresAt,
        heldBy: linkedMatch?.heldBy,
        price: Math.round((tier.price || cadMatch?.price || 2500) * 100),
        paid: linkedMatch?.paid || (status === "booked" ? Math.round((tier.price || 2500) * 100) : 0),
        createdAt: linkedMatch?.createdAt || nowIso,
        updatedAt: nowIso,
      });
    });

    rowIndex += Math.max(1, Math.ceil(slots.length / colsPerRow));
  }

  // Include any extra stalls added directly inside linkedPlanData that weren't in stallTypes
  for (const item of linked?.items || []) {
    if (item.kind !== "stall") continue;
    const normKey = normalizeStallCodeKey(item.label);
    if (!usedLinkedKeys.has(normKey) && !unifiedStallItems.some((u) => normalizeStallCodeKey(u.label) === normKey)) {
      unifiedStallItems.push(item);
    }
  }

  // Build architectural non-stall elements (stages, gates, walkways, facilities)
  let architectureItems: LayoutItem[] = [];
  if (
    event.floorLayout &&
    ((event.floorLayout.stages?.length || 0) > 0 ||
      (event.floorLayout.gates?.length || 0) > 0 ||
      (event.floorLayout.roads?.length || 0) > 0 ||
      (event.floorLayout.decorations?.length || 0) > 0)
  ) {
    architectureItems = convertFloorLayoutToLayoutItems(
      { ...event.floorLayout, cadStalls: [] },
      [],
      planId,
      nowIso
    );
  } else if (linkedNonStalls.length > 0) {
    architectureItems = linkedNonStalls;
  } else {
    architectureItems = [
      {
        id: `${planId}-gate-north`,
        planId,
        kind: "gate",
        label: "Gate 1 (North Entry)",
        x: Math.round(venueWidthFt / 2 - 14),
        y: 2,
        w: 28,
        h: 5,
        colour: "#10B981",
        locked: false,
        price: 0,
        paid: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: `${planId}-gate-south`,
        planId,
        kind: "gate",
        label: "Gate 2 (South Exit & Load)",
        x: Math.round(venueWidthFt / 2 - 14),
        y: venueDepthFt - 7,
        w: 28,
        h: 5,
        colour: "#EF4444",
        locked: false,
        price: 0,
        paid: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: `${planId}-road-promenade`,
        planId,
        kind: "road",
        label: event.floorLayout?.walkwayLabel || "Central Visitor Promenade",
        x: 12,
        y: 44,
        w: Math.max(80, venueWidthFt - 24),
        h: 12,
        colour: "#475569",
        locked: false,
        price: 0,
        paid: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: `${planId}-stage-main`,
        planId,
        kind: "stage",
        label: event.shows[0]?.partner ? `${event.shows[0].role} · ${event.shows[0].partner}` : "Live Acoustic & Community Stage",
        x: Math.round(venueWidthFt / 2 - 28),
        y: venueDepthFt - 30,
        w: 56,
        h: 18,
        colour: "#6366F1",
        locked: false,
        price: 0,
        paid: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: `${planId}-wc`,
        planId,
        kind: "wc",
        label: "Restrooms & Helpdesk",
        x: venueWidthFt - 26,
        y: venueDepthFt - 24,
        w: 18,
        h: 12,
        colour: "#06B6D4",
        locked: false,
        price: 0,
        paid: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ];
  }

  const passes: Pass[] =
    linked?.passes && linked.passes.length > 0
      ? linked.passes
      : (event.passes && event.passes.length > 0
          ? event.passes.map((p) => ({
              id: p.id,
              planId,
              name: p.name,
              price: Math.round((p.price || 0) * 100),
              quantity: p.quantity,
              description: p.description,
              createdAt: nowIso,
              updatedAt: nowIso,
            }))
          : [
              {
                id: `${planId}-pass-ga`,
                planId,
                name: "General Entry Pass",
                price: 0,
                quantity: 500,
                description: `Free QR entry pass for ${event.title} at ${event.venue.name}.`,
                createdAt: nowIso,
                updatedAt: nowIso,
              },
              {
                id: `${planId}-pass-vip`,
                planId,
                name: "VIP Fast-Track & Stage Lounge Pass",
                price: 29900,
                quantity: 100,
                description: "Priority gate lane + shaded stage seating + curated showcase gift.",
                createdAt: nowIso,
                updatedAt: nowIso,
              },
            ]);

  return {
    plan: basePlan,
    items: [...architectureItems, ...unifiedStallItems],
    passes,
    offers: linked?.offers || [],
    bookings: linked?.bookings || [],
    payments: linked?.payments || [],
    expenses: linked?.expenses || [],
    vendors: linked?.vendors || [],
    staff: linked?.staff || [],
    guests: linked?.guests || [],
    sponsors: linked?.sponsors || [],
    risks: linked?.risks || [],
    tasks: linked?.tasks || [],
    schedule: linked?.schedule || [],
  };
}

/**
 * Resolve any clicked LayoutItem back to the MarketEvent stallTypeId + slot number
 * so clicking any booth on the 2D map selects it inside the Booking / Payment card.
 */
export function matchSlotPickFromLayoutItem(
  event: MarketEvent,
  item: LayoutItem,
  state?: PreviewState
): { stallTypeId: string; number: string } | null {
  if (item.id.startsWith("slot-") && item.id.includes("::")) {
    const withoutPrefix = item.id.slice("slot-".length);
    const sepIdx = withoutPrefix.indexOf("::");
    if (sepIdx > 0) {
      return {
        stallTypeId: withoutPrefix.slice(0, sepIdx),
        number: withoutPrefix.slice(sepIdx + 2),
      };
    }
  }

  const previewState = state || emptyPreviewStateForSync();
  const targetKey = normalizeStallCodeKey(item.label);
  for (const tier of event.stallTypes) {
    const slots = stallSlots(event, tier, previewState);
    for (const slot of slots) {
      if (
        normalizeStallCodeKey(slot.number) === targetKey ||
        normalizeStallCodeKey(slot.label) === targetKey
      ) {
        return { stallTypeId: tier.id, number: slot.number };
      }
    }
  }
  return null;
}

/**
 * Find the LayoutItem.id matching a BookPanel StallPick so table/grid selections highlight on the 2D map.
 */
export function findLayoutItemIdForPick(
  pick: { stallTypeId: string; number: string } | null,
  items: LayoutItem[]
): string | null {
  if (!pick) return null;
  const directId = `slot-${pick.stallTypeId}::${pick.number}`;
  const directMatch = items.find((i) => i.id === directId);
  if (directMatch) return directMatch.id;

  const targetKey = normalizeStallCodeKey(pick.number);
  const byLabel = items.find((i) => i.kind === "stall" && normalizeStallCodeKey(i.label) === targetKey);
  return byLabel?.id || null;
}

/**
 * Resolve multi-hall view for an event (Hall A, Hall B, Outdoor, etc.).
 * Single-hall events or the primary hall return `basePlanData` unchanged.
 */
export function resolveHallPlanData(
  basePlanData: FullEventPlanData | null,
  event: MarketEvent | undefined,
  hallId?: string
): FullEventPlanData | null {
  if (!basePlanData) return null;
  const halls = event?.floorLayout?.halls;
  if (!halls || halls.length <= 1 || !hallId || hallId === halls[0].id) {
    return basePlanData;
  }

  const hall = halls.find((h) => h.id === hallId);
  if (!hall) return basePlanData;

  const hallLayout = hall.floorLayout;
  const convertedItems = convertFloorLayoutToLayoutItems(
    hallLayout,
    event?.stallTypes || [],
    `${basePlanData.plan.id}-${hall.id}`,
    basePlanData.plan.updatedAt
  );

  return {
    ...basePlanData,
    plan: {
      ...basePlanData.plan,
      name: `${basePlanData.plan.name} · ${hall.name}`,
      venueWidthFt: hallLayout.venueWidthFt || basePlanData.plan.venueWidthFt,
      venueDepthFt: hallLayout.venueLengthFt || basePlanData.plan.venueDepthFt,
    },
    items: convertedItems,
  };
}

/**
 * Computes INR (paise) GST Tax Invoice breakdown (18% GST = 9% CGST + 9% SGST)
 * along with deposit paid and remaining balance due.
 */
export function computeGstInvoiceBreakdown(
  totalFeePaise: number,
  paidPaise?: number,
  gstRatePct = 18
) {
  const total = Math.max(0, Math.round(totalFeePaise || 0));
  const paid = paidPaise === undefined ? total : Math.max(0, Math.min(total, Math.round(paidPaise)));
  const balanceDue = Math.max(0, total - paid);
  const divisor = 1 + gstRatePct / 100;
  const taxableBase = Math.round(total / divisor);
  const totalGst = Math.max(0, total - taxableBase);
  const cgst = Math.floor(totalGst / 2);
  const sgst = totalGst - cgst;
  return {
    totalPaise: total,
    paidPaise: paid,
    balanceDuePaise: balanceDue,
    taxableBasePaise: taxableBase,
    totalGstPaise: totalGst,
    cgstPaise: cgst,
    sgstPaise: sgst,
    isFullyPaid: balanceDue === 0,
  };
}

