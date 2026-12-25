"use client";

import React, { useMemo } from "react";
import type {
  CadStallItem,
  CadStageItem,
  CadRoadItem,
  CadGateItem,
  CadDecorItem,
  CadBridgeItem,
} from "@/lib/types";
import { computeEventOpsMetrics } from "@/lib/event-planner/cad-projection";

interface CadStructuralViewProps {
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

export function CadStructuralView({
  stalls,
  stages,
  roads,
  gates,
  decorations,
  bridges,
  venueWidthFt,
  venueLengthFt,
  groundName,
}: CadStructuralViewProps) {
  const ops = useMemo(
    () =>
      computeEventOpsMetrics({
        venueWidthFt,
        venueLengthFt,
        stalls,
        stages,
        roads,
        gates,
        decorations,
      }),
    [venueWidthFt, venueLengthFt, stalls, stages, roads, gates, decorations]
  );

  const gridBaysX = Math.floor(venueWidthFt / 25);
  const gridBaysY = Math.floor(venueLengthFt / 25);
  const totalGridNodes = (gridBaysX + 1) * (gridBaysY + 1);
  const totalGroundSqFt = venueWidthFt * venueLengthFt;

  return (
    <div className="flex-1 p-4 lg:p-6 bg-slate-50 text-slate-900 min-h-[640px] space-y-5">
      {/* HEADER BANNER */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E23744]" />
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Event Crowd Safety, Rigging &amp; Utility Grid
            </h3>
            <span className="rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold px-2.5 py-0.5 border border-slate-200">
              {groundName}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Live capacity, emergency egress, stage rigging clearway, fire lane width, and power distribution computed from your 2D layout.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-[10px] text-slate-400 font-bold uppercase">25 ft Reference Grid</p>
            <p className="text-xs font-mono font-bold text-slate-900">
              {gridBaysX + 1}×{gridBaysY + 1} Lines ({totalGridNodes} Nodes)
            </p>
          </div>
        </div>
      </div>

      {/* KPI GRID: LIVE EVENT OPERATIONS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-[10px] font-bold uppercase text-slate-400">Comfortable Capacity</p>
          <p className="text-xl font-black text-slate-900 mt-1">
            {ops.totalCrowdCapacity.toLocaleString()} guests
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {ops.seatedCapacity} seated · {ops.standingCapacity} standing
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-[10px] font-bold uppercase text-slate-400">Gate Egress Clearance</p>
          <p className="text-xl font-black text-slate-900 mt-1">
            {ops.egressTimeMinutes} min
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {ops.entryGatesCount} entry · {ops.emergencyGatesCount} emergency exit
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-[10px] font-bold uppercase text-slate-400">Event Power Load</p>
          <p className="text-xl font-black text-slate-900 mt-1">
            {ops.requiredPowerKw} kW
          </p>
          <p className={`text-[11px] font-semibold mt-0.5 ${ops.powerBalanced ? "text-emerald-700" : "text-[#E23744]"}`}>
            {ops.availableGeneratorKw > 0
              ? `${ops.availableGeneratorKw} kW DG capacity (${ops.powerBalanced ? "OK" : "Add DG Bay"})`
              : "Mains / Tie-in estimated"}
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
          <p className="text-[10px] font-bold uppercase text-slate-400">Fire Lane &amp; Shelter</p>
          <p className="text-xl font-black text-slate-900 mt-1">
            {ops.minAisleWidthFt} ft min aisle
          </p>
          <p className={`text-[11px] font-semibold mt-0.5 ${ops.fireLaneCompliant ? "text-emerald-700" : "text-[#E23744]"}`}>
            {ops.fireLaneCompliant ? "Emergency Access Compliant" : "Needs >= 10ft aisle & 1 exit gate"}
          </p>
        </div>
      </div>

      {/* DETAILS GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Stage & Canopy Truss Rigging Schedule */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h4 className="text-sm font-bold text-slate-900">
              Stage Rigging, Canopies &amp; Skybridges
            </h4>
            <span className="text-[11px] font-mono text-slate-500">
              {ops.coveredCanopySqFt.toLocaleString()} / {totalGroundSqFt.toLocaleString()} sq ft covered
            </span>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {stages.map((st) => (
              <div key={st.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">{st.name}</p>
                  <p className="text-[11px] text-slate-500 uppercase">{st.type} stage · {st.width}×{st.height} ft</p>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[11px] font-bold text-slate-700">
                  Deck {st.deckHeightFt ?? 4}ft / Truss {st.trussHeightFt ?? 22}ft
                </span>
              </div>
            ))}
            {bridges.map((b) => (
              <div key={b.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">{b.name}</p>
                  <p className="text-[11px] text-slate-500">Span {b.spanLength} ft × Deck {b.deckWidth} ft ({b.piersCount} piers)</p>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-[11px] font-bold text-slate-700">
                  {b.clearanceHeight} ft clearway
                </span>
              </div>
            ))}
            {stages.length === 0 && bridges.length === 0 && (
              <p className="py-4 text-xs text-slate-400">
                No stages or overhead truss bridges placed yet. Add a stage or canopy structure in Plan View.
              </p>
            )}
          </div>
        </div>

        {/* Gates & Zones Readiness */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h4 className="text-sm font-bold text-slate-900">
              Access Gates &amp; Crowd Checkpoints ({gates.length})
            </h4>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
              ops.fireLaneCompliant
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-rose-50 text-[#E23744] border-rose-200"
            }`}>
              {ops.fireLaneCompliant ? "READY FOR OPS" : "REVIEW EXITS"}
            </span>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {gates.map((g) => (
              <div key={g.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">{g.name}</p>
                  <p className="text-[11px] text-slate-500">{g.width} ft wide clear opening · Arch {g.archHeightFt ?? 16} ft</p>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                  g.type === "emergency"
                    ? "bg-rose-50 text-[#E23744] border border-rose-200"
                    : "bg-slate-100 text-slate-700 border border-slate-200"
                }`}>
                  {g.type}
                </span>
              </div>
            ))}
            {gates.length === 0 && (
              <p className="py-4 text-xs text-slate-400">
                Add Entry and Emergency Fire Egress gates in Plan View to calculate throughput.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
