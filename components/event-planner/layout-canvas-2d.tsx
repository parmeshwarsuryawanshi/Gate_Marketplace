"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import type { EventPlan, LayoutItem, LayoutItemKind, StallStatus } from "@/lib/event-planner/types";
import { performLayoutChecks, calculateComfortableCapacity, calculateEntryTimeMinutes } from "@/lib/event-planner/calculations";

interface LayoutCanvas2DProps {
  plan: EventPlan;
  items: LayoutItem[];
  onChange: (items: LayoutItem[]) => void;
  onUpdatePlan: (patch: Partial<EventPlan>) => void;
  selectedItemId?: string | null;
  onSelectItem?: (id: string | null) => void;
  simpleMode?: boolean;
}

const PALETTE_DEFAULTS: Array<{
  kind: LayoutItemKind;
  label: string;
  w: number;
  h: number;
  colour: string;
  isStall?: boolean;
}> = [
  { kind: "stage", label: "Performance Stage", w: 40, h: 20, colour: "#6366F1" },
  { kind: "gate", label: "Entry Gate", w: 12, h: 4, colour: "#10B981" },
  { kind: "exit", label: "Emergency Exit", w: 12, h: 4, colour: "#EF4444" },
  { kind: "road", label: "Walkway / Road", w: 12, h: 60, colour: "#475569" },
  { kind: "stall", label: "Stall", w: 10, h: 10, colour: "#F59E0B", isStall: true },
  { kind: "deco", label: "Decoration", w: 6, h: 6, colour: "#EC4899" },
  { kind: "seat", label: "Seating Area", w: 30, h: 20, colour: "#8B5CF6" },
  { kind: "food", label: "Food Court", w: 30, h: 20, colour: "#D97706" },
  { kind: "park", label: "Parking Bay", w: 40, h: 30, colour: "#0EA5E9" },
  { kind: "wc", label: "Restroom (WC)", w: 10, h: 8, colour: "#06B6D4" },
  { kind: "box", label: "Custom Box", w: 20, h: 20, colour: "#64748B" },
  { kind: "oval", label: "Custom Circle", w: 20, h: 20, colour: "#14B8A6" },
];

export function LayoutCanvas2D({
  plan,
  items,
  onChange,
  onUpdatePlan,
  selectedItemId,
  onSelectItem,
  simpleMode = false,
}: LayoutCanvas2DProps) {
  // Navigation & Viewport State
  const [zoom, setZoom] = useState<number>(1.2);
  const [panX, setPanX] = useState<number>(40);
  const [panY, setPanY] = useState<number>(40);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Cursor Readout Ref (direct DOM update for zero-overhead 120fps mouse movement)
  const cursorDisplayRef = useRef<HTMLSpanElement>(null);

  // Selection & Active Tool
  const [selectedId, setSelectedId] = useState<string | null>(selectedItemId || null);
  const [selectedIds, setSelectedIds] = useState<string[]>(selectedItemId ? [selectedItemId] : []);
  const [activeTool, setActiveTool] = useState<"select" | "pan" | "measure">("select");

  // Smart Magnetic Snap Guides (in feet)
  const [snapGuides, setSnapGuides] = useState<{ x: number | null; y: number | null }>({ x: null, y: null });

  // Tape Measure Tool State (in feet)
  const [measurePts, setMeasurePts] = useState<{ start: { x: number; y: number } | null; end: { x: number; y: number } | null }>({
    start: null,
    end: null,
  });

  // Layer Visibility & Quick Search
  const [hiddenLayers, setHiddenLayers] = useState<Record<"stall" | "road" | "gate" | "amenity", boolean>>({
    stall: false,
    road: false,
    gate: false,
    amenity: false,
  });
  const [layerSearch, setLayerSearch] = useState("");

  // Dragging & Resizing State
  const [isDraggingItem, setIsDraggingItem] = useState<boolean>(false);
  const [dragOffsetFt, setDragOffsetFt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [resizeHandle, setResizeHandle] = useState<string | null>(null);
  const [resizeStart, setResizeStart] = useState<{
    clientX: number;
    clientY: number;
    itemX: number;
    itemY: number;
    itemW: number;
    itemH: number;
  } | null>(null);

  // Auto Stall Grid Modal State
  const [showGridModal, setShowGridModal] = useState<boolean>(false);
  const [gridCols, setGridCols] = useState<number>(4);
  const [gridRows, setGridRows] = useState<number>(3);
  const [gridStallW, setGridStallW] = useState<number>(10);
  const [gridStallH, setGridStallH] = useState<number>(10);
  const [gridPrefix, setGridPrefix] = useState<string>("S");
  const [gridPrice, setGridPrice] = useState<number>(2500);

  // Undo / Redo History (Up to 100 steps)
  const [history, setHistory] = useState<LayoutItem[][]>([items]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Sync prop changes
  useEffect(() => {
    if (selectedItemId !== undefined) {
      setSelectedId(selectedItemId);
      setSelectedIds(selectedItemId ? [selectedItemId] : []);
    }
  }, [selectedItemId]);

  const selectItem = useCallback(
    (id: string | null, additive = false) => {
      if (!id) {
        setSelectedId(null);
        setSelectedIds([]);
        if (onSelectItem) onSelectItem(null);
        return;
      }
      if (additive) {
        setSelectedIds((prev) => {
          const exists = prev.includes(id);
          const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
          setSelectedId(next[next.length - 1] || null);
          if (onSelectItem) onSelectItem(next[next.length - 1] || null);
          return next;
        });
      } else {
        setSelectedId(id);
        setSelectedIds([id]);
        if (onSelectItem) onSelectItem(id);
      }
    },
    [onSelectItem]
  );

  // Push history step
  const pushHistory = useCallback(
    (newItems: LayoutItem[]) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const next = [...sliced, newItems].slice(-100);
        return next;
      });
      setHistoryIndex((prev) => Math.min(prev + 1, 99));
      onChange(newItems);
    },
    [historyIndex, onChange]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const nextIdx = historyIndex - 1;
      setHistoryIndex(nextIdx);
      onChange(history[nextIdx]);
    }
  }, [historyIndex, history, onChange]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      onChange(history[nextIdx]);
    }
  }, [historyIndex, history, onChange]);

  // Scale: 1 foot = 5 pixels at 1.0x zoom
  const BASE_SCALE = 5;
  const scale = BASE_SCALE * zoom;

  const venueW = plan.venueWidthFt || 200;
  const venueD = plan.venueDepthFt || 150;
  const venueAreaSqFt = venueW * venueD;
  const snapFt = plan.snapFt !== undefined ? plan.snapFt : 2;

  // Snap function
  const snapValue = useCallback(
    (val: number) => {
      if (snapFt <= 0) return Math.round(val * 10) / 10;
      return Math.round(val / snapFt) * snapFt;
    },
    [snapFt]
  );

  // Sorted items: Roads always draw underneath, respecting layer visibility
  const sortedItems = useMemo(() => {
    return [...items]
      .filter((it) => {
        if (it.kind === "stall" && hiddenLayers.stall) return false;
        if (it.kind === "road" && hiddenLayers.road) return false;
        if ((it.kind === "gate" || it.kind === "exit") && hiddenLayers.gate) return false;
        if (
          it.kind !== "stall" &&
          it.kind !== "road" &&
          it.kind !== "gate" &&
          it.kind !== "exit" &&
          hiddenLayers.amenity
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.kind === "road" && b.kind !== "road") return -1;
        if (a.kind !== "road" && b.kind === "road") return 1;
        return 0;
      });
  }, [items, hiddenLayers]);

  const selectedItem = useMemo(() => {
    return items.find((i) => i.id === selectedId) || null;
  }, [items, selectedId]);

  // Real-time Layout Validation Checks
  const layoutChecks = useMemo(() => {
    return performLayoutChecks(plan, items);
  }, [plan, items]);

  // Convert Client Mouse Coords to SVG Foot Coords
  const clientToFootCoords = useCallback(
    (clientX: number, clientY: number) => {
      if (!svgRef.current) return { x: 0, y: 0 };
      const rect = svgRef.current.getBoundingClientRect();
      const rawPxX = clientX - rect.left;
      const rawPxY = clientY - rect.top;
      const xFt = rawPxX / scale;
      const yFt = rawPxY / scale;
      return { x: xFt, y: yFt };
    },
    [scale]
  );

  // 1-Click Fit Venue to Viewport
  const handleFit = useCallback(() => {
    if (!containerRef.current) return;
    const cw = containerRef.current.clientWidth - 80;
    const ch = containerRef.current.clientHeight - 80;
    const bestZoomX = cw / (venueW * BASE_SCALE);
    const bestZoomY = ch / (venueD * BASE_SCALE);
    const bestZoom = Math.min(3.0, Math.max(0.4, Math.min(bestZoomX, bestZoomY)));
    setZoom(Number(bestZoom.toFixed(2)));
    setPanX(40);
    setPanY(40);
  }, [venueW, venueD, BASE_SCALE]);

  // Keyboard Navigation & Shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === "input" || activeTag === "textarea" || activeTag === "select") return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        const unlockedIds = items.filter((it) => !it.locked).map((it) => it.id);
        setSelectedIds(unlockedIds);
        setSelectedId(unlockedIds[0] || null);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d" && selectedId) {
        e.preventDefault();
        handleDuplicateItem(selectedId);
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedIds.length > 0) {
        e.preventDefault();
        const removeSet = new Set(selectedIds);
        pushHistory(items.filter((it) => !removeSet.has(it.id)));
        selectItem(null);
      } else if (e.key === "Escape") {
        setMeasurePts({ start: null, end: null });
        selectItem(null);
      } else if (selectedIds.length > 0 && e.key.startsWith("Arrow")) {
        e.preventDefault();
        const step = (e.shiftKey ? 5 : 1) * (snapFt > 0 ? snapFt : 1);
        let dx = 0;
        let dy = 0;
        if (e.key === "ArrowLeft") dx = -step;
        if (e.key === "ArrowRight") dx = step;
        if (e.key === "ArrowUp") dy = -step;
        if (e.key === "ArrowDown") dy = step;

        const moveSet = new Set(selectedIds);
        const updated = items.map((it) => {
          if (!moveSet.has(it.id) || it.locked) return it;
          const newX = Math.max(0, Math.min(venueW - it.w, it.x + dx));
          const newY = Math.max(0, Math.min(venueD - it.h, it.y + dy));
          return { ...it, x: newX, y: newY };
        });
        pushHistory(updated);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedId, selectedIds, items, venueW, venueD, snapFt, handleUndo, handleRedo, pushHistory, selectItem]);

  // Wheel Zoom (0.5x to 8x around cursor)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    function handleWheel(e: WheelEvent) {
      // Zoom only with Ctrl/Cmd + wheel (or trackpad pinch) so normal vertical page scroll works smoothly
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.1 : 0.9;
        setZoom((prev) => Math.min(8.0, Math.max(0.4, Number((prev * factor).toFixed(2)))));
      }
    }

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  // Find a nearby non-overlapping spot on the venue plot when adding new elements
  function findFreeCanvasSpot(w: number, h: number): { x: number; y: number } {
    const centerX = snapValue(Math.max(0, (venueW - w) / 2));
    const centerY = snapValue(Math.max(0, (venueD - h) / 2));
    const step = Math.max(4, snapFt || 2);
    const obstacles = items.filter((it) => it.kind !== "road");

    const collides = (cx: number, cy: number) =>
      obstacles.some(
        (it) =>
          cx < it.x + it.w + 1 &&
          cx + w + 1 > it.x &&
          cy < it.y + it.h + 1 &&
          cy + h + 1 > it.y
      );

    if (!collides(centerX, centerY)) return { x: centerX, y: centerY };

    const maxRadius = Math.max(venueW, venueD);
    for (let r = step; r <= maxRadius; r += step) {
      for (let dy = -r; dy <= r; dy += step) {
        for (let dx = -r; dx <= r; dx += step) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const cx = snapValue(centerX + dx);
          const cy = snapValue(centerY + dy);
          if (cx < 2 || cy < 2 || cx + w > venueW - 2 || cy + h > venueD - 2) continue;
          if (!collides(cx, cy)) return { x: cx, y: cy };
        }
      }
    }

    return {
      x: snapValue(Math.min(Math.max(0, venueW - w), centerX + items.length * 2)),
      y: snapValue(Math.min(Math.max(0, venueD - h), centerY + items.length * 2)),
    };
  }

  // Add Item cleanly without overlapping existing stages, booths, or restrooms
  function handleAddItem(def: typeof PALETTE_DEFAULTS[0]) {
    const { x: nextX, y: nextY } = findFreeCanvasSpot(def.w, def.h);
    const newId = `item-${Date.now().toString().slice(-6)}`;

    // Stall numbering
    let label = def.label;
    if (def.isStall) {
      const stallCount = items.filter((i) => i.kind === "stall").length + 1;
      label = `S-${String(stallCount).padStart(2, "0")}`;
    }

    const newItem: LayoutItem = {
      id: newId,
      planId: plan.id,
      kind: def.kind,
      label,
      x: nextX,
      y: nextY,
      w: def.w,
      h: def.h,
      colour: def.colour,
      locked: false,
      status: def.isStall ? "available" : undefined,
      price: def.isStall ? 250000 : 0, // ₹2,500
      paid: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    pushHistory([...items, newItem]);
    selectItem(newId);
  }

  // Rotate 90: Swaps width and depth around center
  function handleRotate90(id: string) {
    const target = items.find((i) => i.id === id);
    if (!target || target.locked) return;

    const centerX = target.x + target.w / 2;
    const centerY = target.y + target.h / 2;
    const newW = target.h;
    const newH = target.w;

    let newX = snapValue(centerX - newW / 2);
    let newY = snapValue(centerY - newH / 2);

    // Clamping inside venue
    newX = Math.max(0, Math.min(venueW - newW, newX));
    newY = Math.max(0, Math.min(venueD - newH, newY));

    const updated = items.map((it) =>
      it.id === id ? { ...it, w: newW, h: newH, x: newX, y: newY } : it
    );
    pushHistory(updated);
  }

  // Duplicate Item
  function handleDuplicateItem(id: string) {
    const target = items.find((i) => i.id === id);
    if (!target) return;

    const newId = `item-${Date.now().toString().slice(-6)}`;
    const offset = snapFt > 0 ? snapFt * 2 : 4;
    const newX = Math.min(venueW - target.w, target.x + offset);
    const newY = Math.min(venueD - target.h, target.y + offset);

    let nextLabel = `${target.label} (Copy)`;
    if (target.kind === "stall") {
      const stallCount = items.filter((i) => i.kind === "stall").length + 1;
      nextLabel = `S-${String(stallCount).padStart(2, "0")}`;
    }

    const copy: LayoutItem = {
      ...target,
      id: newId,
      label: nextLabel,
      x: newX,
      y: newY,
      vendorName: undefined,
      vendorPhone: undefined,
      status: target.kind === "stall" ? "available" : target.status,
      paid: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    pushHistory([...items, copy]);
    selectItem(newId);
  }

  // Delete Item
  function handleDeleteItem(id: string) {
    const updated = items.filter((it) => it.id !== id);
    pushHistory(updated);
    selectItem(null);
  }

  // Auto Stall Grid Generator
  function handleGenerateGrid() {
    const gap = 2; // 2 ft gap
    const totalW = gridCols * gridStallW + (gridCols - 1) * gap;
    const totalH = gridRows * gridStallH + (gridRows - 1) * gap;

    if (totalW > venueW || totalH > venueD) {
      alert(`Stall grid (${totalW}×${totalH} ft) exceeds venue dimensions (${venueW}×${venueD} ft). Reduce columns or rows.`);
      return;
    }

    const startX = snapValue((venueW - totalW) / 2);
    const startY = snapValue((venueD - totalH) / 2);

    const newStalls: LayoutItem[] = [];
    let count = 1;

    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        const x = startX + c * (gridStallW + gap);
        const y = startY + r * (gridStallH + gap);
        const stallNo = `${gridPrefix}-${String(count).padStart(2, "0")}`;
        newStalls.push({
          id: `stall-${Date.now().toString().slice(-5)}-${count}`,
          planId: plan.id,
          kind: "stall",
          label: stallNo,
          x,
          y,
          w: gridStallW,
          h: gridStallH,
          colour: "#F59E0B",
          locked: false,
          status: "available",
          price: gridPrice * 100, // paise
          paid: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        count++;
      }
    }

    pushHistory([...items, ...newStalls]);
    setShowGridModal(false);
  }

  // Align & Distribute Helpers for Multi-Selection
  function handleAlignSelected(mode: "left" | "centerX" | "right" | "top" | "centerY" | "bottom") {
    const sel = items.filter((it) => selectedIds.includes(it.id) && !it.locked);
    if (sel.length < 2) return;
    const minX = Math.min(...sel.map((i) => i.x));
    const maxX = Math.max(...sel.map((i) => i.x + i.w));
    const minY = Math.min(...sel.map((i) => i.y));
    const maxY = Math.max(...sel.map((i) => i.y + i.h));
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    const selSet = new Set(sel.map((i) => i.id));

    const updated = items.map((it) => {
      if (!selSet.has(it.id)) return it;
      let nextX = it.x;
      let nextY = it.y;
      if (mode === "left") nextX = minX;
      if (mode === "centerX") nextX = snapValue(midX - it.w / 2);
      if (mode === "right") nextX = maxX - it.w;
      if (mode === "top") nextY = minY;
      if (mode === "centerY") nextY = snapValue(midY - it.h / 2);
      if (mode === "bottom") nextY = maxY - it.h;
      return {
        ...it,
        x: Math.max(0, Math.min(venueW - it.w, nextX)),
        y: Math.max(0, Math.min(venueD - it.h, nextY)),
      };
    });
    pushHistory(updated);
  }

  function handleDistributeSelected(axis: "horizontal" | "vertical") {
    const sel = items.filter((it) => selectedIds.includes(it.id) && !it.locked);
    if (sel.length < 3) return;
    const sorted = [...sel].sort((a, b) => (axis === "horizontal" ? a.x - b.x : a.y - b.y));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const totalSpan =
      axis === "horizontal"
        ? last.x + last.w - first.x
        : last.y + last.h - first.y;
    const sumSizes = sorted.reduce((s, i) => s + (axis === "horizontal" ? i.w : i.h), 0);
    const gap = Math.max(0, (totalSpan - sumSizes) / (sorted.length - 1));

    const posMap = new Map<string, number>();
    let cursor = axis === "horizontal" ? first.x : first.y;
    for (const it of sorted) {
      posMap.set(it.id, snapValue(cursor));
      cursor += (axis === "horizontal" ? it.w : it.h) + gap;
    }

    const updated = items.map((it) => {
      const p = posMap.get(it.id);
      if (p === undefined) return it;
      return axis === "horizontal"
        ? { ...it, x: Math.max(0, Math.min(venueW - it.w, p)) }
        : { ...it, y: Math.max(0, Math.min(venueD - it.h, p)) };
    });
    pushHistory(updated);
  }

  function handleExportSvgBlueprint() {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const raw = serializer.serializeToString(svgRef.current);
    const blob = new Blob([raw], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(plan.name || "gate-layout").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-2d.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Dragging Canvas (Panning or Measure)
  function handleMouseDownCanvas(e: React.MouseEvent) {
    if (activeTool === "measure") {
      const coords = clientToFootCoords(e.clientX, e.clientY);
      const pt = {
        x: Math.max(0, Math.min(venueW, snapValue(coords.x))),
        y: Math.max(0, Math.min(venueD, snapValue(coords.y))),
      };
      if (!measurePts.start || (measurePts.start && measurePts.end && (measurePts.start.x !== measurePts.end.x || measurePts.start.y !== measurePts.end.y))) {
        setMeasurePts({ start: pt, end: pt });
      } else {
        setMeasurePts((prev) => ({ start: prev.start, end: pt }));
      }
      return;
    }
    if (activeTool === "pan" || e.button === 1 || e.target === svgRef.current) {
      setIsPanning(true);
      setPanStart({ x: e.clientX - panX, y: e.clientY - panY });
    } else {
      selectItem(null);
    }
  }

  // Dragging Item Start
  function handleMouseDownItem(e: React.MouseEvent, item: LayoutItem) {
    if (activeTool === "measure") return;
    if (item.locked || activeTool === "pan") return;
    e.stopPropagation();
    selectItem(item.id, e.shiftKey);

    const coords = clientToFootCoords(e.clientX, e.clientY);
    setIsDraggingItem(true);
    setDragOffsetFt({
      x: coords.x - item.x,
      y: coords.y - item.y,
    });
  }

  // Resize Handle Start (8 handles: nw, n, ne, e, se, s, sw, w)
  function handleMouseDownHandle(e: React.MouseEvent, handle: string, item: LayoutItem) {
    if (item.locked) return;
    e.stopPropagation();
    setResizeHandle(handle);
    setResizeStart({
      clientX: e.clientX,
      clientY: e.clientY,
      itemX: item.x,
      itemY: item.y,
      itemW: item.w,
      itemH: item.h,
    });
  }

  // Global Mouse Move
  function handleMouseMove(e: React.MouseEvent) {
    const coords = clientToFootCoords(e.clientX, e.clientY);
    const roundX = Math.max(0, Math.min(venueW, Math.round(coords.x * 10) / 10));
    const roundY = Math.max(0, Math.min(venueD, Math.round(coords.y * 10) / 10));
    if (cursorDisplayRef.current) {
      cursorDisplayRef.current.textContent = `X: ${roundX}′ | Y: ${roundY}′`;
    }

    if (isPanning) {
      setPanX(e.clientX - panStart.x);
      setPanY(e.clientY - panStart.y);
      return;
    }

    if (activeTool === "measure" && measurePts.start && e.buttons === 1) {
      setMeasurePts((prev) => ({
        start: prev.start,
        end: { x: Math.max(0, Math.min(venueW, snapValue(coords.x))), y: Math.max(0, Math.min(venueD, snapValue(coords.y))) },
      }));
      return;
    }

    // Resize interaction
    if (resizeHandle && resizeStart && selectedItem) {
      const deltaXFt = (e.clientX - resizeStart.clientX) / scale;
      const deltaYFt = (e.clientY - resizeStart.clientY) / scale;

      let newX = resizeStart.itemX;
      let newY = resizeStart.itemY;
      let newW = resizeStart.itemW;
      let newH = resizeStart.itemH;

      if (resizeHandle.includes("e")) {
        newW = Math.max(1, snapValue(resizeStart.itemW + deltaXFt));
        newW = Math.min(venueW - newX, newW);
      }
      if (resizeHandle.includes("s")) {
        newH = Math.max(1, snapValue(resizeStart.itemH + deltaYFt));
        newH = Math.min(venueD - newY, newH);
      }
      if (resizeHandle.includes("w")) {
        const potentialX = snapValue(resizeStart.itemX + deltaXFt);
        const clampedX = Math.max(0, Math.min(resizeStart.itemX + resizeStart.itemW - 1, potentialX));
        newW = resizeStart.itemX + resizeStart.itemW - clampedX;
        newX = clampedX;
      }
      if (resizeHandle.includes("n")) {
        const potentialY = snapValue(resizeStart.itemY + deltaYFt);
        const clampedY = Math.max(0, Math.min(resizeStart.itemY + resizeStart.itemH - 1, potentialY));
        newH = resizeStart.itemY + resizeStart.itemH - clampedY;
        newY = clampedY;
      }

      const updated = items.map((it) =>
        it.id === selectedItem.id ? { ...it, x: newX, y: newY, w: newW, h: newH } : it
      );
      onChange(updated);
      return;
    }

    // Drag item interaction with Smart Magnetic Alignment Guides
    if (isDraggingItem && selectedItem && !selectedItem.locked) {
      let nextX = snapValue(coords.x - dragOffsetFt.x);
      let nextY = snapValue(coords.y - dragOffsetFt.y);
      let guideX: number | null = null;
      let guideY: number | null = null;
      const threshold = 1.5;

      const xTargets = [venueW / 2];
      const yTargets = [venueD / 2];
      for (const other of items) {
        if (other.id === selectedItem.id) continue;
        xTargets.push(other.x, other.x + other.w / 2, other.x + other.w);
        yTargets.push(other.y, other.y + other.h / 2, other.y + other.h);
      }

      for (const tx of xTargets) {
        if (Math.abs(nextX - tx) <= threshold) {
          nextX = tx;
          guideX = tx;
          break;
        }
        if (Math.abs(nextX + selectedItem.w / 2 - tx) <= threshold) {
          nextX = tx - selectedItem.w / 2;
          guideX = tx;
          break;
        }
        if (Math.abs(nextX + selectedItem.w - tx) <= threshold) {
          nextX = tx - selectedItem.w;
          guideX = tx;
          break;
        }
      }

      for (const ty of yTargets) {
        if (Math.abs(nextY - ty) <= threshold) {
          nextY = ty;
          guideY = ty;
          break;
        }
        if (Math.abs(nextY + selectedItem.h / 2 - ty) <= threshold) {
          nextY = ty - selectedItem.h / 2;
          guideY = ty;
          break;
        }
        if (Math.abs(nextY + selectedItem.h - ty) <= threshold) {
          nextY = ty - selectedItem.h;
          guideY = ty;
          break;
        }
      }

      setSnapGuides({ x: guideX, y: guideY });

      // Clamping inside venue
      nextX = Math.max(0, Math.min(venueW - selectedItem.w, nextX));
      nextY = Math.max(0, Math.min(venueD - selectedItem.h, nextY));

      const updated = items.map((it) =>
        it.id === selectedItem.id ? { ...it, x: nextX, y: nextY } : it
      );
      onChange(updated);
    }
  }

  function handleMouseUp() {
    if (isDraggingItem || resizeHandle) {
      pushHistory(items);
    }
    setSnapGuides({ x: null, y: null });
    setIsDraggingItem(false);
    setResizeHandle(null);
    setResizeStart(null);
    setIsPanning(false);
  }

  // Stall colour helper
  function getItemFillColor(item: LayoutItem): string {
    if (item.kind === "stall") {
      if (item.status === "booked") return "#10B981"; // green
      if (item.status === "reserved") return "#3B82F6"; // blue
      return "#F59E0B"; // amber (available)
    }
    return item.colour || "#6366F1";
  }

  return (
    <div className="flex flex-col xl:flex-row gap-4 bg-white p-3 sm:p-5 rounded-3xl border border-slate-200 text-slate-900 select-none shadow-sm overflow-hidden">
      {/* -------------------------------------------------------------
          LEFT/CENTER: CONTROLS, PALETTE, METRICS & LIGHT 2D CANVAS
         ------------------------------------------------------------- */}
      <div className="flex-1 flex flex-col gap-3 min-w-0">
        {/* Top Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs">
          {/* Venue Dimensions */}
          <div className="flex items-center gap-2">
            <span className="font-mono text-slate-500 font-bold uppercase text-[10px]">Venue Plot:</span>
            <input
              type="number"
              min={20}
              max={2000}
              value={venueW}
              onChange={(e) => onUpdatePlan({ venueWidthFt: Math.max(20, parseInt(e.target.value, 10) || 20) })}
              className="w-16 px-2 py-1 rounded bg-white border border-slate-300 font-mono text-center font-bold text-slate-900 text-xs"
              title="Venue Width (ft)"
            />
            <span className="text-slate-400 font-bold">×</span>
            <input
              type="number"
              min={20}
              max={2000}
              value={venueD}
              onChange={(e) => onUpdatePlan({ venueDepthFt: Math.max(20, parseInt(e.target.value, 10) || 20) })}
              className="w-16 px-2 py-1 rounded bg-white border border-slate-300 font-mono text-center font-bold text-slate-900 text-xs"
              title="Venue Depth (ft)"
            />
            <span className="font-mono text-slate-500 font-bold text-[11px]">ft</span>
            <span className="text-slate-300">|</span>
            <span className="font-mono text-emerald-700 font-bold text-[11px]">
              {venueAreaSqFt.toLocaleString()} sq ft
            </span>
          </div>

          {/* Grid Snap & Modes */}
          <div className="flex items-center gap-2">
            {!simpleMode && (
              <>
                <span className="text-slate-500 text-[10px] font-mono font-bold uppercase">Snap:</span>
                <select
                  value={snapFt}
                  onChange={(e) => onUpdatePlan({ snapFt: parseInt(e.target.value, 10) })}
                  className="px-2 py-1 rounded bg-white border border-slate-300 text-[11px] font-bold text-slate-800"
                >
                  <option value={0}>Off (Free)</option>
                  <option value={1}>1 ft</option>
                  <option value={2}>2 ft</option>
                  <option value={5}>5 ft</option>
                </select>

                <button
                  type="button"
                  onClick={() => onUpdatePlan({ showGrid: !plan.showGrid })}
                  className={`px-2 py-1 rounded border text-[11px] font-bold cursor-pointer transition ${
                    plan.showGrid ? "bg-[#E23744] text-white border-[#E23744]" : "bg-white text-slate-600 border-slate-300"
                  }`}
                >
                  Grid {plan.showGrid ? "ON" : "OFF"}
                </button>
              </>
            )}

            {/* Tool Mode: Select vs Pan vs Measure */}
            <div className="flex rounded-lg bg-slate-200 p-0.5 border border-slate-300">
              <button
                type="button"
                onClick={() => setActiveTool("select")}
                className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition ${
                  activeTool === "select" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Pointer
              </button>
              <button
                type="button"
                onClick={() => setActiveTool("pan")}
                className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition ${
                  activeTool === "pan" ? "bg-white text-[#C81E2B] shadow-2xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Hand
              </button>
              <button
                type="button"
                onClick={() => setActiveTool("measure")}
                title="Measure distance in feet"
                className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition ${
                  activeTool === "measure" ? "bg-white text-sky-700 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Ruler
              </button>
            </div>

            {/* Undo / Redo */}
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              className="p-1 rounded bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-30 cursor-pointer text-xs text-slate-700"
              title="Undo (Ctrl+Z)"
            >
              ↩
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              className="p-1 rounded bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-30 cursor-pointer text-xs text-slate-700"
              title="Redo (Ctrl+Y)"
            >
              ↪
            </button>

            {/* Fit & Reset */}
            <button
              type="button"
              onClick={handleFit}
              className="px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold text-[11px] cursor-pointer"
            >
              Fit
            </button>
            <span className="font-mono font-bold text-slate-700 text-[11px] min-w-[35px] text-center">
              {Math.round(zoom * 100)}%
            </span>

            {/* Auto Stall Grid & SVG Export */}
            <button
              type="button"
              onClick={() => setShowGridModal(true)}
              className="px-2.5 py-1 rounded bg-[#E23744] hover:bg-[#CB202D] text-white font-bold text-[11px] cursor-pointer flex items-center gap-1 shadow-xs"
            >
              <span>+ Auto Grid</span>
            </button>
            <button
              type="button"
              onClick={handleExportSvgBlueprint}
              title="Download 2D CAD Blueprint (.svg)"
              className="px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold text-[11px] cursor-pointer"
            >
              SVG ⤓
            </button>
          </div>
        </div>

        {/* Live Safety Checks & Compliance Alerts Bar */}
        {(layoutChecks.errors.length > 0 || layoutChecks.warnings.length > 0) && (
          <div className="space-y-1.5">
            {layoutChecks.errors.map((err, i) => (
              <div key={i} className="px-3 py-1.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-semibold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                <span>{err}</span>
              </div>
            ))}
            {layoutChecks.warnings.map((warn, i) => (
              <div key={i} className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                <span>{warn}</span>
              </div>
            ))}
          </div>
        )}

        {/* Item Palette: Responsive Horizontal Scroller */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          <span className="text-[10px] font-mono text-slate-500 font-bold uppercase shrink-0 mr-1">Add to Map:</span>
          {PALETTE_DEFAULTS.filter((d) => (!simpleMode || (d.kind !== "box" && d.kind !== "oval"))).map((def) => (
            <button
              key={def.kind + def.label}
              type="button"
              onClick={() => handleAddItem(def)}
              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold whitespace-nowrap flex items-center gap-1.5 cursor-pointer shrink-0 transition hover:border-[#E23744]/25 shadow-2xs"
            >
              <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: def.colour }} />
              <span>{def.label}</span>
              <span className="text-[9px] font-mono text-slate-500">({def.w}×{def.h}′)</span>
            </button>
          ))}
        </div>

        {/* -------------------------------------------------------------
            2D SCALED SVG CANVAS CONTAINER (LIGHT ARCHITECTURAL PAPER)
           ------------------------------------------------------------- */}
        <div
          ref={containerRef}
          onMouseDown={handleMouseDownCanvas}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          className="relative flex-1 min-h-[500px] h-[560px] bg-slate-100 rounded-2xl border border-slate-300 overflow-hidden cursor-crosshair"
        >
          {/* Cursor Coordinates Readout & Capacity HUD */}
          <div className="absolute top-3 left-3 z-30 pointer-events-none flex flex-col gap-1 text-[10px] font-mono font-bold">
            <span
              ref={cursorDisplayRef}
              className="px-2 py-0.5 rounded bg-white/95 border border-slate-300 text-emerald-700 shadow-xs"
            >
              X: 0′ | Y: 0′
            </span>
            <span className="px-2 py-0.5 rounded bg-white/95 border border-slate-300 text-slate-700 shadow-xs">
              Cap: {layoutChecks.comfortableCapacity.toLocaleString()} attendees | Queue: {layoutChecks.entryTimeMinutes} min
            </span>
          </div>

          {/* SVG Viewport */}
          <svg
            ref={svgRef}
            width={venueW * scale}
            height={venueD * scale}
            style={{
              transform: `translate3d(${panX}px, ${panY}px, 0)`,
              transformOrigin: "0 0",
              willChange: isPanning ? "transform" : "auto",
            }}
            className={`shadow-md rounded-xl border-2 border-dashed border-emerald-500/70 ${
              activeTool === "pan" ? (isPanning ? "cursor-grabbing" : "cursor-grab") : ""
            }`}
          >
            {/* Defs: Light Blueprint Grid Patterns */}
            <defs>
              <pattern id="majorGrid" width={10 * scale} height={10 * scale} patternUnits="userSpaceOnUse">
                <path d={`M ${10 * scale} 0 L 0 0 0 ${10 * scale}`} fill="none" stroke="rgba(148, 163, 184, 0.45)" strokeWidth="1" />
              </pattern>
              <pattern id="minorGrid" width={2 * scale} height={2 * scale} patternUnits="userSpaceOnUse">
                <path d={`M ${2 * scale} 0 L 0 0 0 ${2 * scale}`} fill="none" stroke="rgba(203, 213, 225, 0.45)" strokeWidth="0.6" />
              </pattern>
            </defs>

            {/* Venue Ground Surface (Crisp Daylight Drafting Paper) */}
            <rect width={venueW * scale} height={venueD * scale} fill="#FFFFFF" />

            {/* Optional Grid Overlay */}
            {plan.showGrid && (
              <>
                <rect width={venueW * scale} height={venueD * scale} fill="url(#minorGrid)" />
                <rect width={venueW * scale} height={venueD * scale} fill="url(#majorGrid)" />
              </>
            )}

            {/* Venue Boundary Wall */}
            <rect width={venueW * scale} height={venueD * scale} fill="none" stroke="#10B981" strokeWidth="3" strokeDasharray="6 4" />

            {/* Rulers / Dimension Labels */}
            <text x="10" y="20" fill="#10B981" fontSize="11" fontFamily="monospace" fontWeight="bold">
              0,0 (NW)
            </text>
            <text x={venueW * scale - 70} y="20" fill="#10B981" fontSize="11" fontFamily="monospace" fontWeight="bold">
              {venueW}′ (NE)
            </text>
            <text x="10" y={venueD * scale - 10} fill="#10B981" fontSize="11" fontFamily="monospace" fontWeight="bold">
              {venueD}′ (SW)
            </text>
            <text x={venueW * scale - 90} y={venueD * scale - 10} fill="#10B981" fontSize="11" fontFamily="monospace" fontWeight="bold">
              {venueW}′×{venueD}′ (SE)
            </text>

            {/* -------------------------------------------------------------
                RENDER LAYOUT ITEMS (Roads first, then others)
               ------------------------------------------------------------- */}
            {sortedItems.map((item) => {
              const isSelected = selectedIds.includes(item.id) || item.id === selectedId;
              const fill = getItemFillColor(item);
              const xPx = item.x * scale;
              const yPx = item.y * scale;
              const wPx = item.w * scale;
              const hPx = item.h * scale;

              return (
                <g
                  key={item.id}
                  onMouseDown={(e) => handleMouseDownItem(e, item)}
                  className={`cursor-pointer ${item.locked ? "opacity-80" : "hover:opacity-95"}`}
                >
                  {/* Shape Rendering: Oval vs Box */}
                  {item.kind === "oval" || item.kind === "deco" ? (
                    <ellipse
                      cx={xPx + wPx / 2}
                      cy={yPx + hPx / 2}
                      rx={wPx / 2}
                      ry={hPx / 2}
                      fill={fill}
                      fillOpacity={0.85}
                      stroke={isSelected ? "#38BDF8" : item.locked ? "#94A3B8" : "rgba(255,255,255,0.4)"}
                      strokeWidth={isSelected ? 3 : 1}
                    />
                  ) : (
                    <rect
                      x={xPx}
                      y={yPx}
                      width={wPx}
                      height={hPx}
                      rx={item.kind === "gate" || item.kind === "exit" ? 2 : 4}
                      fill={fill}
                      fillOpacity={item.kind === "road" ? 0.35 : 0.88}
                      stroke={isSelected ? "#38BDF8" : item.locked ? "#94A3B8" : "rgba(255,255,255,0.3)"}
                      strokeWidth={isSelected ? 3 : 1}
                    />
                  )}

                  {/* Text Label */}
                  <text
                    x={xPx + wPx / 2}
                    y={yPx + hPx / 2 + 3}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize={Math.max(9, Math.min(13, 10 * zoom))}
                    fontFamily="sans-serif"
                    fontWeight="bold"
                    className="pointer-events-none drop-shadow-sm select-none"
                  >
                    {item.label}
                  </text>

                  {/* Dimension Footprint Subtext */}
                  {wPx > 35 && hPx > 25 && (
                    <text
                      x={xPx + wPx / 2}
                      y={yPx + hPx / 2 + 15}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.7)"
                      fontSize="8"
                      fontFamily="monospace"
                      className="pointer-events-none select-none"
                    >
                      {item.w}×{item.h}′
                    </text>
                  )}

                  {/* -------------------------------------------------------------
                      8 RESIZE HANDLES & SELECTION BOX (When Selected)
                     ------------------------------------------------------------- */}
                  {isSelected && !item.locked && (
                    <g className="resize-handles">
                      {/* Bounding outline */}
                      <rect
                        x={xPx - 2}
                        y={yPx - 2}
                        width={wPx + 4}
                        height={hPx + 4}
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="1.5"
                        strokeDasharray="4 2"
                        className="pointer-events-none"
                      />

                      {/* 4 Corner Handles: NW, NE, SE, SW */}
                      <rect x={xPx - 5} y={yPx - 5} width={10} height={10} fill="#38BDF8" stroke="#000" strokeWidth="1" className="cursor-nwse-resize" onMouseDown={(e) => handleMouseDownHandle(e, "nw", item)} />
                      <rect x={xPx + wPx - 5} y={yPx - 5} width={10} height={10} fill="#38BDF8" stroke="#000" strokeWidth="1" className="cursor-nesw-resize" onMouseDown={(e) => handleMouseDownHandle(e, "ne", item)} />
                      <rect x={xPx + wPx - 5} y={yPx + hPx - 5} width={10} height={10} fill="#38BDF8" stroke="#000" strokeWidth="1" className="cursor-nwse-resize" onMouseDown={(e) => handleMouseDownHandle(e, "se", item)} />
                      <rect x={xPx - 5} y={yPx + hPx - 5} width={10} height={10} fill="#38BDF8" stroke="#000" strokeWidth="1" className="cursor-nesw-resize" onMouseDown={(e) => handleMouseDownHandle(e, "sw", item)} />

                      {/* 4 Edge Handles: N, E, S, W */}
                      <rect x={xPx + wPx / 2 - 4} y={yPx - 4} width={8} height={8} fill="#38BDF8" stroke="#000" strokeWidth="1" className="cursor-ns-resize" onMouseDown={(e) => handleMouseDownHandle(e, "n", item)} />
                      <rect x={xPx + wPx - 4} y={yPx + hPx / 2 - 4} width={8} height={8} fill="#38BDF8" stroke="#000" strokeWidth="1" className="cursor-ew-resize" onMouseDown={(e) => handleMouseDownHandle(e, "e", item)} />
                      <rect x={xPx + wPx / 2 - 4} y={yPx + hPx - 4} width={8} height={8} fill="#38BDF8" stroke="#000" strokeWidth="1" className="cursor-ns-resize" onMouseDown={(e) => handleMouseDownHandle(e, "s", item)} />
                      <rect x={xPx - 4} y={yPx + hPx / 2 - 4} width={8} height={8} fill="#38BDF8" stroke="#000" strokeWidth="1" className="cursor-ew-resize" onMouseDown={(e) => handleMouseDownHandle(e, "w", item)} />
                    </g>
                  )}
                </g>
              );
            })}

            {/* Smart Magnetic Alignment Guides */}
            {snapGuides.x !== null && (
              <line
                x1={snapGuides.x * scale}
                y1={0}
                x2={snapGuides.x * scale}
                y2={venueD * scale}
                stroke="#0EA5E9"
                strokeWidth="1.5"
                strokeDasharray="5 3"
                className="pointer-events-none"
              />
            )}
            {snapGuides.y !== null && (
              <line
                x1={0}
                y1={snapGuides.y * scale}
                x2={venueW * scale}
                y2={snapGuides.y * scale}
                stroke="#0EA5E9"
                strokeWidth="1.5"
                strokeDasharray="5 3"
                className="pointer-events-none"
              />
            )}

            {/* Tape Measure Line & Readout */}
            {measurePts.start && measurePts.end && (measurePts.start.x !== measurePts.end.x || measurePts.start.y !== measurePts.end.y) && (() => {
              const dx = measurePts.end.x - measurePts.start.x;
              const dy = measurePts.end.y - measurePts.start.y;
              const dist = Math.hypot(dx, dy).toFixed(1);
              const mx = ((measurePts.start.x + measurePts.end.x) / 2) * scale;
              const my = ((measurePts.start.y + measurePts.end.y) / 2) * scale;
              return (
                <g className="pointer-events-none">
                  <line
                    x1={measurePts.start.x * scale}
                    y1={measurePts.start.y * scale}
                    x2={measurePts.end.x * scale}
                    y2={measurePts.end.y * scale}
                    stroke="#0284C7"
                    strokeWidth="2"
                    strokeDasharray="4 2"
                  />
                  <circle cx={measurePts.start.x * scale} cy={measurePts.start.y * scale} r="4" fill="#0284C7" />
                  <circle cx={measurePts.end.x * scale} cy={measurePts.end.y * scale} r="4" fill="#0284C7" />
                  <rect x={mx - 36} y={my - 11} width="72" height="20" rx="6" fill="#0F172A" />
                  <text x={mx} y={my + 3} textAnchor="middle" fill="#FFFFFF" fontSize="10" fontFamily="monospace" fontWeight="bold">
                    {dist}′
                  </text>
                </g>
              );
            })()}
          </svg>

          {/* Live Mini-Map Navigator (Bottom-Right) */}
          <div className="absolute bottom-3 right-3 z-30 rounded-xl border border-slate-300 bg-white/95 p-1.5 shadow-md backdrop-blur-xs">
            <svg width={120} height={Math.max(60, Math.round((120 * venueD) / venueW))} viewBox={`0 0 ${venueW} ${venueD}`} className="bg-slate-50 rounded border border-slate-200">
              {sortedItems.map((it) => (
                <rect
                  key={`mm-${it.id}`}
                  x={it.x}
                  y={it.y}
                  width={Math.max(2, it.w)}
                  height={Math.max(2, it.h)}
                  fill={getItemFillColor(it)}
                  fillOpacity={it.kind === "road" ? 0.4 : 0.85}
                />
              ))}
            </svg>
          </div>
        </div>

        {/* Legend for Stall Status & Roads */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
          <div className="flex items-center gap-3">
            <span className="font-bold text-[10px] uppercase font-mono text-slate-500">Stall Legend:</span>
            <span className="flex items-center gap-1.5 font-medium text-slate-800">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Available
            </span>
            <span className="flex items-center gap-1.5 font-medium text-slate-800">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E23744]" /> Reserved
            </span>
            <span className="flex items-center gap-1.5 font-medium text-slate-800">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Booked
            </span>
          </div>

          <div className="text-[11px] font-mono text-slate-500">
            Roads draw underneath items · Rotate 90 swaps W &amp; D
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------------
          RIGHT: DEDICATED CUSTOMIZE PANEL (Properties Inspector)
         ------------------------------------------------------------- */}
      <div className="w-full xl:w-72 bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col justify-between shrink-0 space-y-4">
        {selectedIds.length >= 2 ? (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase text-sky-700">
                  Multi-Select ({selectedIds.length} items)
                </span>
                <h4 className="font-bold text-sm text-slate-900">Group Align &amp; Batch</h4>
              </div>
              <button
                type="button"
                onClick={() => selectItem(null)}
                className="text-slate-400 hover:text-slate-700 p-1 font-bold text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div>
              <span className="block text-[10px] font-mono uppercase text-slate-500 font-bold mb-1.5">Align Selection</span>
              <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold">
                <button type="button" onClick={() => handleAlignSelected("left")} className="py-1 rounded bg-white border border-slate-300 hover:bg-slate-100">Left</button>
                <button type="button" onClick={() => handleAlignSelected("centerX")} className="py-1 rounded bg-white border border-slate-300 hover:bg-slate-100">Center X</button>
                <button type="button" onClick={() => handleAlignSelected("right")} className="py-1 rounded bg-white border border-slate-300 hover:bg-slate-100">Right</button>
                <button type="button" onClick={() => handleAlignSelected("top")} className="py-1 rounded bg-white border border-slate-300 hover:bg-slate-100">Top</button>
                <button type="button" onClick={() => handleAlignSelected("centerY")} className="py-1 rounded bg-white border border-slate-300 hover:bg-slate-100">Middle Y</button>
                <button type="button" onClick={() => handleAlignSelected("bottom")} className="py-1 rounded bg-white border border-slate-300 hover:bg-slate-100">Bottom</button>
              </div>
            </div>

            {selectedIds.length >= 3 && (
              <div>
                <span className="block text-[10px] font-mono uppercase text-slate-500 font-bold mb-1.5">Distribute Evenly</span>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold">
                  <button type="button" onClick={() => handleDistributeSelected("horizontal")} className="py-1.5 rounded bg-white border border-slate-300 hover:bg-slate-100">↔ Horizontal</button>
                  <button type="button" onClick={() => handleDistributeSelected("vertical")} className="py-1.5 rounded bg-white border border-slate-300 hover:bg-slate-100">↕ Vertical</button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  const selSet = new Set(selectedIds);
                  pushHistory(items.map((it) => (selSet.has(it.id) ? { ...it, locked: !it.locked } : it)));
                }}
                className="py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800"
              >
                Toggle Lock
              </button>
              <button
                type="button"
                onClick={() => {
                  const selSet = new Set(selectedIds);
                  pushHistory(items.filter((it) => !selSet.has(it.id)));
                  selectItem(null);
                }}
                className="py-1.5 rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 text-red-700"
              >
                Delete ({selectedIds.length})
              </button>
            </div>
          </div>
        ) : selectedItem ? (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase text-[#E23744]">
                  {selectedItem.kind} properties
                </span>
                <h4 className="font-bold text-sm text-slate-900 truncate max-w-[170px]">{selectedItem.label}</h4>
              </div>
              <button
                type="button"
                onClick={() => selectItem(null)}
                className="text-slate-400 hover:text-slate-700 p-1 font-bold text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Label input */}
            <div>
              <label className="block text-[10px] font-mono uppercase text-slate-500 font-bold mb-1">Name / Label</label>
              <input
                type="text"
                value={selectedItem.label}
                disabled={selectedItem.locked}
                onChange={(e) => {
                  const val = e.target.value;
                  const updated = items.map((it) => (it.id === selectedItem.id ? { ...it, label: val } : it));
                  onChange(updated);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-900 disabled:opacity-50"
              />
            </div>

            {/* Dimensions (W × D) in feet */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 font-bold mb-1">Width (ft)</label>
                <input
                  type="number"
                  min={1}
                  max={venueW}
                  value={selectedItem.w}
                  disabled={selectedItem.locked}
                  onChange={(e) => {
                    const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                    const updated = items.map((it) => (it.id === selectedItem.id ? { ...it, w: val } : it));
                    pushHistory(updated);
                  }}
                  className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-mono font-bold text-slate-900 text-center disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 font-bold mb-1">Depth (ft)</label>
                <input
                  type="number"
                  min={1}
                  max={venueD}
                  value={selectedItem.h}
                  disabled={selectedItem.locked}
                  onChange={(e) => {
                    const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                    const updated = items.map((it) => (it.id === selectedItem.id ? { ...it, h: val } : it));
                    pushHistory(updated);
                  }}
                  className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-mono font-bold text-slate-900 text-center disabled:opacity-50"
                />
              </div>
            </div>

            {/* Coordinates (X, Y) - hidden in simpleMode */}
            {!simpleMode && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-500 font-bold mb-1">X Pos (ft)</label>
                  <input
                    type="number"
                    value={selectedItem.x}
                    disabled={selectedItem.locked}
                    onChange={(e) => {
                      const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                      const updated = items.map((it) => (it.id === selectedItem.id ? { ...it, x: val } : it));
                      pushHistory(updated);
                    }}
                    className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-mono font-bold text-slate-900 text-center disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-500 font-bold mb-1">Y Pos (ft)</label>
                  <input
                    type="number"
                    value={selectedItem.y}
                    disabled={selectedItem.locked}
                    onChange={(e) => {
                      const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                      const updated = items.map((it) => (it.id === selectedItem.id ? { ...it, y: val } : it));
                      pushHistory(updated);
                    }}
                    className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-mono font-bold text-slate-900 text-center disabled:opacity-50"
                  />
                </div>
              </div>
            )}

            {/* Stall Specific Controls */}
            {selectedItem.kind === "stall" && (
              <div className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-2">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-amber-700 font-bold mb-1">Stall Status</label>
                  <select
                    value={selectedItem.status || "available"}
                    onChange={(e) => {
                      const st = e.target.value as StallStatus;
                      const updated = items.map((it) => (it.id === selectedItem.id ? { ...it, status: st } : it));
                      pushHistory(updated);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-300 text-xs font-bold text-slate-900"
                  >
                    <option value="available">Available (Amber)</option>
                    <option value="reserved">Reserved (Blue)</option>
                    <option value="booked">Booked (Green)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-500 font-bold mb-1">Vendor Name</label>
                  <input
                    type="text"
                    value={selectedItem.vendorName || ""}
                    placeholder="e.g. Heritage Handlooms"
                    onChange={(e) => {
                      const val = e.target.value;
                      const updated = items.map((it) => (it.id === selectedItem.id ? { ...it, vendorName: val } : it));
                      onChange(updated);
                    }}
                    className="w-full px-2 py-1 rounded bg-slate-50 border border-slate-300 text-xs text-slate-900"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-500 font-bold mb-0.5">Price (₹)</label>
                    <input
                      type="number"
                      value={Math.round((selectedItem.price || 0) / 100)}
                      onChange={(e) => {
                        const val = (parseInt(e.target.value, 10) || 0) * 100;
                        const updated = items.map((it) => (it.id === selectedItem.id ? { ...it, price: val } : it));
                        onChange(updated);
                      }}
                      className="w-full px-2 py-1 rounded bg-slate-50 border border-slate-300 text-xs font-mono font-bold text-slate-900 text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-slate-500 font-bold mb-0.5">Paid (₹)</label>
                    <input
                      type="number"
                      value={Math.round((selectedItem.paid || 0) / 100)}
                      onChange={(e) => {
                        const val = (parseInt(e.target.value, 10) || 0) * 100;
                        const updated = items.map((it) => (it.id === selectedItem.id ? { ...it, paid: val } : it));
                        onChange(updated);
                      }}
                      className="w-full px-2 py-1 rounded bg-slate-50 border border-slate-300 text-xs font-mono font-bold text-emerald-700 text-center"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Non-Stall Colour Picker */}
            {selectedItem.kind !== "stall" && !simpleMode && (
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 font-bold mb-1">Colour</label>
                <div className="flex items-center gap-1.5">
                  {["#6366F1", "#10B981", "#EF4444", "#F59E0B", "#EC4899", "#8B5CF6", "#475569"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        const updated = items.map((it) => (it.id === selectedItem.id ? { ...it, colour: c } : it));
                        pushHistory(updated);
                      }}
                      style={{ backgroundColor: c }}
                      className={`w-6 h-6 rounded-full border cursor-pointer ${
                        selectedItem.colour === c ? "border-slate-900 ring-2 ring-indigo-500" : "border-white shadow-xs"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons: Rotate 90, Duplicate, Lock */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200">
              <button
                type="button"
                onClick={() => handleRotate90(selectedItem.id)}
                className="py-1.5 px-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>↻ Rotate 90°</span>
              </button>

              <button
                type="button"
                onClick={() => handleDuplicateItem(selectedItem.id)}
                className="py-1.5 px-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>Duplicate</span>
              </button>
            </div>

            {/* Lock / Unlock */}
            {!simpleMode && (
              <button
                type="button"
                onClick={() => {
                  const updated = items.map((it) => (it.id === selectedItem.id ? { ...it, locked: !it.locked } : it));
                  pushHistory(updated);
                }}
                className={`w-full py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition ${
                  selectedItem.locked ? "bg-amber-50 text-amber-800 border-amber-300" : "bg-white text-slate-700 border-slate-300"
                }`}
              >
                {selectedItem.locked ? "🔒 Locked (Click to Unlock)" : "🔓 Unlocked"}
              </button>
            )}

            {/* Delete button */}
            <button
              type="button"
              onClick={() => handleDeleteItem(selectedItem.id)}
              className="w-full py-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold cursor-pointer transition"
            >
              Delete Item
            </button>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div>
              <p className="font-bold text-slate-900">Layers &amp; Quick Jump</p>
              <p className="text-[11px] text-slate-500">
                Hold <kbd className="px-1 py-0.5 bg-white border rounded text-[10px]">Shift</kbd>+Click for multi-select, or <kbd className="px-1 py-0.5 bg-white border rounded text-[10px]">Ctrl+A</kbd>.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold">
              {(
                [
                  { id: "stall", label: "Stalls" },
                  { id: "road", label: "Roads" },
                  { id: "gate", label: "Gates / Exits" },
                  { id: "amenity", label: "Amenities" },
                ] as const
              ).map((lyr) => (
                <button
                  key={lyr.id}
                  type="button"
                  onClick={() => setHiddenLayers((prev) => ({ ...prev, [lyr.id]: !prev[lyr.id] }))}
                  className={`px-2 py-1.5 rounded-lg border text-left transition ${
                    hiddenLayers[lyr.id]
                      ? "bg-slate-100 text-slate-400 border-slate-200 line-through"
                      : "bg-white text-slate-800 border-slate-300"
                  }`}
                >
                  {hiddenLayers[lyr.id] ? "○ " : "● "}
                  {lyr.label}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <input
                type="text"
                value={layerSearch}
                onChange={(e) => setLayerSearch(e.target.value)}
                placeholder="Jump to stall or zone…"
                className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs text-slate-800"
              />
              <div className="max-h-64 overflow-y-auto space-y-1 pr-1">
                {sortedItems
                  .filter((it) => !layerSearch.trim() || it.label.toLowerCase().includes(layerSearch.toLowerCase()))
                  .slice(0, 40)
                  .map((it) => (
                    <button
                      key={`jump-${it.id}`}
                      type="button"
                      onClick={() => {
                        selectItem(it.id);
                        if (containerRef.current) {
                          setPanX(Math.round(containerRef.current.clientWidth / 2 - (it.x + it.w / 2) * scale));
                          setPanY(Math.round(containerRef.current.clientHeight / 2 - (it.y + it.h / 2) * scale));
                        }
                      }}
                      className="w-full flex items-center justify-between px-2 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-left"
                    >
                      <span className="flex items-center gap-1.5 truncate font-semibold text-slate-800">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: getItemFillColor(it) }} />
                        <span className="truncate">{it.label}</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">{it.w}×{it.h}′</span>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* -------------------------------------------------------------
          MODAL: AUTO STALL GRID GENERATOR
         ------------------------------------------------------------- */}
      {showGridModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h3 className="font-bold text-sm text-slate-900">Generate Auto Stall Grid</h3>
              <button
                type="button"
                onClick={() => setShowGridModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 font-bold mb-1">Columns</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={gridCols}
                  onChange={(e) => setGridCols(parseInt(e.target.value, 10) || 1)}
                  className="w-full px-2 py-1 rounded bg-slate-50 border border-slate-300 text-slate-900 font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-bold mb-1">Rows</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={gridRows}
                  onChange={(e) => setGridRows(parseInt(e.target.value, 10) || 1)}
                  className="w-full px-2 py-1 rounded bg-slate-50 border border-slate-300 text-slate-900 font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-bold mb-1">Stall Width (ft)</label>
                <input
                  type="number"
                  min={4}
                  value={gridStallW}
                  onChange={(e) => setGridStallW(parseInt(e.target.value, 10) || 10)}
                  className="w-full px-2 py-1 rounded bg-slate-50 border border-slate-300 text-slate-900 font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-bold mb-1">Stall Depth (ft)</label>
                <input
                  type="number"
                  min={4}
                  value={gridStallH}
                  onChange={(e) => setGridStallH(parseInt(e.target.value, 10) || 10)}
                  className="w-full px-2 py-1 rounded bg-slate-50 border border-slate-300 text-slate-900 font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-bold mb-1">Prefix</label>
                <input
                  type="text"
                  value={gridPrefix}
                  onChange={(e) => setGridPrefix(e.target.value)}
                  className="w-full px-2 py-1 rounded bg-slate-50 border border-slate-300 text-slate-900 font-bold"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-bold mb-1">Price per Stall (₹)</label>
                <input
                  type="number"
                  value={gridPrice}
                  onChange={(e) => setGridPrice(parseInt(e.target.value, 10) || 2500)}
                  className="w-full px-2 py-1 rounded bg-slate-50 border border-slate-300 text-slate-900 font-bold"
                />
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700">
              Total Stalls: <strong className="text-[#E23744]">{gridCols * gridRows}</strong> · Total Width:{" "}
              <strong>{gridCols * gridStallW + (gridCols - 1) * 2}′</strong> · Depth:{" "}
              <strong>{gridRows * gridStallH + (gridRows - 1) * 2}′</strong>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowGridModal(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleGenerateGrid}
                className="px-4 py-1.5 rounded-lg bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold cursor-pointer"
              >
                Generate {gridCols * gridRows} Stalls
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
