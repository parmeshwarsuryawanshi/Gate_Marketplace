import type {
  CadBridgeItem,
  CadDecorItem,
  CadGateItem,
  CadRoadItem,
  CadStageItem,
  CadStallItem,
} from "../types";

export const CAD_SCALE_PX_PER_FT = 7;
export const CAD_GROUND_OFFSET_X = 60;
export const CAD_GROUND_OFFSET_Y = 60;

export interface FootprintFt {
  xFt: number;
  yFt: number;
  wFt: number;
  hFt: number;
}

export interface SectionProjectedItem {
  id: string;
  kind: "stall" | "stage" | "gate" | "bridge" | "structure" | "road";
  subtype: string;
  label: string;
  startFt: number;
  spanFt: number;
  plinthFt: number;
  bodyHeightFt: number;
  roofHeightFt: number;
  totalHeightFt: number;
  clearanceFt?: number;
  isCut: boolean;
  depthDistanceFt: number;
  color: string;
  hasTruss?: boolean;
}

export interface ElevationProjectedItem extends SectionProjectedItem {
  depthFromFaceFt: number;
}

export interface EventOpsSummary {
  totalCrowdCapacity: number;
  seatedCapacity: number;
  standingCapacity: number;
  entryGatesCount: number;
  emergencyGatesCount: number;
  egressTimeMinutes: number;
  requiredPowerKw: number;
  availableGeneratorKw: number;
  powerBalanced: boolean;
  minAisleWidthFt: number;
  fireLaneCompliant: boolean;
  coveredCanopySqFt: number;
}

export function canvasPxToFtRect(
  xPx: number,
  yPx: number,
  wFt: number,
  hFt: number,
  rotation = 0
): FootprintFt {
  const xFt = (xPx - CAD_GROUND_OFFSET_X) / CAD_SCALE_PX_PER_FT;
  const yFt = (yPx - CAD_GROUND_OFFSET_Y) / CAD_SCALE_PX_PER_FT;
  const normalizedRot = ((rotation % 360) + 360) % 360;
  if (normalizedRot === 90 || normalizedRot === 270) {
    // Rotate around center so bounding extents swap cleanly
    const cx = xFt + wFt / 2;
    const cy = yFt + hFt / 2;
    return {
      xFt: Math.max(0, cx - hFt / 2),
      yFt: Math.max(0, cy - wFt / 2),
      wFt: hFt,
      hFt: wFt,
    };
  }
  return {
    xFt: Math.max(0, xFt),
    yFt: Math.max(0, yFt),
    wFt,
    hFt,
  };
}

export function getStageHeightsFt(stage: CadStageItem): {
  plinthFt: number;
  bodyHeightFt: number;
  roofHeightFt: number;
  hasTruss: boolean;
} {
  const plinthFt =
    stage.deckHeightFt ??
    (stage.type === "main" ? 4.5 : stage.type === "vip" ? 3 : 2.5);
  const totalRig =
    stage.trussHeightFt ??
    (stage.type === "main" ? 24 : stage.type === "anchor" ? 16 : stage.type === "dj" ? 15 : 13);
  const roofHeightFt = stage.type === "main" || stage.type === "anchor" ? 3 : 2;
  const bodyHeightFt = Math.max(4, totalRig - plinthFt - roofHeightFt);
  return { plinthFt, bodyHeightFt, roofHeightFt, hasTruss: true };
}

export function getDecorHeightsFt(decor: CadDecorItem): {
  plinthFt: number;
  bodyHeightFt: number;
  roofHeightFt: number;
  hasTruss: boolean;
  color: string;
} {
  switch (decor.type) {
    case "german_hangar": {
      const h = decor.structureHeightFt ?? 22;
      return { plinthFt: 0.5, bodyHeightFt: Math.max(10, h - 7), roofHeightFt: 6.5, hasTruss: true, color: "#475569" };
    }
    case "pagoda_tent": {
      const h = decor.structureHeightFt ?? 16;
      return { plinthFt: 0.5, bodyHeightFt: Math.max(7, h - 6), roofHeightFt: 5.5, hasTruss: false, color: "#B45309" };
    }
    case "seating_theatre":
    case "banquet_pods":
      return { plinthFt: 0.25, bodyHeightFt: 3.5, roofHeightFt: 0, hasTruss: false, color: "#0F766E" };
    case "standing_pit":
      return { plinthFt: 0, bodyHeightFt: 4, roofHeightFt: 0, hasTruss: false, color: "#DC2626" };
    case "queue_barricade":
      return { plinthFt: 0, bodyHeightFt: 3.8, roofHeightFt: 0, hasTruss: false, color: "#64748B" };
    case "dg_power":
      return { plinthFt: 0.5, bodyHeightFt: 7.5, roofHeightFt: 0, hasTruss: false, color: "#334155" };
    case "lights_tree":
      return { plinthFt: 1, bodyHeightFt: decor.structureHeightFt ?? 17, roofHeightFt: 2, hasTruss: true, color: "#D97706" };
    case "photo_booth":
      return { plinthFt: 0.5, bodyHeightFt: 9.5, roofHeightFt: 2, hasTruss: false, color: "#E23744" };
    case "restroom":
      return { plinthFt: 0.5, bodyHeightFt: 8, roofHeightFt: 1, hasTruss: false, color: "#475569" };
    default:
      return { plinthFt: 0.5, bodyHeightFt: 8, roofHeightFt: 2, hasTruss: false, color: "#0D9488" };
  }
}

function collectUnifiedGeometry(params: {
  stalls: CadStallItem[];
  stages: CadStageItem[];
  roads: CadRoadItem[];
  gates: CadGateItem[];
  decorations: CadDecorItem[];
  bridges: CadBridgeItem[];
}) {
  const list: Array<{
    id: string;
    kind: SectionProjectedItem["kind"];
    subtype: string;
    label: string;
    rect: FootprintFt;
    plinthFt: number;
    bodyHeightFt: number;
    roofHeightFt: number;
    clearanceFt?: number;
    color: string;
    hasTruss?: boolean;
  }> = [];

  for (const s of params.stalls) {
    const canopyApex = s.canopyHeightFt ?? (s.food ? 11.5 : 10);
    list.push({
      id: s.id,
      kind: "stall",
      subtype: s.food ? "food_stall" : "artisan_stall",
      label: `${s.code}${s.food ? " (F&B)" : ""}`,
      rect: canvasPxToFtRect(s.x, s.y, s.width, s.height, s.rotation),
      plinthFt: 0.5,
      bodyHeightFt: Math.max(6, canopyApex - 3),
      roofHeightFt: 2.5,
      color: s.zoneColor || "#E23744",
      hasTruss: false,
    });
  }

  for (const st of params.stages) {
    const h = getStageHeightsFt(st);
    list.push({
      id: st.id,
      kind: "stage",
      subtype: st.type,
      label: st.label || st.name,
      rect: canvasPxToFtRect(st.x, st.y, st.width, st.height, st.rotation),
      plinthFt: h.plinthFt,
      bodyHeightFt: h.bodyHeightFt,
      roofHeightFt: h.roofHeightFt,
      color: st.color || "#1E293B",
      hasTruss: h.hasTruss,
    });
  }

  for (const g of params.gates) {
    const archH = g.archHeightFt ?? (g.type === "entry" ? 18 : g.type === "vip" ? 15 : 14);
    list.push({
      id: g.id,
      kind: "gate",
      subtype: g.type,
      label: g.label || g.name,
      rect: canvasPxToFtRect(g.x, g.y, g.width, g.height, g.rotation),
      plinthFt: 0,
      bodyHeightFt: archH - 3.5,
      roofHeightFt: 3.5,
      clearanceFt: Math.max(10, archH - 4),
      color: g.type === "emergency" ? "#E23744" : "#059669",
      hasTruss: g.type === "entry",
    });
  }

  for (const d of params.decorations) {
    const h = getDecorHeightsFt(d);
    list.push({
      id: d.id,
      kind: "structure",
      subtype: d.type,
      label: d.label || d.name,
      rect: canvasPxToFtRect(d.x, d.y, d.width, d.height, d.rotation),
      plinthFt: h.plinthFt,
      bodyHeightFt: h.bodyHeightFt,
      roofHeightFt: h.roofHeightFt,
      color: h.color,
      hasTruss: h.hasTruss,
    });
  }

  for (const b of params.bridges) {
    const rot = b.rotation ?? 0;
    const clearH = b.clearanceHeight || 16;
    list.push({
      id: b.id,
      kind: "bridge",
      subtype: b.type,
      label: b.label || b.name,
      rect: canvasPxToFtRect(b.x, b.y, b.spanLength, b.deckWidth, rot),
      plinthFt: clearH,
      bodyHeightFt: 4.5,
      roofHeightFt: 0,
      clearanceFt: clearH,
      color: "#334155",
      hasTruss: true,
    });
  }

  for (const r of params.roads) {
    list.push({
      id: r.id,
      kind: "road",
      subtype: "aisle",
      label: r.label || r.name,
      rect: canvasPxToFtRect(r.x, r.y, r.width, r.height, r.rotation),
      plinthFt: 0,
      bodyHeightFt: 0.4,
      roofHeightFt: 0,
      color: "#CBD5E1",
      hasTruss: false,
    });
  }

  return list;
}

/**
 * Slices the 2D event venue along Section A-A (Transverse West->East at cutY)
 * or Section B-B (Longitudinal North->South at cutX).
 * Elements intersecting the cut plane are flagged `isCut = true`; nearby elements
 * within view depth behind the cut plane are projected as background silhouettes.
 */
export function computeSectionSlice(params: {
  mode: "A-A" | "B-B";
  cutPositionPercent: number;
  venueWidthFt: number;
  venueLengthFt: number;
  stalls: CadStallItem[];
  stages: CadStageItem[];
  roads: CadRoadItem[];
  gates: CadGateItem[];
  decorations: CadDecorItem[];
  bridges: CadBridgeItem[];
}): {
  axisSpanFt: number;
  cutCoordinateFt: number;
  items: SectionProjectedItem[];
  maxHeightFt: number;
} {
  const { mode, cutPositionPercent, venueWidthFt, venueLengthFt } = params;
  const pct = Math.max(5, Math.min(95, cutPositionPercent)) / 100;
  const isTransverse = mode === "A-A";
  const axisSpanFt = isTransverse ? venueWidthFt : venueLengthFt;
  const cutCoordinateFt = Math.round(
    (isTransverse ? venueLengthFt : venueWidthFt) * pct
  );

  const unified = collectUnifiedGeometry(params);
  const projected: SectionProjectedItem[] = [];
  let maxHeightFt = 18;

  for (const el of unified) {
    const sliceStart = isTransverse ? el.rect.yFt : el.rect.xFt;
    const sliceEnd = isTransverse
      ? el.rect.yFt + el.rect.hFt
      : el.rect.xFt + el.rect.wFt;

    const spanStart = isTransverse ? el.rect.xFt : el.rect.yFt;
    const spanLen = isTransverse ? el.rect.wFt : el.rect.hFt;

    // Intersect check (plus +/- 1.5 ft cut band tolerance so narrow fences/gates catch cleanly)
    const isCut = cutCoordinateFt >= sliceStart - 1.5 && cutCoordinateFt <= sliceEnd + 1.5;

    // Show background structures looking ahead (+ direction) within 65 ft of cut line
    const delta = sliceStart - cutCoordinateFt;
    const inBackground = !isCut && delta >= -4 && delta <= 65;

    if (!isCut && !inBackground) continue;

    const totalHeightFt = Math.round((el.plinthFt + el.bodyHeightFt + el.roofHeightFt) * 10) / 10;
    if (totalHeightFt > maxHeightFt) maxHeightFt = totalHeightFt;

    projected.push({
      id: el.id,
      kind: el.kind,
      subtype: el.subtype,
      label: el.label,
      startFt: spanStart,
      spanFt: spanLen,
      plinthFt: el.plinthFt,
      bodyHeightFt: el.bodyHeightFt,
      roofHeightFt: el.roofHeightFt,
      totalHeightFt,
      clearanceFt: el.clearanceFt,
      isCut,
      depthDistanceFt: isCut ? 0 : Math.max(0, Math.round(delta)),
      color: el.color,
      hasTruss: el.hasTruss,
    });
  }

  // Paint back-to-front so foreground cut items render over distant background silhouettes
  projected.sort((a, b) => {
    if (a.isCut !== b.isCut) return a.isCut ? 1 : -1;
    return b.depthDistanceFt - a.depthDistanceFt;
  });

  return { axisSpanFt, cutCoordinateFt, items: projected, maxHeightFt: Math.ceil(maxHeightFt / 2) * 2 + 4 };
}

/**
 * Orthographic Exterior Facade Elevation projected from North, South, East, or West perimeter.
 */
export function computeElevationProjection(params: {
  side: "north" | "south" | "east" | "west";
  venueWidthFt: number;
  venueLengthFt: number;
  stalls: CadStallItem[];
  stages: CadStageItem[];
  roads: CadRoadItem[];
  gates: CadGateItem[];
  decorations: CadDecorItem[];
  bridges: CadBridgeItem[];
}): {
  facadeSpanFt: number;
  items: ElevationProjectedItem[];
  maxHeightFt: number;
} {
  const { side, venueWidthFt, venueLengthFt } = params;
  const facadeSpanFt = side === "north" || side === "south" ? venueWidthFt : venueLengthFt;
  const unified = collectUnifiedGeometry(params);
  const projected: ElevationProjectedItem[] = [];
  let maxHeightFt = 20;

  for (const el of unified) {
    if (el.kind === "road") continue; // flat road surfaces don't stand vertically in facade

    let startFt = 0;
    let spanFt = 0;
    let depthFromFaceFt = 0;

    if (side === "north") {
      startFt = el.rect.xFt;
      spanFt = el.rect.wFt;
      depthFromFaceFt = el.rect.yFt;
    } else if (side === "south") {
      startFt = venueWidthFt - (el.rect.xFt + el.rect.wFt);
      spanFt = el.rect.wFt;
      depthFromFaceFt = venueLengthFt - (el.rect.yFt + el.rect.hFt);
    } else if (side === "west") {
      startFt = venueLengthFt - (el.rect.yFt + el.rect.hFt);
      spanFt = el.rect.hFt;
      depthFromFaceFt = el.rect.xFt;
    } else {
      // east
      startFt = el.rect.yFt;
      spanFt = el.rect.hFt;
      depthFromFaceFt = venueWidthFt - (el.rect.xFt + el.rect.wFt);
    }

    const totalHeightFt = Math.round((el.plinthFt + el.bodyHeightFt + el.roofHeightFt) * 10) / 10;
    if (totalHeightFt > maxHeightFt) maxHeightFt = totalHeightFt;

    projected.push({
      id: el.id,
      kind: el.kind,
      subtype: el.subtype,
      label: el.label,
      startFt: Math.max(0, startFt),
      spanFt,
      plinthFt: el.plinthFt,
      bodyHeightFt: el.bodyHeightFt,
      roofHeightFt: el.roofHeightFt,
      totalHeightFt,
      clearanceFt: el.clearanceFt,
      isCut: depthFromFaceFt <= 24,
      depthDistanceFt: Math.round(depthFromFaceFt),
      depthFromFaceFt: Math.round(depthFromFaceFt),
      color: el.color,
      hasTruss: el.hasTruss,
    });
  }

  // Farther items draw first; foreground items layer crisply in front
  projected.sort((a, b) => b.depthFromFaceFt - a.depthFromFaceFt);

  return { facadeSpanFt, items: projected, maxHeightFt: Math.ceil(maxHeightFt / 2) * 2 + 4 };
}

/**
 * Live Event Ops & Safety Readiness metrics computed directly from current 2D CAD elements.
 */
export function computeEventOpsMetrics(params: {
  venueWidthFt: number;
  venueLengthFt: number;
  stalls: CadStallItem[];
  stages: CadStageItem[];
  roads: CadRoadItem[];
  gates: CadGateItem[];
  decorations: CadDecorItem[];
}): EventOpsSummary {
  const { venueWidthFt, venueLengthFt, stalls, stages, roads, gates, decorations } = params;
  const totalGroundSqFt = venueWidthFt * venueLengthFt;

  let stallArea = 0;
  let requiredPowerKw = 0;
  let coveredCanopySqFt = 0;

  for (const s of stalls) {
    const area = s.width * s.height;
    stallArea += area;
    coveredCanopySqFt += area;
    if (s.power) {
      requiredPowerKw += s.food ? 3.5 : 1.5;
    }
  }

  let stageArea = 0;
  for (const st of stages) {
    stageArea += st.width * st.height;
    requiredPowerKw += st.type === "main" ? 18 : st.type === "anchor" ? 6 : st.type === "dj" ? 10 : 3;
  }

  let seatedCapacity = 0;
  let pitStandingCapacity = 0;
  let availableGeneratorKw = 0;
  let structureArea = 0;

  for (const d of decorations) {
    const area = d.width * d.height;
    if (d.type === "german_hangar" || d.type === "pagoda_tent") {
      coveredCanopySqFt += area;
      seatedCapacity += d.capacityEstimate ?? Math.floor(area / 12);
      requiredPowerKw += d.type === "german_hangar" ? 12 : 3;
    } else if (d.type === "seating_theatre") {
      seatedCapacity += d.capacityEstimate ?? Math.floor(area / 7);
      structureArea += area;
    } else if (d.type === "banquet_pods" || d.type === "dining") {
      seatedCapacity += d.capacityEstimate ?? Math.floor(area / 14);
      structureArea += area;
    } else if (d.type === "standing_pit") {
      pitStandingCapacity += d.capacityEstimate ?? Math.floor(area / 5.5);
    } else if (d.type === "dg_power") {
      availableGeneratorKw += d.powerKw ?? 60;
      structureArea += area;
    } else {
      structureArea += area;
    }
  }

  const openCirculationSqFt = Math.max(0, totalGroundSqFt - stallArea - stageArea - structureArea);
  const openStandingCapacity = Math.floor(openCirculationSqFt * 0.45 / 12);
  const standingCapacity = pitStandingCapacity + openStandingCapacity;
  const totalCrowdCapacity = seatedCapacity + standingCapacity;

  const entryGates = gates.filter((g) => g.type === "entry" || g.type === "vip");
  const emergencyGates = gates.filter((g) => g.type === "emergency");

  const activeEntryCount = Math.max(0, entryGates.length);
  const egressGatesCount = Math.max(0, emergencyGates.length + entryGates.length);
  const egressTimeMinutes =
    egressGatesCount > 0 ? Math.ceil((totalCrowdCapacity / (egressGatesCount * 450)) * 60) : 99;

  const minAisleWidthFt =
    roads.length > 0
      ? Math.min(
          ...roads.map((r) =>
            r.orientation === "vertical" ? Math.min(r.width, r.height) : Math.min(r.width, r.height)
          )
        )
      : 12;

  const fireLaneCompliant = emergencyGates.length >= 1 && minAisleWidthFt >= 10 && activeEntryCount >= 1;
  const powerBalanced = availableGeneratorKw === 0 || availableGeneratorKw >= requiredPowerKw;

  return {
    totalCrowdCapacity,
    seatedCapacity,
    standingCapacity,
    entryGatesCount: activeEntryCount,
    emergencyGatesCount: emergencyGates.length,
    egressTimeMinutes,
    requiredPowerKw: Math.round(requiredPowerKw * 10) / 10,
    availableGeneratorKw,
    powerBalanced,
    minAisleWidthFt,
    fireLaneCompliant,
    coveredCanopySqFt,
  };
}
