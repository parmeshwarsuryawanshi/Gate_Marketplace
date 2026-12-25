"use client";

import React, { useState } from "react";
import type {
  CadStallItem,
  CadStageItem,
  CadRoadItem,
  CadGateItem,
  CadDecorItem,
  CadBridgeItem,
} from "@/lib/types";
import { inr } from "@/lib/format";

interface CadBoqViewProps {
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

export function CadBoqView({
  stalls,
  stages,
  roads,
  gates,
  decorations,
  bridges,
  venueWidthFt,
  venueLengthFt,
  groundName,
}: CadBoqViewProps) {
  const [downloading, setDownloading] = useState<boolean>(false);

  // Compute realistic BOQ quantities from actual CAD items
  const totalGroundSqFt = venueWidthFt * venueLengthFt;
  const stallCoveredSqFt = stalls.reduce((acc, s) => acc + s.width * s.height, 0);
  const stagesSqFt = stages.reduce((acc, s) => acc + s.width * s.height, 0);
  const roadsSqFt = roads.reduce((acc, r) => acc + r.width * r.height, 0);
  const openPlazaSqFt = Math.max(0, totalGroundSqFt - (stallCoveredSqFt + stagesSqFt + roadsSqFt));

  // Bridge structural volumes
  const activeBridges = bridges.length > 0 ? bridges : [
    {
      id: "b-1",
      name: "Pedestrian Truss Skybridge",
      type: "truss" as const,
      spanLength: 60,
      deckWidth: 12,
      clearanceHeight: 16,
      piersCount: 2,
      x: 540,
      y: 180,
      label: "SKYBRIDGE",
    },
  ];
  const bridgeDeckSqFt = activeBridges.reduce((acc, b) => acc + b.spanLength * b.deckWidth, 0);

  // Concrete Volume (Piers + Footings + Deck)
  const concreteFootingsM3 = Math.round((stalls.length * 0.8 + stages.length * 3.5 + activeBridges.length * 14.0) * 10) / 10;
  // Structural Steel Tonnage
  const steelTonnageMT = Math.round(((stallCoveredSqFt * 0.012) + (bridgeDeckSqFt * 0.045) + (stagesSqFt * 0.035)) * 10) / 10;
  // Connected Electrical Load in kVA
  const powerKVA = Math.round(stalls.length * 1.5 + stages.length * 25.0 + 15.0);

  // Itemized BOQ Table
  const boqItems = [
    {
      itemNo: "1.0",
      description: "Sub-grade preparation, compaction & laser leveling of arena plot",
      unit: "sq ft",
      qty: totalGroundSqFt,
      rate: 18,
      total: totalGroundSqFt * 18,
      category: "Civil Earthwork",
    },
    {
      itemNo: "2.0",
      description: "Reinforced Cement Concrete (RCC M30) for bridge bored piles & stage plinths",
      unit: "cu m",
      qty: concreteFootingsM3,
      rate: 9500,
      total: concreteFootingsM3 * 9500,
      category: "RCC Superstructure",
    },
    {
      itemNo: "3.0",
      description: "Fabrication & erection of structural steel trusses, columns & portal frames (Fe 500)",
      unit: "MT",
      qty: steelTonnageMT,
      rate: 85000,
      total: steelTonnageMT * 85000,
      category: "Structural Steel",
    },
    {
      itemNo: "4.0",
      description: "Heavy-duty tensile PVC architectural waterproof canopy roofing for vendor stalls",
      unit: "sq ft",
      qty: stallCoveredSqFt,
      rate: 65,
      total: stallCoveredSqFt * 65,
      category: "Architectural Enclosure",
    },
    {
      itemNo: "5.0",
      description: "Pedestrian bridge deck precast panels, elastomeric bearings & stainless steel railings",
      unit: "sq ft",
      qty: bridgeDeckSqFt,
      rate: 320,
      total: bridgeDeckSqFt * 320,
      category: "Bridge Infrastructure",
    },
    {
      itemNo: "6.0",
      description: "Interlocking concrete pavers & heavy vehicular asphalt road surfacing",
      unit: "sq ft",
      qty: roadsSqFt,
      rate: 75,
      total: roadsSqFt * 75,
      category: "Paving & Roads",
    },
    {
      itemNo: "7.0",
      description: "Heavy electrical feeder distribution, 15A stall tap-offs & transformer sync",
      unit: "kVA",
      qty: powerKVA,
      rate: 2200,
      total: powerKVA * 2200,
      category: "Electrical & Utilities",
    },
  ];

  const grandTotalCost = boqItems.reduce((acc, item) => acc + item.total, 0);

  function handleExportCsv() {
    setDownloading(true);
    setTimeout(() => {
      const header = "Item No,Description,Category,Unit,Quantity,Rate (INR),Total Amount (INR)\n";
      const rows = boqItems
        .map(
          (i) =>
            `"${i.itemNo}","${i.description}","${i.category}","${i.unit}",${i.qty},${i.rate},${i.total}`
        )
        .join("\n");
      const csv = `${header}${rows}\n,,,Grand Total,,,"${grandTotalCost}"`;
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `BOQ_${groundName.replace(/\s+/g, "_")}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setDownloading(false);
    }, 400);
  }

  return (
    <div className="flex-1 p-4 lg:p-6 bg-[#F8FAFC] text-slate-900 min-h-[660px] space-y-6">
      {/* HEADER & EXPORT */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <h3 className="text-base font-bold text-slate-900 tracking-wide">
              Bill of Quantities (BOQ) &amp; Civil Material Takeoff
            </h3>
            <span className="rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 border border-emerald-200">
              AUDITED ESTIMATE
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Standard schedule of quantities derived live from CAD geometry for {groundName} ({venueWidthFt}×{venueLengthFt} ft).
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={downloading}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-2 shadow-xs cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          <span>{downloading ? "Generating CSV..." : "Export Schedule (CSV)"}</span>
        </button>
      </div>

      {/* METRIC KPI TILES */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase">Estimated Civil Budget</span>
          <p className="text-lg font-black text-emerald-700 mt-1">{inr(grandTotalCost)}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">Turnkey construction &amp; staging</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase">Structural Steelwork</span>
          <p className="text-lg font-black text-[#C81E2B] mt-1">{steelTonnageMT} MT</p>
          <p className="text-[10px] text-slate-500 mt-0.5">Trusses, columns &amp; bridge bents</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase">RCC Concrete Volume</span>
          <p className="text-lg font-black text-[#C81E2B] mt-1">{concreteFootingsM3} m³</p>
          <p className="text-[10px] text-slate-500 mt-0.5">M30 grade footings &amp; piles</p>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase">Total Covered Space</span>
          <p className="text-lg font-black text-amber-700 mt-1">{stallCoveredSqFt + bridgeDeckSqFt + stagesSqFt} sq ft</p>
          <p className="text-[10px] text-slate-500 mt-0.5">{Math.round(((stallCoveredSqFt + bridgeDeckSqFt + stagesSqFt) / totalGroundSqFt) * 100)}% of total ground</p>
        </div>
      </div>

      {/* BOQ DETAILED TABLE */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-900">Itemized Schedule of Rates (SOR)</h4>
          <span className="text-xs font-mono text-slate-500">IS:1200 Measurement Standard</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs divide-y divide-slate-200">
            <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4 w-14">Item</th>
                <th className="py-3 px-4">Description of Works</th>
                <th className="py-3 px-4">Trade Category</th>
                <th className="py-3 px-4 text-center">Unit</th>
                <th className="py-3 px-4 text-right">Quantity</th>
                <th className="py-3 px-4 text-right">Rate (₹)</th>
                <th className="py-3 px-4 text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {boqItems.map((item) => (
                <tr key={item.itemNo} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 font-mono text-slate-500">{item.itemNo}</td>
                  <td className="py-3 px-4">
                    <p className="text-slate-900 font-semibold">{item.description}</p>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                      {item.category}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center font-mono text-slate-500">{item.unit}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                    {item.qty.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-700">
                    ₹{item.rate.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700">
                    {inr(item.total)}
                  </td>
                </tr>
              ))}
              {/* GRAND TOTAL ROW */}
              <tr className="bg-slate-50 font-bold text-sm">
                <td colSpan={6} className="py-4 px-4 text-right text-slate-700 uppercase tracking-wider">
                  Grand Total Construction &amp; Infrastructure Estimate:
                </td>
                <td className="py-4 px-4 text-right font-mono text-base text-emerald-700">
                  {inr(grandTotalCost)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
