import type {
  CadDecorItem,
  CadGateItem,
  CadRoadItem,
  CadStageItem,
  CadStallItem,
  FloorLayout,
  StallType,
} from "../types";

export type SmartLayoutStyleId =
  | "grand_promenade_flea"
  | "holi_concert_arena"
  | "night_food_bazaar"
  | "royal_courtyard_u"
  | "expo_cross_axis"
  | "society_lawn_popup"
  | "b2b_trade_expo"
  | "dandiya_garba_arena"
  | "diwali_mela_bazaar";

export interface SmartLayoutPresetMeta {
  id: SmartLayoutStyleId;
  name: string;
  badge: string;
  tagline: string;
  icon: string;
  defaultStalls: number;
  defaultFoodBays: number;
  defaultStages: number;
  defaultGates: number;
  defaultWidthFt: number;
  defaultLengthFt: number;
  walkwayLabel: string;
  surface: FloorLayout["venuePreset"];
}

export const SMART_LAYOUT_PRESETS: SmartLayoutPresetMeta[] = [
  {
    id: "grand_promenade_flea",
    name: "Grand Central Promenade Flea",
    badge: "Most Popular",
    tagline: "Twin artisan rows flanking a wide central boulevard, anchor acoustic stage & shady dining grove.",
    icon: "🎪",
    defaultStalls: 20,
    defaultFoodBays: 4,
    defaultStages: 1,
    defaultGates: 3,
    defaultWidthFt: 200,
    defaultLengthFt: 150,
    walkwayLabel: "Central Grand Promenade",
    surface: "amanora_mall",
  },
  {
    id: "holi_concert_arena",
    name: "Holi & Music Festival Arena",
    badge: "High Capacity",
    tagline: "Commanding main stage + DJ bay facing open standing lawn, VIP lounge & perimeter festival stalls.",
    icon: "🎶",
    defaultStalls: 16,
    defaultFoodBays: 4,
    defaultStages: 1,
    defaultGates: 4,
    defaultWidthFt: 240,
    defaultLengthFt: 160,
    walkwayLabel: "Festival Fan Concourse",
    surface: "society_lawn",
  },
  {
    id: "night_food_bazaar",
    name: "Night Market & Food Street",
    badge: "Food + Crafts",
    tagline: "Twin illuminated street-food avenues along south wing, artisanal shopping rows north & live busker deck.",
    icon: "🏮",
    defaultStalls: 18,
    defaultFoodBays: 6,
    defaultStages: 1,
    defaultGates: 3,
    defaultWidthFt: 220,
    defaultLengthFt: 150,
    walkwayLabel: "Lantern Night Street",
    surface: "amanora_mall",
  },
  {
    id: "royal_courtyard_u",
    name: "Royal Courtyard U-Pavilion",
    badge: "Symmetric U-Plan",
    tagline: "Boutique U-shaped gallery surrounding an open central courtyard with photo wall, lounge & head stage.",
    icon: "🏛️",
    defaultStalls: 18,
    defaultFoodBays: 3,
    defaultStages: 1,
    defaultGates: 3,
    defaultWidthFt: 200,
    defaultLengthFt: 160,
    walkwayLabel: "Courtyard Gallery Walk",
    surface: "society_lawn",
  },
  {
    id: "expo_cross_axis",
    name: "Cross-Axis (+) Exhibition Expo",
    badge: "4-Quadrant Grid",
    tagline: "4 distinct category quadrants intersecting at a central showcase plaza with 4 perimeter entry gates.",
    icon: "🧭",
    defaultStalls: 24,
    defaultFoodBays: 4,
    defaultStages: 1,
    defaultGates: 4,
    defaultWidthFt: 240,
    defaultLengthFt: 180,
    walkwayLabel: "Cross-Axis Boulevard",
    surface: "corporate_techpark",
  },
  {
    id: "society_lawn_popup",
    name: "Township Society Lawn Pop-Up",
    badge: "Compact Cozy",
    tagline: "Fast residential weekend layout: crisp double artisan row, family seating hub & residential gate.",
    icon: "🌿",
    defaultStalls: 12,
    defaultFoodBays: 2,
    defaultStages: 1,
    defaultGates: 2,
    defaultWidthFt: 160,
    defaultLengthFt: 120,
    walkwayLabel: "Garden Walk",
    surface: "society_lawn",
  },
  {
    id: "b2b_trade_expo",
    name: "B2B Trade & Industrial Expo Hall",
    badge: "Shell & Bare Space",
    tagline: "Wide heavy-aisle grid for manufacturing, real estate & tech expos with Keynote stage & DG bays.",
    icon: "🏢",
    defaultStalls: 28,
    defaultFoodBays: 4,
    defaultStages: 1,
    defaultGates: 4,
    defaultWidthFt: 260,
    defaultLengthFt: 180,
    walkwayLabel: "Exhibition Spine Avenue",
    surface: "corporate_techpark",
  },
  {
    id: "dandiya_garba_arena",
    name: "Dandiya & Garba Navratri Arena",
    badge: "Occasion / Festive",
    tagline: "Open central dance circle facing folk stage + outer craft & festive food perimeter + security gates.",
    icon: "💃",
    defaultStalls: 18,
    defaultFoodBays: 5,
    defaultStages: 1,
    defaultGates: 4,
    defaultWidthFt: 240,
    defaultLengthFt: 180,
    walkwayLabel: "Navratri Perimeter Walk",
    surface: "society_lawn",
  },
  {
    id: "diwali_mela_bazaar",
    name: "Festive Diwali & Holiday Mela",
    badge: "Seasonal Mela",
    tagline: "Twin illuminated bazaar aisles, festive selfie zone, ethnic stage & street-food promenade.",
    icon: "🪔",
    defaultStalls: 24,
    defaultFoodBays: 5,
    defaultStages: 1,
    defaultGates: 3,
    defaultWidthFt: 220,
    defaultLengthFt: 160,
    walkwayLabel: "Lantern Bazaar Boulevard",
    surface: "amanora_mall",
  },
];

export interface SmartLayoutOptions {
  style: SmartLayoutStyleId;
  venueWidthFt?: number;
  venueLengthFt?: number;
  stallCount?: number;
  foodBayCount?: number;
  includeStage?: boolean;
  gateCount?: number;
  includeLoungeAndFacilities?: boolean;
  standardPrice?: number;
  foodPrice?: number;
}

export interface GeneratedSmartLayout {
  floorLayout: FloorLayout;
  stallTypes: StallType[];
  summary: {
    stallsCount: number;
    stagesCount: number;
    gatesCount: number;
    roadsCount: number;
    decorCount: number;
  };
}

/**
 * Coordinates in CadFloorPlanner are stored in canvas pixels where
 * SCALE = 7 px/ft and ground plot starts at GROUND_OFFSET_X = 60, GROUND_OFFSET_Y = 60.
 * Keeping consistent pixel coordinates guarantees seamless alignment inside CadFloorPlanner!
 */
const CAD_SCALE = 7;
const CAD_OFFSET_X = 60;
const CAD_OFFSET_Y = 60;

function ftToPxX(ftX: number): number {
  return Math.round(CAD_OFFSET_X + ftX * CAD_SCALE);
}

function ftToPxY(ftY: number): number {
  return Math.round(CAD_OFFSET_Y + ftY * CAD_SCALE);
}

export function generateSmartEventLayout(opts: SmartLayoutOptions): GeneratedSmartLayout {
  const preset = SMART_LAYOUT_PRESETS.find((p) => p.id === opts.style) || SMART_LAYOUT_PRESETS[0];
  const widthFt = Math.max(120, Math.min(400, opts.venueWidthFt ?? preset.defaultWidthFt));
  const lengthFt = Math.max(90, Math.min(300, opts.venueLengthFt ?? preset.defaultLengthFt));

  const targetRetailStalls = Math.max(4, Math.min(48, opts.stallCount ?? preset.defaultStalls));
  const targetFoodBays = Math.max(0, Math.min(12, opts.foodBayCount ?? preset.defaultFoodBays));
  const includeStage = opts.includeStage !== false;
  const gateCount = Math.max(2, Math.min(4, opts.gateCount ?? preset.defaultGates));
  const includeComfort = opts.includeLoungeAndFacilities !== false;

  const stdPrice = opts.standardPrice ?? 2500;
  const canopyPrice = Math.max(1200, Math.round(stdPrice * 0.65));
  const foodPrice = opts.foodPrice ?? 5000;

  const stalls: CadStallItem[] = [];
  const stages: CadStageItem[] = [];
  const roads: CadRoadItem[] = [];
  const gates: CadGateItem[] = [];
  const decorations: CadDecorItem[] = [];

  // 1. Walkways & Gates (Perimeter-anchored, unobstructed circulation)
  if (opts.style === "expo_cross_axis") {
    roads.push(
      {
        id: "road-cross-h",
        name: preset.walkwayLabel,
        orientation: "horizontal",
        width: widthFt - 28,
        height: 14,
        x: ftToPxX(14),
        y: ftToPxY(Math.round(lengthFt / 2 - 7)),
        label: preset.walkwayLabel,
        color: "#E2E8F0",
      },
      {
        id: "road-cross-v",
        name: "North-South Concourse",
        orientation: "vertical",
        width: 14,
        height: lengthFt - 28,
        x: ftToPxX(Math.round(widthFt / 2 - 7)),
        y: ftToPxY(14),
        label: "North-South Axis",
        color: "#E2E8F0",
      }
    );
  } else if (opts.style === "holi_concert_arena") {
    roads.push({
      id: "road-arena-loop",
      name: preset.walkwayLabel,
      orientation: "horizontal",
      width: widthFt - 44,
      height: 14,
      x: ftToPxX(22),
      y: ftToPxY(Math.round(lengthFt * 0.56)),
      label: preset.walkwayLabel,
      color: "#E2E8F0",
    });
  } else {
    roads.push({
      id: "road-main-promenade",
      name: preset.walkwayLabel,
      orientation: "horizontal",
      width: widthFt - 30,
      height: 14,
      x: ftToPxX(15),
      y: ftToPxY(Math.round(lengthFt * 0.44)),
      label: preset.walkwayLabel,
      color: "#E2E8F0",
    });
  }

  // Gates cleanly aligned on North / South / East / West fences
  gates.push(
    {
      id: "gate-north-entry",
      name: "Main Entry Gate (North)",
      type: "entry",
      width: 18,
      height: 5,
      x: ftToPxX(Math.round(widthFt / 2 - 9)),
      y: ftToPxY(1),
      label: "MAIN ENTRY GATE 1",
    },
    {
      id: "gate-south-exit",
      name: "Emergency & South Exit",
      type: "emergency",
      width: 18,
      height: 5,
      x: ftToPxX(Math.round(widthFt / 2 - 9)),
      y: ftToPxY(lengthFt - 6),
      label: "SOUTH EXIT / EGRESS",
    }
  );
  if (gateCount >= 3) {
    gates.push({
      id: "gate-east-vip",
      name: "VIP & Service Gate (East)",
      type: "vip",
      width: 12,
      height: 5,
      x: ftToPxX(widthFt - 14),
      y: ftToPxY(Math.round(lengthFt * 0.48)),
      label: "VIP GATE 3",
    });
  }
  if (gateCount >= 4) {
    gates.push({
      id: "gate-west-service",
      name: "Vendor Unloading Dock (West)",
      type: "service",
      width: 12,
      height: 5,
      x: ftToPxX(2),
      y: ftToPxY(Math.round(lengthFt * 0.48)),
      label: "SERVICE DOCK 4",
    });
  }

  // 2. Performance Stage placement tailored to style
  if (includeStage) {
    if (opts.style === "holi_concert_arena") {
      stages.push({
        id: "stage-main",
        name: "Main DJ & Festival Stage",
        type: "main",
        width: 56,
        height: 24,
        x: ftToPxX(Math.round(widthFt / 2 - 28)),
        y: ftToPxY(12),
        label: "MAIN FESTIVAL STAGE",
        color: "#6366F1",
      });
    } else if (opts.style === "royal_courtyard_u") {
      stages.push({
        id: "stage-main",
        name: "Royal Courtyard Stage",
        type: "main",
        width: 48,
        height: 20,
        x: ftToPxX(Math.round(widthFt / 2 - 24)),
        y: ftToPxY(12),
        label: "ROYAL COURTYARD STAGE",
        color: "#6366F1",
      });
    } else {
      stages.push({
        id: "stage-main",
        name: "Live Acoustic & Community Stage",
        type: "anchor",
        width: 44,
        height: 18,
        x: ftToPxX(Math.round(widthFt / 2 - 22)),
        y: ftToPxY(lengthFt - 28),
        label: "LIVE PERFORMANCE STAGE",
        color: "#6366F1",
      });
    }
  }

  // 3. Smart Collision-Free Stall Placement per Architecture Style
  const appendStall = (
    idxNum: number,
    prefix: string,
    zone: string,
    zoneColor: string,
    ftX: number,
    ftY: number,
    wFt: number,
    hFt: number,
    price: number,
    food: boolean,
    categoryRestriction?: string
  ) => {
    const code = `${prefix}-${String(idxNum).padStart(2, "0")}`;
    stalls.push({
      id: `smart-${prefix.toLowerCase()}-${idxNum}`,
      code,
      zone,
      zoneColor,
      width: wFt,
      height: hFt,
      sizeLabel: `${wFt}×${hFt} ft`,
      price,
      x: ftToPxX(ftX),
      y: ftToPxY(ftY),
      food,
      power: true,
      categoryRestriction,
      status: "open",
    });
  };

  if (opts.style === "holi_concert_arena" || opts.style === "dandiya_garba_arena") {
    // Side wings along West (col X=14) and East (col X=widthFt-28), keeping center fan/dance pit wide open!
    const isDandiya = opts.style === "dandiya_garba_arena";
    decorations.push({
      id: "dec-center-pit",
      name: isDandiya ? "Central Garba Dance Ring" : "Open Holi Splash Crowd Pit",
      type: "standing_pit",
      width: Math.max(60, Math.round(widthFt * 0.44)),
      height: Math.max(40, Math.round(lengthFt * 0.36)),
      x: ftToPxX(Math.round(widthFt * 0.28)),
      y: ftToPxY(Math.round(lengthFt * 0.28)),
      structureHeightFt: 4,
      capacityEstimate: isDandiya ? 450 : 600,
      label: isDandiya ? "CENTRAL GARBA RING" : "GA STANDING / SPLASH PIT",
    });
    const perWing = Math.ceil(targetRetailStalls / 2);
    const wingGap = Math.max(12, Math.floor((lengthFt - 44) / Math.max(1, perWing)));
    for (let i = 0; i < targetRetailStalls; i += 1) {
      const isWest = i < perWing;
      const idxInWing = isWest ? i : i - perWing;
      const ftX = isWest ? 14 : widthFt - 28;
      const ftY = 22 + idxInWing * Math.min(18, wingGap);
      if (ftY + 12 <= lengthFt - 14) {
        appendStall(
          i + 1,
          "A",
          isWest ? "West Wing Bazaar" : "East Wing Bazaar",
          isWest ? "#E23744" : "#4F46E5",
          ftX,
          ftY,
          12,
          10,
          stdPrice,
          false
        );
      }
    }
    // Food bays along south avenue left/right
    for (let f = 0; f < targetFoodBays; f += 1) {
      const ftX = 36 + f * 24;
      if (ftX + 18 < widthFt - 32) {
        appendStall(f + 1, "FC", "Food & Hydration Strip", "#D97706", ftX, lengthFt - 42, 18, 12, foodPrice, true, "Home food");
      }
    }
  } else if (opts.style === "royal_courtyard_u") {
    // U-Shape: West column + East column + South bottom row opening toward North Courtyard & Stage
    const sideCount = Math.floor(targetRetailStalls * 0.35);
    const bottomCount = Math.max(2, targetRetailStalls - sideCount * 2);
    for (let i = 0; i < sideCount; i += 1) {
      const ftY = 24 + i * 16;
      if (ftY + 14 < lengthFt - 36) {
        appendStall(i + 1, "W", "West Pavilion Wing", "#E23744", 16, ftY, 12, 12, stdPrice, false);
        appendStall(i + 1, "E", "East Pavilion Wing", "#059669", widthFt - 28, ftY, 12, 12, stdPrice, false);
      }
    }
    const startBottomX = Math.max(36, Math.round((widthFt - bottomCount * 16) / 2));
    for (let b = 0; b < bottomCount; b += 1) {
      const ftX = startBottomX + b * 16;
      if (ftX + 12 < widthFt - 32) {
        appendStall(b + 1, "C", "South Artisan Canopy", "#4F46E5", ftX, lengthFt - 52, 10, 10, canopyPrice, false);
      }
    }
    for (let f = 0; f < targetFoodBays; f += 1) {
      const ftX = 36 + f * 22;
      if (ftX + 18 < widthFt - 32) {
        appendStall(f + 1, "FC", "Food Court", "#D97706", ftX, lengthFt - 34, 16, 12, foodPrice, true, "Home food");
      }
    }
  } else if (opts.style === "expo_cross_axis") {
    // 4 neat quadrants around the central cross axes
    const qCapacity = Math.ceil(targetRetailStalls / 4);
    const quadrants = [
      { prefix: "N", zone: "NW Pavilion", color: "#E23744", ox: 18, oy: 18 },
      { prefix: "E", zone: "NE Pavilion", color: "#4F46E5", ox: Math.round(widthFt / 2 + 14), oy: 18 },
      { prefix: "W", zone: "SW Canopy", color: "#059669", ox: 18, oy: Math.round(lengthFt / 2 + 14) },
      { prefix: "S", zone: "SE Canopy", color: "#0EA5E9", ox: Math.round(widthFt / 2 + 14), oy: Math.round(lengthFt / 2 + 14) },
    ];
    let placed = 0;
    for (const q of quadrants) {
      for (let idx = 0; idx < qCapacity && placed < targetRetailStalls; idx += 1) {
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const ftX = q.ox + col * 16;
        const ftY = q.oy + row * 15;
        if (ftX + 12 < widthFt - 14 && ftY + 12 < lengthFt - 32) {
          appendStall(idx + 1, q.prefix, q.zone, q.color, ftX, ftY, 10, 10, stdPrice, false);
          placed += 1;
        }
      }
    }
    for (let f = 0; f < targetFoodBays; f += 1) {
      const ftX = 20 + f * 22;
      if (ftX + 18 < widthFt - 20) {
        appendStall(f + 1, "FC", "Food Avenue", "#D97706", ftX, lengthFt - 44, 18, 12, foodPrice, true, "Home food");
      }
    }
  } else {
    // Symmetric Promenade / Night Market / Society Lawn grid
    const northRowY1 = 16;
    const northRowY2 = 32;
    const southRowY1 = Math.round(lengthFt * 0.44) + 20;
    const colsMax = Math.max(4, Math.floor((widthFt - 32) / 16));
    const perHalf = Math.ceil(targetRetailStalls / 2);

    for (let i = 0; i < perHalf; i += 1) {
      const col = i % colsMax;
      const row = Math.floor(i / colsMax);
      const ftX = 16 + col * 16;
      const ftY = row === 0 ? northRowY1 : northRowY2;
      appendStall(i + 1, "A", "Zone A - North Promenade", "#E23744", ftX, ftY, 10, 10, stdPrice, false);
    }

    const remaining = targetRetailStalls - perHalf;
    const southRowsCount = Math.max(1, Math.ceil(remaining / colsMax));
    for (let j = 0; j < remaining; j += 1) {
      const col = j % colsMax;
      const rowC = Math.floor(j / colsMax);
      const ftX = 16 + col * 16;
      appendStall(j + 1, "C", "Zone C - Artisan Canopy Row", "#059669", ftX, southRowY1 + rowC * 14, 10, 10, canopyPrice, false);
    }

    const foodY = Math.min(lengthFt - 18, southRowY1 + southRowsCount * 14 + 2);
    for (let f = 0; f < targetFoodBays; f += 1) {
      const ftX = 16 + f * 24;
      if (ftX + 20 <= widthFt - 18) {
        appendStall(f + 1, "FC", "Food Court Avenue", "#D97706", ftX, foodY, 18, 12, foodPrice, true, "Home food");
      }
    }
  }

  // 4. Comfort Zones & Event Facilities (Dining lounge, Photo wall, Water, Restrooms)
  if (includeComfort) {
    decorations.push(
      {
        id: "dec-photo-booth",
        name: "Welcome Selfie & Brand Arch",
        type: "photo_booth",
        width: 14,
        height: 10,
        x: ftToPxX(16),
        y: ftToPxY(10),
        label: "Photo Arch",
      },
      {
        id: "dec-dining-lounge",
        name: "Shaded Visitor Seating Lounge",
        type: "dining",
        width: 24,
        height: 14,
        x: ftToPxX(widthFt - 42),
        y: ftToPxY(lengthFt - 28),
        label: "Shaded Dining Lounge",
      },
      {
        id: "dec-water-station",
        name: "Free Drinking Water & Aid",
        type: "water",
        width: 10,
        height: 8,
        x: ftToPxX(widthFt - 26),
        y: ftToPxY(12),
        label: "Water & First Aid",
      },
      {
        id: "dec-restroom",
        name: "Clean Restrooms & Wash",
        type: "restroom",
        width: 12,
        height: 10,
        x: ftToPxX(14),
        y: ftToPxY(lengthFt - 22),
        label: "Restrooms (WC)",
      }
    );
  }

  // 5. Group stalls into coherent StallType tiers
  const groupMap = new Map<string, { code: string; name: string; size: string; price: number; count: number; food: boolean }>();
  for (const s of stalls) {
    const prefix = s.code.split("-")[0] || "A";
    const key = `${prefix}:${s.price}`;
    const existing = groupMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      groupMap.set(key, {
        code: prefix,
        name: s.zone,
        size: s.sizeLabel,
        price: s.price,
        count: 1,
        food: s.food,
      });
    }
  }

  const stallTypes: StallType[] = Array.from(groupMap.values()).map((g, idx) => ({
    id: `smart-tier-${g.code.toLowerCase()}-${idx + 1}`,
    code: g.code,
    name: g.name,
    size: g.size,
    price: g.price,
    quantity: g.count,
    includes: g.food
      ? ["FSSAI prep counter", "15A Heavy Power & Water", "Grease tray support"]
      : ["Display table & 2 chairs", "Weather canopy cover", "5A Dedicated Power Socket"],
    power: true,
    food: g.food,
    maxPerCategory: Math.max(2, Math.ceil(g.count / 2)),
    zoneName: g.name,
  }));

  const floorLayout: FloorLayout = {
    venuePreset: preset.surface,
    layoutName: preset.name,
    walkwayLabel: preset.walkwayLabel,
    venueWidthFt: widthFt,
    venueLengthFt: lengthFt,
    cadStalls: stalls,
    stages,
    roads,
    gates,
    decorations,
  };

  return {
    floorLayout,
    stallTypes,
    summary: {
      stallsCount: stalls.length,
      stagesCount: stages.length,
      gatesCount: gates.length,
      roadsCount: roads.length,
      decorCount: decorations.length,
    },
  };
}

/**
 * Effortlessly tidy / auto-align existing stalls into clean parallel aisles without overlap
 * while preserving stages, gates, roads, and stall metadata.
 */
export function tidyAndAlignCadStalls(
  stalls: CadStallItem[],
  venueWidthFt: number,
  venueLengthFt: number
): CadStallItem[] {
  if (stalls.length === 0) return stalls;
  const colsMax = Math.max(4, Math.floor((venueWidthFt - 32) / 16));
  const regular = stalls.filter((s) => !s.food);
  const food = stalls.filter((s) => s.food);

  const alignedRegular = regular.map((s, idx) => {
    const col = idx % colsMax;
    const row = Math.floor(idx / colsMax);
    const ftX = 16 + col * 16;
    const ftY = row < 2 ? 16 + row * 15 : Math.round(venueLengthFt * 0.44) + 20 + (row - 2) * 16;
    return {
      ...s,
      x: ftToPxX(ftX),
      y: ftToPxY(Math.min(venueLengthFt - 22, ftY)),
    };
  });

  const alignedFood = food.map((s, idx) => {
    const ftX = 16 + (idx % Math.max(3, colsMax - 2)) * 24;
    const ftY = Math.min(venueLengthFt - 38, Math.round(venueLengthFt * 0.72) + Math.floor(idx / Math.max(3, colsMax - 2)) * 16);
    return {
      ...s,
      x: ftToPxX(ftX),
      y: ftToPxY(ftY),
    };
  });

  return [...alignedRegular, ...alignedFood];
}
