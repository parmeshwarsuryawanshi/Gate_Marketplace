"use client";

import React, { useState, useMemo } from "react";
import type {
  CadStallItem,
  CadStageItem,
  CadRoadItem,
  CadGateItem,
  CadDecorItem,
  CadBridgeItem,
} from "@/lib/types";
import { computeSectionSlice } from "@/lib/event-planner/cad-projection";

interface CadSectionViewProps {
  stalls: CadStallItem[];
  stages: CadStageItem[];
  roads: CadRoadItem[];
  gates: CadGateItem[];
  decorations: CadDecorItem[];
  bridges: CadBridgeItem[];
  venueWidthFt: number;
  venueLengthFt: number;
  groundName: string;
  surfaceType: string;
  sectionMode?: "A-A" | "B-B";
  cutPositionPercent?: number;
  onSectionModeChange?: (mode: "A-A" | "B-B") => void;
  onCutPositionChange?: (pct: number) => void;
}

export function CadSectionView({
  stalls,
  stages,
  roads,
  gates,
  decorations,
  bridges,
  venueWidthFt,
  venueLengthFt,
  groundName,
  sectionMode: controlledMode,
  cutPositionPercent: controlledCutPct,
  onSectionModeChange,
  onCutPositionChange,
}: CadSectionViewProps) {
  const [internalMode, setInternalMode] = useState<"A-A" | "B-B">("A-A");
  const [internalCutPct, setInternalCutPct] = useState<number>(50);
  const [showSubgrade, setShowSubgrade] = useState<boolean>(true);
  const [showDimensions, setShowDimensions] = useState<boolean>(true);
  const [showTrussFramework, setShowTrussFramework] = useState<boolean>(true);

  const sectionMode = controlledMode ?? internalMode;
  const cutPositionPercent = controlledCutPct ?? internalCutPct;

  const setSectionMode = (mode: "A-A" | "B-B") => {
    setInternalMode(mode);
    onSectionModeChange?.(mode);
  };

  const setCutPositionPercent = (pct: number) => {
    setInternalCutPct(pct);
    onCutPositionChange?.(pct);
  };

  const slice = useMemo(
    () =>
      computeSectionSlice({
        mode: sectionMode,
        cutPositionPercent,
        venueWidthFt,
        venueLengthFt,
        stalls,
        stages,
        roads,
        gates,
        decorations,
        bridges,
      }),
    [
      sectionMode,
      cutPositionPercent,
      venueWidthFt,
      venueLengthFt,
      stalls,
      stages,
      roads,
      gates,
      decorations,
      bridges,
    ]
  );

  // SVG Drawing Viewport constants
  const DRAW_LEFT = 80;
  const DRAW_WIDTH = 940;
  const GROUND_Y = 360;
  const MAX_DRAW_HEIGHT_PX = 295;
  const pxPerFtX = DRAW_WIDTH / Math.max(40, slice.axisSpanFt);
  const pxPerFtY = MAX_DRAW_HEIGHT_PX / Math.max(24, slice.maxHeightFt);

  const datumLevelsFt = [0, 4, 10, 16, 20, 28].filter((ft) => ft <= slice.maxHeightFt);
  const cutCount = slice.items.filter((i) => i.isCut).length;
  const backgroundCount = slice.items.length - cutCount;

  return (
    <div className="flex-1 p-4 lg:p-6 bg-slate-50 text-slate-900 min-h-[640px] flex flex-col space-y-4">
      {/* SECTION VIEW CONTROLS TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setSectionMode("A-A")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                sectionMode === "A-A"
                  ? "bg-[#E23744] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Section A-A (West–East Cut)
            </button>
            <button
              type="button"
              onClick={() => setSectionMode("B-B")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                sectionMode === "B-B"
                  ? "bg-[#E23744] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Section B-B (North–South Cut)
            </button>
          </div>

          <div className="flex items-center gap-2 pl-3 border-l border-slate-200">
            <span className="text-[11px] text-slate-600 font-semibold">Cut Axis:</span>
            <input
              type="range"
              min="10"
              max="90"
              value={cutPositionPercent}
              onChange={(e) => setCutPositionPercent(Number(e.target.value))}
              className="w-28 accent-[#E23744] cursor-pointer"
            />
            <span className="text-[11px] font-mono text-slate-900 font-bold bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
              {sectionMode === "A-A" ? `Y = ${slice.cutCoordinateFt} ft` : `X = ${slice.cutCoordinateFt} ft`} ({cutPositionPercent}%)
            </span>
          </div>
        </div>

        {/* Visibility Toggles */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 hover:text-slate-950 font-medium">
            <input
              type="checkbox"
              checked={showSubgrade}
              onChange={(e) => setShowSubgrade(e.target.checked)}
              className="accent-[#E23744] rounded"
            />
            <span className="text-[11px]">Base &amp; Ballast</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 hover:text-slate-950 font-medium">
            <input
              type="checkbox"
              checked={showTrussFramework}
              onChange={(e) => setShowTrussFramework(e.target.checked)}
              className="accent-[#E23744] rounded"
            />
            <span className="text-[11px]">Stage Truss &amp; Rigs</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 hover:text-slate-950 font-medium">
            <input
              type="checkbox"
              checked={showDimensions}
              onChange={(e) => setShowDimensions(e.target.checked)}
              className="accent-[#E23744] rounded"
            />
            <span className="text-[11px]">Datum Heights</span>
          </label>
        </div>
      </div>

      {/* ARCHITECTURAL 2D LIVE CROSS SECTION CANVAS */}
      <div className="relative flex-1 rounded-2xl border border-slate-200 bg-white p-4 lg:p-6 overflow-x-auto shadow-xs flex flex-col justify-between gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold">
              SECTION {sectionMode}
            </span>
            <span className="font-bold text-slate-800">{groundName}</span>
            <span className="text-slate-400">·</span>
            <span className="font-mono text-slate-600 text-[11px]">
              Span: {slice.axisSpanFt} ft ({sectionMode === "A-A" ? "West → East" : "North → South"})
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-900 inline-block" />
              Sliced ({cutCount})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs border border-dashed border-slate-400 bg-slate-100 inline-block" />
              Background Projection ({backgroundCount})
            </span>
          </div>
        </div>

        <svg
          viewBox="0 0 1120 470"
          className="w-full max-w-[1120px] h-auto select-none font-sans mx-auto"
          style={{ minWidth: "820px" }}
        >
          <defs>
            <pattern id="lightSoilHatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="12" stroke="#CBD5E1" strokeWidth="1" />
            </pattern>
            <pattern id="lightConcreteHatch" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="3" cy="4" r="0.9" fill="#94A3B8" />
              <circle cx="10" cy="9" r="1" fill="#64748B" />
            </pattern>
            <pattern id="lightTrussWeb" width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M0 16 L8 0 L16 16 Z" fill="none" stroke="#334155" strokeWidth="1" opacity="0.55" />
            </pattern>
          </defs>

          {/* Architectural Drawing Field */}
          <rect x={DRAW_LEFT} y="35" width={DRAW_WIDTH} height={GROUND_Y - 35} fill="#FAFAFA" stroke="#E2E8F0" strokeWidth="1" />

          {/* Datum Height Reference Lines */}
          {datumLevelsFt.map((ft) => {
            const yPos = GROUND_Y - ft * pxPerFtY;
            return (
              <g key={`datum-${ft}`}>
                <line
                  x1={DRAW_LEFT}
                  y1={yPos}
                  x2={DRAW_LEFT + DRAW_WIDTH}
                  y2={yPos}
                  stroke={ft === 0 ? "#0F172A" : "#E2E8F0"}
                  strokeWidth={ft === 0 ? 2 : 1}
                  strokeDasharray={ft === 0 ? undefined : "5 4"}
                />
                {showDimensions && (
                  <>
                    <text x={DRAW_LEFT - 8} y={yPos + 3} textAnchor="end" fill="#475569" fontSize="10" fontFamily="monospace" fontWeight="700">
                      +{ft}ft
                    </text>
                    <text x={DRAW_LEFT + DRAW_WIDTH + 8} y={yPos + 3} textAnchor="start" fill="#64748B" fontSize="9.5" fontFamily="monospace">
                      {ft === 0
                        ? "GROUND (NGL)"
                        : ft === 4
                        ? "STAGE PLINTH"
                        : ft === 10
                        ? "STALL EAVES"
                        : ft === 16
                        ? "FIRE CLEARWAY"
                        : ft === 20
                        ? "HANGAR / ARCH"
                        : "TRUSS RIG"}
                    </text>
                  </>
                )}
              </g>
            );
          })}

          {/* Subgrade & Ground Course */}
          {showSubgrade && (
            <g>
              <rect x={DRAW_LEFT} y={GROUND_Y} width={DRAW_WIDTH} height="52" fill="url(#lightSoilHatch)" />
              <rect x={DRAW_LEFT} y={GROUND_Y} width={DRAW_WIDTH} height="10" fill="url(#lightConcreteHatch)" />
              <line x1={DRAW_LEFT} y1={GROUND_Y + 10} x2={DRAW_LEFT + DRAW_WIDTH} y2={GROUND_Y + 10} stroke="#94A3B8" strokeWidth="1" />
            </g>
          )}

          {/* Horizontal Foot Ruler along Ground */}
          {Array.from({ length: Math.floor(slice.axisSpanFt / 25) + 1 }).map((_, idx) => {
            const ftMark = idx * 25;
            const xMark = DRAW_LEFT + ftMark * pxPerFtX;
            return (
              <g key={`axis-tick-${ftMark}`}>
                <line x1={xMark} y1={GROUND_Y} x2={xMark} y2={GROUND_Y + 6} stroke="#64748B" strokeWidth="1" />
                <text x={xMark} y={GROUND_Y + 22} textAnchor="middle" fill="#64748B" fontSize="9.5" fontFamily="monospace">
                  {ftMark}ft
                </text>
              </g>
            );
          })}

          {/* Empty state notice if cut intersects nothing */}
          {slice.items.length === 0 && (
            <text x={DRAW_LEFT + DRAW_WIDTH / 2} y={GROUND_Y - 120} textAnchor="middle" fill="#64748B" fontSize="13" fontWeight="600">
              Open lawn / circulation zone at {cutPositionPercent}% — drag Cut Axis slider to slice stalls, stages, tents, or gates.
            </text>
          )}

          {/* Dynamically Sliced & Projected Event Items */}
          {slice.items.map((item) => {
            const x = DRAW_LEFT + Math.max(0, item.startFt) * pxPerFtX;
            const w = Math.max(14, item.spanFt * pxPerFtX);
            const plinthH = item.plinthFt * pxPerFtY;
            const bodyH = item.bodyHeightFt * pxPerFtY;
            const roofH = item.roofHeightFt * pxPerFtY;

            const yPlinthTop = GROUND_Y - plinthH;
            const yBodyTop = yPlinthTop - bodyH;
            const yRoofTop = yBodyTop - roofH;

            const opacity = item.isCut ? 1 : Math.max(0.32, 0.72 - item.depthDistanceFt * 0.005);
            const strokeColor = item.isCut ? "#0F172A" : "#64748B";
            const strokeDash = item.isCut ? undefined : "4 3";

            if (item.kind === "road") {
              return (
                <g key={item.id} opacity={0.9}>
                  <rect x={x} y={GROUND_Y - 5} width={w} height={5} fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
                  <text x={x + w / 2} y={GROUND_Y + 38} textAnchor="middle" fill="#475569" fontSize="9" fontWeight="700">
                    {item.label} ({item.spanFt}ft aisle)
                  </text>
                </g>
              );
            }

            return (
              <g key={item.id} opacity={opacity}>
                {/* Plinth / Stage Deck */}
                {plinthH > 1 && (
                  <rect
                    x={x}
                    y={yPlinthTop}
                    width={w}
                    height={plinthH}
                    fill={item.kind === "stage" ? "#1E293B" : "#CBD5E1"}
                    stroke={strokeColor}
                    strokeWidth={item.isCut ? 1.8 : 1}
                    strokeDasharray={strokeDash}
                  />
                )}

                {/* Stage Structure + Truss Rig */}
                {item.kind === "stage" && (
                  <g>
                    {/* Side truss posts */}
                    <rect x={x + 2} y={yRoofTop} width={Math.min(10, w * 0.12)} height={bodyH + roofH} fill="url(#lightTrussWeb)" stroke={strokeColor} strokeWidth={1.2} strokeDasharray={strokeDash} />
                    <rect x={x + w - Math.min(10, w * 0.12) - 2} y={yRoofTop} width={Math.min(10, w * 0.12)} height={bodyH + roofH} fill="url(#lightTrussWeb)" stroke={strokeColor} strokeWidth={1.2} strokeDasharray={strokeDash} />
                    {/* LED Backdrop */}
                    <rect x={x + w * 0.16} y={yBodyTop + 8} width={w * 0.68} height={Math.max(18, bodyH - 14)} fill="#F1F5F9" stroke={strokeColor} strokeWidth={1.2} strokeDasharray={strokeDash} rx="2" />
                    {/* Overhead Box Truss */}
                    {showTrussFramework && roofH > 2 && (
                      <rect x={x - 4} y={yRoofTop} width={w + 8} height={roofH} fill="url(#lightTrussWeb)" stroke="#E23744" strokeWidth={item.isCut ? 1.8 : 1} strokeDasharray={strokeDash} />
                    )}
                  </g>
                )}

                {/* Booth / Canopy Stall */}
                {item.kind === "stall" && (
                  <g>
                    <rect
                      x={x}
                      y={yBodyTop}
                      width={w}
                      height={bodyH}
                      fill={item.isCut ? "#FFFFFF" : "#F8FAFC"}
                      stroke={strokeColor}
                      strokeWidth={item.isCut ? 1.8 : 1}
                      strokeDasharray={strokeDash}
                    />
                    {/* Display Counter Front */}
                    <rect x={x + 2} y={GROUND_Y - Math.min(20, bodyH * 0.45)} width={Math.max(8, w - 4)} height={Math.min(18, bodyH * 0.4)} fill="#F1F5F9" stroke={strokeColor} strokeWidth="1" />
                    {/* Pitched Canopy Fascia */}
                    <polygon
                      points={`${x - 3},${yBodyTop} ${x + w / 2},${yRoofTop} ${x + w + 3},${yBodyTop}`}
                      fill={item.color}
                      fillOpacity={item.isCut ? 0.85 : 0.35}
                      stroke={strokeColor}
                      strokeWidth={item.isCut ? 1.5 : 1}
                      strokeDasharray={strokeDash}
                    />
                  </g>
                )}

                {/* Gates / Welcome Portals */}
                {item.kind === "gate" && (
                  <g>
                    <rect x={x} y={yRoofTop} width={Math.max(8, w * 0.14)} height={bodyH + roofH} fill="#1E293B" stroke={strokeColor} strokeWidth={1.4} />
                    <rect x={x + w - Math.max(8, w * 0.14)} y={yRoofTop} width={Math.max(8, w * 0.14)} height={bodyH + roofH} fill="#1E293B" stroke={strokeColor} strokeWidth={1.4} />
                    <rect x={x} y={yRoofTop} width={w} height={Math.max(14, roofH + 6)} fill={item.color} fillOpacity={0.9} stroke="#0F172A" strokeWidth={1.4} rx="2" />
                  </g>
                )}

                {/* Tents, Hangars, Seating, Power & Light Structures */}
                {item.kind === "structure" && (
                  <g>
                    {item.subtype === "german_hangar" || item.subtype === "pagoda_tent" ? (
                      <>
                        <rect x={x} y={yBodyTop} width={w} height={bodyH} fill="#F8FAFC" stroke={strokeColor} strokeWidth={item.isCut ? 1.8 : 1} strokeDasharray={strokeDash} />
                        <polygon
                          points={`${x - 4},${yBodyTop} ${x + w / 2},${yRoofTop} ${x + w + 4},${yBodyTop}`}
                          fill={item.isCut ? "#E2E8F0" : "#F1F5F9"}
                          stroke={strokeColor}
                          strokeWidth={item.isCut ? 1.8 : 1}
                          strokeDasharray={strokeDash}
                        />
                      </>
                    ) : item.subtype === "lights_tree" ? (
                      <>
                        <line x1={x + w / 2} y1={yRoofTop} x2={x + w / 2} y2={GROUND_Y} stroke="#334155" strokeWidth="2.5" />
                        <line x1={x + w / 2 - 12} y1={yRoofTop + 4} x2={x + w / 2 + 12} y2={yRoofTop + 4} stroke="#D97706" strokeWidth="2.5" />
                        <circle cx={x + w / 2 - 10} cy={yRoofTop + 4} r="3" fill="#F59E0B" />
                        <circle cx={x + w / 2 + 10} cy={yRoofTop + 4} r="3" fill="#F59E0B" />
                      </>
                    ) : (
                      <rect
                        x={x}
                        y={yRoofTop}
                        width={w}
                        height={bodyH + roofH}
                        fill="#F1F5F9"
                        stroke={item.color}
                        strokeWidth={item.isCut ? 1.8 : 1}
                        strokeDasharray={strokeDash}
                        rx="2"
                      />
                    )}
                  </g>
                )}

                {/* Skybridge Overpass */}
                {item.kind === "bridge" && (
                  <g>
                    <rect x={x + w * 0.14} y={yPlinthTop} width={10} height={plinthH} fill="#334155" />
                    <rect x={x + w * 0.86 - 10} y={yPlinthTop} width={10} height={plinthH} fill="#334155" />
                    <rect x={x} y={yBodyTop} width={w} height={bodyH} fill="url(#lightTrussWeb)" stroke="#0F172A" strokeWidth={1.6} />
                  </g>
                )}

                {/* Engineering Callout Tag */}
                {showDimensions && (
                  <g>
                    <text
                      x={x + w / 2}
                      y={Math.max(52, yRoofTop - 8)}
                      textAnchor="middle"
                      fill={item.isCut ? "#0F172A" : "#64748B"}
                      fontSize="9.5"
                      fontWeight={item.isCut ? "800" : "600"}
                    >
                      {item.label} ({item.totalHeightFt}ft)
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* Bottom Sliced Items Strip */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-[11px]">
          <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
            Elements on Cut Line:
          </span>
          {slice.items.filter((i) => i.isCut).length === 0 ? (
            <span className="text-slate-400">None directly sliced (showing nearby background projection)</span>
          ) : (
            slice.items
              .filter((i) => i.isCut)
              .map((item) => (
                <span
                  key={`pill-${item.id}`}
                  className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-800 font-semibold"
                >
                  {item.label} · {item.spanFt}w × {item.totalHeightFt}h ft
                </span>
              ))
          )}
        </div>
      </div>
    </div>
  );
}
