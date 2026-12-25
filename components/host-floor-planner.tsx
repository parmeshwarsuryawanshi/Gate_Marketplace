"use client";

import { useMarket } from "@/components/market-provider";
import { field } from "@/components/ui";
import { inr } from "@/lib/format";
import { rosterRows, seatsLeft, usedCategory } from "@/lib/inventory";
import { CATEGORIES, type Category, type FloorLayout, type MarketEvent, type SlotDetail, type StallType, type CadStallItem } from "@/lib/types";
import { CadFloorPlanner } from "@/components/cad-floor-planner";
import { useMemo, useState } from "react";

const VENUE_PRESETS: Record<
  "amanora_mall" | "society_lawn" | "corporate_techpark",
  { label: string; description: string; defaultWalkway: string }
> = {
  amanora_mall: {
    label: "Amanora Mall (Town Centre & Atrium Promenade)",
    description: "Multi-level atrium layout with central water fountain, escalators, and primary retail walkways.",
    defaultWalkway: "Central Atrium Promenade & West Wing Corridor",
  },
  society_lawn: {
    label: "Gated Society (Clubhouse Lawn & Poolside Walkway)",
    description: "Residential flea mela layout spanning clubhouse entrance, children play area, and perimeter lawns.",
    defaultWalkway: "Clubhouse Main Boulevard & Central Amphitheatre",
  },
  corporate_techpark: {
    label: "Corporate Tech Park (Cafeteria Corridor & Plaza)",
    description: "High-footfall tech campus layout connecting office towers, central amphitheatre, and food street.",
    defaultWalkway: "Tower A-B Transit Corridor & Food Court Courtyard",
  },
};

export function HostFloorPlanner({ event }: { event: MarketEvent }) {
  const market = useMarket();
  const [selectedSlot, setSelectedSlot] = useState<{
    stallTypeId: string;
    slotNumber: string;
    label: string;
  } | null>(null);

  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [filterZone, setFilterZone] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<"all" | "open" | "booked" | "reserved" | "blocked">("all");

  // Local draft state for stall types & FCFS
  const [stallTypes, setStallTypes] = useState<StallType[]>(() =>
    JSON.parse(JSON.stringify(event.stallTypes))
  );
  const [fcfsEnabled, setFcfsEnabled] = useState<boolean>(event.fcfsEnabled ?? true);
  const [preset, setPreset] = useState<"amanora_mall" | "society_lawn" | "corporate_techpark" | "custom">(
    event.floorLayout?.venuePreset ?? "amanora_mall"
  );
  const [walkwayLabel, setWalkwayLabel] = useState<string>(
    event.floorLayout?.walkwayLabel ?? "Central Visitor Promenade · Main Walkway"
  );
  const [editorMode, setEditorMode] = useState<"cad" | "allocator">("cad");

  // Inspector reservation inputs
  const [reserveCategory, setReserveCategory] = useState<string>("");
  const [reserveStaller, setReserveStaller] = useState<string>("");
  const [isBlocked, setIsBlocked] = useState<boolean>(false);
  const [isVip, setIsVip] = useState<boolean>(false);
  const [slotNotes, setSlotNotes] = useState<string>("");

  // New row draft
  const [showAddRow, setShowAddRow] = useState(false);
  const [newRowCode, setNewRowCode] = useState(String.fromCharCode(65 + stallTypes.length));
  const [newRowName, setNewRowName] = useState("Artisan Gazebo Row");
  const [newRowSize, setNewRowSize] = useState("6×6 ft");
  const [newRowPrice, setNewRowPrice] = useState("2500");
  const [newRowQty, setNewRowQty] = useState("6");
  const [newRowPower, setNewRowPower] = useState(true);
  const [newRowFood, setNewRowFood] = useState(false);
  const [newRowMaxPerCategory, setNewRowMaxPerCategory] = useState("2");

  const rows = useMemo(() => rosterRows(event, market.state), [event, market.state]);

  // Compute stats
  const totalSlots = stallTypes.reduce((sum, s) => sum + s.quantity, 0);
  const bookedSlots = rows.filter((r) => r.status === "confirmed" || r.status === "payment_due").length;
  const pendingRequests = rows.filter((r) => r.status === "pending_approval" || r.status === "waitlist").length;
  const availableSlots = Math.max(0, totalSlots - bookedSlots);

  // Synchronize slot inspector when a slot is clicked
  function handleSelectSlot(stallTypeId: string, slotNumber: string, label: string) {
    const stall = stallTypes.find((s) => s.id === stallTypeId);
    const detail: SlotDetail | undefined = stall?.slotDetails?.[slotNumber];
    setSelectedSlot({ stallTypeId, slotNumber, label });
    setReserveCategory(detail?.reservedForCategory ?? "");
    setReserveStaller(detail?.reservedForStaller ?? "");
    setIsBlocked(Boolean(detail?.isBlocked));
    setIsVip(Boolean(detail?.isVip));
    setSlotNotes(detail?.notes ?? "");
  }

  // Synchronize CAD stalls into StallType rows for bidirectional booking & table view
  function syncCadStallsToRows(cadStalls?: CadStallItem[]) {
    if (!cadStalls || cadStalls.length === 0) return stallTypes;
    const groups = new Map<string, CadStallItem[]>();
    for (const stall of cadStalls) {
      const zoneName = stall.zone || "Zone A";
      if (!groups.has(zoneName)) groups.set(zoneName, []);
      groups.get(zoneName)!.push(stall);
    }

    const newRows: StallType[] = [];
    let idx = 0;
    for (const [zoneName, items] of groups.entries()) {
      idx++;
      const first = items[0];
      const prefix = first.code.replace(/[0-9]/g, "") || String.fromCharCode(64 + idx);
      const avgPrice = Math.round(items.reduce((acc, i) => acc + i.price, 0) / items.length);
      const hasPower = items.some((i) => i.power);
      const hasFood = items.some((i) => i.food);
      const slotDetails: Record<string, SlotDetail> = {};

      for (const item of items) {
        const cat = (CATEGORIES as readonly string[]).includes(item.categoryRestriction || "")
          ? (item.categoryRestriction as Category)
          : undefined;
        if (cat || item.notes || item.status === "blocked" || item.status === "reserved") {
          slotDetails[item.code] = {
            reservedForCategory: cat,
            reservedForStaller: item.notes,
            isBlocked: item.status === "blocked",
            isVip: item.status === "reserved",
          };
        }
      }

      newRows.push({
        id: `cad-row-${prefix}-${first.id}`,
        code: prefix,
        name: zoneName,
        size: first.sizeLabel || `${first.width}×${first.height} ft`,
        price: avgPrice,
        quantity: items.length,
        power: hasPower,
        food: hasFood,
        maxPerCategory: 2,
        includes: ["1 Table", "2 Chairs", hasPower ? "5A Power Socket" : "Standard Lighting"],
        slotDetails,
      });
    }
    return newRows;
  }

  // Save changes to server
  async function persistFloorPlan(updatedStallTypes = stallTypes, updatedFcfs = fcfsEnabled, customCadStalls?: CadStallItem[]) {
    setSaving(true);
    const activeCadStalls = customCadStalls || event.floorLayout?.cadStalls;
    const syncedTypes = activeCadStalls && activeCadStalls.length > 0 ? syncCadStallsToRows(activeCadStalls) : updatedStallTypes;

    const layout: FloorLayout = {
      venuePreset: preset,
      layoutName: VENUE_PRESETS[preset === "custom" ? "amanora_mall" : preset]?.label,
      walkwayLabel,
      cadStalls: activeCadStalls,
      backgroundImageUrl: event.floorLayout?.backgroundImageUrl,
      backgroundOpacity: event.floorLayout?.backgroundOpacity,
    };

    // Keep event in-memory object synced
    event.floorLayout = layout;
    event.stallTypes = syncedTypes;
    setStallTypes(syncedTypes);

    const result = await market.updateFloorPlan({
      eventId: event.id,
      stallTypes: syncedTypes,
      fcfsEnabled: updatedFcfs,
      floorLayout: layout,
    });
    setSaving(false);
    setNote(result.message);
  }

  // Save single slot reservation
  async function saveSlotReservation() {
    if (!selectedSlot) return;
    setSaving(true);
    const result = await market.reserveSlot({
      eventId: event.id,
      stallTypeId: selectedSlot.stallTypeId,
      slotNumber: selectedSlot.slotNumber,
      reservedForCategory: (CATEGORIES as readonly string[]).includes(reserveCategory)
        ? (reserveCategory as Category)
        : undefined,
      reservedForStaller: reserveStaller.trim() || undefined,
      isBlocked,
      isVip,
      notes: slotNotes.trim() || undefined,
    });
    setSaving(false);
    setNote(result.message);

    // Update local draft
    setStallTypes((prev) =>
      prev.map((s) => {
        if (s.id !== selectedSlot.stallTypeId) return s;
        const nextDetails = { ...(s.slotDetails ?? {}) };
        if (!reserveCategory && !reserveStaller.trim() && !isBlocked && !isVip && !slotNotes.trim()) {
          delete nextDetails[selectedSlot.slotNumber];
        } else {
          nextDetails[selectedSlot.slotNumber] = {
            reservedForCategory: (CATEGORIES as readonly string[]).includes(reserveCategory)
              ? (reserveCategory as Category)
              : undefined,
            reservedForStaller: reserveStaller.trim() || undefined,
            isBlocked,
            isVip,
            notes: slotNotes.trim() || undefined,
          };
        }
        return { ...s, slotDetails: nextDetails };
      })
    );
  }

  // Adjust quota per category on a stall row
  function adjustCategoryCap(stallTypeId: string, delta: number) {
    const next = stallTypes.map((s) => {
      if (s.id !== stallTypeId) return s;
      const current = s.maxPerCategory ?? 2;
      return { ...s, maxPerCategory: Math.max(1, current + delta) };
    });
    setStallTypes(next);
    void persistFloorPlan(next);
  }

  // Add new stall row
  function addNewRow() {
    const qty = parseInt(newRowQty, 10);
    const price = parseInt(newRowPrice, 10);
    const maxCat = parseInt(newRowMaxPerCategory, 10);
    if (!newRowName.trim() || isNaN(qty) || qty <= 0 || isNaN(price) || price <= 0) {
      setNote("Please enter valid row name, slot quantity, and price.");
      return;
    }
    const newStall: StallType = {
      id: `row-${stallTypes.length + 1}-${Date.now().toString().slice(-4)}`,
      code: newRowCode.trim().toUpperCase() || String.fromCharCode(65 + stallTypes.length),
      name: newRowName.trim(),
      size: newRowSize.trim() || "3×3 ft",
      price,
      quantity: qty,
      includes: ["Table and two chairs", newRowPower ? "5A Power Connection" : "Standard Lighting"],
      power: newRowPower,
      food: newRowFood,
      maxPerCategory: isNaN(maxCat) ? 2 : maxCat,
    };
    const next = [...stallTypes, newStall];
    setStallTypes(next);
    setShowAddRow(false);
    void persistFloorPlan(next);
  }

  // Active slot occupant if any
  const activeOccupant = selectedSlot
    ? rows.find(
        (r) =>
          r.stallNumber === selectedSlot.slotNumber ||
          r.stallNumber === selectedSlot.label ||
          r.stallNumber === `${selectedSlot.slotNumber}`
      )
    : null;

  return (
    <div className="space-y-6">
      {/* Top Controls & FCFS Mode Card */}
      <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h2 className="font-display text-2xl font-bold text-[#1C1C1C]">
                Host Floor Planner &amp; Slot Allocator
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#71717A]">
              Architectural stall layout for {event.venue.name} ({event.venue.area}, Pune). Manage slot codes (A1, A2, A3...), FCFS reservations, and category saturation caps.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* FCFS Booking Switch */}
            <button
              type="button"
              onClick={() => {
                const nextFcfs = !fcfsEnabled;
                setFcfsEnabled(nextFcfs);
                void persistFloorPlan(stallTypes, nextFcfs);
              }}
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold transition shadow-xs ${
                fcfsEnabled
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20"
                  : "border-stone-300 bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              <svg className={`h-4 w-4 ${fcfsEnabled ? "text-emerald-600" : "text-stone-400"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span>{fcfsEnabled ? "FCFS Instant Booking: Active" : "FCFS Mode: Manual Approval"}</span>
            </button>

            {/* Add Zone / Row Button */}
            <button
              type="button"
              onClick={() => setShowAddRow(true)}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] px-3.5 py-2 text-xs font-bold text-[#1C1C1C] hover:bg-[#f2ece2] transition shadow-xs"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              <span>Add Stall Row</span>
            </button>

            {/* Save Floor Plan */}
            <button
              type="button"
              disabled={saving}
              onClick={() => void persistFloorPlan()}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-[#E23744] px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-110 transition disabled:opacity-50"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
              </svg>
              <span>{saving ? "Saving…" : "Save Plan"}</span>
            </button>
          </div>
        </div>

        {note ? (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
            {note}
          </div>
        ) : null}

        {/* Floor Metrics Overview */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-3 text-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#71717A]">Total Slots</span>
            <p className="mt-1 font-display text-2xl font-bold text-[#1C1C1C]">{totalSlots}</p>
            <span className="text-[10px] text-[#8a7768]">{stallTypes.length} configured rows</span>
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3 text-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">Available (FCFS)</span>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-700">{availableSlots}</p>
            <span className="text-[10px] text-emerald-600">Open for reservation</span>
          </div>

          <div className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-3 text-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#71717A]">Confirmed Stalls</span>
            <p className="mt-1 font-display text-2xl font-bold text-[#E23744]">{bookedSlots}</p>
            <span className="text-[10px] text-[#8a7768]">Deposit / Balance recorded</span>
          </div>

          <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-3 text-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">Pending Review</span>
            <p className="mt-1 font-display text-2xl font-bold text-amber-700">{pendingRequests}</p>
            <span className="text-[10px] text-amber-600">Holding slot reservations</span>
          </div>
        </div>

        {/* Venue Layout Preset Selector */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E4E7] pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#52525B]">Venue Blueprint:</span>
            {(["amanora_mall", "society_lawn", "corporate_techpark"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setPreset(key);
                  setWalkwayLabel(VENUE_PRESETS[key].defaultWalkway);
                  void persistFloorPlan(stallTypes, fcfsEnabled);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  preset === key
                    ? "bg-[#1C1C1C] text-white shadow-2xs"
                    : "border border-[#E4E4E7] bg-white text-[#52525B] hover:bg-[#F8F8F8]"
                }`}
              >
                {key === "amanora_mall" ? "Amanora Mall" : key === "society_lawn" ? "Society Lawn" : "Tech Park"}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#52525B]">Walkway Label:</span>
            <input
              className="rounded-xl border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs text-[#1C1C1C] focus:outline-none focus:ring-1 focus:ring-[#E23744]"
              value={walkwayLabel}
              onChange={(e) => setWalkwayLabel(e.target.value)}
              placeholder="e.g. Central Atrium Walkway"
            />
          </div>
        </div>
      </div>

      {/* Studio View Mode Switcher */}
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditorMode("cad")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              editorMode === "cad"
                ? "bg-[#E23744] text-white shadow-xs"
                : "border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            <span>📐 AutoCAD Field Map Studio</span>
            <span className="text-[10px] bg-white/20 px-1.5 py-0.2 rounded font-mono">CAD</span>
          </button>

          <button
            type="button"
            onClick={() => setEditorMode("allocator")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              editorMode === "allocator"
                ? "bg-[#E23744] text-white shadow-xs"
                : "border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            <span>🗂️ Slot Allocator Rows &amp; Inspector</span>
          </button>
        </div>
      </div>

      {editorMode === "cad" ? (
        <CadFloorPlanner
          initialStalls={event.floorLayout?.cadStalls}
          initialLayout={event.floorLayout}
          onChange={(updatedStalls, updatedLayout) => {
            event.floorLayout = {
              ...updatedLayout,
              cadStalls: updatedStalls,
            };
            const synced = syncCadStallsToRows(updatedStalls);
            setStallTypes(synced);
          }}
          onSave={(updatedStalls, updatedLayout) => {
            void persistFloorPlan(undefined, undefined, updatedStalls);
          }}
        />
      ) : (
        <>
          {/* Main Floor Grid & Slot Inspector Layout */}
          <div className="grid gap-6 lg:grid-cols-[1fr_360px] items-start">
        {/* Visual Architectural Map */}
        <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 sm:p-6 shadow-sm space-y-6">
          {/* Map Header & Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#1C1C1C]">Interactive Floor Plan</h3>
              <p className="text-xs text-[#71717A]">
                Click any slot (e.g. A1, A2) to view merchant details, set category reservations, or block slots.
              </p>
            </div>

            {/* Filter controls */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                className="rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] px-2.5 py-1 text-xs font-bold text-[#1C1C1C]"
                value={filterZone}
                onChange={(e) => setFilterZone(e.target.value)}
              >
                <option value="all">Row: All</option>
                {stallTypes.map((s) => (
                  <option key={s.id} value={s.id}>Row {s.code} ({s.name})</option>
                ))}
              </select>

              <select
                className="rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] px-2.5 py-1 text-xs font-bold text-[#1C1C1C]"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
              >
                <option value="all">Status: All</option>
                <option value="open">Open (FCFS)</option>
                <option value="booked">Booked</option>
                <option value="reserved">Category Reserved</option>
                <option value="blocked">Blocked</option>
              </select>

              <select
                className="rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] px-2.5 py-1 text-xs font-bold text-[#1C1C1C]"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="all">Category: All</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Color Legend Bar */}
          <div className="flex flex-wrap gap-4 text-xs text-[#71717A] rounded-2xl bg-[#F8F8F8] p-3">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-3 w-3 rounded-md border border-stone-300 bg-white" />
              <span>Open (FCFS Available)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-3 w-3 rounded-md bg-[#E23744] text-white" />
              <span>Booked / Confirmed</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-3 w-3 rounded-md bg-rose-700 text-white" />
              <span>Category Reserved</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-3 w-3 rounded-md bg-amber-500 text-white" />
              <span>Pending Review</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-3 w-3 rounded-md bg-stone-300" />
              <span>Blocked / VIP</span>
            </span>
          </div>

          {/* Floor Map Canvas */}
          <div className="space-y-6 rounded-2xl border-2 border-dashed border-[#E4E4E7] bg-[#F8F8F8] p-4 sm:p-6">
            {/* North Venue Landmark */}
            <div className="mx-auto max-w-sm rounded-xl border border-stone-300 bg-white px-4 py-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-stone-500 shadow-2xs">
              Entrance Gate &amp; Registration Desk
            </div>

            {/* Central Walkway Landmark */}
            <div className="my-2 rounded-xl bg-amber-100/70 border border-amber-200/80 px-4 py-2 text-center text-xs font-bold uppercase tracking-wider text-amber-900 shadow-2xs">
              🚶‍♂️ {walkwayLabel}
            </div>

            {/* Floor Rows */}
            {stallTypes.map((stall) => {
              if (filterZone !== "all" && stall.id !== filterZone) return null;
              const slotsCount = stall.quantity;
              const openCount = seatsLeft(event, stall, market.state);

              return (
                <section
                  key={stall.id}
                  className="rounded-2xl border border-[#E4E4E7] bg-white p-4 shadow-xs"
                >
                  <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#f4ece1] pb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-[#1C1C1C] px-2 py-0.5 text-xs font-bold text-white">
                          Row {stall.code}
                        </span>
                        <h4 className="font-display font-bold text-base text-[#1C1C1C]">{stall.name}</h4>
                        <span className="text-xs text-[#71717A]">({stall.size})</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8a7768]">
                        <span>Fee: {inr(stall.price)}</span>
                        <span>·</span>
                        <span>{openCount} / {stall.quantity} slots open</span>
                        {stall.power ? <span>· ⚡ Power Included</span> : null}
                        {stall.food ? <span>· 🍲 Food Licensed</span> : null}
                      </div>
                    </div>

                    {/* Category Quota Controls */}
                    <div className="flex items-center gap-2 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] px-2.5 py-1 text-xs">
                      <span className="font-bold text-[#52525B]">Category Cap:</span>
                      <button
                        type="button"
                        onClick={() => adjustCategoryCap(stall.id, -1)}
                        className="h-5 w-5 rounded bg-white font-bold text-[#1C1C1C] shadow-2xs hover:bg-stone-100"
                      >
                        -
                      </button>
                      <span className="font-bold text-[#E23744] px-1">{stall.maxPerCategory} max</span>
                      <button
                        type="button"
                        onClick={() => adjustCategoryCap(stall.id, 1)}
                        className="h-5 w-5 rounded bg-white font-bold text-[#1C1C1C] shadow-2xs hover:bg-stone-100"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Slot Grid (A1, A2, A3...) */}
                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
                    {Array.from({ length: slotsCount }).map((_, idx) => {
                      const slotNum = `${stall.code}-${idx + 1}`;
                      const label = `${stall.code}${idx + 1}`;
                      const detail = stall.slotDetails?.[slotNum];

                      // Check booking match
                      const hit = rows.find(
                        (r) =>
                          r.stallNumber === slotNum ||
                          r.stallNumber === label ||
                          r.stallNumber === `${slotNum}`
                      );

                      const isOccupied = hit && (hit.status === "confirmed" || hit.status === "payment_due");
                      const isPending = hit && (hit.status === "pending_approval" || hit.status === "waitlist");
                      const isCategoryReserved = Boolean(detail?.reservedForCategory && !isOccupied && !isPending);
                      const isSlotBlocked = Boolean(detail?.isBlocked);

                      // Filters check
                      if (filterStatus === "open" && (isOccupied || isPending || isSlotBlocked)) return null;
                      if (filterStatus === "booked" && !isOccupied) return null;
                      if (filterStatus === "reserved" && !isCategoryReserved) return null;
                      if (filterStatus === "blocked" && !isSlotBlocked) return null;
                      if (filterCategory !== "all" && hit?.category !== filterCategory && detail?.reservedForCategory !== filterCategory) return null;

                      const isSelected = selectedSlot?.slotNumber === slotNum;

                      return (
                        <button
                          key={slotNum}
                          type="button"
                          onClick={() => handleSelectSlot(stall.id, slotNum, label)}
                          title={`${label}: ${
                            hit
                              ? `${hit.businessName} (${hit.category})`
                              : detail?.reservedForCategory
                              ? `Reserved for ${detail.reservedForCategory}`
                              : detail?.isBlocked
                              ? "Blocked slot"
                              : "Open (FCFS)"
                          }`}
                          className={`relative flex h-14 flex-col items-center justify-center rounded-xl p-1 text-center transition shadow-2xs ${
                            isSelected
                              ? "ring-2 ring-offset-2 ring-[#E23744] z-10"
                              : "hover:scale-105"
                          } ${
                            isOccupied
                              ? "bg-[#E23744] text-white"
                              : isPending
                              ? "bg-amber-500 text-white"
                              : isCategoryReserved
                              ? "bg-rose-700 text-white"
                              : isSlotBlocked
                              ? "bg-stone-300 text-stone-600 line-through"
                              : "border border-[#E4E4E7] bg-white text-[#1C1C1C] hover:border-[#E23744]"
                          }`}
                        >
                          <span className="font-mono text-xs font-extrabold leading-none">{label}</span>
                          {isOccupied ? (
                            <span className="text-[9px] truncate max-w-full font-medium opacity-90 mt-0.5">
                              {hit?.businessName || "Booked"}
                            </span>
                          ) : isCategoryReserved ? (
                            <span className="text-[8px] truncate max-w-full font-bold uppercase mt-0.5 text-rose-100">
                              {detail?.reservedForCategory?.split(" ")[0]}
                            </span>
                          ) : isPending ? (
                            <span className="text-[8px] font-bold mt-0.5">Hold</span>
                          ) : isSlotBlocked ? (
                            <span className="text-[8px] font-bold mt-0.5">Blocked</span>
                          ) : (
                            <span className="text-[9px] text-[#71717A] font-medium mt-0.5">Open</span>
                          )}

                          {stall.power ? (
                            <span className="absolute top-1 right-1 text-[8px] opacity-75">⚡</span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            {/* South Landmark */}
            <div className="mx-auto max-w-sm rounded-xl border border-stone-300 bg-white px-4 py-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-stone-500 shadow-2xs">
              Live Stage, Music &amp; Restrooms
            </div>
          </div>
        </div>

        {/* Slot Inspector Drawer */}
        <aside className="rounded-3xl border border-[#E4E4E7] bg-white p-5 sm:p-6 shadow-sm space-y-5 lg:sticky lg:top-24">
          <div className="border-b border-[#E4E4E7] pb-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8a7768]">
                Slot Configuration
              </span>
              {selectedSlot ? (
                <span className="rounded-lg bg-[#1C1C1C] px-2.5 py-0.5 text-xs font-mono font-bold text-white">
                  {selectedSlot.label}
                </span>
              ) : null}
            </div>
            <h3 className="mt-1 font-display text-xl font-bold text-[#1C1C1C]">
              {selectedSlot ? `Inspect Slot ${selectedSlot.label}` : "Select a Slot"}
            </h3>
            <p className="mt-0.5 text-xs text-[#71717A]">
              {selectedSlot
                ? "Configure category reservation, pre-assign VIP, or block slot."
                : "Click any slot on the floor map to configure."}
            </p>
          </div>

          {selectedSlot ? (
            <div className="space-y-4">
              {/* Current Occupancy Status */}
              <div className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-3.5 text-xs">
                <span className="font-bold text-[#52525B]">Live Status:</span>
                {activeOccupant ? (
                  <div className="mt-2 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-base text-[#1C1C1C]">{activeOccupant.businessName}</span>
                      <span className="rounded-full bg-[#E23744] px-2 py-0.5 text-[10px] font-bold text-white">
                        {activeOccupant.status.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-[#71717A]">Category: <strong>{activeOccupant.category}</strong></p>
                    <p className="text-[#71717A]">Stall Fee: <strong>{inr(activeOccupant.stallPrice)}</strong></p>
                    <p className="text-[#8a7768]">Arrival: {activeOccupant.arrival === "in" ? "✅ Arrived on floor" : "Pending setup"}</p>
                  </div>
                ) : (
                  <div className="mt-1">
                    <p className="font-semibold text-emerald-800">Available for FCFS Booking</p>
                    <p className="text-[11px] text-[#8a7768]">Open to all verified stallers matching category caps.</p>
                  </div>
                )}
              </div>

              {/* Category Reservation Input */}
              <div>
                <label className="text-xs font-bold text-[#52525B]">
                  Category Reservation (कॅटेगरी रिझर्व्हेशन)
                </label>
                <select
                  className={`${field} mt-1`}
                  value={reserveCategory}
                  onChange={(e) => setReserveCategory(e.target.value)}
                >
                  <option value="">No restriction (Open to all categories)</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      Reserve exclusively for {cat}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-[#8a7768]">
                  Only stallers in this category will be allowed to choose or book this slot.
                </p>
              </div>

              {/* VIP / Specific Staller Reservation */}
              <div>
                <label className="text-xs font-bold text-[#52525B]">
                  Hold for Specific Business (VIP / Pre-allocation)
                </label>
                <input
                  className={`${field} mt-1`}
                  placeholder="e.g. Royal Pearls Jewellery"
                  value={reserveStaller}
                  onChange={(e) => setReserveStaller(e.target.value)}
                />
              </div>

              {/* Toggles */}
              <div className="space-y-2 border-t border-[#E4E4E7] pt-3">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#1C1C1C]">
                  <input
                    type="checkbox"
                    checked={isBlocked}
                    onChange={(e) => setIsBlocked(e.target.checked)}
                    className="rounded border-stone-300 text-[#E23744]"
                  />
                  <span>Block Slot (Organizer desk, Sound, Pillar)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#1C1C1C]">
                  <input
                    type="checkbox"
                    checked={isVip}
                    onChange={(e) => setIsVip(e.target.checked)}
                    className="rounded border-stone-300 text-[#E23744]"
                  />
                  <span>Mark as Prime Corner / High-Footfall Slot</span>
                </label>
              </div>

              {/* Save Button for Slot */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveSlotReservation()}
                  className="w-full rounded-2xl bg-[#1C1C1C] py-2.5 text-xs font-bold text-white hover:bg-[#E23744] transition shadow-xs disabled:opacity-50"
                >
                  {saving ? "Saving…" : `Apply Changes to Slot ${selectedSlot.label}`}
                </button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-[#8a7768]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F8F8F8] text-xl mb-2">
                📍
              </div>
              Select any slot from Row A, B, or C on the floor plan to inspect occupants, assign category restrictions, or block spots.
            </div>
          )}
        </aside>
      </div>

      {/* Category Quota & Saturation Overview Card */}
      <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E4E4E7] pb-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#1C1C1C]">
              Category Quota &amp; Saturation Matrix
            </h3>
            <p className="text-xs text-[#71717A]">
              Monitors diversity across the market. Automatically prevents over-concentration in any single category.
            </p>
          </div>
          <span className="text-xs font-bold text-[#E23744]">
            FCFS Enforced
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((category) => {
            const count = stallTypes.reduce(
              (sum, s) => sum + usedCategory(event, s.id, category, market.state),
              0
            );
            const maxCap = stallTypes.reduce((sum, s) => sum + s.maxPerCategory, 0);
            const isFull = count >= maxCap;

            return (
              <div
                key={category}
                className={`rounded-2xl border p-3.5 transition ${
                  isFull
                    ? "border-amber-300 bg-amber-50/60"
                    : "border-[#E4E4E7] bg-[#F8F8F8]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#1C1C1C]">{category}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isFull
                        ? "bg-amber-600 text-white"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {count} / {maxCap} {isFull ? "FULL" : "Slots"}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-stone-200 overflow-hidden">
                  <div
                    className={`h-full ${isFull ? "bg-amber-500" : "bg-emerald-500"}`}
                    style={{ width: `${Math.min(100, (count / Math.max(1, maxCap)) * 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      </>
      )}

      {/* Modal: Add New Stall Row */}
      {showAddRow ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-[#1C1C1C]">Add Stall Row to Floor Plan</h3>
            <p className="mt-1 text-xs text-[#71717A]">
              Create a new sequence of slots (e.g. Row D) with dedicated dimensions and pricing.
            </p>

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#52525B]">Row Code (e.g. D)</label>
                  <input
                    className={`${field} mt-1`}
                    value={newRowCode}
                    maxLength={2}
                    onChange={(e) => setNewRowCode(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#52525B]">Slot Count (Qty)</label>
                  <input
                    type="number"
                    className={`${field} mt-1`}
                    value={newRowQty}
                    min={1}
                    max={30}
                    onChange={(e) => setNewRowQty(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#52525B]">Row Name / Zone</label>
                <input
                  className={`${field} mt-1`}
                  value={newRowName}
                  placeholder="e.g. East Walkway Artisan Gazebos"
                  onChange={(e) => setNewRowName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#52525B]">Size (Dimensions)</label>
                  <input
                    className={`${field} mt-1`}
                    value={newRowSize}
                    placeholder="e.g. 6×6 ft"
                    onChange={(e) => setNewRowSize(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#52525B]">Stall Fee (₹)</label>
                  <input
                    type="number"
                    className={`${field} mt-1`}
                    value={newRowPrice}
                    onChange={(e) => setNewRowPrice(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#52525B]">Category Quota Cap (Max stalls per category in this row)</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  className={`${field} mt-1`}
                  value={newRowMaxPerCategory}
                  onChange={(e) => setNewRowMaxPerCategory(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <label className="flex items-center gap-2 text-xs font-bold text-[#1C1C1C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newRowPower}
                    onChange={(e) => setNewRowPower(e.target.checked)}
                    className="rounded text-[#E23744]"
                  />
                  <span>⚡ 5A Power Point</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-[#1C1C1C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newRowFood}
                    onChange={(e) => setNewRowFood(e.target.checked)}
                    className="rounded text-[#E23744]"
                  />
                  <span>🍲 Food Permitted</span>
                </label>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAddRow(false)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-[#52525B] hover:bg-stone-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={addNewRow}
                className="rounded-xl bg-[#E23744] px-5 py-2 text-xs font-bold text-white hover:brightness-110 shadow-xs"
              >
                Add Row
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

