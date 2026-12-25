"use client";

import { useState, useMemo, useEffect } from "react";
import { inr } from "@/lib/format";
import { seatsLeft, stallSlots, usedCategory } from "@/lib/inventory";
import type { MarketEvent } from "@/lib/types";
import type { FullEventPlanData } from "@/lib/event-planner/types";
import {
  buildUnifiedPlanForMarketEvent,
  findLayoutItemIdForPick,
  matchSlotPickFromLayoutItem,
} from "@/lib/event-planner/website-sync";
import { PublicInteractiveMap } from "./event-planner/public-interactive-map";
import { useMarket } from "./market-provider";

export type StallPick = { stallTypeId: string; number: string };

export function FloorMap({
  event,
  selected,
  onSelect,
}: {
  event: MarketEvent;
  selected: StallPick | null;
  onSelect: (pick: StallPick) => void;
}) {
  const { state } = useMarket();
  const [viewMode, setViewMode] = useState<"plan" | "table" | "list">("plan");
  const [tableSearch, setTableSearch] = useState("");
  const [linkedPlanData, setLinkedPlanData] = useState<FullEventPlanData | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/event-planner?slug=${encodeURIComponent(event.slug)}`)
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.plan) {
          setLinkedPlanData(data.data || data);
        }
      })
      .catch(() => {
        // Fallback smoothly to synchronous event layout calculation
      });
    return () => {
      active = false;
    };
  }, [event.slug]);

  const unifiedPlanData = useMemo(
    () => buildUnifiedPlanForMarketEvent(event, { state, linkedPlanData }),
    [event, state, linkedPlanData]
  );

  const selectedLayoutItemId = useMemo(
    () => findLayoutItemIdForPick(selected, unifiedPlanData.items),
    [selected, unifiedPlanData.items]
  );

  // Check if event has custom CAD stalls
  const hasCadStalls = Boolean(
    unifiedPlanData.items.some((i) => i.kind === "stall")
  );

  // Flatten all slots for Table & Plan views
  const allFlattenedSlots = useMemo(() => {
    return event.stallTypes.flatMap((stall) => {
      const slots = stallSlots(event, stall, state);
      const categoryCount = usedCategory(event, stall.id, state.profile.category, state);
      const categoryFull = categoryCount >= stall.maxPerCategory;

      return slots.map((slot) => {
        const isSelected = selected?.stallTypeId === stall.id && selected.number === slot.number;
        const isBlocked = slot.state === "blocked";
        const isCategoryMismatch =
          slot.state === "category_reserved" &&
          slot.reservedForCategory &&
          slot.reservedForCategory !== state.profile.category;
        const locked =
          isBlocked ||
          slot.state === "booked" ||
          isCategoryMismatch ||
          (slot.state === "open" && categoryFull);

        // Find CAD stall counterpart if available
        const cad = event.floorLayout?.cadStalls?.find(
          (c) => c.code === slot.label || c.code === slot.number
        );

        return {
          stallTypeId: stall.id,
          stallName: stall.name,
          stallCode: stall.code,
          slotNumber: slot.number,
          label: slot.label,
          price: stall.price,
          size: cad ? cad.sizeLabel : stall.size,
          width: cad ? cad.width : 10,
          height: cad ? cad.height : 10,
          x: cad ? cad.x : 0,
          y: cad ? cad.y : 0,
          zoneColor: cad ? cad.zoneColor : "#0F172A",
          state: slot.state,
          locked,
          isSelected,
          businessName: slot.businessName,
          reservedForCategory: slot.reservedForCategory,
          power: stall.power,
          food: stall.food,
        };
      });
    });
  }, [event, state, selected]);

  // Filtered slots for Table view
  const filteredSlots = useMemo(() => {
    if (!tableSearch.trim()) return allFlattenedSlots;
    const q = tableSearch.toLowerCase();
    return allFlattenedSlots.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.stallName.toLowerCase().includes(q) ||
        s.size.toLowerCase().includes(q) ||
        (s.businessName && s.businessName.toLowerCase().includes(q))
    );
  }, [allFlattenedSlots, tableSearch]);

  return (
    <div className="rounded-3xl border border-[#E2E8F0] bg-white p-4 sm:p-6 shadow-sm flex flex-col gap-4">
      {/* 1. Header with FCFS and View Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#E23744] ring-4 ring-red-100" />
            <h2 className="font-extrabold text-2xl text-[#0F172A] tracking-tight">Pick a Stall on Floor Map</h2>
            {event.fcfsEnabled ? (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#059669] border border-emerald-200">
                ⚡ FCFS Instant Booking
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Bidirectional booking map. Tap any open slot on the visual CAD canvas, or pick from the Table or List views.
          </p>
        </div>

        {/* 3-View Mode Switcher */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 border border-[#E2E8F0] self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("plan")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              viewMode === "plan"
                ? "bg-white text-[#E23744] shadow-xs"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            <span>📐 Plan View</span>
            {hasCadStalls && (
              <span className="text-[9px] bg-red-100 text-[#E23744] px-1.5 py-0.2 rounded font-mono">CAD</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              viewMode === "table"
                ? "bg-white text-[#E23744] shadow-xs"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            <span>📊 Table View</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              viewMode === "list"
                ? "bg-white text-[#E23744] shadow-xs"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            <span>🗂️ Row Grid</span>
          </button>
        </div>
      </div>

      {/* 2. Status Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs bg-slate-50 p-2.5 rounded-xl border border-[#E2E8F0]">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
          <Legend swatch="border border-[#E2E8F0] bg-white" label="Open / Available" />
          <Legend swatch="bg-[#E23744] text-white" label="Your Selection" />
          <Legend swatch="bg-[#0F172A] text-white" label="Category Reserved" />
          <Legend swatch="bg-slate-200 text-slate-500" label="Booked / Sold Out" />
          <Legend swatch="bg-[#059669] text-white" label="Already Yours" />
        </div>

        {selected && (
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-xs text-[#0F172A]">
              Selected: <span className="text-[#E23744]">{selected.number}</span>
            </span>
          </div>
        )}
      </div>

      {/* 3. VIEW 1: SINGLE UNIFIED INTERACTIVE 2D VENUE MAP */}
      {viewMode === "plan" && (
        <PublicInteractiveMap
          plan={unifiedPlanData.plan}
          items={unifiedPlanData.items}
          selectedStallId={selectedLayoutItemId}
          onSelectStall={(item) => {
            const slotPick = matchSlotPickFromLayoutItem(event, item, state);
            if (!slotPick) return;
            const matchSlot = allFlattenedSlots.find(
              (s) => s.stallTypeId === slotPick.stallTypeId && s.slotNumber === slotPick.number
            );
            if (matchSlot?.locked) return;
            onSelect(slotPick);
          }}
          mode="stalls"
          theme="light"
        />
      )}

      {/* 4. VIEW 2: TABLE VIEW (SPREADSHEET DATA GRID) */}
      {viewMode === "table" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <input
              type="text"
              placeholder="Search by stall code, size, or vendor..."
              value={tableSearch}
              onChange={(e) => setTableSearch(e.target.value)}
              className="max-w-xs rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs text-[#0F172A] outline-none focus:border-[#E23744]"
            />
            <span className="text-xs font-bold text-[#64748B]">
              Showing {filteredSlots.length} of {allFlattenedSlots.length} Stalls
            </span>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] overflow-hidden bg-white shadow-xs">
            <table className="w-full text-left text-xs text-[#0F172A] border-collapse">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-extrabold border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4">Stall Slot</th>
                  <th className="py-3 px-4">Zone / Row</th>
                  <th className="py-3 px-4">Dimensions</th>
                  <th className="py-3 px-4">Booking Fee</th>
                  <th className="py-3 px-4">Amenities</th>
                  <th className="py-3 px-4">Availability</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredSlots.map((slot) => (
                  <tr
                    key={`${slot.stallTypeId}-${slot.slotNumber}`}
                    onClick={() => {
                      if (!slot.locked) {
                        onSelect({ stallTypeId: slot.stallTypeId, number: slot.slotNumber });
                      }
                    }}
                    className={`hover:bg-slate-50 transition cursor-pointer ${
                      slot.isSelected ? "bg-red-50/70 border-l-4 border-[#E23744]" : ""
                    }`}
                  >
                    <td className="py-2.5 px-4 font-black text-sm text-[#0F172A]">{slot.label}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-600">{slot.stallName}</td>
                    <td className="py-2.5 px-4 font-mono font-bold text-slate-700">{slot.size}</td>
                    <td className="py-2.5 px-4 font-extrabold text-[#E23744]">{inr(slot.price)}</td>
                    <td className="py-2.5 px-4 text-[11px] text-slate-500">
                      {slot.power ? "⚡ Power" : "Standard"} · {slot.food ? "🍲 Food" : "General"}
                    </td>
                    <td className="py-2.5 px-4">
                      {slot.locked ? (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-bold uppercase text-[9px]">
                          Booked / Unavailable
                        </span>
                      ) : slot.isSelected ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-[#E23744] font-bold uppercase text-[9px]">
                          Selected ✓
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#059669] font-bold uppercase text-[9px] border border-emerald-200">
                          Available
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={slot.locked}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!slot.locked) {
                            onSelect({ stallTypeId: slot.stallTypeId, number: slot.slotNumber });
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-xs ${
                          slot.locked
                            ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                            : slot.isSelected
                            ? "bg-[#E23744] text-white"
                            : "bg-slate-900 text-white hover:bg-black"
                        }`}
                      >
                        {slot.isSelected ? "Selected ✓" : slot.locked ? "Unavailable" : "Select Slot →"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. VIEW 3: LIST VIEW (STANDARD ROW GRID) */}
      {viewMode === "list" && (
        <div className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-slate-50/70 p-3 sm:p-4">
          <div className="mx-auto max-w-md rounded-t-[2rem] border border-b-0 border-[#E2E8F0] bg-slate-50 px-4 py-2 text-center text-[11px] tracking-[0.16em] text-slate-500 uppercase font-bold">
            {event.floorLayout?.walkwayLabel || "Central Visitor Walkway"}
          </div>

          {event.stallTypes.map((stall) => {
            const slots = stallSlots(event, stall, state);
            const open = seatsLeft(event, stall, state);
            const categoryCount = usedCategory(event, stall.id, state.profile.category, state);
            const categoryFull = categoryCount >= stall.maxPerCategory;

            return (
              <section key={stall.id} aria-label={`${stall.name}, ${inr(stall.price)}`}>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    {stall.name}
                    <span className="font-normal text-slate-500"> · {stall.size}</span>
                  </h3>
                  <p className="text-sm">
                    <span className="font-bold text-[#E23744]">{inr(stall.price)}</span>
                    <span className="text-slate-500"> · {open > 0 ? `${open} open` : "full"}</span>
                  </p>
                </div>

                <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10">
                  {slots.map((slot) => {
                    const isSelected = selected?.stallTypeId === stall.id && selected.number === slot.number;
                    const isBlocked = slot.state === "blocked";
                    const isCategoryMismatch =
                      slot.state === "category_reserved" &&
                      slot.reservedForCategory &&
                      slot.reservedForCategory !== state.profile.category;
                    const locked =
                      isBlocked ||
                      slot.state === "booked" ||
                      isCategoryMismatch ||
                      (slot.state === "open" && categoryFull);

                    return (
                      <button
                        key={slot.number}
                        type="button"
                        disabled={locked}
                        aria-pressed={isSelected}
                        onClick={() => {
                          if (locked) return;
                          onSelect({ stallTypeId: stall.id, number: slot.number });
                        }}
                        className={`relative flex h-11 items-center justify-center rounded-xl text-xs font-extrabold transition shadow-2xs ${
                          locked
                            ? "cursor-not-allowed bg-slate-200 text-slate-400 line-through"
                            : isSelected
                            ? "bg-[#E23744] text-white shadow-xs ring-2 ring-red-400"
                            : slot.state === "yours"
                            ? "bg-[#059669] text-white"
                            : "border border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#E23744]"
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded ${swatch}`} />
      <span>{label}</span>
    </span>
  );
}
