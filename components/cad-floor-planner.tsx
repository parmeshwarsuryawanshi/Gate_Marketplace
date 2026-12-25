"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import type {
  CadStallItem,
  CadStageItem,
  CadRoadItem,
  CadGateItem,
  CadDecorItem,
  CadDecorType,
  CadBridgeItem,
  FloorLayout,
} from "@/lib/types";
import { CATEGORIES } from "@/lib/types";
import { inr } from "@/lib/format";
import { computeEventOpsMetrics } from "@/lib/event-planner/cad-projection";
import { btnPrimary, btnSecondary, field } from "@/components/ui";
import { ImageUploadPicker } from "@/components/builder/image-upload-picker";
import { CadSectionView } from "./cad-section-view";
import { CadElevationView } from "./cad-elevation-view";
import { CadStructuralView } from "./cad-structural-view";
import { CadBoqView } from "./cad-boq-view";

export type CadViewMode = "plan" | "section" | "elevation" | "structural" | "boq" | "table" | "list";
export type GroundSurface = "plaza" | "lawn" | "techpark" | "asphalt" | "cad_blueprint";

export type SelectedElement =
  | { type: "stall"; id: string }
  | { type: "stage"; id: string }
  | { type: "road"; id: string }
  | { type: "gate"; id: string }
  | { type: "decor"; id: string }
  | { type: "bridge"; id: string }
  | { type: "ground"; id: string };

interface CadFloorPlannerProps {
  initialStalls?: CadStallItem[];
  initialLayout?: FloorLayout;
  initialStages?: CadStageItem[];
  initialRoads?: CadRoadItem[];
  initialGates?: CadGateItem[];
  initialDecorations?: CadDecorItem[];
  initialBridges?: CadBridgeItem[];
  venueWidthFt?: number;
  venueLengthFt?: number;
  onChange?: (stalls: CadStallItem[], layout: FloorLayout) => void;
  onSave?: (stalls: CadStallItem[], layout: FloorLayout) => void;
  readOnly?: boolean;
}

const PRESET_VENUE_SIZES = [
  { label: "150 × 100 ft (15,000 sq ft)", width: 150, length: 100 },
  { label: "200 × 150 ft (30,000 sq ft)", width: 200, length: 150 },
  { label: "250 × 180 ft (45,000 sq ft)", width: 250, length: 180 },
  { label: "300 × 200 ft (60,000 sq ft)", width: 300, length: 200 },
];

const PRESET_STALL_SIZES = [
  { label: "Standard Artisan (10×10 ft)", width: 10, height: 10, sizeLabel: "10×10 ft" },
  { label: "Compact Canopy (6×6 ft)", width: 6, height: 6, sizeLabel: "6×6 ft" },
  { label: "Retail Booth (15×10 ft)", width: 15, height: 10, sizeLabel: "15×10 ft" },
  { label: "Double Stall (20×10 ft)", width: 20, height: 10, sizeLabel: "20×10 ft" },
  { label: "Food Court / Kitchen (20×15 ft)", width: 20, height: 15, sizeLabel: "20×15 ft" },
  { label: "Grand Pavilion (25×20 ft)", width: 25, height: 20, sizeLabel: "25×20 ft" },
];

const ZONE_PALETTE = [
  { name: "Crimson", color: "#E23744" },
  { name: "Emerald", color: "#059669" },
  { name: "Amber", color: "#D97706" },
  { name: "Indigo", color: "#4F46E5" },
  { name: "Teal", color: "#0D9488" },
  { name: "Slate", color: "#475569" },
  { name: "Purple", color: "#7C3AED" },
];

function getDecorSvgIcon(type: string, className = "w-4 h-4") {
  switch (type) {
    case "restroom":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      );
    case "dining":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
        </svg>
      );
    case "photo_booth":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    case "help_desk":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case "water":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      );
    case "pagoda_tent":
    case "german_hangar":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 10l9-6 9 6M4 10v10h16V10M9 20v-6h6v6" />
        </svg>
      );
    case "seating_theatre":
    case "banquet_pods":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <rect x="4" y="5" width="4" height="4" rx="1" />
          <rect x="10" y="5" width="4" height="4" rx="1" />
          <rect x="16" y="5" width="4" height="4" rx="1" />
          <rect x="4" y="13" width="4" height="4" rx="1" />
          <rect x="10" y="13" width="4" height="4" rx="1" />
          <rect x="16" y="13" width="4" height="4" rx="1" />
        </svg>
      );
    case "standing_pit":
    case "queue_barricade":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    case "dg_power":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
      );
    default:
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
        </svg>
      );
  }
}

const DEFAULT_VENUE_WIDTH = 200;
const DEFAULT_VENUE_LENGTH = 150;

// High-fidelity default layout with generous spacing and ZERO overlaps
const DEFAULT_STALLS: CadStallItem[] = [
  {
    id: "stall-a1",
    code: "A-01",
    zone: "Zone A - North Wing",
    zoneColor: "#E23744",
    width: 10,
    height: 10,
    sizeLabel: "10×10 ft",
    price: 2500,
    x: 100,
    y: 110,
    food: false,
    power: true,
    status: "open",
  },
  {
    id: "stall-a2",
    code: "A-02",
    zone: "Zone A - North Wing",
    zoneColor: "#E23744",
    width: 10,
    height: 10,
    sizeLabel: "10×10 ft",
    price: 2500,
    x: 200,
    y: 110,
    food: false,
    power: true,
    status: "open",
  },
  {
    id: "stall-a3",
    code: "A-03",
    zone: "Zone A - North Wing",
    zoneColor: "#E23744",
    width: 10,
    height: 10,
    sizeLabel: "10×10 ft",
    price: 2500,
    x: 300,
    y: 110,
    food: false,
    power: true,
    status: "open",
  },
  {
    id: "stall-a4",
    code: "A-04",
    zone: "Zone A - North Wing",
    zoneColor: "#E23744",
    width: 10,
    height: 10,
    sizeLabel: "10×10 ft",
    price: 2500,
    x: 400,
    y: 110,
    food: false,
    power: true,
    status: "open",
  },
  {
    id: "stall-fc1",
    code: "FC-01",
    zone: "Food Court Avenue",
    zoneColor: "#D97706",
    width: 20,
    height: 14,
    sizeLabel: "20×15 ft",
    price: 5000,
    x: 100,
    y: 300,
    food: true,
    power: true,
    categoryRestriction: "Home food",
    status: "open",
  },
  {
    id: "stall-fc2",
    code: "FC-02",
    zone: "Food Court Avenue",
    zoneColor: "#D97706",
    width: 20,
    height: 14,
    sizeLabel: "20×15 ft",
    price: 5000,
    x: 280,
    y: 300,
    food: true,
    power: true,
    categoryRestriction: "Food & Bev",
    status: "open",
  },
  {
    id: "stall-c1",
    code: "C-01",
    zone: "Artisan Canopy Row",
    zoneColor: "#059669",
    width: 6,
    height: 6,
    sizeLabel: "6×6 ft",
    price: 1500,
    x: 100,
    y: 460,
    food: false,
    power: false,
    status: "open",
  },
  {
    id: "stall-c2",
    code: "C-02",
    zone: "Artisan Canopy Row",
    zoneColor: "#059669",
    width: 6,
    height: 6,
    sizeLabel: "6×6 ft",
    price: 1500,
    x: 170,
    y: 460,
    food: false,
    power: false,
    status: "open",
  },
  {
    id: "stall-c3",
    code: "C-03",
    zone: "Artisan Canopy Row",
    zoneColor: "#059669",
    width: 6,
    height: 6,
    sizeLabel: "6×6 ft",
    price: 1500,
    x: 240,
    y: 460,
    food: false,
    power: false,
    status: "open",
  },
  {
    id: "stall-c4",
    code: "C-04",
    zone: "Artisan Canopy Row",
    zoneColor: "#059669",
    width: 6,
    height: 6,
    sizeLabel: "6×6 ft",
    price: 1500,
    x: 310,
    y: 460,
    food: false,
    power: false,
    status: "open",
  },
];

const DEFAULT_ROADS: CadRoadItem[] = [
  {
    id: "road-promenade",
    name: "Central Visitor Promenade",
    orientation: "horizontal",
    width: 52,
    height: 6,
    x: 90,
    y: 220,
    label: "CENTRAL VISITOR PROMENADE",
    color: "#1E293B",
  },
  {
    id: "road-cross-aisle",
    name: "Cross Aisle",
    orientation: "vertical",
    width: 6,
    height: 48,
    x: 540,
    y: 80,
    label: "CROSS AISLE",
    color: "#1E293B",
  },
];

const DEFAULT_STAGES: CadStageItem[] = [
  {
    id: "stage-main",
    name: "Main Performance Stage",
    type: "main",
    width: 32,
    height: 18,
    x: 620,
    y: 75,
    color: "#4F46E5",
  },
  {
    id: "stage-dj",
    name: "Audio Rig & DJ",
    type: "dj",
    width: 14,
    height: 10,
    x: 870,
    y: 75,
    color: "#6366F1",
  },
];

const DEFAULT_GATES: CadGateItem[] = [
  {
    id: "gate-service",
    name: "Gate 03 Service Ramp",
    type: "service",
    width: 24,
    height: 5,
    x: 90,
    y: 35,
    label: "GATE 03 · SERVICE RAMP",
  },
  {
    id: "gate-main",
    name: "Gate 01 Main Arch & Ticketing",
    type: "entry",
    width: 28,
    height: 5,
    x: 540,
    y: 575,
    label: "GATE 01 · MAIN ARCH & TICKETING",
  },
  {
    id: "gate-vip",
    name: "Gate 02 VIP Fast-Track",
    type: "vip",
    width: 22,
    height: 5,
    x: 800,
    y: 575,
    label: "GATE 02 · VIP FAST-TRACK",
  },
];

const DEFAULT_DECORATIONS: CadDecorItem[] = [
  {
    id: "decor-restrooms",
    name: "Restrooms & Facilities",
    type: "restroom",
    width: 16,
    height: 12,
    x: 870,
    y: 180,
    label: "Restrooms & Facilities",
  },
  {
    id: "decor-lounge",
    name: "Visitor Seating Lounge",
    type: "dining",
    width: 24,
    height: 15,
    x: 620,
    y: 295,
    label: "Visitor Seating Lounge",
  },
  {
    id: "decor-selfie",
    name: "Brand Selfie Zone",
    type: "photo_booth",
    width: 14,
    height: 12,
    x: 870,
    y: 310,
    label: "Brand Selfie Zone",
  },
  {
    id: "decor-water",
    name: "Drinking Water Station",
    type: "water",
    width: 10,
    height: 8,
    x: 450,
    y: 300,
    label: "Drinking Water",
  },
  {
    id: "decor-helpdesk",
    name: "Help Desk",
    type: "help_desk",
    width: 12,
    height: 8,
    x: 440,
    y: 460,
    label: "Help Desk",
  },
];

const DEFAULT_BRIDGES: CadBridgeItem[] = [
  {
    id: "bridge-skywalk-01",
    name: "Elevated Pedestrian Skybridge",
    type: "truss",
    spanLength: 50,
    deckWidth: 10,
    clearanceHeight: 16,
    piersCount: 2,
    x: 520,
    y: 190,
    rotation: 0,
    label: "SKYWALK 01 · 16ft CLEARWAY",
    loadRating: "5.0 kN/m² Pedestrian",
  },
];

export function CadFloorPlanner({
  initialStalls,
  initialLayout,
  initialStages,
  initialRoads,
  initialGates,
  initialDecorations,
  initialBridges,
  venueWidthFt: initVenueWidth,
  venueLengthFt: initVenueLength,
  onChange,
  onSave,
  readOnly = false,
}: CadFloorPlannerProps) {
  // Dimensions in feet
  const [venueWidth, setVenueWidth] = useState<number>(
    initVenueWidth || initialLayout?.venueWidthFt || DEFAULT_VENUE_WIDTH
  );
  const [venueLength, setVenueLength] = useState<number>(
    initVenueLength || initialLayout?.venueLengthFt || DEFAULT_VENUE_LENGTH
  );

  // Ground Setup Modal & Surface Material
  const [showFullGroundModal, setShowFullGroundModal] = useState<boolean>(false);
  const [surfaceType, setSurfaceType] = useState<GroundSurface>("plaza");
  const [groundName, setGroundName] = useState<string>("Amanora Central Courtyard Quad");
  const [showFenceBorder, setShowFenceBorder] = useState<boolean>(true);

  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [blueprintUrl, setBlueprintUrl] = useState<string>(initialLayout?.backgroundImageUrl || "");
  const [blueprintOpacity, setBlueprintOpacity] = useState<number>(initialLayout?.backgroundOpacity || 0.6);

  // Stalls state
  const [stalls, setStalls] = useState<CadStallItem[]>(() =>
    initialStalls && initialStalls.length > 0 ? initialStalls : (initialLayout?.cadStalls || DEFAULT_STALLS)
  );

  // Infrastructure items
  const [stages, setStages] = useState<CadStageItem[]>(() =>
    initialStages && initialStages.length > 0 ? initialStages : (initialLayout?.stages || DEFAULT_STAGES)
  );
  const [roads, setRoads] = useState<CadRoadItem[]>(() =>
    initialRoads && initialRoads.length > 0 ? initialRoads : (initialLayout?.roads || DEFAULT_ROADS)
  );
  const [gates, setGates] = useState<CadGateItem[]>(() =>
    initialGates && initialGates.length > 0 ? initialGates : (initialLayout?.gates || DEFAULT_GATES)
  );
  const [decorations, setDecorations] = useState<CadDecorItem[]>(() =>
    initialDecorations && initialDecorations.length > 0 ? initialDecorations : (initialLayout?.decorations || DEFAULT_DECORATIONS)
  );
  const [bridges, setBridges] = useState<CadBridgeItem[]>(() =>
    initialBridges && initialBridges.length > 0 ? initialBridges : (initialLayout?.bridges || DEFAULT_BRIDGES)
  );

  // Construction CAD Toggles
  const [showAddBridgeModal, setShowAddBridgeModal] = useState<boolean>(false);
  const [showStructuralGrid, setShowStructuralGrid] = useState<boolean>(true);
  const [showSectionLine, setShowSectionLine] = useState<boolean>(true);
  const [sectionMode, setSectionMode] = useState<"A-A" | "B-B">("A-A");
  const [sectionCutPercent, setSectionCutPercent] = useState<number>(48);

  // Event Layer Visibility Filters
  const [showLayerStalls, setShowLayerStalls] = useState<boolean>(true);
  const [showLayerStages, setShowLayerStages] = useState<boolean>(true);
  const [showLayerDecor, setShowLayerDecor] = useState<boolean>(true);
  const [showLayerGates, setShowLayerGates] = useState<boolean>(true);

  // Ruler Distance Measurement Tool
  const [measurePoints, setMeasurePoints] = useState<Array<{ x: number; y: number }>>([]);

  // Layout & Background state
  const [layout, setLayout] = useState<FloorLayout>(() => initialLayout || {
    layoutName: "AutoCAD 2D Floor Plan",
    walkwayLabel: "Central Visitor Promenade",
    venuePreset: "society_lawn",
    backgroundOpacity: 0.6,
    venueWidthFt: venueWidth,
    venueLengthFt: venueLength,
    bridges: DEFAULT_BRIDGES,
  });

  // View mode: Plan / Section / Elevation / Structural / BOQ / Table / List
  const [viewMode, setViewMode] = useState<CadViewMode>("plan");

  // Selection & Active Inspector - defaults to Stall A1
  const [selectedElement, setSelectedElement] = useState<SelectedElement | null>(() => {
    return stalls.length > 0 ? { type: "stall", id: stalls[0].id } : null;
  });

  // Zoom & Canvas navigation
  const [zoom, setZoom] = useState<number>(1);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [snapIncrement, setSnapIncrement] = useState<number>(10); // 10 ft major or 5 ft minor

  // Architectural Layer Visibility
  const [showDimensions, setShowDimensions] = useState<boolean>(true);
  const [showUtilities, setShowUtilities] = useState<boolean>(true);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);

  // Canvas Panning & Navigation State
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeTool, setActiveTool] = useState<"select" | "pan" | "measure">("select");

  // Interactive Ground Resizing & Spatial Controls
  const [isResizingGround, setIsResizingGround] = useState<"east" | "south" | "se" | null>(null);
  const [groundResizeStart, setGroundResizeStart] = useState<{ x: number; y: number; startW: number; startL: number }>({
    x: 0,
    y: 0,
    startW: venueWidth,
    startL: venueLength,
  });
  const [showSetback, setShowSetback] = useState<boolean>(true);
  const [setbackMarginFt, setSetbackMarginFt] = useState<number>(10);
  const [groundOrientation, setGroundOrientation] = useState<0 | 90 | 180 | 270>(0);
  const [showMiniMap, setShowMiniMap] = useState<boolean>(true);

  // Dragging state
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [draggedElement, setDraggedElement] = useState<SelectedElement | null>(null);

  // Modals for adding items
  const [showAddStallModal, setShowAddStallModal] = useState<boolean>(false);
  const [showAddStageModal, setShowAddStageModal] = useState<boolean>(false);
  const [showAddRoadModal, setShowAddRoadModal] = useState<boolean>(false);
  const [showAddGateModal, setShowAddGateModal] = useState<boolean>(false);
  const [showAddDecorModal, setShowAddDecorModal] = useState<boolean>(false);
  const [showAddMoreMenu, setShowAddMoreMenu] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Stall adder form state
  const [batchPresetIdx, setBatchPresetIdx] = useState<number>(0);
  const [batchCustomW, setBatchCustomW] = useState<string>("10");
  const [batchCustomH, setBatchCustomH] = useState<string>("10");
  const [batchQty, setBatchQty] = useState<number>(4);
  const [batchPrefix, setBatchPrefix] = useState<string>("B");
  const [batchZoneName, setBatchZoneName] = useState<string>("Zone B - Main Boulevard");
  const [batchZoneColor, setBatchZoneColor] = useState<string>("#4F46E5");
  const [batchPrice, setBatchPrice] = useState<string>("2500");
  const [batchFood, setBatchFood] = useState<boolean>(false);
  const [batchPower, setBatchPower] = useState<boolean>(true);
  const [batchCategory, setBatchCategory] = useState<string>("All");

  const canvasRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Ground Scale: 1 ft = 7 pixels
  const SCALE = 7;
  const GRID_SNAP_PX = snapIncrement === 5 ? 35 : 70;

  // Real Ground Plot Dimensions in Pixels
  const GROUND_OFFSET_X = 60;
  const GROUND_OFFSET_Y = 60;
  const GROUND_WIDTH_PX = venueWidth * SCALE;
  const GROUND_HEIGHT_PX = venueLength * SCALE;

  // Outer Canvas with padding around the ground
  const CANVAS_WIDTH = Math.max(1150, GROUND_WIDTH_PX + GROUND_OFFSET_X * 2);
  const CANVAS_HEIGHT = Math.max(760, GROUND_HEIGHT_PX + GROUND_OFFSET_Y * 2);

  // Notify parent whenever elements or ground dimensions change
  useEffect(() => {
    if (onChange) {
      onChange(stalls, {
        ...layout,
        venueWidthFt: venueWidth,
        venueLengthFt: venueLength,
        cadStalls: stalls,
        stages,
        roads,
        gates,
        decorations,
        canvasWidth: CANVAS_WIDTH,
        canvasHeight: CANVAS_HEIGHT,
        backgroundImageUrl: blueprintUrl || undefined,
        backgroundOpacity: blueprintOpacity,
      });
    }
  }, [stalls, stages, roads, gates, decorations, venueWidth, venueLength, blueprintUrl, blueprintOpacity]);

  // Keyboard navigation & Shortcuts (Escape, Delete, Arrows, Ctrl+D)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (!selectedElement) return;
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === "input" || activeTag === "textarea" || activeTag === "select") return;

      if (e.key === "Backspace" || e.key === "Delete") {
        e.preventDefault();
        deleteSelected();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        nudgeSelected(0, -1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        nudgeSelected(0, 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        nudgeSelected(-1, 0);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        nudgeSelected(1, 0);
      } else if (e.key === "Escape") {
        setSelectedElement(null);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateSelected();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedElement, stalls, stages, roads, gates, decorations, snapIncrement]);

  // Aggregate metrics
  const totalStalls = stalls.length;
  const totalRevenue = useMemo(() => stalls.reduce((sum, s) => sum + s.price, 0), [stalls]);
  const totalAreaSqFt = venueWidth * venueLength;

  // Ground Area, Density & Safety Analytics
  const stallsAreaSqFt = useMemo(
    () => stalls.reduce((sum, s) => sum + s.width * s.height, 0),
    [stalls]
  );
  const stagesAreaSqFt = useMemo(
    () => stages.reduce((sum, st) => sum + st.width * st.height, 0),
    [stages]
  );
  const totalBuiltUpAreaSqFt = stallsAreaSqFt + stagesAreaSqFt;
  const groundCoveragePercent = Math.min(100, Math.round((totalBuiltUpAreaSqFt / (totalAreaSqFt || 1)) * 100));
  const openCirculationSqFt = Math.max(0, totalAreaSqFt - totalBuiltUpAreaSqFt);
  const openCirculationPercent = 100 - groundCoveragePercent;
  // National Building Code / Life Safety: 15 sq ft per visitor on outdoor concourses
  const maxSafeVisitorCapacity = Math.round(openCirculationSqFt / 15);

  const zonesList = useMemo(() => {
    const map = new Map<string, { count: number; color: string; totalRevenue: number }>();
    stalls.forEach((s) => {
      const entry = map.get(s.zone) || { count: 0, color: s.zoneColor, totalRevenue: 0 };
      entry.count += 1;
      entry.totalRevenue += s.price;
      map.set(s.zone, entry);
    });
    return Array.from(map.entries()).map(([name, data]) => ({ name, ...data }));
  }, [stalls]);

  const liveEventOps = useMemo(
    () =>
      computeEventOpsMetrics({
        venueWidthFt: venueWidth,
        venueLengthFt: venueLength,
        stalls,
        stages,
        roads,
        gates,
        decorations,
      }),
    [venueWidth, venueLength, stalls, stages, roads, gates, decorations]
  );

  // 1-Click Fit Full Ground to Screen Viewport (Centers Points 1 & 2 Horizontally)
  function handleFitGroundToScreen() {
    if (!containerRef.current) return;
    containerRef.current.scrollLeft = 0;
    containerRef.current.scrollTop = 0;
    const containerW = containerRef.current.clientWidth - 48;
    const containerH = containerRef.current.clientHeight - 48;
    const fitW = containerW / CANVAS_WIDTH;
    const fitH = containerH / CANVAS_HEIGHT;
    const bestZoom = Math.min(1.0, Math.max(0.35, Number(Math.min(fitW, fitH).toFixed(2))));
    setZoom(bestZoom);
    // Center the ground horizontally and vertically so all boundary points (including Points 1 & 2) are completely visible
    const targetCenterX = GROUND_OFFSET_X + GROUND_WIDTH_PX / 2;
    const targetCenterY = GROUND_OFFSET_Y + GROUND_HEIGHT_PX / 2;
    const centeredPanX = Math.round(containerW / 2 - targetCenterX * bestZoom + 24);
    const centeredPanY = Math.round(containerH / 2 - targetCenterY * bestZoom + 24);
    setPanX(centeredPanX);
    setPanY(centeredPanY);
    showToast(`Fitted full ground centered (${Math.round(bestZoom * 100)}%)`);
  }

  // Focus directly on Point 1 & Point 2 (Stalls A-01, A-02 on North-West wing)
  function handleCenterPoints1And2() {
    if (!containerRef.current) return;
    containerRef.current.scrollLeft = 0;
    containerRef.current.scrollTop = 0;
    setZoom(1.0);
    setPanX(40);
    setPanY(30);
    showToast("Focused Point 1 & 2 (Stalls A-01, A-02)");
  }

  // Apply Complete Full Ground Blueprint Templates
  function applyFullGroundTemplate(
    type: "amanora_mall" | "society_lawn" | "techpark_bazaar" | "empty_custom",
    customW?: number,
    customL?: number,
    customSurface?: GroundSurface,
    customName?: string
  ) {
    if (type === "amanora_mall") {
      setVenueWidth(200);
      setVenueLength(150);
      setSurfaceType("plaza");
      setGroundName("Amanora Central Courtyard Quad");
      setStalls(DEFAULT_STALLS);
      setStages(DEFAULT_STAGES);
      setRoads(DEFAULT_ROADS);
      setGates(DEFAULT_GATES);
      setDecorations(DEFAULT_DECORATIONS);
      setSelectedElement({ type: "stall", id: DEFAULT_STALLS[0].id });
      showToast("Generated Amanora Mall Plaza Ground (200×150 ft)");
    } else if (type === "society_lawn") {
      setVenueWidth(220);
      setVenueLength(160);
      setSurfaceType("lawn");
      setGroundName("Blue Ridge Township Arena Lawns");

      // Ring layout on green grass turf
      const lawnStalls: CadStallItem[] = [
        ...Array.from({ length: 6 }).map((_, i) => ({
          id: `stall-ln-${i + 1}`,
          code: `L-${String(i + 1).padStart(2, "0")}`,
          zone: "Zone L - Lawn Promenade",
          zoneColor: "#059669",
          width: 10,
          height: 10,
          sizeLabel: "10×10 ft",
          price: 2500,
          x: 100 + i * 90,
          y: 110,
          food: false,
          power: true,
          status: "open" as const,
        })),
        ...Array.from({ length: 4 }).map((_, i) => ({
          id: `stall-c-${i + 1}`,
          code: `C-${String(i + 1).padStart(2, "0")}`,
          zone: "Zone C - Artisan Row",
          zoneColor: "#E23744",
          width: 6,
          height: 6,
          sizeLabel: "6×6 ft",
          price: 1500,
          x: 100 + i * 80,
          y: 470,
          food: false,
          power: false,
          status: "open" as const,
        })),
        {
          id: "stall-food-truck",
          code: "FT-01",
          zone: "Gourmet Food Truck Bay",
          zoneColor: "#D97706",
          width: 25,
          height: 15,
          sizeLabel: "25×15 ft",
          price: 6000,
          x: 100,
          y: 300,
          food: true,
          power: true,
          status: "open" as const,
        },
      ];

      setStalls(lawnStalls);
      setStages([
        {
          id: "stage-lawn-acoustic",
          name: "Lawn Acoustic Stage",
          type: "anchor",
          width: 24,
          height: 14,
          x: 620,
          y: 80,
          color: "#059669",
        },
      ]);
      setRoads([
        {
          id: "road-lawn-walk",
          name: "Lawn Promenade",
          orientation: "horizontal",
          width: 60,
          height: 6,
          x: 90,
          y: 220,
          label: "LUSH LAWN PROMENADE",
          color: "#064E3B",
        },
      ]);
      setGates([
        {
          id: "gate-lawn-entry",
          name: "Main Garden Arch",
          type: "entry",
          width: 26,
          height: 5,
          x: 520,
          y: 580,
          label: "GARDEN ENTRY ARCH",
        },
      ]);
      setDecorations([
        {
          id: "decor-lawn-seating",
          name: "Open-Air Beanbag Lounge",
          type: "dining",
          width: 28,
          height: 18,
          x: 600,
          y: 280,
          label: "Open-Air Beanbag Lounge",
        },
      ]);
      showToast("Generated Township Weekend Lawn (220×160 ft)");
    } else if (type === "techpark_bazaar") {
      setVenueWidth(180);
      setVenueLength(120);
      setSurfaceType("techpark");
      setGroundName("EON Free Zone Midweek Quad");

      // Dual Row Corporate Bazaar
      const techStalls: CadStallItem[] = [
        ...Array.from({ length: 5 }).map((_, i) => ({
          id: `stall-t1-${i + 1}`,
          code: `T1-${String(i + 1).padStart(2, "0")}`,
          zone: "North Wing Avenue",
          zoneColor: "#4F46E5",
          width: 10,
          height: 10,
          sizeLabel: "10×10 ft",
          price: 3000,
          x: 100 + i * 90,
          y: 110,
          food: false,
          power: true,
          status: "open" as const,
        })),
        ...Array.from({ length: 5 }).map((_, i) => ({
          id: `stall-t2-${i + 1}`,
          code: `T2-${String(i + 1).padStart(2, "0")}`,
          zone: "South Wing Avenue",
          zoneColor: "#0D9488",
          width: 10,
          height: 10,
          sizeLabel: "10×10 ft",
          price: 3000,
          x: 100 + i * 90,
          y: 330,
          food: false,
          power: true,
          status: "open" as const,
        })),
      ];

      setStalls(techStalls);
      setStages([
        {
          id: "stage-tech-acoustic",
          name: "Amphitheatre Emcee Podium",
          type: "anchor",
          width: 18,
          height: 12,
          x: 620,
          y: 120,
          color: "#4F46E5",
        },
      ]);
      setRoads([
        {
          id: "road-tech-ave",
          name: "Central 20ft Avenue",
          orientation: "horizontal",
          width: 55,
          height: 8,
          x: 90,
          y: 220,
          label: "CENTRAL 20FT TECH BOULEVARD",
          color: "#1E293B",
        },
      ]);
      setGates([
        {
          id: "gate-tech-lobby",
          name: "Corporate Tower Lobby Gate",
          type: "entry",
          width: 25,
          height: 5,
          x: 500,
          y: 460,
          label: "CORPORATE LOBBY ENTRANCE",
        },
      ]);
      setDecorations([
        {
          id: "decor-coffee-lounge",
          name: "Artisan Coffee Lounge",
          type: "dining",
          width: 20,
          height: 14,
          x: 620,
          y: 270,
          label: "Artisan Coffee Lounge",
        },
      ]);
      showToast("Generated Corporate Tech Park Ground (180×120 ft)");
    } else if (type === "empty_custom") {
      const w = customW || venueWidth;
      const l = customL || venueLength;
      setVenueWidth(w);
      setVenueLength(l);
      if (customSurface) setSurfaceType(customSurface);
      if (customName) setGroundName(customName);
      setStalls([]);
      setStages([]);
      setRoads([]);
      setGates([]);
      setDecorations([]);
      setSelectedElement(null);
      showToast(`Created blank ground plot (${w}×${l} ft) ready for custom drafting`);
    }
    setShowFullGroundModal(false);
  }

  // Handle Dragging Elements
  function handleMouseDown(
    type: "stall" | "stage" | "road" | "gate" | "decor" | "bridge",
    id: string,
    currentX: number,
    currentY: number,
    e: React.MouseEvent
  ) {
    if (readOnly) return;
    e.stopPropagation();
    setSelectedElement({ type, id });
    setIsDragging(true);
    setDraggedElement({ type, id });

    const canvasBounds = canvasRef.current?.getBoundingClientRect();
    if (!canvasBounds) return;
    const clickX = (e.clientX - canvasBounds.left) / zoom;
    const clickY = (e.clientY - canvasBounds.top) / zoom;
    setDragOffset({
      x: clickX - currentX,
      y: clickY - currentY,
    });
  }

  function handleCanvasMouseDown(e: React.MouseEvent) {
    if (activeTool === "measure") {
      const bounds = canvasRef.current?.getBoundingClientRect();
      if (!bounds) return;
      const mx = (e.clientX - bounds.left) / zoom;
      const my = (e.clientY - bounds.top) / zoom;
      setMeasurePoints((prev) => (prev.length >= 2 ? [{ x: mx, y: my }] : [...prev, { x: mx, y: my }]));
      return;
    }
    // Enable free panning across ground surface, canvas background, or with middle mouse button
    setIsPanning(true);
    setPanStart({ x: e.clientX - panX, y: e.clientY - panY });
    if (activeTool !== "pan" && e.target === canvasRef.current) {
      setSelectedElement(null);
    }
  }

  function handleResizeGroundDown(edge: "east" | "south" | "se", e: React.MouseEvent) {
    if (readOnly) return;
    e.stopPropagation();
    setIsResizingGround(edge);
    setGroundResizeStart({
      x: e.clientX,
      y: e.clientY,
      startW: venueWidth,
      startL: venueLength,
    });
    setSelectedElement({ type: "ground", id: "ground-plot" });
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (isPanning) {
      setPanX(e.clientX - panStart.x);
      setPanY(e.clientY - panStart.y);
      return;
    }
    if (isResizingGround) {
      const deltaX = (e.clientX - groundResizeStart.x) / zoom;
      const deltaY = (e.clientY - groundResizeStart.y) / zoom;
      const step = snapIncrement || 10;
      if (isResizingGround === "east" || isResizingGround === "se") {
        const rawFt = groundResizeStart.startW + Math.round(deltaX / SCALE);
        const snappedFt = Math.max(60, Math.min(600, Math.round(rawFt / step) * step));
        setVenueWidth(snappedFt);
      }
      if (isResizingGround === "south" || isResizingGround === "se") {
        const rawFt = groundResizeStart.startL + Math.round(deltaY / SCALE);
        const snappedFt = Math.max(40, Math.min(500, Math.round(rawFt / step) * step));
        setVenueLength(snappedFt);
      }
      return;
    }
    if (!isDragging || !draggedElement || readOnly) return;
    const canvasBounds = canvasRef.current?.getBoundingClientRect();
    if (!canvasBounds) return;

    let newX = (e.clientX - canvasBounds.left) / zoom - dragOffset.x;
    let newY = (e.clientY - canvasBounds.top) / zoom - dragOffset.y;

    if (snapToGrid) {
      newX = Math.round(newX / GRID_SNAP_PX) * GRID_SNAP_PX;
      newY = Math.round(newY / GRID_SNAP_PX) * GRID_SNAP_PX;
    }

    newX = Math.max(GROUND_OFFSET_X, Math.min(newX, GROUND_OFFSET_X + GROUND_WIDTH_PX - 60));
    newY = Math.max(GROUND_OFFSET_Y, Math.min(newY, GROUND_OFFSET_Y + GROUND_HEIGHT_PX - 60));

    if (draggedElement.type === "stall") {
      setStalls((prev) =>
        prev.map((s) => (s.id === draggedElement.id ? { ...s, x: newX, y: newY } : s))
      );
    } else if (draggedElement.type === "stage") {
      setStages((prev) =>
        prev.map((st) => (st.id === draggedElement.id ? { ...st, x: newX, y: newY } : st))
      );
    } else if (draggedElement.type === "road") {
      setRoads((prev) =>
        prev.map((r) => (r.id === draggedElement.id ? { ...r, x: newX, y: newY } : r))
      );
    } else if (draggedElement.type === "gate") {
      setGates((prev) =>
        prev.map((g) => (g.id === draggedElement.id ? { ...g, x: newX, y: newY } : g))
      );
    } else if (draggedElement.type === "decor") {
      setDecorations((prev) =>
        prev.map((d) => (d.id === draggedElement.id ? { ...d, x: newX, y: newY } : d))
      );
    } else if (draggedElement.type === "bridge") {
      setBridges((prev) =>
        prev.map((b) => (b.id === draggedElement.id ? { ...b, x: newX, y: newY } : b))
      );
    }
  }

  function handleMouseUp() {
    if (isResizingGround) {
      setIsResizingGround(null);
      showToast(`Ground plot: ${venueWidth}×${venueLength} ft (${(venueWidth * venueLength).toLocaleString()} sq ft)`);
    }
    setIsDragging(false);
    setDraggedElement(null);
    setIsPanning(false);
  }

  function handleAutoAlignStalls() {
    const startX = GROUND_OFFSET_X + 40;
    let currentX = startX;
    let currentY = GROUND_OFFSET_Y + 50;
    const rowHeight = 110;
    setStalls((prev) =>
      prev.map((s) => {
        const stallWidthPx = s.width * SCALE;
        if (currentX + stallWidthPx > GROUND_OFFSET_X + GROUND_WIDTH_PX - 50) {
          currentX = startX;
          currentY += rowHeight;
        }
        const posX = currentX;
        const posY = currentY;
        currentX += stallWidthPx + 25;
        return { ...s, x: posX, y: posY };
      })
    );
    showToast("Stalls auto-aligned into organized ground rows");
  }

  function handleMiniMapClick(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickRatioX = (e.clientX - rect.left) / rect.width;
    const clickRatioY = (e.clientY - rect.top) / rect.height;
    const targetCenterX = clickRatioX * CANVAS_WIDTH;
    const targetCenterY = clickRatioY * CANVAS_HEIGHT;
    const containerW = containerRef.current?.clientWidth || 800;
    const containerH = containerRef.current?.clientHeight || 600;
    const newPanX = Math.round(containerW / 2 - targetCenterX * zoom);
    const newPanY = Math.round(containerH / 2 - targetCenterY * zoom);
    setPanX(Math.min(100, Math.max(-(CANVAS_WIDTH * zoom), newPanX)));
    setPanY(Math.min(100, Math.max(-(CANVAS_HEIGHT * zoom), newPanY)));
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      handleFitGroundToScreen();
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isPanning) return;
    const onMove = (e: MouseEvent) => {
      setPanX(e.clientX - panStart.x);
      setPanY(e.clientY - panStart.y);
    };
    const onUp = () => {
      setIsPanning(false);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [isPanning, panStart]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    function handleWheel(e: WheelEvent) {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        setZoom((z) => Math.min(2.0, Math.max(0.35, Number((z + delta).toFixed(2)))));
      } else {
        // Trackpad 2-finger scroll or shift+wheel smoothly pans horizontally and vertically
        setPanX((px) => px - e.deltaX);
        setPanY((py) => py - e.deltaY);
      }
    }
    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, []);

  function handlePanBy(dx: number, dy: number) {
    setPanX((px) => px + dx);
    setPanY((py) => py + dy);
  }

  function handleResetView() {
    setPanX(0);
    setPanY(0);
    setZoom(1.0);
    showToast("Reset View (100% Zoom, 0,0 Pan)");
  }

  // Quick 1-Click Drop Stall from toolbar
  function handleQuickDropStall(width: number, height: number, sizeLabel: string, price: number, prefix: string, color: string, food = false, power = true) {
    const nextNum = stalls.filter((s) => s.code.startsWith(prefix)).length + 1;
    const code = `${prefix}-${String(nextNum).padStart(2, "0")}`;
    const x = Math.min(GROUND_OFFSET_X + 40 + (nextNum % 5) * 90, GROUND_OFFSET_X + GROUND_WIDTH_PX - 100);
    const y = Math.min(GROUND_OFFSET_Y + 50 + Math.floor(nextNum / 5) * 80, GROUND_OFFSET_Y + GROUND_HEIGHT_PX - 100);

    const newStall: CadStallItem = {
      id: `stall-${Date.now()}-${nextNum}`,
      code,
      zone: `Zone ${prefix}`,
      zoneColor: color,
      width,
      height,
      sizeLabel,
      price,
      x,
      y,
      food,
      power,
      status: "open",
    };

    setStalls((prev) => [...prev, newStall]);
    setSelectedElement({ type: "stall", id: newStall.id });
    showToast(`Added ${code} (${sizeLabel}) to ground`);
  }

  // Adding Custom Batch Stalls
  function handleAddBatchStalls() {
    let width = 10;
    let height = 10;
    let sizeLabel = "10×10 ft";

    if (batchPresetIdx < PRESET_STALL_SIZES.length) {
      const p = PRESET_STALL_SIZES[batchPresetIdx];
      width = p.width;
      height = p.height;
      sizeLabel = p.sizeLabel;
    } else {
      width = Math.max(4, parseInt(batchCustomW, 10) || 10);
      height = Math.max(4, parseInt(batchCustomH, 10) || 10);
      sizeLabel = `${width}×${height} ft`;
    }

    const price = Math.max(100, parseInt(batchPrice, 10) || 2500);
    const qty = Math.max(1, Math.min(batchQty, 20));

    const startX = GROUND_OFFSET_X + 40;
    const startY = stalls.length > 0 ? Math.max(...stalls.map((s) => s.y + s.height * SCALE)) + 25 : GROUND_OFFSET_Y + 40;

    const newItems: CadStallItem[] = [];
    const pixelWidth = width * SCALE;
    const pixelHeight = height * SCALE;

    for (let i = 0; i < qty; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const posX = startX + col * (pixelWidth + 20);
      const posY = startY + row * (pixelHeight + 20);

      newItems.push({
        id: `stall-${batchPrefix.toLowerCase()}-${Date.now().toString().slice(-4)}-${i + 1}`,
        code: `${batchPrefix.toUpperCase()}-${String(i + 1).padStart(2, "0")}`,
        zone: batchZoneName.trim() || `Zone ${batchPrefix.toUpperCase()}`,
        zoneColor: batchZoneColor,
        width,
        height,
        sizeLabel,
        price,
        x: Math.min(posX, GROUND_OFFSET_X + GROUND_WIDTH_PX - pixelWidth - 20),
        y: Math.min(posY, GROUND_OFFSET_Y + GROUND_HEIGHT_PX - pixelHeight - 20),
        food: batchFood,
        power: batchPower,
        categoryRestriction: batchCategory !== "All" ? batchCategory : undefined,
        status: "open",
      });
    }

    setStalls((prev) => [...prev, ...newItems]);
    setShowAddStallModal(false);
    if (newItems.length > 0) {
      setSelectedElement({ type: "stall", id: newItems[0].id });
    }
    showToast(`Placed ${qty} stalls on ground`);
  }

  // Adding Stage
  function handleAddStage(name: string, type: "main" | "anchor" | "dj" | "vip", width: number, height: number, color: string) {
    const newStage: CadStageItem = {
      id: `stage-${Date.now().toString().slice(-4)}`,
      name,
      type,
      width,
      height,
      x: GROUND_OFFSET_X + 400,
      y: GROUND_OFFSET_Y + 30,
      label: name.toUpperCase(),
      color,
    };
    setStages((prev) => [...prev, newStage]);
    setShowAddStageModal(false);
    setSelectedElement({ type: "stage", id: newStage.id });
    showToast(`Added ${name} to ground`);
  }

  // Adding Road / Promenade
  function handleAddRoad(name: string, width: number, height: number, label: string) {
    const newRoad: CadRoadItem = {
      id: `road-${Date.now().toString().slice(-4)}`,
      name,
      width,
      height,
      x: GROUND_OFFSET_X + 30,
      y: GROUND_OFFSET_Y + 160,
      label: label.toUpperCase(),
      color: "#1E293B",
    };
    setRoads((prev) => [...prev, newRoad]);
    setShowAddRoadModal(false);
    setSelectedElement({ type: "road", id: newRoad.id });
    showToast(`Added ${name} to ground`);
  }

  // Adding Gate
  function handleAddGate(name: string, type: "entry" | "vip" | "service" | "emergency", width: number, height: number) {
    const newGate: CadGateItem = {
      id: `gate-${Date.now().toString().slice(-4)}`,
      name,
      type,
      width,
      height,
      x: GROUND_OFFSET_X + 300,
      y: GROUND_OFFSET_Y + GROUND_HEIGHT_PX - 30,
      label: name.toUpperCase(),
    };
    setGates((prev) => [...prev, newGate]);
    setShowAddGateModal(false);
    setSelectedElement({ type: "gate", id: newGate.id });
    showToast(`Added ${name} to perimeter`);
  }

  // Adding Decor / Event Structure / Crowd Zone / Power
  function handleAddDecor(
    name: string,
    type: CadDecorType,
    width: number,
    height: number,
    extra?: Partial<CadDecorItem>
  ) {
    const newDecor: CadDecorItem = {
      id: `decor-${Date.now().toString().slice(-4)}`,
      name,
      type,
      width,
      height,
      x: GROUND_OFFSET_X + 260,
      y: GROUND_OFFSET_Y + 200,
      label: name,
      ...extra,
    };
    setDecorations((prev) => [...prev, newDecor]);
    setShowAddDecorModal(false);
    setSelectedElement({ type: "decor", id: newDecor.id });
    showToast(`Added ${name} to ground`);
  }

  // Adding Bridge & Infrastructure
  function handleAddBridge(
    name: string,
    type: "truss" | "girder" | "skywalk" | "cable_stayed",
    spanLength: number,
    deckWidth: number,
    clearanceHeight: number,
    piersCount: number
  ) {
    const newBridge: CadBridgeItem = {
      id: `bridge-${Date.now().toString().slice(-4)}`,
      name,
      type,
      spanLength,
      deckWidth,
      clearanceHeight,
      piersCount,
      x: GROUND_OFFSET_X + 60,
      y: GROUND_OFFSET_Y + 120,
      label: `${name.toUpperCase()} · ${clearanceHeight}ft CLEAR`,
      loadRating: "5.0 kN/m² Pedestrian",
    };
    setBridges((prev) => [...prev, newBridge]);
    setSelectedElement({ type: "bridge", id: newBridge.id });
    setShowAddBridgeModal(false);
    showToast(`Added ${name} to CAD ground`);
  }

  // Rotate selected element (Swap width and height for all types)
  function rotateSelected() {
    if (!selectedElement) return;
    const { type, id } = selectedElement;
    if (type === "ground") {
      setGroundOrientation((prev) => ((prev + 90) % 360) as 0 | 90 | 180 | 270);
      showToast(`Rotated CAD North orientation: ${((groundOrientation + 90) % 360)}°`);
      return;
    }
    if (type === "stall") {
      setStalls((prev) =>
        prev.map((s) => (s.id === id ? { ...s, width: s.height, height: s.width, sizeLabel: `${s.height}×${s.width} ft` } : s))
      );
    } else if (type === "stage") {
      setStages((prev) =>
        prev.map((st) => (st.id === id ? { ...st, width: st.height, height: st.width } : st))
      );
    } else if (type === "road") {
      setRoads((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
              ...r,
              width: r.height,
              height: r.width,
              orientation: r.orientation === "horizontal" ? "vertical" : "horizontal",
            }
            : r
        )
      );
    } else if (type === "gate") {
      setGates((prev) =>
        prev.map((g) => (g.id === id ? { ...g, width: g.height, height: g.width } : g))
      );
    } else if (type === "decor") {
      setDecorations((prev) =>
        prev.map((d) => (d.id === id ? { ...d, width: d.height, height: d.width } : d))
      );
    } else if (type === "bridge") {
      setBridges((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
              ...b,
              rotation: (b.rotation || 0) === 90 ? 0 : 90,
            }
            : b
        )
      );
    }
    showToast("Rotated 90°");
  }

  // Nudge selected element by step (ft)
  function nudgeSelected(deltaX: number, deltaY: number) {
    if (!selectedElement) return;
    const step = snapIncrement === 5 ? 35 : 70;
    const { type, id } = selectedElement;
    const dx = deltaX * step;
    const dy = deltaY * step;

    if (type === "stall") {
      setStalls((prev) =>
        prev.map((s) => (s.id === id ? { ...s, x: Math.max(GROUND_OFFSET_X, s.x + dx), y: Math.max(GROUND_OFFSET_Y, s.y + dy) } : s))
      );
    } else if (type === "stage") {
      setStages((prev) =>
        prev.map((st) => (st.id === id ? { ...st, x: Math.max(GROUND_OFFSET_X, st.x + dx), y: Math.max(GROUND_OFFSET_Y, st.y + dy) } : st))
      );
    } else if (type === "road") {
      setRoads((prev) =>
        prev.map((r) => (r.id === id ? { ...r, x: Math.max(GROUND_OFFSET_X, r.x + dx), y: Math.max(GROUND_OFFSET_Y, r.y + dy) } : r))
      );
    } else if (type === "gate") {
      setGates((prev) =>
        prev.map((g) => (g.id === id ? { ...g, x: Math.max(GROUND_OFFSET_X, g.x + dx), y: Math.max(GROUND_OFFSET_Y, g.y + dy) } : g))
      );
    } else if (type === "decor") {
      setDecorations((prev) =>
        prev.map((d) => (d.id === id ? { ...d, x: Math.max(GROUND_OFFSET_X, d.x + dx), y: Math.max(GROUND_OFFSET_Y, d.y + dy) } : d))
      );
    } else if (type === "bridge") {
      setBridges((prev) =>
        prev.map((b) => (b.id === id ? { ...b, x: Math.max(GROUND_OFFSET_X, b.x + dx), y: Math.max(GROUND_OFFSET_Y, b.y + dy) } : b))
      );
    }
  }

  // Delete selected element (Supports all 5 element types)
  function deleteSelected() {
    if (!selectedElement) return;
    const { type, id } = selectedElement;
    if (type === "ground") {
      showToast("To reset or configure ground, use Ground Setup");
      return;
    }
    if (type === "stall") setStalls((prev) => prev.filter((s) => s.id !== id));
    if (type === "stage") setStages((prev) => prev.filter((s) => s.id !== id));
    if (type === "road") setRoads((prev) => prev.filter((r) => r.id !== id));
    if (type === "gate") setGates((prev) => prev.filter((g) => g.id !== id));
    if (type === "decor") setDecorations((prev) => prev.filter((d) => d.id !== id));
    if (type === "bridge") setBridges((prev) => prev.filter((b) => b.id !== id));
    setSelectedElement(null);
    showToast("Element removed");
  }

  // Duplicate selected element (Supports all 5 element types)
  function duplicateSelected() {
    if (!selectedElement) return;
    const { type, id } = selectedElement;

    if (type === "ground") {
      showToast("Ground plot cannot be duplicated");
      return;
    }
    if (type === "stall") {
      const item = stalls.find((s) => s.id === id);
      if (item) {
        const prefix = item.code.split("-")[0] || "A";
        const count = stalls.filter((s) => s.code.startsWith(prefix)).length + 1;
        const nextCode = `${prefix}-${String(count).padStart(2, "0")}`;
        const copy: CadStallItem = {
          ...item,
          id: `stall-copy-${Date.now().toString().slice(-4)}`,
          code: nextCode,
          x: Math.min(item.x + 70, GROUND_OFFSET_X + GROUND_WIDTH_PX - item.width * SCALE - 10),
          y: Math.min(item.y + 20, GROUND_OFFSET_Y + GROUND_HEIGHT_PX - item.height * SCALE - 10),
        };
        setStalls((prev) => [...prev, copy]);
        setSelectedElement({ type: "stall", id: copy.id });
        showToast(`Duplicated to ${copy.code}`);
      }
    } else if (type === "stage") {
      const item = stages.find((s) => s.id === id);
      if (item) {
        const copy: CadStageItem = {
          ...item,
          id: `stage-copy-${Date.now().toString().slice(-4)}`,
          name: `${item.name} (Copy)`,
          x: Math.min(item.x + 40, GROUND_OFFSET_X + GROUND_WIDTH_PX - item.width * SCALE - 10),
          y: Math.min(item.y + 30, GROUND_OFFSET_Y + GROUND_HEIGHT_PX - item.height * SCALE - 10),
        };
        setStages((prev) => [...prev, copy]);
        setSelectedElement({ type: "stage", id: copy.id });
        showToast(`Duplicated ${copy.name}`);
      }
    } else if (type === "road") {
      const item = roads.find((r) => r.id === id);
      if (item) {
        const copy: CadRoadItem = {
          ...item,
          id: `road-copy-${Date.now().toString().slice(-4)}`,
          name: `${item.name} (Copy)`,
          label: `${item.label} (COPY)`,
          x: Math.min(item.x + 40, GROUND_OFFSET_X + GROUND_WIDTH_PX - 60),
          y: Math.min(item.y + 40, GROUND_OFFSET_Y + GROUND_HEIGHT_PX - 60),
        };
        setRoads((prev) => [...prev, copy]);
        setSelectedElement({ type: "road", id: copy.id });
        showToast(`Duplicated ${copy.name}`);
      }
    } else if (type === "gate") {
      const item = gates.find((g) => g.id === id);
      if (item) {
        const copy: CadGateItem = {
          ...item,
          id: `gate-copy-${Date.now().toString().slice(-4)}`,
          name: `${item.name} (Copy)`,
          label: `${item.label} (COPY)`,
          x: Math.min(item.x + 40, GROUND_OFFSET_X + GROUND_WIDTH_PX - item.width * SCALE - 10),
          y: Math.min(item.y + 20, GROUND_OFFSET_Y + GROUND_HEIGHT_PX - 40),
        };
        setGates((prev) => [...prev, copy]);
        setSelectedElement({ type: "gate", id: copy.id });
        showToast(`Duplicated ${copy.name}`);
      }
    } else if (type === "decor") {
      const item = decorations.find((d) => d.id === id);
      if (item) {
        const copy: CadDecorItem = {
          ...item,
          id: `decor-copy-${Date.now().toString().slice(-4)}`,
          name: `${item.name} (Copy)`,
          label: `${item.label} (Copy)`,
          x: Math.min(item.x + 30, GROUND_OFFSET_X + GROUND_WIDTH_PX - item.width * SCALE - 10),
          y: Math.min(item.y + 30, GROUND_OFFSET_Y + GROUND_HEIGHT_PX - item.height * SCALE - 10),
        };
        setDecorations((prev) => [...prev, copy]);
        setSelectedElement({ type: "decor", id: copy.id });
        showToast(`Duplicated ${copy.name}`);
      }
    } else if (type === "bridge") {
      const item = bridges.find((b) => b.id === id);
      if (item) {
        const copy: CadBridgeItem = {
          ...item,
          id: `bridge-copy-${Date.now().toString().slice(-4)}`,
          name: `${item.name} (Copy)`,
          label: `${item.label} (COPY)`,
          x: Math.min(item.x + 30, GROUND_OFFSET_X + GROUND_WIDTH_PX - item.spanLength * SCALE - 10),
          y: Math.min(item.y + 30, GROUND_OFFSET_Y + GROUND_HEIGHT_PX - item.deckWidth * SCALE - 10),
        };
        setBridges((prev) => [...prev, copy]);
        setSelectedElement({ type: "bridge", id: copy.id });
        showToast(`Duplicated ${copy.name}`);
      }
    }
  }

  // Snap selected element to nearest 10 ft grid
  function snapSelectedToGrid() {
    if (!selectedElement) return;
    const { type, id } = selectedElement;
    const snap = 70; // 10 ft
    const snapFn = (val: number) => Math.round(val / snap) * snap;

    if (type === "ground") return;
    if (type === "stall") {
      setStalls((prev) => prev.map((s) => (s.id === id ? { ...s, x: snapFn(s.x), y: snapFn(s.y) } : s)));
    } else if (type === "stage") {
      setStages((prev) => prev.map((s) => (s.id === id ? { ...s, x: snapFn(s.x), y: snapFn(s.y) } : s)));
    } else if (type === "road") {
      setRoads((prev) => prev.map((r) => (r.id === id ? { ...r, x: snapFn(r.x), y: snapFn(r.y) } : r)));
    } else if (type === "gate") {
      setGates((prev) => prev.map((g) => (g.id === id ? { ...g, x: snapFn(g.x), y: snapFn(g.y) } : g)));
    } else if (type === "decor") {
      setDecorations((prev) => prev.map((d) => (d.id === id ? { ...d, x: snapFn(d.x), y: snapFn(d.y) } : d)));
    } else if (type === "bridge") {
      setBridges((prev) => prev.map((b) => (b.id === id ? { ...b, x: snapFn(b.x), y: snapFn(b.y) } : b)));
    }
    showToast("Snapped to 10ft Grid");
  }

  // Create a 4-unit evenly spaced horizontal row from selected Stall or Event Structure
  function duplicateRowSelected(count = 4) {
    if (!selectedElement) return;
    const gapPx = 14; // 2 ft aisle spacing between adjacent units
    if (selectedElement.type === "stall") {
      const item = stalls.find((s) => s.id === selectedElement.id);
      if (!item) return;
      const prefix = item.code.split("-")[0] || "A";
      const existingCount = stalls.filter((s) => s.code.startsWith(prefix)).length;
      const added: CadStallItem[] = [];
      for (let i = 1; i <= count; i++) {
        const nextX = item.x + i * (item.width * SCALE + gapPx);
        if (nextX + item.width * SCALE > GROUND_OFFSET_X + GROUND_WIDTH_PX - 10) break;
        const code = `${prefix}-${String(existingCount + i).padStart(2, "0")}`;
        added.push({
          ...item,
          id: `stall-row-${Date.now().toString().slice(-4)}-${i}`,
          code,
          x: nextX,
          status: "open",
        });
      }
      if (added.length > 0) {
        setStalls((prev) => [...prev, ...added]);
        showToast(`Created row of ${added.length} aligned stalls`);
      } else {
        showToast("Not enough horizontal plot width for row extension");
      }
    } else if (selectedElement.type === "decor") {
      const item = decorations.find((d) => d.id === selectedElement.id);
      if (!item) return;
      const added: CadDecorItem[] = [];
      for (let i = 1; i <= count; i++) {
        const nextX = item.x + i * (item.width * SCALE + gapPx);
        if (nextX + item.width * SCALE > GROUND_OFFSET_X + GROUND_WIDTH_PX - 10) break;
        added.push({
          ...item,
          id: `decor-row-${Date.now().toString().slice(-4)}-${i}`,
          x: nextX,
        });
      }
      if (added.length > 0) {
        setDecorations((prev) => [...prev, ...added]);
        showToast(`Created array of ${added.length} structures`);
      }
    }
  }

  // Export Print-Ready Event CAD Operations Sheet (SVG + HTML print view)
  function handleExportOpsSheet() {
    if (typeof window === "undefined") return;
    const ops = computeEventOpsMetrics({
      venueWidthFt: venueWidth,
      venueLengthFt: venueLength,
      stalls,
      stages,
      roads,
      gates,
      decorations,
    });
    const svgW = Math.max(800, venueWidth * 4 + 80);
    const svgH = Math.max(520, venueLength * 4 + 80);
    const S = 4;
    const ox = 40;
    const oy = 40;
    const toX = (px: number) => ox + ((px - GROUND_OFFSET_X) / SCALE) * S;
    const toY = (px: number) => oy + ((px - GROUND_OFFSET_Y) / SCALE) * S;

    const svgBody = [
      `<rect x="${ox}" y="${oy}" width="${venueWidth * S}" height="${venueLength * S}" fill="#FAFAFA" stroke="#0F172A" stroke-width="2" />`,
      ...roads.map(
        (r) =>
          `<rect x="${toX(r.x)}" y="${toY(r.y)}" width="${r.width * S}" height="${r.height * S}" fill="#E2E8F0" stroke="#94A3B8" stroke-dasharray="4 2" />
           <text x="${toX(r.x) + (r.width * S) / 2}" y="${toY(r.y) + (r.height * S) / 2 + 3}" text-anchor="middle" font-size="9" font-family="sans-serif" fill="#334155">${r.label}</text>`
      ),
      ...stages.map(
        (st) =>
          `<rect x="${toX(st.x)}" y="${toY(st.y)}" width="${st.width * S}" height="${st.height * S}" fill="#1E293B" stroke="#0F172A" stroke-width="1.5" rx="4" />
           <text x="${toX(st.x) + (st.width * S) / 2}" y="${toY(st.y) + (st.height * S) / 2 + 4}" text-anchor="middle" font-size="10" font-weight="bold" font-family="sans-serif" fill="#FFFFFF">${st.name} (${st.width}x${st.height}ft)</text>`
      ),
      ...stalls.map(
        (s) =>
          `<rect x="${toX(s.x)}" y="${toY(s.y)}" width="${s.width * S}" height="${s.height * S}" fill="#FFFFFF" stroke="${s.zoneColor}" stroke-width="1.5" rx="3" />
           <text x="${toX(s.x) + (s.width * S) / 2}" y="${toY(s.y) + (s.height * S) / 2 + 3}" text-anchor="middle" font-size="8.5" font-weight="bold" font-family="monospace" fill="#0F172A">${s.code}</text>`
      ),
      ...decorations.map(
        (d) =>
          `<rect x="${toX(d.x)}" y="${toY(d.y)}" width="${d.width * S}" height="${d.height * S}" fill="#FEF3C7" stroke="#D97706" stroke-width="1.2" rx="3" />
           <text x="${toX(d.x) + (d.width * S) / 2}" y="${toY(d.y) + (d.height * S) / 2 + 3}" text-anchor="middle" font-size="8" font-family="sans-serif" fill="#78350F">${d.label}</text>`
      ),
      ...gates.map(
        (g) =>
          `<rect x="${toX(g.x)}" y="${toY(g.y)}" width="${g.width * S}" height="${Math.max(12, g.height * S)}" fill="${g.type === "emergency" ? "#FEE2E2" : "#DCFCE7"}" stroke="${g.type === "emergency" ? "#E23744" : "#059669"}" stroke-width="1.5" rx="3" />
           <text x="${toX(g.x) + (g.width * S) / 2}" y="${toY(g.y) + Math.max(12, g.height * S) / 2 + 3}" text-anchor="middle" font-size="8" font-weight="bold" font-family="monospace" fill="#0F172A">${g.label}</text>`
      ),
    ].join("\n");

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${groundName} — Event CAD Ops Sheet</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; margin: 24px; color: #0f172a; }
    .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px; }
    .kpi span { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; display: block; }
    .kpi strong { font-size: 16px; margin-top: 2px; display: block; }
    svg { border: 1px solid #cbd5e1; border-radius: 10px; width: 100%; height: auto; }
    .print-btn { background: #E23744; color: #fff; border: 0; padding: 8px 14px; border-radius: 8px; font-weight: 700; cursor: pointer; }
    @media print { .print-btn { display: none; } }
  </style>
</head>
<body>
  <div class="hdr">
    <div>
      <h1 style="margin:0;font-size:20px;">${groundName} — Event Production CAD Sheet</h1>
      <p style="margin:4px 0 0;font-size:12px;color:#475569;">Venue Plot: ${venueWidth} × ${venueLength} ft (${(venueWidth * venueLength).toLocaleString()} sq ft) · Section ${sectionMode} Cut @ ${sectionCutPercent}%</p>
    </div>
    <button class="print-btn" onclick="window.print()">Print / Save PDF</button>
  </div>
  <div class="kpis">
    <div class="kpi"><span>Comfortable Capacity</span><strong>${ops.totalCrowdCapacity.toLocaleString()} guests</strong></div>
    <div class="kpi"><span>Stalls &amp; Shelters</span><strong>${stalls.length} Stalls · ${ops.coveredCanopySqFt.toLocaleString()} sq ft</strong></div>
    <div class="kpi"><span>Power Load vs DG</span><strong>${ops.requiredPowerKw} kW req</strong></div>
    <div class="kpi"><span>Gate Egress &amp; Fire</span><strong>${ops.egressTimeMinutes} min (${ops.entryGatesCount}E / ${ops.emergencyGatesCount}X)</strong></div>
  </div>
  <svg viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg">${svgBody}</svg>
</body>
</html>`;

    const win = window.open("", "_blank", "width=1100,height=800");
    if (win) {
      win.document.write(html);
      win.document.close();
      showToast("Opened printable Event CAD Ops Sheet");
    } else {
      // Fallback: download standalone SVG blueprint file
      const blob = new Blob([`<svg viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg">${svgBody}</svg>`], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${groundName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-event-plan.svg`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Downloaded vector SVG Event Plan");
    }
  }

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  }

  const currentStall = selectedElement?.type === "stall" ? stalls.find((s) => s.id === selectedElement.id) : null;
  const currentStage = selectedElement?.type === "stage" ? stages.find((s) => s.id === selectedElement.id) : null;
  const currentRoad = selectedElement?.type === "road" ? roads.find((r) => r.id === selectedElement.id) : null;
  const currentGate = selectedElement?.type === "gate" ? gates.find((g) => g.id === selectedElement.id) : null;
  const currentDecor = selectedElement?.type === "decor" ? decorations.find((d) => d.id === selectedElement.id) : null;
  const currentBridge = selectedElement?.type === "bridge" ? bridges.find((b) => b.id === selectedElement.id) : null;
  const isGroundSelected = selectedElement?.type === "ground";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col font-sans">
      {/* =========================================================================
          1. HEADER WITH GROUND SETUP CALLOUT & VIEW SWITCHER
         ========================================================================= */}
      <div className="border-b border-slate-200 bg-white px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-mono text-xs font-black shadow-xs shrink-0">
            2D
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-base text-slate-900 tracking-tight">
                AutoCAD 2D Ground &amp; Field Map Studio
              </h2>
              <span className="rounded-full bg-red-50 text-[#E23744] text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 border border-red-200">
                INTERACTIVE GROUND CAD
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Ground: <strong className="text-slate-800">{groundName}</strong> ({venueWidth}×{venueLength} ft · {totalAreaSqFt.toLocaleString()} sq ft) · {totalStalls} Stalls · Potential: {inr(totalRevenue)}
            </p>
          </div>
        </div>

        {/* View Switcher Tabs: Plan, Section, Elevation, Structural, BOQ, Table, List */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("plan")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${viewMode === "plan" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            <svg className={`w-3.5 h-3.5 ${viewMode === "plan" ? "text-[#E23744]" : "text-slate-500"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
            <span>Plan View (CAD)</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("section")}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${viewMode === "section" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            <svg className={`w-3.5 h-3.5 ${viewMode === "section" ? "text-[#E23744]" : "text-slate-500"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z" />
            </svg>
            <span>Section A-A</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("elevation")}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${viewMode === "elevation" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            <svg className={`w-3.5 h-3.5 ${viewMode === "elevation" ? "text-[#E23744]" : "text-slate-500"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <span>Elevation</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("structural")}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${viewMode === "structural" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            <svg className={`w-3.5 h-3.5 ${viewMode === "structural" ? "text-[#E23744]" : "text-slate-500"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 19h16M4 15h16M7 19v-4m10 4v-4M4 11l8-6 8 6" />
            </svg>
            <span>Bridges &amp; Grid</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("boq")}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${viewMode === "boq" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            <svg className={`w-3.5 h-3.5 ${viewMode === "boq" ? "text-[#E23744]" : "text-slate-500"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>BOQ Takeoff</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${viewMode === "table" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18m-9-4v8m-7 4h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>Table</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${viewMode === "list" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
            <span>Zones</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          2. ACTION TOOLBAR WITH FULL GROUND CONFIGURATOR & QUICK-ADD
         ========================================================================= */}
      <div className="bg-slate-50 border-b border-slate-200 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {!readOnly && (
            <>
              {/* PRIMARY ACTION: CONFIGURE FULL GROUND */}
              <button
                type="button"
                onClick={() => {
                  setSelectedElement({ type: "ground", id: "ground-plot" });
                  setInspectorOpen(true);
                }}
                className={`px-3.5 py-1.5 rounded-xl font-bold transition flex items-center gap-2 shadow-xs cursor-pointer ${isGroundSelected
                  ? "bg-emerald-600 text-white ring-2 ring-emerald-400"
                  : "bg-slate-900 hover:bg-slate-800 text-white"
                  }`}
                title="Select Ground to Inspect & Edit Dimensions (or configure presets)"
              >
                <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 12h16M12 4v16" strokeDasharray="2 2" />
                </svg>
                <span>Ground: {venueWidth}×{venueLength} ft</span>
              </button>

              {/* Add Stalls (Batch/Single) */}
              <button
                type="button"
                onClick={() => setShowAddStallModal(true)}
                className="px-3.5 py-1.5 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span>Add Stalls</span>
              </button>

              {/* Upload Floor Image / Blueprint */}
              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>Upload Blueprint</span>
              </button>

              {/* Grid Snap Toggle */}
              <button
                type="button"
                onClick={() => setSnapToGrid(!snapToGrid)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${snapToGrid
                  ? "bg-slate-200 text-slate-900 border-slate-300 shadow-2xs"
                  : "bg-white text-slate-500 border-slate-300"
                  }`}
              >
                <svg className="w-3.5 h-3.5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                <span>Snap (10ft): {snapToGrid ? "ON" : "OFF"}</span>
              </button>

              {/* Facilities & Stages Dropdown */}
              <div className="relative inline-block text-left">
                <button
                  type="button"
                  onClick={() => setShowAddMoreMenu(!showAddMoreMenu)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <span>Add Facilities &amp; Stages</span>
                  <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {showAddMoreMenu && (
                  <div className="absolute left-0 mt-1 w-56 rounded-2xl bg-white border border-slate-200 shadow-xl py-2 z-50">
                    <button
                      type="button"
                      onClick={() => { setShowAddStageModal(true); setShowAddMoreMenu(false); }}
                      className="w-full text-left px-4 py-2 text-xs font-bold text-slate-700 hover:bg-[#FFF0F1] hover:text-[#E23744] flex items-center gap-2.5 cursor-pointer"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-[#E23744]" />
                      <span>Stage Platform</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowAddRoadModal(true); setShowAddMoreMenu(false); }}
                      className="w-full text-left px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-2.5 cursor-pointer"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
                      <span>Walkway / Road</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowAddGateModal(true); setShowAddMoreMenu(false); }}
                      className="w-full text-left px-4 py-2 text-xs font-bold text-slate-700 hover:bg-emerald-50 hover:text-emerald-600 flex items-center gap-2.5 cursor-pointer"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      <span>Access Gate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowAddDecorModal(true); setShowAddMoreMenu(false); }}
                      className="w-full text-left px-4 py-2 text-xs font-bold text-slate-700 hover:bg-amber-50 hover:text-amber-600 flex items-center gap-2.5 cursor-pointer"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      <span>Tents, Seating &amp; Ops</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowAddBridgeModal(true); setShowAddMoreMenu(false); }}
                      className="w-full text-left px-4 py-2 text-xs font-bold text-slate-700 hover:bg-[#FFF0F1] hover:text-[#E23744] flex items-center gap-2.5 cursor-pointer"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-[#E23744]" />
                      <span>Bridge / Elevated Skywalk</span>
                    </button>
                    <div className="border-t border-slate-100 my-1" />
                    <button
                      type="button"
                      onClick={() => { setShowFullGroundModal(true); setShowAddMoreMenu(false); }}
                      className="w-full text-left px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                    >
                      <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 12h16M12 4v16" strokeDasharray="2 2" />
                      </svg>
                      <span>Setup Full Ground ({venueWidth}×{venueLength} ft)</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Drop Buttons */}
              <div className="hidden xl:flex items-center gap-1.5 pl-2 border-l border-slate-200">
                <span className="text-[11px] text-slate-400 font-semibold">Quick Add:</span>
                <button
                  type="button"
                  onClick={() => handleQuickDropStall(10, 10, "10×10 ft", 2500, "A", "#E23744", false, true)}
                  className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-red-400 text-slate-700 text-[11px] font-bold transition cursor-pointer"
                >
                  + 10×10 (₹2.5k)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDropStall(6, 6, "6×6 ft", 1500, "C", "#059669", false, false)}
                  className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 text-[11px] font-bold transition cursor-pointer"
                >
                  + 6×6 (₹1.5k)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDropStall(20, 14, "20×15 ft", 5000, "FC", "#D97706", true, true)}
                  className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-amber-400 text-slate-700 text-[11px] font-bold transition cursor-pointer"
                >
                  + Food Bay (₹5k)
                </button>
              </div>

              {/* Construction Layer Toggles */}
              <div className="hidden lg:flex items-center gap-1.5 pl-2 border-l border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowStructuralGrid(!showStructuralGrid)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer border ${showStructuralGrid
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-white text-slate-500 border-slate-200"
                    }`}
                >
                  Grid (A-E): {showStructuralGrid ? "ON" : "OFF"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSectionLine(!showSectionLine)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer border ${showSectionLine
                    ? "bg-zinc-200 text-zinc-900 border-zinc-300"
                    : "bg-white text-slate-500 border-slate-200"
                    }`}
                >
                  Section A-A: {showSectionLine ? "ON" : "OFF"}
                </button>
              </div>
            </>
          )}
        </div>

        {/* View Controls & Zoom & Panning */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Tool Mode: Select vs Pan vs Ruler */}
          <div className="flex items-center p-0.5 rounded-lg bg-slate-200 border border-slate-300">
            <button
              type="button"
              onClick={() => setActiveTool("select")}
              title="Select / Move Elements (V)"
              className={`p-1.5 rounded-md transition cursor-pointer ${activeTool === "select"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
                }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setActiveTool("pan")}
              title="Pan / Move Plan Horizontally & Vertically (H)"
              className={`p-1.5 rounded-md transition cursor-pointer ${activeTool === "pan"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
                }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeTool === "measure") {
                  setActiveTool("select");
                  setMeasurePoints([]);
                } else {
                  setActiveTool("measure");
                  setMeasurePoints([]);
                  showToast("Ruler active: Click 2 points on ground to measure ft");
                }
              }}
              title="Measure Distance Between Any 2 Points (ft / m)"
              className={`px-2 py-1 rounded-md text-[10px] font-bold transition cursor-pointer flex items-center gap-1 ${activeTool === "measure"
                ? "bg-[#E23744] text-white shadow-2xs"
                : "text-slate-700 hover:text-slate-950"
                }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l12-12 4 4-12 12H4v-4z" />
              </svg>
              <span>Ruler</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportOpsSheet}
            title="Export Print-Ready Event Production CAD Sheet (PDF / SVG)"
            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition cursor-pointer flex items-center gap-1.5"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            <span>Export Ops Sheet</span>
          </button>

          {/* Quick Horizontal Pan Navigation */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handlePanBy(150, 0)}
              title="Pan Left (Reveal Point 1 & 2)"
              className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold transition cursor-pointer flex items-center gap-1"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              <span>Left</span>
            </button>
            <button
              type="button"
              onClick={() => handlePanBy(-150, 0)}
              title="Pan Right"
              className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold transition cursor-pointer flex items-center gap-1"
            >
              <span>Right</span>
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Fit Full Ground to Screen */}
          <button
            type="button"
            onClick={handleFitGroundToScreen}
            className="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold transition cursor-pointer flex items-center gap-1"
            title="Auto-Fit full ground to screen (Centers all boundary points)"
          >
            <svg className="w-3 h-3 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
            <span>Fit Ground</span>
          </button>

          {/* Jump to Points 1 & 2 */}
          <button
            type="button"
            onClick={handleCenterPoints1And2}
            className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-[11px] font-bold transition cursor-pointer flex items-center gap-1"
            title="Directly reveal Point 1 & 2 (Stalls A-01, A-02 on left wing)"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            <span>Points 1 &amp; 2</span>
          </button>

          <button
            type="button"
            onClick={handleResetView}
            className="px-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold transition cursor-pointer"
            title="Reset to 100% and 0,0 position"
          >
            Reset
          </button>

          <span className="text-slate-300">|</span>

          <button
            type="button"
            onClick={() => setInspectorOpen(!inspectorOpen)}
            title="Toggle Properties Inspector Sidebar"
            className={`px-2 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${inspectorOpen ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200"
              }`}
          >
            Inspector {inspectorOpen ? "▼" : "◀"}
          </button>

          <span className="text-slate-300">|</span>

          {/* Zoom Controls */}
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}
            className="w-6 h-6 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center transition cursor-pointer text-xs"
          >
            -
          </button>
          <span className="font-mono font-bold text-xs text-slate-800 min-w-[36px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.1).toFixed(2))))}
            className="w-6 h-6 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center transition cursor-pointer text-xs"
          >
            +
          </button>
        </div>
      </div>

      {/* Live Event Operations Readiness & Layer Filters Strip */}
      {viewMode === "plan" && (
        <div className="bg-white border-b border-slate-200 px-5 py-2 flex flex-wrap items-center justify-between gap-3 text-[11px]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-bold text-slate-800">
              Capacity: <strong className="font-mono">{liveEventOps.totalCrowdCapacity.toLocaleString()}</strong> guests
            </span>
            <span className="text-slate-300">|</span>
            <span className="font-bold text-slate-800">
              Power Req: <strong className="font-mono">{liveEventOps.requiredPowerKw} kW</strong>
              {liveEventOps.availableGeneratorKw > 0 ? ` (${liveEventOps.availableGeneratorKw} kW DG)` : ""}
            </span>
            <span className="text-slate-300">|</span>
            <span className="font-bold text-slate-800">
              Egress: <strong className="font-mono">{liveEventOps.egressTimeMinutes} min</strong> ({liveEventOps.entryGatesCount}E / {liveEventOps.emergencyGatesCount}X)
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
              liveEventOps.fireLaneCompliant
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-rose-50 text-[#E23744] border-rose-200"
            }`}>
              {liveEventOps.fireLaneCompliant ? "Fire Lane OK" : "Check Exits / Aisle"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">Layers:</span>
            <button
              type="button"
              onClick={() => setShowLayerStalls(!showLayerStalls)}
              className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${showLayerStalls ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-500 border-slate-200"}`}
            >
              Stalls ({stalls.length})
            </button>
            <button
              type="button"
              onClick={() => setShowLayerStages(!showLayerStages)}
              className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${showLayerStages ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-500 border-slate-200"}`}
            >
              Stages ({stages.length})
            </button>
            <button
              type="button"
              onClick={() => setShowLayerDecor(!showLayerDecor)}
              className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${showLayerDecor ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-500 border-slate-200"}`}
            >
              Tents &amp; Crowd ({decorations.length})
            </button>
            <button
              type="button"
              onClick={() => setShowLayerGates(!showLayerGates)}
              className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer ${showLayerGates ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-500 border-slate-200"}`}
            >
              Gates ({gates.length})
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="bg-emerald-600 text-white text-xs font-bold px-4 py-1.5 text-center flex items-center justify-center gap-2 shadow-xs transition">
          <span>✓ {toastMessage}</span>
        </div>
      )}

      {/* =========================================================================
          3. FULL GROUND DRAFTING CANVAS (LIGHT ARCHITECTURAL STUDIO)
         ========================================================================= */}
      <div className="relative bg-slate-100 flex flex-col xl:flex-row min-h-[660px]">
        {/* CANVAS WORKSPACE */}
        {viewMode === "plan" && (
          <div
            ref={containerRef}
            className="relative flex-1 h-[660px] overflow-hidden p-4 bg-slate-100 flex items-start justify-start select-none"
          >
            <div
              ref={canvasRef}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              style={{
                width: CANVAS_WIDTH,
                height: CANVAS_HEIGHT,
                transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
                transformOrigin: "0 0",
                backgroundImage:
                  "linear-gradient(to right, rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.16) 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
              data-pan-surface="true"
              className={`relative rounded-3xl border border-slate-300 bg-[#F8FAFC] shadow-lg overflow-hidden shrink-0 ${activeTool === "pan"
                ? isPanning ? "cursor-grabbing" : "cursor-grab"
                : "cursor-crosshair"
                }`}
            >
              {/* Optional Background Blueprint Image */}
              {blueprintUrl && (
                <div
                  className="absolute inset-0 bg-contain bg-no-repeat bg-center pointer-events-none z-5"
                  style={{
                    backgroundImage: `url(${blueprintUrl})`,
                    opacity: blueprintOpacity,
                  }}
                />
              )}

              {/* -------------------------------------------------------------
                  THE VISIBLE FULL GROUND PLOT (Boundaries, Perimeter & Surface)
                 ------------------------------------------------------------- */}
              <div
                onClick={(e) => {
                  if (activeTool === "select" && !isDragging) {
                    e.stopPropagation();
                    setSelectedElement({ type: "ground", id: "ground-plot" });
                    setInspectorOpen(true);
                  }
                }}
                style={{
                  left: GROUND_OFFSET_X,
                  top: GROUND_OFFSET_Y,
                  width: GROUND_WIDTH_PX,
                  height: GROUND_HEIGHT_PX,
                  backgroundImage:
                    surfaceType === "lawn"
                      ? "radial-gradient(ellipse at center, #F0FDF4 0%, #DCFCE7 100%)"
                      : surfaceType === "techpark"
                        ? "radial-gradient(circle at 50% 50%, #EEF2FF 0%, #E0E7FF 100%)"
                        : surfaceType === "asphalt"
                          ? "linear-gradient(180deg, #F1F5F9 0%, #E2E8F0 100%)"
                          : surfaceType === "cad_blueprint"
                            ? "linear-gradient(180deg, #FFFFFF 0%, #EFF6FF 100%)"
                            : "linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)",
                }}
                className={`absolute rounded-2xl shadow-md pointer-events-auto cursor-pointer transition-all ${showFenceBorder
                  ? "border-4 border-dashed border-emerald-500/80 ring-8 ring-slate-200/70"
                  : "border-2 border-slate-300"
                  } ${isGroundSelected
                    ? "ring-4 ring-emerald-500 ring-offset-4 ring-offset-slate-100"
                    : "hover:border-emerald-500/70"
                  }`}
              >
                {/* Major Architectural Grid: 70px = 10 ft */}
                <div
                  className="absolute inset-0 pointer-events-none opacity-45"
                  style={{
                    backgroundImage: `
                      linear-gradient(to right, #CBD5E1 1.2px, transparent 1.2px),
                      linear-gradient(to bottom, #CBD5E1 1.2px, transparent 1.2px)
                    `,
                    backgroundSize: "70px 70px",
                  }}
                />
                {/* Minor Grid: 35px = 5 ft */}
                <div
                  className="absolute inset-0 pointer-events-none opacity-35"
                  style={{
                    backgroundImage: `
                      linear-gradient(to right, #E2E8F0 1px, transparent 1px),
                      linear-gradient(to bottom, #E2E8F0 1px, transparent 1px)
                    `,
                    backgroundSize: "35px 35px",
                  }}
                />

                {/* Fire & Emergency Setback Clearance Buffer */}
                {showSetback && (
                  <div
                    style={{
                      left: setbackMarginFt * SCALE,
                      top: setbackMarginFt * SCALE,
                      width: Math.max(20, GROUND_WIDTH_PX - setbackMarginFt * SCALE * 2),
                      height: Math.max(20, GROUND_HEIGHT_PX - setbackMarginFt * SCALE * 2),
                    }}
                    className="absolute border-2 border-dashed border-amber-400/70 rounded-xl pointer-events-none z-5"
                  >
                    <div className="absolute top-1 left-2 bg-amber-50/95 text-amber-800 font-mono text-[8px] font-bold px-1.5 py-0.5 rounded border border-amber-300">
                      CLEARANCE SETBACK · {setbackMarginFt} FT FIRE LANE
                    </div>
                  </div>
                )}

                {/* Ground Center Watermark */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-15">
                  <div className="text-center">
                    <p className="text-3xl sm:text-4xl font-black font-mono tracking-widest uppercase text-slate-900">
                      {groundName}
                    </p>
                    <p className="text-xs font-mono tracking-widest text-slate-700 mt-1">
                      {venueWidth} FT × {venueLength} FT · {totalAreaSqFt.toLocaleString()} SQ FT GROUND PLOT
                    </p>
                  </div>
                </div>

                {/* Interactive CAD North Arrow Compass */}
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    setGroundOrientation((prev) => ((prev + 90) % 360) as 0 | 90 | 180 | 270);
                    showToast(`CAD North orientation: ${((groundOrientation + 90) % 360)}°`);
                  }}
                  style={{ transform: `rotate(${groundOrientation}deg)` }}
                  className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 border border-slate-300 hover:border-emerald-500 text-slate-700 hover:text-emerald-700 flex items-center justify-center cursor-pointer shadow-sm z-20 transition group pointer-events-auto"
                  title="Click to rotate CAD North Orientation (0°, 90°, 180°, 270°)"
                >
                  <div className="relative w-7 h-7 flex items-center justify-center">
                    <span className="absolute -top-1 font-mono font-black text-[9px] text-emerald-700">N</span>
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <polygon points="12,2 15,12 12,10 9,12" fill="#059669" />
                      <polygon points="12,22 15,12 12,10 9,12" fill="#94A3B8" />
                    </svg>
                  </div>
                </div>

                {/* Ground Corner Posts & Architectural Coordinates */}
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-white/95 text-[9px] font-mono text-emerald-700 font-bold border border-emerald-300 shadow-2xs">
                  NW [0, 0]
                </span>
                <span className="absolute top-2 right-16 px-2 py-0.5 rounded bg-white/95 text-[9px] font-mono text-emerald-700 font-bold border border-emerald-300 shadow-2xs">
                  NE [{venueWidth} ft, 0]
                </span>
                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-white/95 text-[9px] font-mono text-emerald-700 font-bold border border-emerald-300 shadow-2xs">
                  SW [0, {venueLength} ft]
                </span>
                <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-white/95 text-[9px] font-mono text-emerald-700 font-bold border border-emerald-300 shadow-2xs">
                  SE [{venueWidth} ft, {venueLength} ft]
                </span>

                {/* Interactive East Edge Resize Handle */}
                <div
                  onMouseDown={(e) => handleResizeGroundDown("east", e)}
                  className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center cursor-ew-resize shadow-xl z-30 transition group pointer-events-auto border border-white/40"
                  title="Drag horizontally to resize Ground Width"
                >
                  <div className="flex flex-col gap-0.5 pointer-events-none">
                    <span className="w-1 h-1 bg-slate-950 rounded-full" />
                    <span className="w-1 h-1 bg-slate-950 rounded-full" />
                    <span className="w-1 h-1 bg-slate-950 rounded-full" />
                  </div>
                  <div className="absolute left-full ml-2 px-2 py-0.5 rounded bg-slate-900 border border-emerald-500 text-emerald-300 font-mono text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition pointer-events-none shadow-md">
                    Width: {venueWidth} ft
                  </div>
                </div>

                {/* Interactive South Edge Resize Handle */}
                <div
                  onMouseDown={(e) => handleResizeGroundDown("south", e)}
                  className="absolute -bottom-3 left-1/2 -translate-x-1/2 h-6 w-16 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center cursor-ns-resize shadow-xl z-30 transition group pointer-events-auto border border-white/40"
                  title="Drag vertically to resize Ground Length"
                >
                  <div className="flex gap-0.5 pointer-events-none">
                    <span className="w-1 h-1 bg-slate-950 rounded-full" />
                    <span className="w-1 h-1 bg-slate-950 rounded-full" />
                    <span className="w-1 h-1 bg-slate-950 rounded-full" />
                  </div>
                  <div className="absolute top-full mt-2 px-2 py-0.5 rounded bg-slate-900 border border-emerald-500 text-emerald-300 font-mono text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition pointer-events-none shadow-md">
                    Length: {venueLength} ft
                  </div>
                </div>

                {/* Interactive Southeast Corner Resize Handle */}
                <div
                  onMouseDown={(e) => handleResizeGroundDown("se", e)}
                  className="absolute -right-3 -bottom-3 w-7 h-7 rounded-full bg-emerald-400 hover:bg-emerald-300 border-2 border-slate-950 flex items-center justify-center cursor-nwse-resize shadow-xl z-30 transition group pointer-events-auto ring-4 ring-emerald-500/30"
                  title="Drag corner to scale both Width & Length"
                >
                  <svg className="w-3.5 h-3.5 text-slate-950 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-5 5m5-5v5m0-5h-5" />
                  </svg>
                  <div className="absolute left-full top-full ml-1 mt-1 px-2 py-0.5 rounded bg-slate-900 border border-emerald-500 text-emerald-300 font-mono text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition pointer-events-none shadow-md">
                    {venueWidth}×{venueLength} ft ({totalAreaSqFt.toLocaleString()} sq ft)
                  </div>
                </div>
              </div>

              {/* North & South Perimeter Dimension Badges */}
              <div
                style={{ left: GROUND_OFFSET_X, width: GROUND_WIDTH_PX, top: 20 }}
                className="absolute flex items-center justify-center pointer-events-none z-10"
              >
                <span className="px-3 py-1 rounded-full bg-white/95 text-emerald-700 font-mono text-[10px] font-bold border border-emerald-300 shadow-xs">
                  ← NORTH BOUNDARY PERIMETER: {venueWidth} FT ({GROUND_WIDTH_PX}px) →
                </span>
              </div>

              <div
                style={{ left: GROUND_OFFSET_X, width: GROUND_WIDTH_PX, top: GROUND_OFFSET_Y + GROUND_HEIGHT_PX + 15 }}
                className="absolute flex items-center justify-center pointer-events-none z-10"
              >
                <span className="px-3 py-1 rounded-full bg-white/95 text-emerald-700 font-mono text-[10px] font-bold border border-emerald-300 shadow-xs">
                  ← SOUTH BOUNDARY PERIMETER: {venueWidth} FT →
                </span>
              </div>

              {/* West & East Perimeter Dimension Badges */}
              <div
                style={{ top: GROUND_OFFSET_Y, height: GROUND_HEIGHT_PX, left: 10 }}
                className="absolute flex items-center justify-center pointer-events-none z-10"
              >
                <span
                  style={{ writingMode: "vertical-rl" }}
                  className="px-2 py-2 rounded-full bg-white/95 text-emerald-700 font-mono text-[9px] font-bold border border-emerald-300 shadow-xs"
                >
                  WEST FENCE: {venueLength} FT
                </span>
              </div>

              <div
                style={{ top: GROUND_OFFSET_Y, height: GROUND_HEIGHT_PX, left: GROUND_OFFSET_X + GROUND_WIDTH_PX + 15 }}
                className="absolute flex items-center justify-center pointer-events-none z-10"
              >
                <span
                  style={{ writingMode: "vertical-rl" }}
                  className="px-2 py-2 rounded-full bg-white/95 text-emerald-700 font-mono text-[9px] font-bold border border-emerald-300 shadow-xs"
                >
                  EAST FENCE: {venueLength} FT
                </span>
              </div>

              {/* -------------------------------------------------------------
                  ARCHITECTURAL STRUCTURAL COLUMN GRID (Grids 1-7, A-E)
                 ------------------------------------------------------------- */}
              {showStructuralGrid && (
                <div className="absolute inset-0 pointer-events-none z-15">
                  {/* Vertical Column Grid Lines (1, 2, 3...) */}
                  {Array.from({ length: Math.floor(venueWidth / 25) + 1 }).map((_, i) => {
                    const posX = GROUND_OFFSET_X + i * 25 * SCALE;
                    if (posX > GROUND_OFFSET_X + GROUND_WIDTH_PX) return null;
                    return (
                      <React.Fragment key={`grid-x-${i}`}>
                        <div
                          style={{ left: posX - 11, top: GROUND_OFFSET_Y - 26 }}
                          className="absolute w-5.5 h-5.5 rounded-full bg-white border border-slate-300 text-slate-700 flex items-center justify-center text-[10px] font-mono font-bold shadow-xs"
                        >
                          {i + 1}
                        </div>
                        <div
                          style={{
                            left: posX,
                            top: GROUND_OFFSET_Y,
                            height: GROUND_HEIGHT_PX,
                            width: "1px",
                            borderLeft: "1px dashed rgba(148, 163, 184, 0.45)",
                          }}
                          className="absolute"
                        />
                      </React.Fragment>
                    );
                  })}

                  {/* Horizontal Column Grid Lines (A, B, C...) */}
                  {Array.from({ length: Math.floor(venueLength / 25) + 1 }).map((_, i) => {
                    const posY = GROUND_OFFSET_Y + i * 25 * SCALE;
                    if (posY > GROUND_OFFSET_Y + GROUND_HEIGHT_PX) return null;
                    return (
                      <React.Fragment key={`grid-y-${i}`}>
                        <div
                          style={{ left: GROUND_OFFSET_X - 26, top: posY - 11 }}
                          className="absolute w-5.5 h-5.5 rounded-full bg-white border border-slate-300 text-slate-700 flex items-center justify-center text-[10px] font-mono font-bold shadow-xs"
                        >
                          {String.fromCharCode(65 + i)}
                        </div>
                        <div
                          style={{
                            left: GROUND_OFFSET_X,
                            top: posY,
                            width: GROUND_WIDTH_PX,
                            height: "1px",
                            borderTop: "1px dashed rgba(148, 163, 184, 0.45)",
                          }}
                          className="absolute"
                        />
                      </React.Fragment>
                    );
                  })}
                </div>
              )}

              {/* -------------------------------------------------------------
                  INTERACTIVE SECTION CUT LINE (SECTION A-A OR B-B)
                 ------------------------------------------------------------- */}
              {showSectionLine && (
                sectionMode === "A-A" ? (
                  <div
                    style={{
                      left: GROUND_OFFSET_X - 35,
                      width: GROUND_WIDTH_PX + 70,
                      top: GROUND_OFFSET_Y + Math.round((GROUND_HEIGHT_PX * sectionCutPercent) / 100),
                    }}
                    onClick={() => setViewMode("section")}
                    title={`Click to inspect Section A-A @ ${Math.round((venueLength * sectionCutPercent) / 100)} ft`}
                    className="absolute z-25 flex items-center cursor-pointer group"
                  >
                    <div className="px-2 py-0.5 rounded bg-[#E23744] text-white font-mono text-[9px] font-black flex items-center gap-1 shadow-md group-hover:scale-105 transition shrink-0">
                      <span>SEC A-A</span>
                      <span>◄</span>
                    </div>
                    <div className="flex-1 h-0.5 border-b-2 border-dashed border-[#E23744] transition" />
                    <div className="px-2 py-0.5 rounded bg-[#E23744] text-white font-mono text-[9px] font-black flex items-center gap-1 shadow-md group-hover:scale-105 transition shrink-0">
                      <span>►</span>
                      <span>SEC A-A</span>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      top: GROUND_OFFSET_Y - 28,
                      height: GROUND_HEIGHT_PX + 56,
                      left: GROUND_OFFSET_X + Math.round((GROUND_WIDTH_PX * sectionCutPercent) / 100),
                    }}
                    onClick={() => setViewMode("section")}
                    title={`Click to inspect Section B-B @ ${Math.round((venueWidth * sectionCutPercent) / 100)} ft`}
                    className="absolute z-25 flex flex-col items-center cursor-pointer group -translate-x-1/2"
                  >
                    <div className="px-1.5 py-0.5 rounded bg-[#E23744] text-white font-mono text-[9px] font-black shadow-md group-hover:scale-105 transition shrink-0">
                      B-B ▼
                    </div>
                    <div className="flex-1 w-0.5 border-l-2 border-dashed border-[#E23744] transition" />
                    <div className="px-1.5 py-0.5 rounded bg-[#E23744] text-white font-mono text-[9px] font-black shadow-md group-hover:scale-105 transition shrink-0">
                      ▲ B-B
                    </div>
                  </div>
                )
              )}

              {/* RULER DISTANCE OVERLAY */}
              {measurePoints.length > 0 && (
                <svg
                  width={CANVAS_WIDTH}
                  height={CANVAS_HEIGHT}
                  className="absolute inset-0 pointer-events-none z-45"
                >
                  {measurePoints.map((pt, idx) => (
                    <g key={`mp-${idx}`}>
                      <circle cx={pt.x} cy={pt.y} r="5" fill="#E23744" stroke="#FFFFFF" strokeWidth="2" />
                    </g>
                  ))}
                  {measurePoints.length === 2 && (() => {
                    const [p1, p2] = measurePoints;
                    const dx = p2.x - p1.x;
                    const dy = p2.y - p1.y;
                    const distFt = Math.hypot(dx, dy) / SCALE;
                    const distM = distFt * 0.3048;
                    const midX = (p1.x + p2.x) / 2;
                    const midY = (p1.y + p2.y) / 2;
                    return (
                      <g>
                        <line
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke="#E23744"
                          strokeWidth="2.5"
                          strokeDasharray="6 4"
                        />
                        <rect x={midX - 58} y={midY - 14} width={116} height={24} rx="6" fill="#0F172A" />
                        <text x={midX} y={midY + 2} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontFamily="monospace" fontWeight="700">
                          {distFt.toFixed(1)} ft ({distM.toFixed(1)} m)
                        </text>
                      </g>
                    );
                  })()}
                </svg>
              )}

              {/* -------------------------------------------------------------
                  BRIDGES / ELEVATED SKYWALKS
                 ------------------------------------------------------------- */}
              {bridges.map((bridge) => {
                const isSelected = selectedElement?.type === "bridge" && selectedElement.id === bridge.id;
                const bWidth = bridge.spanLength * SCALE;
                const bHeight = bridge.deckWidth * SCALE;

                return (
                  <div
                    key={bridge.id}
                    onMouseDown={(e) => handleMouseDown("bridge", bridge.id, bridge.x, bridge.y, e)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElement({ type: "bridge", id: bridge.id });
                    }}
                    style={{
                      left: bridge.x,
                      top: bridge.y,
                      width: bWidth,
                      height: bHeight,
                      transform: bridge.rotation ? `rotate(${bridge.rotation}deg)` : undefined,
                    }}
                    className={`absolute rounded-xl border-2 border-[#E23744]/40 bg-white/95 text-slate-900 shadow-md flex flex-col justify-between p-2 cursor-grab active:cursor-grabbing z-20 transition-all ${isSelected ? "ring-4 ring-[#E23744]/30 border-[#E23744] z-40" : "hover:border-[#E23744]"
                      }`}
                  >
                    <div
                      className="absolute inset-0 pointer-events-none opacity-15 rounded-lg overflow-hidden"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(45deg, #3B82F6, #3B82F6 2px, transparent 2px, transparent 12px)",
                      }}
                    />

                    {/* Bridge Pier Footing Markers */}
                    <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-6 rounded bg-white border-2 border-[#E23744]/40 shadow-xs pointer-events-none" />
                    <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-6 rounded bg-white border-2 border-[#E23744]/40 shadow-xs pointer-events-none" />
                    {bridge.piersCount > 1 && (
                      <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-4 h-6 rounded bg-white border-2 border-[#E23744]/40 shadow-xs pointer-events-none" />
                    )}

                    {/* Bridge Header Details */}
                    <div className="relative z-10 flex items-center justify-between text-[9px] font-mono font-bold leading-none">
                      <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#E23744] text-white font-black uppercase tracking-wider">
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4 18h16M4 14h16M6 18v-4m12 4v-4M4 10l8-5 8 5" />
                        </svg>
                        <span>{bridge.name}</span>
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-mono text-[8px] border border-amber-300">
                        ↕ {bridge.clearanceHeight}ft CLEAR
                      </span>
                    </div>

                    <div className="relative z-10 flex items-center justify-between text-[8px] font-mono text-slate-600">
                      <span>SPAN: {bridge.spanLength}×{bridge.deckWidth} FT</span>
                      <span className="text-[#C81E2B] font-bold">{bridge.type.toUpperCase()}</span>
                    </div>

                    {/* Corner Grips & Quick Actions when selected */}
                    {isSelected && (
                      <>
                        <span className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />

                        {/* Floating Action Badge */}
                        <div
                          onMouseDown={(e) => e.stopPropagation()}
                          className="absolute -top-10 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-slate-900 border border-[#E23744]/40 text-white px-2 py-1 rounded-full shadow-2xl z-50 text-[10px] font-mono whitespace-nowrap"
                        >
                          <span className="text-[#F87171] font-bold pr-1 border-r border-slate-700">
                            {bridge.spanLength}×{bridge.deckWidth}ft
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setBridges((prev) =>
                                prev.map((b) =>
                                  b.id === bridge.id ? { ...b, rotation: (b.rotation || 0) === 90 ? 0 : 90 } : b
                                )
                              );
                            }}
                            className="hover:text-[#F87171] px-1 font-bold cursor-pointer"
                            title="Rotate 90°"
                          >
                            ↻
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const newId = `bridge-${Date.now().toString().slice(-4)}`;
                              setBridges((prev) => [
                                ...prev,
                                { ...bridge, id: newId, x: bridge.x + 30, y: bridge.y + 30 },
                              ]);
                              setSelectedElement({ type: "bridge", id: newId });
                            }}
                            className="hover:text-emerald-400 px-1 font-bold cursor-pointer"
                            title="Duplicate Bridge"
                          >
                            ⎘
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setBridges((prev) => prev.filter((b) => b.id !== bridge.id));
                              setSelectedElement(null);
                            }}
                            className="hover:text-red-400 px-1 font-bold cursor-pointer"
                            title="Delete"
                          >
                            ✕
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}

              {/* -------------------------------------------------------------
                  RENDER ROADS / VISITOR PROMENADES
                 ------------------------------------------------------------- */}
              {roads.map((road) => {
                const isSelected = selectedElement?.type === "road" && selectedElement.id === road.id;
                const isVertical = road.orientation === "vertical";
                const roadW = Math.max(isVertical ? (road.width || 6) * SCALE : (road.width || 40) * SCALE, 36);
                const roadH = Math.max(isVertical ? (road.height || 35) * SCALE : (road.height || 5) * SCALE, 32);

                return (
                  <div
                    key={road.id}
                    onMouseDown={(e) => handleMouseDown("road", road.id, road.x, road.y, e)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElement({ type: "road", id: road.id });
                    }}
                    style={{
                      left: road.x,
                      top: road.y,
                      width: roadW,
                      height: roadH,
                      backgroundColor: road.color && road.color !== "#1E293B" ? road.color : "#E2E8F0",
                    }}
                    className={`absolute rounded-xl border border-slate-400 shadow-xs flex items-center justify-center p-2 cursor-grab active:cursor-grabbing z-10 transition-all ${isSelected ? "ring-3 ring-[#E23744]/30 border-[#E23744] z-30 shadow-md" : "hover:border-slate-500"
                      }`}
                  >
                    {/* Corner Grips & Quick Actions when selected */}
                    {isSelected && (
                      <>
                        <span className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute -top-9 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white rounded-lg shadow-xl px-2.5 py-1 flex items-center gap-2 border border-slate-700 z-50 whitespace-nowrap text-[10px] font-bold"
                        >
                          <span className="text-[#F87171] font-mono">{road.width}×{road.height} ft</span>
                          <span className="text-slate-600">|</span>
                          <button type="button" onClick={rotateSelected} className="hover:text-[#F87171] cursor-pointer">↻ Rotate</button>
                          <button type="button" onClick={duplicateSelected} className="hover:text-emerald-300 cursor-pointer">⎘ Clone</button>
                          <button type="button" onClick={deleteSelected} className="hover:text-rose-400 cursor-pointer">✕</button>
                        </div>
                      </>
                    )}

                    <span
                      style={isVertical ? { writingMode: "vertical-rl" } : {}}
                      className="text-[10px] font-mono font-bold text-slate-700 tracking-widest uppercase text-center select-none"
                    >
                      {road.label || "VISITOR PROMENADE"}
                    </span>
                  </div>
                );
              })}

              {/* -------------------------------------------------------------
                  RENDER STAGES
                 ------------------------------------------------------------- */}
              {showLayerStages && stages.map((stage) => {
                const isSelected = selectedElement?.type === "stage" && selectedElement.id === stage.id;
                const pixelW = stage.width * SCALE;
                const pixelH = stage.height * SCALE;
                const isCompact = pixelH < 90 || pixelW < 120;

                return (
                  <div
                    key={stage.id}
                    onMouseDown={(e) => handleMouseDown("stage", stage.id, stage.x, stage.y, e)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElement({ type: "stage", id: stage.id });
                    }}
                    style={{
                      left: stage.x,
                      top: stage.y,
                      width: pixelW,
                      height: pixelH,
                      borderColor: isSelected ? "#4F46E5" : stage.color || "#6366F1",
                      backgroundColor: "rgba(238, 242, 255, 0.96)",
                    }}
                    className={`absolute rounded-2xl border-2 shadow-md cursor-grab active:cursor-grabbing flex flex-col justify-between p-2.5 z-15 transition-all overflow-hidden ${isSelected ? "ring-3 ring-[#E23744]/30 z-30 shadow-lg" : "hover:border-[#E23744] hover:z-25"
                      }`}
                  >
                    {isSelected && (
                      <>
                        <span className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute -top-9 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white rounded-lg shadow-xl px-2.5 py-1 flex items-center gap-2 border border-slate-700 z-50 whitespace-nowrap text-[10px] font-bold"
                        >
                          <span className="text-[#F87171] font-mono">{stage.width}×{stage.height} ft</span>
                          <span className="text-slate-600">|</span>
                          <button type="button" onClick={rotateSelected} className="hover:text-[#F87171] cursor-pointer">↻ Rotate</button>
                          <button type="button" onClick={duplicateSelected} className="hover:text-emerald-300 cursor-pointer">⎘ Clone</button>
                          <button type="button" onClick={deleteSelected} className="hover:text-rose-400 cursor-pointer">✕</button>
                        </div>
                      </>
                    )}

                    {isCompact ? (
                      <div className="flex flex-col justify-between h-full">
                        <div className="w-full flex items-center justify-between text-[8px] font-bold text-[#F87171]">
                          <span className="uppercase tracking-wider bg-[#FFE4E6] text-[#C81E2B] px-1 py-0.5 rounded border border-[#E23744]/25">
                            {stage.type.toUpperCase()}
                          </span>
                          {showDimensions && (
                            <span className="font-mono text-[8px] text-[#C81E2B]">{stage.width}×{stage.height} ft</span>
                          )}
                        </div>
                        <div className="text-center my-auto px-1">
                          <span className="font-bold text-[11px] text-slate-900 tracking-tight block leading-tight line-clamp-2">
                            {stage.name}
                          </span>
                        </div>
                        <div className="w-full text-center text-[7.5px] font-mono text-[#C81E2B] bg-[#FFE4E6] rounded py-0.5">
                          {stage.width * stage.height} sq ft
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="w-full flex items-center justify-between text-[9px] font-bold text-[#C81E2B]">
                          <span className="uppercase tracking-wider bg-[#FFE4E6] px-2 py-0.5 rounded-md border border-[#E23744]/25">
                            {stage.type.toUpperCase()} STAGE
                          </span>
                          {showDimensions && (
                            <span className="font-mono text-[9px] text-[#C81E2B]">{stage.width}×{stage.height} ft</span>
                          )}
                        </div>

                        <div className="text-center my-auto px-2">
                          <span className="font-black text-sm text-slate-900 tracking-tight block">
                            {stage.name}
                          </span>
                        </div>

                        <div className="w-full flex justify-center text-[9px] font-mono text-[#C81E2B] bg-[#FFE4E6] rounded-md py-0.5">
                          {stage.width * stage.height} sq ft
                        </div>
                      </>
                    )}
                  </div>
                );
              })}

              {/* -------------------------------------------------------------
                  RENDER ACCESS GATES (Snapped along boundaries)
                 ------------------------------------------------------------- */}
              {showLayerGates && gates.map((gate) => {
                const isSelected = selectedElement?.type === "gate" && selectedElement.id === gate.id;
                const pixelW = gate.width * SCALE;
                const pixelH = gate.height * SCALE;

                return (
                  <div
                    key={gate.id}
                    onMouseDown={(e) => handleMouseDown("gate", gate.id, gate.x, gate.y, e)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElement({ type: "gate", id: gate.id });
                    }}
                    style={{
                      left: gate.x,
                      top: gate.y,
                      width: pixelW,
                      height: Math.max(pixelH, 32),
                    }}
                    className={`absolute rounded-xl border-2 border-emerald-500 bg-emerald-50 text-emerald-950 shadow-sm cursor-grab active:cursor-grabbing flex items-center justify-center px-2.5 py-1 z-20 transition-all overflow-hidden ${isSelected ? "ring-4 ring-emerald-400/50 border-emerald-700 z-30 shadow-md scale-102" : "hover:scale-101"
                      }`}
                  >
                    {isSelected && (
                      <>
                        <span className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute -top-9 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white rounded-lg shadow-xl px-2.5 py-1 flex items-center gap-2 border border-slate-700 z-50 whitespace-nowrap text-[10px] font-bold"
                        >
                          <span className="text-emerald-300 font-mono">{gate.width} ft width</span>
                          <span className="text-slate-600">|</span>
                          <button type="button" onClick={duplicateSelected} className="hover:text-emerald-300 cursor-pointer">⎘ Clone</button>
                          <button type="button" onClick={deleteSelected} className="hover:text-rose-400 cursor-pointer">✕</button>
                        </div>
                      </>
                    )}

                    <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold tracking-wider text-emerald-950 truncate">
                      <svg className="w-3.5 h-3.5 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                      </svg>
                      <span className="truncate">{gate.label}</span>
                    </div>
                  </div>
                );
              })}

              {/* -------------------------------------------------------------
                  RENDER FACILITIES / DECOR / EVENT STRUCTURES
                 ------------------------------------------------------------- */}
              {showLayerDecor && decorations.map((decor) => {
                const isSelected = selectedElement?.type === "decor" && selectedElement.id === decor.id;
                const pixelW = decor.width * SCALE;
                const pixelH = decor.height * SCALE;

                return (
                  <div
                    key={decor.id}
                    onMouseDown={(e) => handleMouseDown("decor", decor.id, decor.x, decor.y, e)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElement({ type: "decor", id: decor.id });
                    }}
                    style={{
                      left: decor.x,
                      top: decor.y,
                      width: pixelW,
                      height: pixelH,
                    }}
                    className={`absolute rounded-xl border-2 border-amber-400 bg-amber-50/95 text-amber-950 shadow-sm cursor-grab active:cursor-grabbing flex flex-col items-center justify-center p-2 z-15 transition-all overflow-hidden ${isSelected ? "ring-3 ring-amber-400 border-amber-700 z-30 shadow-md" : "hover:border-amber-600 hover:z-25"
                      }`}
                  >
                    {isSelected && (
                      <>
                        <span className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute -top-9 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white rounded-lg shadow-xl px-2.5 py-1 flex items-center gap-2 border border-slate-700 z-50 whitespace-nowrap text-[10px] font-bold"
                        >
                          <span className="text-amber-300 font-mono">{decor.width}×{decor.height} ft</span>
                          <span className="text-slate-600">|</span>
                          <button type="button" onClick={rotateSelected} className="hover:text-[#F87171] cursor-pointer">↻ Rotate</button>
                          <button type="button" onClick={duplicateSelected} className="hover:text-emerald-300 cursor-pointer">⎘ Clone</button>
                          <button type="button" onClick={deleteSelected} className="hover:text-rose-400 cursor-pointer">✕</button>
                        </div>
                      </>
                    )}

                    <div className="flex flex-col items-center justify-center text-center p-0.5 w-full h-full">
                      <span className="text-amber-600 mb-0.5">{getDecorSvgIcon(decor.type, "w-3.5 h-3.5")}</span>
                      <span className="text-[10px] font-bold text-center leading-snug line-clamp-2 text-amber-950 px-0.5 break-words">
                        {decor.label}
                      </span>
                      {showDimensions && (
                        <span className="text-[8px] font-mono text-amber-700 mt-0.5">
                          {decor.width}×{decor.height} ft
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* -------------------------------------------------------------
                  RENDER STALLS (Inside the Ground Perimeter)
                 ------------------------------------------------------------- */}
              {showLayerStalls && stalls.map((stall) => {
                const isSelected = selectedElement?.type === "stall" && selectedElement.id === stall.id;
                const pixelW = stall.width * SCALE;
                const pixelH = stall.height * SCALE;
                const isCompact = stall.width <= 6;

                return (
                  <div
                    key={stall.id}
                    onMouseDown={(e) => handleMouseDown("stall", stall.id, stall.x, stall.y, e)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElement({ type: "stall", id: stall.id });
                    }}
                    style={{
                      left: stall.x,
                      top: stall.y,
                      width: pixelW,
                      height: pixelH,
                      borderColor: stall.zoneColor,
                      backgroundColor: isSelected ? "rgba(254, 242, 242, 0.98)" : "rgba(255, 255, 255, 0.97)",
                    }}
                    className={`absolute rounded-xl border-2 shadow-sm cursor-grab active:cursor-grabbing flex flex-col justify-between p-2 transition-all z-10 overflow-hidden ${isSelected ? "ring-3 ring-[#E23744]/40 z-30 shadow-md" : "hover:shadow-md hover:z-25"
                      }`}
                    title={`${stall.code} · ${stall.zone} · ${stall.sizeLabel} · ${inr(stall.price)}`}
                  >
                    {/* Corner Grips & Quick Actions when selected */}
                    {isSelected && (
                      <>
                        <span className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <span className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-slate-900 rounded-xs shadow-md z-40 pointer-events-none" />
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute -top-9 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white rounded-lg shadow-xl px-2.5 py-1 flex items-center gap-2 border border-slate-700 z-50 whitespace-nowrap text-[10px] font-bold"
                        >
                          <span className="text-amber-300 font-mono">{stall.sizeLabel}</span>
                          <span className="text-slate-600">|</span>
                          <button type="button" onClick={rotateSelected} className="hover:text-[#F87171] cursor-pointer">↻ Rotate</button>
                          <button type="button" onClick={duplicateSelected} className="hover:text-emerald-300 cursor-pointer">⎘ Clone</button>
                          <button type="button" onClick={deleteSelected} className="hover:text-rose-400 cursor-pointer">✕</button>
                        </div>
                      </>
                    )}

                    {isCompact ? (
                      /* Compact 6x6 Canopy */
                      <>
                        <div className="w-full flex items-center justify-between leading-none">
                          <span
                            className="px-1 py-0.5 rounded text-[7px] font-black uppercase text-white"
                            style={{ backgroundColor: stall.zoneColor }}
                          >
                            {stall.code}
                          </span>
                          {stall.status !== "open" && (
                            <span className="text-[6.5px] uppercase font-bold text-amber-400">
                              {stall.status}
                            </span>
                          )}
                        </div>
                        <div className="text-center my-auto leading-none">
                          <span className="font-black text-xs text-slate-900 block">{stall.code}</span>
                          {showDimensions && (
                            <span className="text-[7.5px] font-mono text-slate-500 block mt-0.5">{stall.sizeLabel}</span>
                          )}
                        </div>
                        <div className="w-full text-left leading-none">
                          <span className="font-bold text-emerald-700 text-[8px] font-mono">
                            ₹{stall.price.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </>
                    ) : (
                      /* Standard 10x10 and Large Stalls */
                      <>
                        <div className="w-full flex items-center justify-between text-[9px] font-mono font-bold leading-none">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider text-white"
                              style={{ backgroundColor: stall.zoneColor }}
                            >
                              {stall.code}
                            </span>
                            {stall.status !== "open" && (
                              <span className="px-1 py-0.5 rounded bg-amber-100 text-[7.5px] uppercase font-bold text-amber-800 border border-amber-300">
                                {stall.status}
                              </span>
                            )}
                          </div>

                          {showUtilities && (
                            <div className="flex items-center gap-1">
                              {stall.food && (
                                <svg className="w-3 h-3 text-orange-500" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.527.82-1.127 2.18-1.547 3.558a20.08 20.08 0 00-.547 2.457A3.992 3.992 0 007 9c-.588 0-1.144.127-1.643.355C4.85 9.61 4 10.706 4 12c0 3.314 2.686 6 6 6s6-2.686 6-6c0-1.954-1.002-3.676-2.52-4.664a8.99 8.99 0 00-1.085-3.783z" clipRule="evenodd" />
                                </svg>
                              )}
                              {stall.power && (
                                <svg className="w-3 h-3 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                                </svg>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="text-center my-auto overflow-hidden">
                          <span className="font-black text-base sm:text-lg text-slate-900 tracking-tight block leading-tight">
                            {stall.code}
                          </span>
                          {showDimensions && (
                            <span className="text-[9px] font-mono text-slate-500 block mt-0.5">
                              {stall.sizeLabel}
                            </span>
                          )}
                        </div>

                        <div className="w-full flex items-center justify-between text-[9px] font-mono leading-none">
                          <span className="font-bold text-emerald-700">
                            ₹{stall.price.toLocaleString("en-IN")}
                          </span>
                          {stall.categoryRestriction ? (
                            <span className="text-[8px] text-slate-700 truncate max-w-[65px] bg-slate-100 border border-slate-200 px-1 py-0.5 rounded">
                              {stall.categoryRestriction}
                            </span>
                          ) : (
                            <span className="text-[8px] text-emerald-700 font-mono font-bold">Open</span>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* -------------------------------------------------------------
                FLOATING INTERACTIVE GROUND RADAR / MINI-MAP HUD
               ------------------------------------------------------------- */}
            <div className="sticky bottom-4 left-4 z-40 mt-auto pointer-events-auto self-end flex flex-col items-start gap-1.5 shrink-0 ml-2">
              {showMiniMap && (
                <div className="p-2.5 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-lg space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono font-bold text-slate-700 gap-3">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      GROUND RADAR
                    </span>
                    <span className="text-emerald-700 font-bold">{venueWidth}×{venueLength} ft</span>
                  </div>
                  {/* Interactive Mini-Map Surface */}
                  <div
                    style={{ width: 160, height: 110 }}
                    onClick={handleMiniMapClick}
                    className="relative bg-slate-50 rounded-xl border border-slate-300 overflow-hidden cursor-crosshair group shadow-inner"
                    title="Click anywhere to pan canvas directly"
                  >
                    {/* Miniature Ground Perimeter */}
                    <div
                      style={{
                        left: 8,
                        top: 8,
                        width: 144,
                        height: Math.min(94, Math.max(30, Math.round(144 * (venueLength / venueWidth)))),
                      }}
                      className="absolute border border-emerald-500/70 bg-emerald-950/25 rounded"
                    >
                      {/* Mini Stall dots */}
                      {stalls.map((s) => (
                        <div
                          key={s.id}
                          style={{
                            left: `${Math.max(0, Math.min(96, ((s.x - GROUND_OFFSET_X) / GROUND_WIDTH_PX) * 100))}%`,
                            top: `${Math.max(0, Math.min(96, ((s.y - GROUND_OFFSET_Y) / GROUND_HEIGHT_PX) * 100))}%`,
                          }}
                          className="absolute w-1.5 h-1.5 rounded-xs bg-red-400 shadow-xs pointer-events-none"
                        />
                      ))}
                      {/* Mini Stage rectangles */}
                      {stages.map((st) => (
                        <div
                          key={st.id}
                          style={{
                            left: `${Math.max(0, Math.min(90, ((st.x - GROUND_OFFSET_X) / GROUND_WIDTH_PX) * 100))}%`,
                            top: `${Math.max(0, Math.min(90, ((st.y - GROUND_OFFSET_Y) / GROUND_HEIGHT_PX) * 100))}%`,
                          }}
                          className="absolute w-3 h-2 rounded-xs bg-indigo-400 shadow-xs pointer-events-none"
                        />
                      ))}
                      {/* Mini Gate markers */}
                      {gates.map((g) => (
                        <div
                          key={g.id}
                          style={{
                            left: `${Math.max(0, Math.min(92, ((g.x - GROUND_OFFSET_X) / GROUND_WIDTH_PX) * 100))}%`,
                            top: `${Math.max(0, Math.min(92, ((g.y - GROUND_OFFSET_Y) / GROUND_HEIGHT_PX) * 100))}%`,
                          }}
                          className="absolute w-2 h-1 rounded-xs bg-emerald-300 pointer-events-none"
                        />
                      ))}
                    </div>

                    {/* Viewport Camera box */}
                    <div
                      style={{
                        left: Math.max(0, Math.min(125, ((-panX) / (CANVAS_WIDTH * zoom)) * 160)),
                        top: Math.max(0, Math.min(80, ((-panY) / (CANVAS_HEIGHT * zoom)) * 110)),
                        width: Math.min(160, Math.max(30, (800 / (CANVAS_WIDTH * zoom)) * 160)),
                        height: Math.min(110, Math.max(22, (600 / (CANVAS_HEIGHT * zoom)) * 110)),
                      }}
                      className="absolute border-2 border-cyan-400 bg-cyan-400/20 rounded pointer-events-none shadow-md"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[9px] font-mono text-slate-400 pt-0.5">
                    <span>Density: {groundCoveragePercent}%</span>
                    <span>Cap: ~{maxSafeVisitorCapacity.toLocaleString()}</span>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowMiniMap(!showMiniMap)}
                className="px-2.5 py-1 rounded-xl bg-white/95 hover:bg-white text-slate-700 hover:text-slate-900 border border-slate-300 text-[10px] font-mono font-bold flex items-center gap-1.5 shadow-sm cursor-pointer transition"
              >
                <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                <span>{showMiniMap ? "Hide Radar" : "Ground Radar"}</span>
              </button>
            </div>
          </div>
        )}

        {/* VIEW: ARCHITECTURAL CROSS-SECTION A-A */}
        {viewMode === "section" && (
          <CadSectionView
            stalls={stalls}
            stages={stages}
            roads={roads}
            gates={gates}
            decorations={decorations}
            bridges={bridges}
            venueWidthFt={venueWidth}
            venueLengthFt={venueLength}
            groundName={groundName}
            surfaceType={surfaceType}
            sectionMode={sectionMode}
            cutPositionPercent={sectionCutPercent}
            onSectionModeChange={setSectionMode}
            onCutPositionChange={setSectionCutPercent}
          />
        )}

        {/* VIEW: ARCHITECTURAL ELEVATIONS */}
        {viewMode === "elevation" && (
          <CadElevationView
            stalls={stalls}
            stages={stages}
            roads={roads}
            gates={gates}
            decorations={decorations}
            bridges={bridges}
            venueWidthFt={venueWidth}
            venueLengthFt={venueLength}
            groundName={groundName}
          />
        )}

        {/* VIEW: STRUCTURAL & BRIDGES ENGINEERING */}
        {viewMode === "structural" && (
          <CadStructuralView
            stalls={stalls}
            stages={stages}
            roads={roads}
            gates={gates}
            decorations={decorations}
            bridges={bridges}
            venueWidthFt={venueWidth}
            venueLengthFt={venueLength}
            groundName={groundName}
          />
        )}

        {/* VIEW: BILL OF QUANTITIES (BOQ) TAKEOFF */}
        {viewMode === "boq" && (
          <CadBoqView
            stalls={stalls}
            stages={stages}
            roads={roads}
            gates={gates}
            decorations={decorations}
            bridges={bridges}
            venueWidthFt={venueWidth}
            venueLengthFt={venueLength}
            groundName={groundName}
          />
        )}

        {/* VIEW 2: TABLE VIEW */}
        {viewMode === "table" && (
          <div className="flex-1 p-6 bg-slate-50 text-slate-900 min-h-[660px] overflow-x-auto">
            <div className="max-w-6xl mx-auto space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Stall &amp; Field Infrastructure Inventory</h3>
                  <p className="text-xs text-slate-500">
                    Live editable table. Changes update the 2D CAD map in real-time.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-slate-700 bg-white px-3 py-1 rounded-lg border border-slate-200 shadow-2xs">
                  Total: {stalls.length} Stalls · Potential: {inr(totalRevenue)}
                </span>
              </div>

              <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-xs">
                <table className="w-full text-left text-xs text-slate-700 border-collapse">
                  <thead className="bg-slate-100 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">Code</th>
                      <th className="py-2.5 px-4">Zone</th>
                      <th className="py-2.5 px-4">Dimensions</th>
                      <th className="py-2.5 px-4">Area</th>
                      <th className="py-2.5 px-4">Stall Fee</th>
                      <th className="py-2.5 px-4">Category</th>
                      <th className="py-2.5 px-4">Power</th>
                      <th className="py-2.5 px-4">Status</th>
                      {!readOnly && <th className="py-2.5 px-4 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium">
                    {stalls.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50 transition">
                        <td className="py-2 px-4 font-mono font-bold text-slate-900">{s.code}</td>
                        <td className="py-2 px-4">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold text-white" style={{ backgroundColor: s.zoneColor }}>
                            {s.zone}
                          </span>
                        </td>
                        <td className="py-2 px-4 font-mono">{s.width}×{s.height} ft</td>
                        <td className="py-2 px-4 font-mono text-slate-500">{s.width * s.height} sq ft</td>
                        <td className="py-2 px-4 font-bold text-emerald-700">{inr(s.price)}</td>
                        <td className="py-2 px-4">{s.categoryRestriction || "All Categories"}</td>
                        <td className="py-2 px-4">{s.power ? "5A Dedicated" : "Standard"}</td>
                        <td className="py-2 px-4">
                          <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold uppercase text-[9px] border border-emerald-200">
                            {s.status}
                          </span>
                        </td>
                        {!readOnly && (
                          <td className="py-2 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setStalls((prev) => prev.filter((item) => item.id !== s.id))}
                              className="px-2 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold cursor-pointer"
                            >
                              Delete
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: LIST VIEW */}
        {viewMode === "list" && (
          <div className="flex-1 p-6 bg-slate-50 text-slate-900 min-h-[660px]">
            <div className="max-w-6xl mx-auto space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Ground Plot</span>
                  <p className="text-xl font-bold text-slate-900 mt-1">{totalAreaSqFt.toLocaleString()} sq ft</p>
                  <p className="text-xs text-slate-500 mt-0.5">{venueWidth} ft × {venueLength} ft</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Configured Stalls</span>
                  <p className="text-xl font-bold text-emerald-600 mt-1">{totalStalls} Units</p>
                  <p className="text-xs text-slate-500 mt-0.5">{zonesList.length} distinct zones</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Projected Gross</span>
                  <p className="text-xl font-bold text-[#E23744] mt-1">{inr(totalRevenue)}</p>
                  <p className="text-xs text-slate-500 mt-0.5">100% capacity</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Egress &amp; Infrastructure</span>
                  <p className="text-xl font-bold text-[#E23744] mt-1">{gates.length} Gates · {roads.length} Aisles</p>
                  <p className="text-xs text-slate-500 mt-0.5">Architectural compliance</p>
                </div>
              </div>

              {/* Zone Breakdown */}
              <div className="rounded-xl border border-slate-200 p-5 bg-white shadow-2xs space-y-4">
                <h4 className="font-bold text-sm text-slate-900">Zone Breakdown &amp; Financials</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {zonesList.map((z) => (
                    <div key={z.name} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: z.color }} />
                        <span className="font-bold text-xs text-slate-900 truncate">{z.name}</span>
                      </div>
                      <div className="flex justify-between text-xs text-slate-600 pt-1">
                        <span>Stalls: {z.count}</span>
                        <strong className="text-emerald-700 font-mono">{inr(z.totalRevenue)}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            PROPERTIES INSPECTOR SIDEBAR (Right Dock - Neatly Modifies Any Element)
           ========================================================================= */}
        {inspectorOpen && (
          <aside className="w-full xl:w-88 bg-white border-t xl:border-t-0 xl:border-l border-slate-200 p-5 shrink-0 flex flex-col justify-between overflow-y-auto max-h-[660px] shadow-sm">
            {/* 1. STALL INSPECTOR */}
            {currentStall && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-white text-sm shadow-xs shrink-0"
                      style={{ backgroundColor: currentStall.zoneColor }}
                    >
                      {currentStall.code}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">Stall {currentStall.code}</h4>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {currentStall.sizeLabel} ({currentStall.width * currentStall.height} sqft)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedElement(null)}
                    className="text-slate-400 hover:text-slate-600 text-xs font-bold p-1 rounded hover:bg-slate-100"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-3.5 text-xs">
                  {/* Code & Status */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">Stall Code</label>
                      <input
                        type="text"
                        value={currentStall.code}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          setStalls((prev) => prev.map((s) => (s.id === currentStall.id ? { ...s, code: val } : s)));
                        }}
                        className={`${field} font-bold`}
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">Status</label>
                      <select
                        value={currentStall.status}
                        onChange={(e) => {
                          const val = e.target.value as "open" | "booked" | "blocked" | "reserved";
                          setStalls((prev) => prev.map((s) => (s.id === currentStall.id ? { ...s, status: val } : s)));
                        }}
                        className={`${field} font-bold text-xs capitalize`}
                      >
                        <option value="open">Open (Available)</option>
                        <option value="reserved">Reserved (On Hold)</option>
                        <option value="booked">Booked (Confirmed)</option>
                        <option value="blocked">Blocked (Pillar/Storage)</option>
                      </select>
                    </div>
                  </div>

                  {/* Size Presets & Custom Dimensions */}
                  <div>
                    <label className="text-slate-600 font-semibold block mb-1">Size Presets</label>
                    <div className="grid grid-cols-4 gap-1.5 mb-2">
                      {[
                        { w: 10, h: 10, l: "10×10" },
                        { w: 6, h: 6, l: "6×6" },
                        { w: 15, h: 10, l: "15×10" },
                        { w: 20, h: 15, l: "20×15" },
                      ].map((p) => (
                        <button
                          key={p.l}
                          type="button"
                          onClick={() => {
                            setStalls((prev) =>
                              prev.map((s) =>
                                s.id === currentStall.id
                                  ? { ...s, width: p.w, height: p.h, sizeLabel: `${p.w}×${p.h} ft` }
                                  : s
                              )
                            );
                          }}
                          className={`py-1 rounded border text-[11px] font-bold transition cursor-pointer ${currentStall.width === p.w && currentStall.height === p.h
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                            }`}
                        >
                          {p.l}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] text-slate-500 font-medium">Width (ft)</label>
                        <input
                          type="number"
                          min={4}
                          max={50}
                          value={currentStall.width}
                          onChange={(e) => {
                            const w = Number(e.target.value) || 10;
                            setStalls((prev) =>
                              prev.map((s) =>
                                s.id === currentStall.id
                                  ? { ...s, width: w, sizeLabel: `${w}×${s.height} ft` }
                                  : s
                              )
                            );
                          }}
                          className={`${field} text-xs mt-0.5`}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-500 font-medium">Height / Depth (ft)</label>
                        <input
                          type="number"
                          min={4}
                          max={50}
                          value={currentStall.height}
                          onChange={(e) => {
                            const h = Number(e.target.value) || 10;
                            setStalls((prev) =>
                              prev.map((s) =>
                                s.id === currentStall.id
                                  ? { ...s, height: h, sizeLabel: `${s.width}×${h} ft` }
                                  : s
                              )
                            );
                          }}
                          className={`${field} text-xs mt-0.5`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Fee & Category */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">Stall Fee (₹)</label>
                      <input
                        type="number"
                        step={100}
                        value={currentStall.price}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          setStalls((prev) => prev.map((s) => (s.id === currentStall.id ? { ...s, price: val } : s)));
                        }}
                        className={`${field} font-bold text-slate-900`}
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">Category Lock</label>
                      <select
                        value={currentStall.categoryRestriction || "All"}
                        onChange={(e) => {
                          const val = e.target.value === "All" ? undefined : e.target.value;
                          setStalls((prev) => prev.map((s) => (s.id === currentStall.id ? { ...s, categoryRestriction: val } : s)));
                        }}
                        className={`${field} text-xs`}
                      >
                        <option value="All">All Categories (Open)</option>
                        {CATEGORIES.slice(0, 10).map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Zone Color Palette */}
                  <div>
                    <label className="text-slate-600 font-semibold block mb-1">Zone Preset Color</label>
                    <div className="flex flex-wrap gap-1.5">
                      {ZONE_PALETTE.map((zp) => (
                        <button
                          key={zp.name}
                          type="button"
                          onClick={() => {
                            setStalls((prev) =>
                              prev.map((s) =>
                                s.id === currentStall.id
                                  ? { ...s, zoneColor: zp.color, zone: `Zone - ${zp.name}` }
                                  : s
                              )
                            );
                          }}
                          className={`w-6 h-6 rounded-md border transition cursor-pointer ${currentStall.zoneColor === zp.color ? "ring-2 ring-slate-900 scale-110" : "border-slate-300"
                            }`}
                          style={{ backgroundColor: zp.color }}
                          title={zp.name}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Utilities Toggles */}
                  <div className="space-y-1.5 pt-1 border-t border-slate-100">
                    <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={currentStall.power}
                        onChange={(e) => {
                          const val = e.target.checked;
                          setStalls((prev) => prev.map((s) => (s.id === currentStall.id ? { ...s, power: val } : s)));
                        }}
                        className="rounded text-[#E23744]"
                      />
                      <span>Dedicated Power Socket (5A/15A)</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={currentStall.food}
                        onChange={(e) => {
                          const val = e.target.checked;
                          setStalls((prev) => prev.map((s) => (s.id === currentStall.id ? { ...s, food: val } : s)));
                        }}
                        className="rounded text-[#E23744]"
                      />
                      <span>Food &amp; Live Cooking Permitted</span>
                    </label>
                  </div>
                </div>

                {/* Quick actions for selected stall */}
                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={rotateSelected}
                      className="px-2 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>↻ 90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={duplicateSelected}
                      className="px-2 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>⎘ Clone</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateRowSelected(4)}
                      className="px-2 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>+ Row ×4</span>
                    </button>
                    <button
                      type="button"
                      onClick={snapSelectedToGrid}
                      className="px-2 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>Snap 10ft</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    <button type="button" onClick={() => nudgeSelected(0, -1)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▲</button>
                    <button type="button" onClick={() => nudgeSelected(0, 1)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▼</button>
                    <button type="button" onClick={() => nudgeSelected(-1, 0)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">◀</button>
                    <button type="button" onClick={() => nudgeSelected(1, 0)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▶</button>
                  </div>

                  <button
                    type="button"
                    onClick={deleteSelected}
                    className="w-full py-2 rounded-xl bg-red-50 hover:bg-red-100 text-[#E23744] font-bold text-xs transition cursor-pointer"
                  >
                    Delete Stall
                  </button>
                </div>
              </div>
            )}

            {/* 2. STAGE INSPECTOR */}
            {currentStage && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#E23744] flex items-center justify-center font-black text-white text-xs shadow-xs shrink-0">
                      STG
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{currentStage.name}</h4>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {currentStage.width}×{currentStage.height} ft ({currentStage.width * currentStage.height} sqft)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedElement(null)}
                    className="text-slate-400 hover:text-slate-600 text-xs font-bold p-1 rounded hover:bg-slate-100"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div>
                    <label className="text-slate-600 font-semibold block mb-1">Stage Platform Name</label>
                    <input
                      type="text"
                      value={currentStage.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setStages((prev) => prev.map((st) => (st.id === currentStage.id ? { ...st, name: val, label: val.toUpperCase() } : st)));
                      }}
                      className={`${field} font-bold`}
                    />
                  </div>

                  <div>
                    <label className="text-slate-600 font-semibold block mb-1">Stage Type</label>
                    <select
                      value={currentStage.type}
                      onChange={(e) => {
                        const val = e.target.value as "main" | "anchor" | "dj" | "vip";
                        setStages((prev) => prev.map((st) => (st.id === currentStage.id ? { ...st, type: val } : st)));
                      }}
                      className={`${field} text-xs font-bold`}
                    >
                      <option value="main">Main Concert Stage</option>
                      <option value="anchor">Anchor / Emcee Stage</option>
                      <option value="dj">DJ Audio Console</option>
                      <option value="vip">VIP Guest Podium</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">Deck Height (ft)</label>
                      <input
                        type="number"
                        min={1}
                        max={8}
                        step={0.5}
                        value={currentStage.deckHeightFt ?? (currentStage.type === "main" ? 4.5 : 3)}
                        onChange={(e) => {
                          const h = Number(e.target.value) || 3;
                          setStages((prev) => prev.map((st) => (st.id === currentStage.id ? { ...st, deckHeightFt: h } : st)));
                        }}
                        className={`${field} text-xs`}
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">Truss Rig (ft)</label>
                      <input
                        type="number"
                        min={10}
                        max={40}
                        value={currentStage.trussHeightFt ?? (currentStage.type === "main" ? 24 : 16)}
                        onChange={(e) => {
                          const th = Number(e.target.value) || 18;
                          setStages((prev) => prev.map((st) => (st.id === currentStage.id ? { ...st, trussHeightFt: th } : st)));
                        }}
                        className={`${field} text-xs`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-slate-600 font-semibold block mb-1">Color Style</label>
                    <div className="flex gap-2">
                      {["#4F46E5", "#7C3AED", "#475569", "#D97706", "#E23744"].map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => {
                            setStages((prev) => prev.map((st) => (st.id === currentStage.id ? { ...st, color: col } : st)));
                          }}
                          className={`w-6 h-6 rounded-md border transition cursor-pointer ${currentStage.color === col ? "ring-2 ring-slate-900 scale-110" : "border-slate-300"
                            }`}
                          style={{ backgroundColor: col }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">Width (ft)</label>
                      <input
                        type="number"
                        min={6}
                        max={60}
                        value={currentStage.width}
                        onChange={(e) => {
                          const w = Number(e.target.value) || 10;
                          setStages((prev) => prev.map((st) => (st.id === currentStage.id ? { ...st, width: w } : st)));
                        }}
                        className={`${field} text-xs`}
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">Depth (ft)</label>
                      <input
                        type="number"
                        min={6}
                        max={60}
                        value={currentStage.height}
                        onChange={(e) => {
                          const h = Number(e.target.value) || 10;
                          setStages((prev) => prev.map((st) => (st.id === currentStage.id ? { ...st, height: h } : st)));
                        }}
                        className={`${field} text-xs`}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={rotateSelected}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>↻ Rotate 90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={duplicateSelected}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>⎘ Clone</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    <button type="button" onClick={() => nudgeSelected(0, -1)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▲</button>
                    <button type="button" onClick={() => nudgeSelected(0, 1)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▼</button>
                    <button type="button" onClick={() => nudgeSelected(-1, 0)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">◀</button>
                    <button type="button" onClick={() => nudgeSelected(1, 0)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▶</button>
                  </div>

                  <button
                    type="button"
                    onClick={deleteSelected}
                    className="w-full py-2 rounded-xl bg-red-50 hover:bg-red-100 text-[#E23744] font-bold text-xs transition cursor-pointer"
                  >
                    Delete Stage Platform
                  </button>
                </div>
              </div>
            )}

            {/* 3. ROAD / PROMENADE INSPECTOR */}
            {currentRoad && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center font-black text-white text-xs shadow-xs shrink-0">
                      RD
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{currentRoad.name}</h4>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {currentRoad.width}×{currentRoad.height} ft ({currentRoad.orientation || "horizontal"})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedElement(null)}
                    className="text-slate-400 hover:text-slate-600 text-xs font-bold p-1 rounded hover:bg-slate-100"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div>
                    <label className="text-slate-600 font-semibold block mb-1">Aisle Label &amp; Name</label>
                    <input
                      type="text"
                      value={currentRoad.label}
                      onChange={(e) => {
                        const val = e.target.value;
                        setRoads((prev) => prev.map((r) => (r.id === currentRoad.id ? { ...r, label: val.toUpperCase(), name: val } : r)));
                      }}
                      className={`${field} font-bold`}
                    />
                  </div>

                  <div>
                    <label className="text-slate-600 font-semibold block mb-1">Aisle Orientation</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRoads((prev) => prev.map((r) => (r.id === currentRoad.id ? { ...r, orientation: "horizontal" } : r)));
                        }}
                        className={`py-1.5 rounded-lg border font-bold text-xs transition cursor-pointer ${currentRoad.orientation !== "vertical"
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                          }`}
                      >
                        Horizontal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRoads((prev) => prev.map((r) => (r.id === currentRoad.id ? { ...r, orientation: "vertical" } : r)));
                        }}
                        className={`py-1.5 rounded-lg border font-bold text-xs transition cursor-pointer ${currentRoad.orientation === "vertical"
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                          }`}
                      >
                        Vertical
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">Width (ft)</label>
                      <input
                        type="number"
                        min={4}
                        max={80}
                        value={currentRoad.width}
                        onChange={(e) => {
                          const w = Number(e.target.value) || 6;
                          setRoads((prev) => prev.map((r) => (r.id === currentRoad.id ? { ...r, width: w } : r)));
                        }}
                        className={`${field} text-xs`}
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">Length / Span (ft)</label>
                      <input
                        type="number"
                        min={10}
                        max={150}
                        value={currentRoad.height}
                        onChange={(e) => {
                          const h = Number(e.target.value) || 30;
                          setRoads((prev) => prev.map((r) => (r.id === currentRoad.id ? { ...r, height: h } : r)));
                        }}
                        className={`${field} text-xs`}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={rotateSelected}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>↻ Rotate 90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={duplicateSelected}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>⎘ Clone</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    <button type="button" onClick={() => nudgeSelected(0, -1)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▲</button>
                    <button type="button" onClick={() => nudgeSelected(0, 1)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▼</button>
                    <button type="button" onClick={() => nudgeSelected(-1, 0)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">◀</button>
                    <button type="button" onClick={() => nudgeSelected(1, 0)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▶</button>
                  </div>

                  <button
                    type="button"
                    onClick={deleteSelected}
                    className="w-full py-2 rounded-xl bg-red-50 hover:bg-red-100 text-[#E23744] font-bold text-xs transition cursor-pointer"
                  >
                    Delete Walkway
                  </button>
                </div>
              </div>
            )}

            {/* 4. GATE INSPECTOR */}
            {currentGate && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-700 flex items-center justify-center font-black text-white text-xs shadow-xs shrink-0">
                      GTE
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{currentGate.name}</h4>
                      <p className="text-[11px] text-slate-500 font-mono">
                        Clear Opening: {currentGate.width} ft ({currentGate.type})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedElement(null)}
                    className="text-slate-400 hover:text-slate-600 text-xs font-bold p-1 rounded hover:bg-slate-100"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div>
                    <label className="text-slate-600 font-semibold block mb-1">Gate Title &amp; Signage</label>
                    <input
                      type="text"
                      value={currentGate.label}
                      onChange={(e) => {
                        const val = e.target.value;
                        setGates((prev) => prev.map((g) => (g.id === currentGate.id ? { ...g, label: val.toUpperCase(), name: val } : g)));
                      }}
                      className={`${field} font-bold`}
                    />
                  </div>

                  <div>
                    <label className="text-slate-600 font-semibold block mb-1">Ingress Type</label>
                    <select
                      value={currentGate.type}
                      onChange={(e) => {
                        const val = e.target.value as "entry" | "vip" | "service" | "emergency";
                        setGates((prev) => prev.map((g) => (g.id === currentGate.id ? { ...g, type: val } : g)));
                      }}
                      className={`${field} text-xs font-bold`}
                    >
                      <option value="entry">Main Arch &amp; Ticketing (Public)</option>
                      <option value="vip">VIP Fast-Track (Express)</option>
                      <option value="service">Service Ramp (Commercial Loading)</option>
                      <option value="emergency">Emergency Fire Exit</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-slate-600 font-semibold block mb-1">Opening Width (ft)</label>
                    <input
                      type="number"
                      min={10}
                      max={60}
                      value={currentGate.width}
                      onChange={(e) => {
                        const w = Number(e.target.value) || 20;
                        setGates((prev) => prev.map((g) => (g.id === currentGate.id ? { ...g, width: w } : g)));
                      }}
                      className={`${field} text-xs font-bold`}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={duplicateSelected}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>⎘ Clone Gate</span>
                    </button>
                    <button
                      type="button"
                      onClick={snapSelectedToGrid}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>Snap 10ft</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    <button type="button" onClick={() => nudgeSelected(0, -1)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▲</button>
                    <button type="button" onClick={() => nudgeSelected(0, 1)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▼</button>
                    <button type="button" onClick={() => nudgeSelected(-1, 0)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">◀</button>
                    <button type="button" onClick={() => nudgeSelected(1, 0)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▶</button>
                  </div>

                  <button
                    type="button"
                    onClick={deleteSelected}
                    className="w-full py-2 rounded-xl bg-red-50 hover:bg-red-100 text-[#E23744] font-bold text-xs transition cursor-pointer"
                  >
                    Delete Gate
                  </button>
                </div>
              </div>
            )}

            {/* 5. DECOR / FACILITY INSPECTOR */}
            {currentDecor && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-amber-600 flex items-center justify-center font-black text-white text-xs shadow-xs shrink-0">
                      {getDecorSvgIcon(currentDecor.type, "w-4 h-4")}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{currentDecor.name}</h4>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {currentDecor.width}×{currentDecor.height} ft ({currentDecor.type})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedElement(null)}
                    className="text-slate-400 hover:text-slate-600 text-xs font-bold p-1 rounded hover:bg-slate-100"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-3.5 text-xs">
                  <div>
                    <label className="text-slate-600 font-semibold block mb-1">Amenity Label</label>
                    <input
                      type="text"
                      value={currentDecor.label}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDecorations((prev) => prev.map((d) => (d.id === currentDecor.id ? { ...d, label: val, name: val } : d)));
                      }}
                      className={`${field} font-bold`}
                    />
                  </div>

                  <div>
                    <label className="text-slate-600 font-semibold block mb-1">Structure / Zone Type</label>
                    <select
                      value={currentDecor.type}
                      onChange={(e) => {
                        const val = e.target.value as CadDecorType;
                        setDecorations((prev) => prev.map((d) => (d.id === currentDecor.id ? { ...d, type: val } : d)));
                      }}
                      className={`${field} text-xs font-bold`}
                    >
                      <option value="pagoda_tent">Pagoda Canopy Tent</option>
                      <option value="german_hangar">German Hangar Pavilion</option>
                      <option value="seating_theatre">Theatre Seating Rows</option>
                      <option value="banquet_pods">Banquet Round Pods</option>
                      <option value="standing_pit">GA Standing Crowd Pit</option>
                      <option value="queue_barricade">Queue Barricade Lane</option>
                      <option value="dg_power">DG / Genset Power Bay</option>
                      <option value="restroom">Sanitation &amp; Restrooms</option>
                      <option value="water">RO Drinking Water Station</option>
                      <option value="dining">Visitor Seating Lounge</option>
                      <option value="photo_booth">Brand Selfie Pavilion</option>
                      <option value="help_desk">Information &amp; First Aid</option>
                      <option value="lights_tree">Decorative Lighting Tree</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">Width (ft)</label>
                      <input
                        type="number"
                        min={4}
                        max={120}
                        value={currentDecor.width}
                        onChange={(e) => {
                          const w = Number(e.target.value) || 10;
                          setDecorations((prev) => prev.map((d) => (d.id === currentDecor.id ? { ...d, width: w } : d)));
                        }}
                        className={`${field} text-xs`}
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">Depth (ft)</label>
                      <input
                        type="number"
                        min={4}
                        max={100}
                        value={currentDecor.height}
                        onChange={(e) => {
                          const h = Number(e.target.value) || 10;
                          setDecorations((prev) => prev.map((d) => (d.id === currentDecor.id ? { ...d, height: h } : d)));
                        }}
                        className={`${field} text-xs`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">Height (ft)</label>
                      <input
                        type="number"
                        min={3}
                        max={40}
                        value={currentDecor.structureHeightFt ?? 12}
                        onChange={(e) => {
                          const sh = Number(e.target.value) || 12;
                          setDecorations((prev) => prev.map((d) => (d.id === currentDecor.id ? { ...d, structureHeightFt: sh } : d)));
                        }}
                        className={`${field} text-xs`}
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 font-semibold block mb-1">
                        {currentDecor.type === "dg_power" ? "Power Supply (kW)" : "Capacity (Guests)"}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={2000}
                        value={currentDecor.type === "dg_power" ? (currentDecor.powerKw ?? 60) : (currentDecor.capacityEstimate ?? 0)}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          setDecorations((prev) =>
                            prev.map((d) =>
                              d.id === currentDecor.id
                                ? currentDecor.type === "dg_power"
                                  ? { ...d, powerKw: val }
                                  : { ...d, capacityEstimate: val }
                                : d
                            )
                          );
                        }}
                        className={`${field} text-xs`}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={rotateSelected}
                      className="px-2 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>↻ 90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={duplicateSelected}
                      className="px-2 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>⎘ Clone</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateRowSelected(4)}
                      className="px-2 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 font-bold text-xs text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>+ Row ×4</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    <button type="button" onClick={() => nudgeSelected(0, -1)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▲</button>
                    <button type="button" onClick={() => nudgeSelected(0, 1)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▼</button>
                    <button type="button" onClick={() => nudgeSelected(-1, 0)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">◀</button>
                    <button type="button" onClick={() => nudgeSelected(1, 0)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▶</button>
                  </div>

                  <button
                    type="button"
                    onClick={deleteSelected}
                    className="w-full py-2 rounded-xl bg-red-50 hover:bg-red-100 text-[#E23744] font-bold text-xs transition cursor-pointer"
                  >
                    Delete Facility
                  </button>
                </div>
              </div>
            )}

            {/* 5. BRIDGE & ELEVATED SKYWALK INSPECTOR */}
            {currentBridge && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#E23744] flex items-center justify-center font-black text-white text-base shadow-xs shrink-0">
                      <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 18h16M4 14h16M6 18v-4m12 4v-4M4 10l8-5 8 5" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{currentBridge.name}</h4>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {currentBridge.spanLength}×{currentBridge.deckWidth} ft · {currentBridge.type.toUpperCase()}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedElement(null)}
                    className="text-slate-400 hover:text-slate-600 text-xs font-bold p-1 rounded hover:bg-slate-100"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-slate-500 font-bold text-[10px] uppercase mb-1">Bridge Name</label>
                    <input
                      type="text"
                      value={currentBridge.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBridges((prev) =>
                          prev.map((b) => (b.id === currentBridge.id ? { ...b, name: val, label: val } : b))
                        );
                      }}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-bold text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 font-bold text-[10px] uppercase mb-1">Structural Framing Type</label>
                    <select
                      value={currentBridge.type}
                      onChange={(e) => {
                        const val = e.target.value as CadBridgeItem["type"];
                        setBridges((prev) =>
                          prev.map((b) => (b.id === currentBridge.id ? { ...b, type: val } : b))
                        );
                      }}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-bold text-slate-800"
                    >
                      <option value="truss">Warren Steel Truss</option>
                      <option value="girder">Precast Concrete I-Girder</option>
                      <option value="skywalk">Glazed Skywalk Overpass</option>
                      <option value="cable_stayed">Cable-Stayed Pedestrian</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-500 font-bold text-[10px] uppercase mb-1">Span Length (ft)</label>
                      <input
                        type="number"
                        min={20}
                        max={120}
                        value={currentBridge.spanLength}
                        onChange={(e) => {
                          const val = Math.max(15, parseInt(e.target.value, 10) || 20);
                          setBridges((prev) =>
                            prev.map((b) => (b.id === currentBridge.id ? { ...b, spanLength: val } : b))
                          );
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-bold text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 font-bold text-[10px] uppercase mb-1">Deck Width (ft)</label>
                      <input
                        type="number"
                        min={6}
                        max={30}
                        value={currentBridge.deckWidth}
                        onChange={(e) => {
                          const val = Math.max(6, parseInt(e.target.value, 10) || 10);
                          setBridges((prev) =>
                            prev.map((b) => (b.id === currentBridge.id ? { ...b, deckWidth: val } : b))
                          );
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-bold text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-500 font-bold text-[10px] uppercase mb-1">Clearance Headroom</label>
                      <input
                        type="number"
                        min={10}
                        max={30}
                        value={currentBridge.clearanceHeight}
                        onChange={(e) => {
                          const val = Math.max(10, parseInt(e.target.value, 10) || 16);
                          setBridges((prev) =>
                            prev.map((b) => (b.id === currentBridge.id ? { ...b, clearanceHeight: val } : b))
                          );
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-bold text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 font-bold text-[10px] uppercase mb-1">Piers Count</label>
                      <select
                        value={currentBridge.piersCount}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10) || 2;
                          setBridges((prev) =>
                            prev.map((b) => (b.id === currentBridge.id ? { ...b, piersCount: val } : b))
                          );
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-bold text-slate-800"
                      >
                        <option value={1}>1 Central Pier</option>
                        <option value={2}>2 Column Bents</option>
                        <option value={3}>3 Pier Bents</option>
                        <option value={4}>4 Pier Bents</option>
                      </select>
                    </div>
                  </div>

                  {/* View in Section Cut shortcut */}
                  <button
                    type="button"
                    onClick={() => setViewMode("section")}
                    className="w-full py-2 rounded-xl bg-[#FFF0F1] hover:bg-[#FFE4E6] text-[#C81E2B] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z" />
                    </svg>
                    <span>View in Cross-Section A-A</span>
                  </button>

                  <div className="border-t border-slate-100 pt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={rotateSelected}
                      className="flex-1 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                    >
                      Rotate 90°
                    </button>
                    <button
                      type="button"
                      onClick={duplicateSelected}
                      className="flex-1 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                    >
                      Duplicate
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    <button type="button" onClick={() => nudgeSelected(0, -1)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▲</button>
                    <button type="button" onClick={() => nudgeSelected(0, 1)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▼</button>
                    <button type="button" onClick={() => nudgeSelected(-1, 0)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">◀</button>
                    <button type="button" onClick={() => nudgeSelected(1, 0)} className="py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs">▶</button>
                  </div>

                  <button
                    type="button"
                    onClick={deleteSelected}
                    className="w-full py-2 rounded-xl bg-red-50 hover:bg-red-100 text-[#E23744] font-bold text-xs transition cursor-pointer"
                  >
                    Delete Bridge
                  </button>
                </div>
              </div>
            )}

            {/* 7. GROUND PLOT & PERIMETER INSPECTOR */}
            {isGroundSelected && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 12h16M12 4v16" strokeDasharray="2 2" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 leading-tight">Ground Plot &amp; Perimeter</h4>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {venueWidth} × {venueLength} ft ({totalAreaSqFt.toLocaleString()} sq ft)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedElement(null)}
                    className="text-slate-400 hover:text-slate-600 font-bold p-1 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* Ground Title */}
                <div>
                  <label className="block text-slate-500 font-bold text-[10px] uppercase mb-1">
                    Ground / Venue Name
                  </label>
                  <input
                    type="text"
                    value={groundName}
                    onChange={(e) => setGroundName(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 font-bold text-slate-800 text-xs focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Ground Area & Density HUD */}
                <div className="p-3 rounded-xl bg-slate-50 text-slate-900 space-y-2 border border-slate-200">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-semibold">Ground Density</span>
                    <span className={`font-mono font-bold ${groundCoveragePercent > 70 ? "text-red-600" : groundCoveragePercent > 40 ? "text-amber-600" : "text-emerald-700"
                      }`}>
                      {groundCoveragePercent}% built ({totalBuiltUpAreaSqFt.toLocaleString()} sq ft)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, groundCoveragePercent)}%` }}
                      className={`h-full rounded-full transition-all ${groundCoveragePercent > 70 ? "bg-red-500" : groundCoveragePercent > 40 ? "bg-amber-400" : "bg-emerald-500"
                        }`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[10px] font-mono border-t border-slate-200 text-slate-600">
                    <div>
                      <span className="text-slate-500 block">Open Concourse:</span>
                      <strong className="text-slate-900">{openCirculationSqFt.toLocaleString()} sq ft ({openCirculationPercent}%)</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Safe Visitor Cap:</span>
                      <strong className="text-emerald-700">~{maxSafeVisitorCapacity.toLocaleString()} people</strong>
                    </div>
                  </div>
                </div>

                {/* Dimensions Controls */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-slate-500 font-bold text-[10px] uppercase">
                      Ground Dimensions (Width × Length)
                    </label>
                    <span className="text-[10px] font-mono text-emerald-600 font-bold">1 ft = {SCALE} px</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5">Width: {venueWidth} ft</span>
                      <input
                        type="range"
                        min={60}
                        max={500}
                        step={snapIncrement || 10}
                        value={venueWidth}
                        onChange={(e) => setVenueWidth(parseInt(e.target.value, 10))}
                        className="w-full accent-emerald-600 cursor-pointer"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block mb-0.5">Length: {venueLength} ft</span>
                      <input
                        type="range"
                        min={40}
                        max={400}
                        step={snapIncrement || 10}
                        value={venueLength}
                        onChange={(e) => setVenueLength(parseInt(e.target.value, 10))}
                        className="w-full accent-emerald-600 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* 1-Click Preset Venue Dimension Chips */}
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {[
                      { label: "150 × 100 ft", w: 150, l: 100 },
                      { label: "200 × 150 ft", w: 200, l: 150 },
                      { label: "250 × 180 ft", w: 250, l: 180 },
                      { label: "300 × 200 ft", w: 300, l: 200 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setVenueWidth(p.w);
                          setVenueLength(p.l);
                          showToast(`Applied ${p.label}`);
                        }}
                        className={`py-1 px-2 rounded-lg text-[10px] font-bold border transition cursor-pointer text-center ${venueWidth === p.w && venueLength === p.l
                          ? "bg-emerald-50 border-emerald-500 text-emerald-800 font-mono"
                          : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700"
                          }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Surface Material Selection */}
                <div>
                  <label className="block text-slate-500 font-bold text-[10px] uppercase mb-1.5">
                    Ground Surface Material
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: "plaza", label: "White Draft", color: "bg-slate-200 border-slate-400" },
                      { id: "lawn", label: "Mint Lawn", color: "bg-emerald-200 border-emerald-400" },
                      { id: "techpark", label: "Soft Indigo", color: "bg-indigo-200 border-[#E23744]/40" },
                      { id: "asphalt", label: "Light Stone", color: "bg-slate-300 border-slate-400" },
                      { id: "cad_blueprint", label: "Daylight CAD", color: "bg-sky-100 border-sky-400" },
                    ].map((surf) => (
                      <button
                        key={surf.id}
                        type="button"
                        onClick={() => {
                          setSurfaceType(surf.id as GroundSurface);
                          showToast(`Set surface to ${surf.label}`);
                        }}
                        className={`p-2 rounded-xl border text-[10px] font-bold flex flex-col items-center gap-1 transition cursor-pointer ${surfaceType === surf.id
                          ? "bg-[#FFF0F1] text-slate-900 border-[#E23744]/40 shadow-xs"
                          : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
                          }`}
                      >
                        <span className={`w-3.5 h-3.5 rounded-full ${surf.color} shadow-xs border border-white/30`} />
                        <span className="truncate w-full text-center">{surf.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Boundary & Safety Setbacks */}
                <div className="space-y-2 pt-1 border-t border-slate-100">
                  <label className="block text-slate-500 font-bold text-[10px] uppercase">
                    Boundary Fence &amp; Fire Setbacks
                  </label>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-medium">Fence Boundary Border</span>
                    <input
                      type="checkbox"
                      checked={showFenceBorder}
                      onChange={(e) => setShowFenceBorder(e.target.checked)}
                      className="rounded accent-emerald-600 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-medium">Fire Lane Setback ({setbackMarginFt} ft)</span>
                    <input
                      type="checkbox"
                      checked={showSetback}
                      onChange={(e) => setShowSetback(e.target.checked)}
                      className="rounded accent-emerald-600 cursor-pointer"
                    />
                  </div>

                  {showSetback && (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[10px] text-slate-500">Margin:</span>
                      {[5, 10, 15, 20].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setSetbackMarginFt(m)}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition cursor-pointer ${setbackMarginFt === m
                            ? "bg-amber-500 text-slate-950 shadow-xs"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                            }`}
                        >
                          {m} ft
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-slate-700 font-medium">Column Structural Grid</span>
                    <input
                      type="checkbox"
                      checked={showStructuralGrid}
                      onChange={(e) => setShowStructuralGrid(e.target.checked)}
                      className="rounded accent-indigo-600 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-medium">Cross-Section A-A Cut Line</span>
                    <input
                      type="checkbox"
                      checked={showSectionLine}
                      onChange={(e) => setShowSectionLine(e.target.checked)}
                      className="rounded accent-red-600 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Quick Ground Actions */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleFitGroundToScreen}
                      className="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                    >
                      <svg className="w-3.5 h-3.5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                      </svg>
                      <span>Fit Ground</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleAutoAlignStalls}
                      className="py-2 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition"
                      title="Arrange all stalls into organized rows along ground"
                    >
                      <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                      </svg>
                      <span>Align Stalls</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowFullGroundModal(true)}
                    className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs transition"
                  >
                    <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                    <span>Full Ground Blueprint Presets</span>
                  </button>
                </div>
              </div>
            )}

            {/* Empty state when no element is selected */}
            {!selectedElement && (
              <div className="text-center py-16 text-slate-400 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 mx-auto flex items-center justify-center text-slate-400">
                  <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-700">Select Any Component</p>
                  <p className="text-[11px] text-slate-400 max-w-[200px] mx-auto mt-1">
                    Click any stall, stage, gate, walkway, or facility to inspect and neatly configure all properties.
                  </p>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* =========================================================================
          MODAL: FULL GROUND CREATOR & BLUEPRINT PRESETS
         ========================================================================= */}
      {showFullGroundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-5 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E23744]">
                  GROUND SETUP ENGINE
                </span>
                <h3 className="font-bold text-lg text-slate-900 mt-0.5">
                  Configure Full Ground Plot &amp; Presets
                </h3>
                <p className="text-xs text-slate-500">
                  Define your full venue boundary, ground surface material, or generate a complete market layout with 1 click.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFullGroundModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* SECTION 1: 1-CLICK COMPLETE GROUND LAYOUT PRESETS */}
            <div className="space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                1-Click Ground Blueprint Presets
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => applyFullGroundTemplate("amanora_mall")}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-[#E23744] hover:bg-red-50/40 text-left transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="w-7 h-7 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">200×150 ft</span>
                  </div>
                  <strong className="block font-bold text-xs text-slate-900 mt-2 group-hover:text-[#E23744]">
                    Mall Courtyard Quad
                  </strong>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Paved stone plaza, 10 stalls in North &amp; South Wings, central promenade, stage &amp; 3 access gates.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => applyFullGroundTemplate("society_lawn")}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/40 text-left transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="w-7 h-7 rounded-lg bg-emerald-800 text-white flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                      </svg>
                    </span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">220×160 ft</span>
                  </div>
                  <strong className="block font-bold text-xs text-slate-900 mt-2 group-hover:text-emerald-700">
                    Township Society Lawn
                  </strong>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Lush grass turf, ring of 11 canopies, food truck bay, open-air beanbag lounge &amp; acoustic stage.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => applyFullGroundTemplate("techpark_bazaar")}
                  className="p-3.5 rounded-xl border border-slate-200 hover:border-[#E23744] hover:bg-[#FFF0F1]/40 text-left transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="w-7 h-7 rounded-lg bg-indigo-900 text-white flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    </span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">180×120 ft</span>
                  </div>
                  <strong className="block font-bold text-xs text-slate-900 mt-2 group-hover:text-[#C81E2B]">
                    Tech Park Promenade
                  </strong>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Dual-row 20ft avenue, 10 stalls facing each other, coffee lounge &amp; corporate lobby entrance.
                  </p>
                </button>
              </div>
            </div>

            {/* SECTION 2: CUSTOM GROUND BOUNDARY & SURFACE CONFIGURATION */}
            <div className="space-y-3 pt-2 border-t">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                Ground Boundaries &amp; Surface Material
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Ground Name / Venue Label</label>
                  <input
                    type="text"
                    value={groundName}
                    onChange={(e) => setGroundName(e.target.value)}
                    className={`${field} font-bold`}
                    placeholder="e.g. Amanora Central Courtyard Quad"
                  />
                </div>

                <div>
                  <label className="text-slate-700 font-semibold block mb-1">Ground Surface Material</label>
                  <select
                    value={surfaceType}
                    onChange={(e) => setSurfaceType(e.target.value as GroundSurface)}
                    className={`${field} text-xs font-semibold`}
                  >
                    <option value="plaza">Paved Stone Plaza / Mall Courtyard</option>
                    <option value="lawn">Lawn &amp; Open Grass Turf</option>
                    <option value="techpark">Corporate Modern Tech Park Quad</option>
                    <option value="asphalt">Urban Street Asphalt Market</option>
                    <option value="cad_blueprint">AutoCAD Dark Grid Blueprint</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {PRESET_VENUE_SIZES.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setVenueWidth(preset.width);
                      setVenueLength(preset.length);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${venueWidth === preset.width && venueLength === preset.length
                      ? "border-[#E23744] bg-red-50 text-[#E23744]"
                      : "border-slate-200 hover:border-slate-900"
                      }`}
                  >
                    <p className="font-bold text-xs">{preset.width} × {preset.length} ft</p>
                    <p className="text-[10px] text-slate-500">{(preset.width * preset.length).toLocaleString()} sq ft</p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Custom Width (ft)</label>
                  <input
                    type="number"
                    min={50}
                    max={600}
                    step={10}
                    value={venueWidth}
                    onChange={(e) => setVenueWidth(parseInt(e.target.value, 10) || 200)}
                    className={`${field} mt-1 font-bold`}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Custom Length (ft)</label>
                  <input
                    type="number"
                    min={50}
                    max={500}
                    step={10}
                    value={venueLength}
                    onChange={(e) => setVenueLength(parseInt(e.target.value, 10) || 150)}
                    className={`${field} mt-1 font-bold`}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showFenceBorder}
                  onChange={(e) => setShowFenceBorder(e.target.checked)}
                  className="rounded text-[#E23744]"
                />
                <span className="text-xs font-semibold text-slate-800">
                  Show Security Perimeter Fence &amp; Boundary Markings (North, South, East, West)
                </span>
              </label>
            </div>

            {/* SECTION 3: ACTIONS */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t">
              <button
                type="button"
                onClick={() => applyFullGroundTemplate("empty_custom", venueWidth, venueLength, surfaceType, groundName)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold transition cursor-pointer"
              >
                Clear to Blank Ground Plot ({venueWidth}×{venueLength} ft)
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => setShowFullGroundModal(false)}
                  className={btnSecondary}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowFullGroundModal(false);
                    showToast(`Updated Ground (${venueWidth}×{venueLength} ft)`);
                  }}
                  className={btnPrimary}
                >
                  Save Ground Boundaries
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: UPLOAD BLUEPRINT IMAGE */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4 border border-slate-200">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-900">Upload Floor Image / Blueprint</h3>
                <p className="text-xs text-slate-500">Draft stalls directly on top of your ground blueprint map.</p>
              </div>
              <button type="button" onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer">✕</button>
            </div>

            <div className="space-y-3">
              <div className="pt-1">
                <ImageUploadPicker
                  label="Blueprint / Drone Map Asset"
                  helperText="Upload your drone ground photo, CAD PDF/PNG export, or architectural floor draft from device."
                  value={blueprintUrl}
                  onChange={setBlueprintUrl}
                  showPresets={false}
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Blueprint Opacity</span>
                  <span className="font-mono">{Math.round(blueprintOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1.0}
                  step={0.05}
                  value={blueprintOpacity}
                  onChange={(e) => setBlueprintOpacity(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <button type="button" onClick={() => setShowUploadModal(false)} className={btnSecondary}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD STALLS */}
      {showAddStallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4 border border-slate-200">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-900">Add Stalls (Custom Size / Presets)</h3>
                <p className="text-xs text-slate-500">Select standard dimension or specify custom width &amp; depth.</p>
              </div>
              <button type="button" onClick={() => setShowAddStallModal(false)} className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer">✕</button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Dimension Preset</label>
                <div className="grid grid-cols-3 gap-2">
                  {PRESET_STALL_SIZES.map((preset, idx) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setBatchPresetIdx(idx)}
                      className={`p-2 rounded-xl border text-center transition cursor-pointer ${batchPresetIdx === idx
                        ? "border-[#E23744] bg-red-50 text-[#E23744] font-bold"
                        : "border-slate-200 hover:bg-slate-50 text-slate-700"
                        }`}
                    >
                      <span className="text-xs font-bold block">{preset.sizeLabel}</span>
                      <span className="text-[10px] text-slate-500">{preset.width * preset.height} sqft</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setBatchPresetIdx(PRESET_STALL_SIZES.length)}
                    className={`p-2 rounded-xl border text-center transition cursor-pointer ${batchPresetIdx === PRESET_STALL_SIZES.length
                      ? "border-[#E23744] bg-red-50 text-[#E23744] font-bold"
                      : "border-slate-200 hover:bg-slate-50 text-slate-700"
                      }`}
                  >
                    <span className="text-xs font-bold block">Custom W×H</span>
                    <span className="text-[10px] text-slate-500">Specify ft</span>
                  </button>
                </div>

                {batchPresetIdx === PRESET_STALL_SIZES.length && (
                  <div className="grid grid-cols-2 gap-3 mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Width (ft)</label>
                      <input
                        type="number"
                        min={4}
                        max={50}
                        value={batchCustomW}
                        onChange={(e) => setBatchCustomW(e.target.value)}
                        className={`${field} mt-1`}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700">Depth (ft)</label>
                      <input
                        type="number"
                        min={4}
                        max={50}
                        value={batchCustomH}
                        onChange={(e) => setBatchCustomH(e.target.value)}
                        className={`${field} mt-1`}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Number of Stalls</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={batchQty}
                    onChange={(e) => setBatchQty(parseInt(e.target.value, 10) || 1)}
                    className={`${field} mt-1`}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Code Prefix</label>
                  <input
                    type="text"
                    value={batchPrefix}
                    onChange={(e) => setBatchPrefix(e.target.value.toUpperCase())}
                    className={`${field} mt-1`}
                    placeholder="e.g. A"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Stall Fee (₹)</label>
                  <input
                    type="number"
                    step={100}
                    value={batchPrice}
                    onChange={(e) => setBatchPrice(e.target.value)}
                    className={`${field} mt-1`}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Zone Name</label>
                  <input
                    type="text"
                    value={batchZoneName}
                    onChange={(e) => setBatchZoneName(e.target.value)}
                    className={`${field} mt-1`}
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1 text-xs">
                <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={batchPower}
                    onChange={(e) => setBatchPower(e.target.checked)}
                    className="rounded text-[#E23744]"
                  />
                  <span>5A Dedicated Socket</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={batchFood}
                    onChange={(e) => setBatchFood(e.target.checked)}
                    className="rounded text-[#E23744]"
                  />
                  <span>Food / Cooking Allowed</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <button type="button" onClick={() => setShowAddStallModal(false)} className={btnSecondary}>
                Cancel
              </button>
              <button type="button" onClick={handleAddBatchStalls} className={btnPrimary}>
                Place {batchQty} Stall(s) on Ground
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD STAGE */}
      {showAddStageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4 border border-slate-200">
            <h3 className="font-bold text-base text-slate-900">Add Performance Stage Platform</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleAddStage("Main Concert Stage", "main", 32, 18, "#4F46E5")}
                className="p-3 rounded-xl border border-slate-200 hover:border-[#E23744] hover:bg-[#FFF0F1] text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Main Stage</p>
                <p className="text-[10px] text-slate-500">32×18 ft (576 sqft)</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddStage("Anchor & Emcee Stage", "anchor", 16, 10, "#6366F1")}
                className="p-3 rounded-xl border border-slate-200 hover:border-[#E23744] hover:bg-[#FFF0F1] text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Anchor Stage</p>
                <p className="text-[10px] text-slate-500">16×10 ft (160 sqft)</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddStage("DJ Audio Console", "dj", 14, 10, "#475569")}
                className="p-3 rounded-xl border border-slate-200 hover:border-slate-800 hover:bg-slate-50 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">DJ Audio Console</p>
                <p className="text-[10px] text-slate-500">14×10 ft (140 sqft)</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddStage("VIP Guest Podium", "vip", 20, 12, "#D97706")}
                className="p-3 rounded-xl border border-slate-200 hover:border-amber-600 hover:bg-amber-50 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">VIP Guest Podium</p>
                <p className="text-[10px] text-slate-500">20×12 ft (240 sqft)</p>
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button type="button" onClick={() => setShowAddStageModal(false)} className={btnSecondary}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD ROAD */}
      {showAddRoadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4 border border-slate-200">
            <h3 className="font-bold text-base text-slate-900">Add Walkway / Promenade</h3>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleAddRoad("Central Visitor Promenade", 50, 6, "Central Visitor Promenade")}
                className="w-full p-3 rounded-xl border border-slate-200 hover:border-slate-900 hover:bg-slate-50 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Central Visitor Promenade</p>
                <p className="text-[10px] text-slate-500">Horizontal Architectural Promenade</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddRoad("Food Boulevard", 35, 6, "Food & Beverage Boulevard")}
                className="w-full p-3 rounded-xl border border-slate-200 hover:border-slate-900 hover:bg-slate-50 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Food Boulevard</p>
                <p className="text-[10px] text-slate-500">F&amp;B Walkway Lane</p>
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button type="button" onClick={() => setShowAddRoadModal(false)} className={btnSecondary}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD GATE */}
      {showAddGateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4 border border-slate-200">
            <h3 className="font-bold text-base text-slate-900">Add Entry / Access Gate</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleAddGate("Gate 01: Main Arch & Ticketing", "entry", 28, 5)}
                className="p-3 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Main Arch Gate</p>
                <p className="text-[10px] text-slate-500">28 ft entry arch</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddGate("Gate 02: VIP Fast-Track", "vip", 22, 5)}
                className="p-3 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">VIP Express Gate</p>
                <p className="text-[10px] text-slate-500">22 ft lane</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddGate("Gate 03: Service Ramp", "service", 24, 5)}
                className="p-3 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Service &amp; Loading</p>
                <p className="text-[10px] text-slate-500">24 ft wide ramp</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddGate("Emergency Fire Egress", "emergency", 18, 5)}
                className="p-3 rounded-xl border border-slate-200 hover:border-rose-600 hover:bg-rose-50 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Emergency Exit</p>
                <p className="text-[10px] text-slate-500">18 ft clear clearance</p>
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button type="button" onClick={() => setShowAddGateModal(false)} className={btnSecondary}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD FACILITIES, TENTS, SEATING & POWER */}
      {showAddDecorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4 border border-slate-200">
            <h3 className="font-bold text-base text-slate-900">Add Event Structures, Tents, Seating &amp; Ops</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleAddDecor("Pagoda Canopy Tent (20×20)", "pagoda_tent", 20, 20, { structureHeightFt: 16, capacityEstimate: 30 })}
                className="p-3 rounded-xl border border-slate-200 hover:border-slate-900 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Pagoda Canopy Tent</p>
                <p className="text-[10px] text-slate-500">20×20 ft · 16 ft clear apex</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddDecor("German Hangar Pavilion", "german_hangar", 60, 36, { structureHeightFt: 22, capacityEstimate: 200 })}
                className="p-3 rounded-xl border border-slate-200 hover:border-slate-900 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">German Hangar Tent</p>
                <p className="text-[10px] text-slate-500">60×36 ft · 22 ft truss roof</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddDecor("Theatre Seating Rows", "seating_theatre", 32, 20, { structureHeightFt: 4, capacityEstimate: 90 })}
                className="p-3 rounded-xl border border-slate-200 hover:border-slate-900 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Theatre Seating Block</p>
                <p className="text-[10px] text-slate-500">32×20 ft · ~90 seats</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddDecor("Banquet Round Pods", "banquet_pods", 30, 24, { structureHeightFt: 4, capacityEstimate: 50 })}
                className="p-3 rounded-xl border border-slate-200 hover:border-slate-900 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Banquet Table Pods</p>
                <p className="text-[10px] text-slate-500">30×24 ft · ~50 seated</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddDecor("GA Standing Concert Pit", "standing_pit", 50, 28, { structureHeightFt: 4, capacityEstimate: 250 })}
                className="p-3 rounded-xl border border-slate-200 hover:border-[#E23744] text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">GA Standing Pit</p>
                <p className="text-[10px] text-slate-500">50×28 ft · ~250 standing</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddDecor("DG / Genset Power Bay", "dg_power", 14, 10, { structureHeightFt: 8, powerKw: 60 })}
                className="p-3 rounded-xl border border-slate-200 hover:border-slate-900 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">DG / Genset Power Bay</p>
                <p className="text-[10px] text-slate-500">14×10 ft · 60 kW supply</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddDecor("Queue Barricade Lane", "queue_barricade", 28, 6, { structureHeightFt: 4 })}
                className="p-3 rounded-xl border border-slate-200 hover:border-slate-900 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Queue Barricade Lane</p>
                <p className="text-[10px] text-slate-500">28×6 ft crowd channel</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddDecor("Photo Booth & Selfie Spot", "photo_booth", 14, 12, { structureHeightFt: 11 })}
                className="p-3 rounded-xl border border-slate-200 hover:border-slate-800 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Brand Selfie Pavilion</p>
                <p className="text-[10px] text-slate-500">14×12 ft</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddDecor("Sanitation & Restrooms", "restroom", 16, 12, { structureHeightFt: 9 })}
                className="p-3 rounded-xl border border-slate-200 hover:border-slate-800 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Restrooms &amp; Facilities</p>
                <p className="text-[10px] text-slate-500">16×12 ft</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddDecor("RO Drinking Water Station", "water", 10, 8, { structureHeightFt: 9 })}
                className="p-3 rounded-xl border border-slate-200 hover:border-slate-800 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Drinking Water Station</p>
                <p className="text-[10px] text-slate-500">10×8 ft</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddDecor("Visitor Seating Lounge", "dining", 24, 15, { structureHeightFt: 10, capacityEstimate: 30 })}
                className="p-3 rounded-xl border border-slate-200 hover:border-slate-800 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Visitor Seating Lounge</p>
                <p className="text-[10px] text-slate-500">24×15 ft</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddDecor("Truss Light Tower", "lights_tree", 8, 8, { structureHeightFt: 18 })}
                className="p-3 rounded-xl border border-slate-200 hover:border-slate-800 text-left transition cursor-pointer"
              >
                <p className="font-bold text-xs text-slate-900">Lighting Truss Tower</p>
                <p className="text-[10px] text-slate-500">8×8 ft · 18 ft high</p>
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button type="button" onClick={() => setShowAddDecorModal(false)} className={btnSecondary}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD BRIDGE & ELEVATED SKYWALK */}
      {showAddBridgeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <span className="text-[10px] font-mono font-bold text-[#E23744] uppercase tracking-wider">
                  CIVIL &amp; INFRASTRUCTURE
                </span>
                <h3 className="font-bold text-base text-slate-900 mt-0.5">
                  Add Bridge / Elevated Skywalk
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddBridgeModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleAddBridge("Warren Steel Truss Skybridge", "truss", 60, 12, 16, 2)}
                className="p-3.5 rounded-xl border border-slate-200 hover:border-[#E23744] hover:bg-[#FFF0F1] text-left transition cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-[#FFE4E6] text-[#E23744] flex items-center justify-center mb-2">
                  <svg className="w-4 h-4 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 18h16M4 14h16M6 18v-4m12 4v-4M4 10l8-5 8 5" />
                  </svg>
                </div>
                <p className="font-bold text-xs text-slate-900">Steel Truss Skybridge</p>
                <p className="text-[10px] text-slate-500 mt-0.5">60×12 ft · 16 ft Headway · 2 Piers</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddBridge("Precast Concrete Flyover Span", "girder", 80, 16, 18, 3)}
                className="p-3.5 rounded-xl border border-slate-200 hover:border-[#E23744] hover:bg-[#FFF0F1] text-left transition cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-[#FFE4E6] text-[#E23744] flex items-center justify-center mb-2">
                  <svg className="w-4 h-4 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <p className="font-bold text-xs text-slate-900">Precast Concrete Span</p>
                <p className="text-[10px] text-slate-500 mt-0.5">80×16 ft · 18 ft Headway · 3 Piers</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddBridge("Glazed Architectural Skywalk", "skywalk", 50, 10, 14, 1)}
                className="p-3.5 rounded-xl border border-slate-200 hover:border-[#E23744] hover:bg-[#FFF0F1] text-left transition cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center mb-2">
                  <svg className="w-4 h-4 text-sky-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 14v3m4-3v3m4-3v3M3 21h18M3 10h18M3 7l9-4 9 4M4 10h16v11H4V10z" />
                  </svg>
                </div>
                <p className="font-bold text-xs text-slate-900">Glazed VIP Skywalk</p>
                <p className="text-[10px] text-slate-500 mt-0.5">50×10 ft · 14 ft Headway · 1 Pier</p>
              </button>

              <button
                type="button"
                onClick={() => handleAddBridge("Cable-Stayed Signature Overpass", "cable_stayed", 90, 14, 18, 2)}
                className="p-3.5 rounded-xl border border-slate-200 hover:border-[#E23744] hover:bg-[#FFF0F1] text-left transition cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2">
                  <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <p className="font-bold text-xs text-slate-900">Cable-Stayed Bridge</p>
                <p className="text-[10px] text-slate-500 mt-0.5">90×14 ft · 18 ft Headway · 2 Pylons</p>
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowAddBridgeModal(false)}
                className={btnSecondary}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
