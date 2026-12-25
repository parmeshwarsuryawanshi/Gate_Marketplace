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
import { computeElevationProjection } from "@/lib/event-planner/cad-projection";

interface CadElevationViewProps {
  stalls: CadStallItem[];
  stages: CadStageItem[];
  roads: CadRoadItem[];
  gates: CadGateItem[];
  decorations: CadDecorItem[];
  bridges: CadBridgeItem[];
  venueWidthFt: number;
  venueLengthFt: number;
  groundName: string;
}

export function CadElevationView({
  stalls,
  stages,
  roads,
  gates,
  decorations,
  bridges,
  venueWidthFt,
  venueLengthFt,
  groundName,
}: CadElevationViewProps) {
  const [elevationSide, setElevationSide] = useState<"north" | "south" | "east" | "west">("north");
  const [showDimensions, setShowDimensions] = useState<boolean>(true);
  const [showLightingRig, setShowLightingRig] = useState<boolean>(true);

  const projection = useMemo(
    () =>
      computeElevationProjection({
        side: elevationSide,
        venueWidthFt,
        venueLengthFt,
        stalls,
        stages,
        roads,
        gates,
        decorations,
        bridges,
      }),
    [elevationSide, venueWidthFt, venueLengthFt, stalls, stages, roads, gates, decorations, bridges]
  );

  const DRAW_LEFT = 80;
  const DRAW_WIDTH = 940;
  const GROUND_Y = 365;
  const MAX_HEIGHT_PX = 295;
  const pxPerFtX = DRAW_WIDTH / Math.max(40, projection.facadeSpanFt);
  const pxPerFtY = MAX_HEIGHT_PX / Math.max(24, projection.maxHeightFt);

  const sideTitles: Record<"north" | "south" | "east" | "west", string> = {
    north: "North Elevation (Front Arrival View)",
    south: "South Elevation (Rear & Stage Back)",
    east: "East Elevation (Right Wing Profile)",
    west: "West Elevation (Left Wing Profile)",
  };

  return (
    <div className="flex-1 p-4 lg:p-6 bg-slate-50 text-slate-900 min-h-[640px] flex flex-col space-y-4">
      {/* ELEVATION SELECTOR TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-700 mr-1">Facade Side:</span>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
            {(["north", "east", "south", "west"] as const).map((side) => (
              <button
                key={side}
                type="button"
                onClick={() => setElevationSide(side)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition cursor-pointer ${
                  elevationSide === side
                    ? "bg-[#E23744] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                {side} Facade
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 hover:text-slate-950 font-medium">
            <input
              type="checkbox"
              checked={showLightingRig}
              onChange={(e) => setShowLightingRig(e.target.checked)}
              className="accent-[#E23744] rounded"
            />
            <span className="text-[11px]">Truss &amp; Lighting Rigs</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 hover:text-slate-950 font-medium">
            <input
              type="checkbox"
              checked={showDimensions}
              onChange={(e) => setShowDimensions(e.target.checked)}
              className="accent-[#E23744] rounded"
            />
            <span className="text-[11px]">Height Datums</span>
          </label>
        </div>
      </div>

      {/* ELEVATION DRAWING CANVAS */}
      <div className="relative flex-1 rounded-2xl border border-slate-200 bg-white p-4 lg:p-6 overflow-x-auto shadow-xs flex flex-col justify-between gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold uppercase">
              {elevationSide} ELEVATION
            </span>
            <span className="font-bold text-slate-800">{groundName}</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-600">{sideTitles[elevationSide]}</span>
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            Facade Span: {projection.facadeSpanFt} ft · {projection.items.length} structures projected
          </span>
        </div>

        <svg
          viewBox="0 0 1120 460"
          className="w-full max-w-[1120px] h-auto select-none font-sans mx-auto"
          style={{ minWidth: "820px" }}
        >
          <defs>
            <pattern id="elevTruss" width="16" height="16" patternUnits="userSpaceOnUse">
              <path d="M0 16 L8 0 L16 16 Z" fill="none" stroke="#334155" strokeWidth="1" opacity="0.55" />
            </pattern>
            <linearGradient id="lightSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
          </defs>

          <rect x={DRAW_LEFT} y="35" width={DRAW_WIDTH} height={GROUND_Y - 35} fill="url(#lightSky)" stroke="#E2E8F0" strokeWidth="1" />

          {/* Vertical Height Datums */}
          {[0, 4, 10, 16, 20, 26]
            .filter((ft) => ft <= projection.maxHeightFt)
            .map((ft) => {
              const yPos = GROUND_Y - ft * pxPerFtY;
              return (
                <g key={`elev-datum-${ft}`}>
                  <line
                    x1={DRAW_LEFT}
                    y1={yPos}
                    x2={DRAW_LEFT + DRAW_WIDTH}
                    y2={yPos}
                    stroke={ft === 0 ? "#0F172A" : "#E2E8F0"}
                    strokeWidth={ft === 0 ? 2.5 : 1}
                    strokeDasharray={ft === 0 ? undefined : "5 4"}
                  />
                  {showDimensions && (
                    <>
                      <text x={DRAW_LEFT - 8} y={yPos + 3} textAnchor="end" fill="#475569" fontSize="10" fontFamily="monospace" fontWeight="700">
                        +{ft}ft
                      </text>
                      <text x={DRAW_LEFT + DRAW_WIDTH + 8} y={yPos + 3} textAnchor="start" fill="#64748B" fontSize="9.5" fontFamily="monospace">
                        {ft === 0 ? "FGL (0ft)" : ft === 4 ? "DECK" : ft === 10 ? "BOOTH" : ft === 16 ? "PORTAL" : "TRUSS TOP"}
                      </text>
                    </>
                  )}
                </g>
              );
            })}

          {/* Ground Baseline Band */}
          <rect x={DRAW_LEFT} y={GROUND_Y} width={DRAW_WIDTH} height="24" fill="#F1F5F9" />
          <line x1={DRAW_LEFT} y1={GROUND_Y} x2={DRAW_LEFT + DRAW_WIDTH} y2={GROUND_Y} stroke="#0F172A" strokeWidth="2.5" />

          {/* Projected Real Venue Structures (Far -> Near) */}
          {projection.items.map((item) => {
            const x = DRAW_LEFT + item.startFt * pxPerFtX;
            const w = Math.max(16, item.spanFt * pxPerFtX);
            const plinthH = item.plinthFt * pxPerFtY;
            const bodyH = item.bodyHeightFt * pxPerFtY;
            const roofH = item.roofHeightFt * pxPerFtY;

            const yPlinthTop = GROUND_Y - plinthH;
            const yBodyTop = yPlinthTop - bodyH;
            const yRoofTop = yBodyTop - roofH;

            // Depth fade so front-row elements stay bold while back-row structures stay readable
            const depthOpacity = Math.max(0.35, 1 - item.depthFromFaceFt / 260);
            const isForeground = item.depthFromFaceFt <= 35;

            return (
              <g key={`elev-${item.id}`} opacity={depthOpacity}>
                {/* Plinth */}
                {plinthH > 1 && (
                  <rect
                    x={x}
                    y={yPlinthTop}
                    width={w}
                    height={plinthH}
                    fill="#1E293B"
                    stroke="#0F172A"
                    strokeWidth="1.2"
                  />
                )}

                {/* Gate Welcome Arch Portal */}
                {item.kind === "gate" && (
                  <g>
                    <rect x={x} y={yRoofTop} width={Math.max(10, w * 0.14)} height={bodyH + roofH} fill="#0F172A" rx="2" />
                    <rect x={x + w - Math.max(10, w * 0.14)} y={yRoofTop} width={Math.max(10, w * 0.14)} height={bodyH + roofH} fill="#0F172A" rx="2" />
                    <rect x={x - 2} y={yRoofTop} width={w + 4} height={Math.max(16, roofH + 6)} fill={item.color} stroke="#0F172A" strokeWidth="1.2" rx="3" />
                    <text x={x + w / 2} y={yRoofTop + Math.max(11, roofH / 2 + 4)} textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800">
                      {item.label}
                    </text>
                  </g>
                )}

                {/* Stage Tower, LED Backdrop & Overhead Truss */}
                {item.kind === "stage" && (
                  <g>
                    <rect x={x + 2} y={yRoofTop} width={Math.min(12, w * 0.12)} height={bodyH + roofH} fill="url(#elevTruss)" stroke="#0F172A" strokeWidth="1.2" />
                    <rect x={x + w - Math.min(12, w * 0.12) - 2} y={yRoofTop} width={Math.min(12, w * 0.12)} height={bodyH + roofH} fill="url(#elevTruss)" stroke="#0F172A" strokeWidth="1.2" />
                    <rect x={x + w * 0.15} y={yBodyTop + 6} width={w * 0.7} height={Math.max(22, bodyH - 12)} fill="#1E293B" stroke="#0F172A" strokeWidth="1.2" rx="3" />
                    {showLightingRig && (
                      <>
                        <rect x={x - 4} y={yRoofTop} width={w + 8} height={Math.max(10, roofH)} fill="url(#elevTruss)" stroke="#E23744" strokeWidth="1.4" />
                        <text x={x + w / 2} y={yBodyTop + bodyH / 2} textAnchor="middle" fill="#F8FAFC" fontSize="9.5" fontWeight="700">
                          {item.label}
                        </text>
                      </>
                    )}
                  </g>
                )}

                {/* Stall Booth Facade */}
                {item.kind === "stall" && (
                  <g>
                    <rect x={x} y={yBodyTop} width={w} height={bodyH} fill="#FFFFFF" stroke={isForeground ? "#0F172A" : "#94A3B8"} strokeWidth="1.2" />
                    <rect x={x + 2} y={GROUND_Y - 16} width={Math.max(6, w - 4)} height={16} fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="0.8" />
                    <polygon
                      points={`${x - 2},${yBodyTop} ${x + w / 2},${yRoofTop} ${x + w + 2},${yBodyTop}`}
                      fill={item.color}
                      fillOpacity={0.82}
                      stroke="#0F172A"
                      strokeWidth="1"
                    />
                  </g>
                )}

                {/* Tents, Hangars, Seating & Utilities */}
                {item.kind === "structure" && (
                  <g>
                    {item.subtype === "german_hangar" || item.subtype === "pagoda_tent" ? (
                      <>
                        <rect x={x} y={yBodyTop} width={w} height={bodyH} fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.4" />
                        <polygon
                          points={`${x - 3},${yBodyTop} ${x + w / 2},${yRoofTop} ${x + w + 3},${yBodyTop}`}
                          fill="#E2E8F0"
                          stroke="#0F172A"
                          strokeWidth="1.4"
                        />
                      </>
                    ) : item.subtype === "lights_tree" ? (
                      showLightingRig && (
                        <>
                          <line x1={x + w / 2} y1={yRoofTop} x2={x + w / 2} y2={GROUND_Y} stroke="#334155" strokeWidth="2" />
                          <circle cx={x + w / 2} cy={yRoofTop + 3} r="5" fill="#F59E0B" />
                        </>
                      )
                    ) : (
                      <rect x={x} y={yRoofTop} width={w} height={bodyH + roofH} fill="#F8FAFC" stroke={item.color} strokeWidth="1.2" rx="2" />
                    )}
                  </g>
                )}

                {/* Skybridge Profile */}
                {item.kind === "bridge" && (
                  <g>
                    <rect x={x + w * 0.12} y={yPlinthTop} width={10} height={plinthH} fill="#334155" />
                    <rect x={x + w * 0.88 - 10} y={yPlinthTop} width={10} height={plinthH} fill="#334155" />
                    <rect x={x} y={yBodyTop} width={w} height={bodyH} fill="url(#elevTruss)" stroke="#0F172A" strokeWidth="1.4" />
                  </g>
                )}

                {/* Height Label on taller/foreground structures */}
                {showDimensions && (isForeground || item.kind === "stage" || item.kind === "gate" || item.subtype === "german_hangar") && (
                  <text
                    x={x + w / 2}
                    y={Math.max(50, yRoofTop - 6)}
                    textAnchor="middle"
                    fill="#0F172A"
                    fontSize="9"
                    fontWeight="700"
                  >
                    {item.kind !== "gate" ? `${item.label} · ${item.totalHeightFt}ft` : `${item.totalHeightFt}ft`}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 border-t border-slate-100 pt-2">
          <span>
            Auto-projected live from 2D Plan elements facing the <strong className="text-slate-800 uppercase">{elevationSide}</strong> side.
          </span>
          <span className="font-mono">
            Scale Span: {projection.facadeSpanFt} ft · Max Clear Height: {projection.maxHeightFt} ft
          </span>
        </div>
      </div>
    </div>
  );
}
