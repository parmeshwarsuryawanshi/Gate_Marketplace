"use client";

import React, { useState, useEffect, useCallback, useTransition, useRef } from "react";
import Link from "next/link";
import type {
  EventPlan,
  LayoutItem,
  Pass,
  Offer,
  BookingOrder,
  Expense,
  VendorContact,
  StaffMemberPlan,
  GuestContact,
  SponsorPlan,
  RiskItem,
  TaskItem,
  ScheduleSlot,
  FullEventPlanData,
  VenueLayoutBlueprint,
} from "@/lib/event-planner/types";
import { LayoutCanvas2D } from "./layout-canvas-2d";
import { StallsRosterView } from "./stalls-roster-view";
import { PassesOffersView } from "./passes-offers-view";
import { FinancePnlView } from "./finance-pnl-view";
import { TeamOperationsView } from "./team-operations-view";
import { AlertsDashboardView } from "./alerts-dashboard-view";
import { EventPlanPrintDoc } from "./event-plan-print-doc";
import { SuiteIcon, type SuiteIconName } from "./suite-icons";

interface EventPlannerSuiteProps {
  initialPlanId?: string;
  initialPlanData?: FullEventPlanData;
  orgSlug?: string;
  hideHeader?: boolean;
  externalSyncVersion?: number;
  onPlanSynced?: (data: FullEventPlanData) => void;
  onExit?: () => void;
}

export function EventPlannerSuite({
  initialPlanId,
  initialPlanData,
  orgSlug,
  hideHeader = false,
  externalSyncVersion = 0,
  onPlanSynced,
  onExit,
}: EventPlannerSuiteProps) {
  const [plansList, setPlansList] = useState<EventPlan[]>(initialPlanData?.plan ? [initialPlanData.plan] : []);
  const [blueprintsList, setBlueprintsList] = useState<VenueLayoutBlueprint[]>([]);
  const [currentPlanId, setCurrentPlanId] = useState<string | null>(initialPlanId || initialPlanData?.plan?.id || null);
  const [planData, setPlanData] = useState<FullEventPlanData | null>(initialPlanData || null);
  const [isLoading, setIsLoading] = useState(!initialPlanData);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [showLibraryModal, setShowLibraryModal] = useState(false);
  const [showBlueprintsModal, setShowBlueprintsModal] = useState(false);
  const [showNewPlanModal, setShowNewPlanModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [newTemplateType, setNewTemplateType] = useState<string>("expo");
  const [newPlanName, setNewPlanName] = useState("");
  const [newPlanLocation, setNewPlanLocation] = useState("");
  const [blueprintSaveName, setBlueprintSaveName] = useState("");
  const [blueprintTargetId, setBlueprintTargetId] = useState<string>("");
  const [blueprintIncludePasses, setBlueprintIncludePasses] = useState<boolean>(true);
  const [isSyncingWebsite, setIsSyncingWebsite] = useState(false);
  const [syncedWebsiteResult, setSyncedWebsiteResult] = useState<{
    eventSlug: string;
    studioUrl: string;
    publicUrl: string;
    message: string;
  } | null>(null);
  const [selectedItemIdOnMap, setSelectedItemIdOnMap] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Keep latest callback ref so load callbacks never re-create and trigger fetch loops
  const onPlanSyncedRef = useRef(onPlanSynced);
  onPlanSyncedRef.current = onPlanSynced;
  const currentPlanIdRef = useRef(currentPlanId);
  currentPlanIdRef.current = currentPlanId;
  const lastSyncVersionRef = useRef(externalSyncVersion);

  useEffect(() => {
    if (initialPlanId && initialPlanId !== currentPlanIdRef.current) {
      setCurrentPlanId(initialPlanId);
    }
  }, [initialPlanId, orgSlug]);

  // Load plans list, blueprints & initial active plan in 1 shot
  const loadPlansList = useCallback(async () => {
    try {
      const targetId = initialPlanId || currentPlanIdRef.current;
      const targetQuery = targetId ? `?planId=${encodeURIComponent(targetId)}` : "";
      const res = await fetch(`/api/event-planner${targetQuery}`);
      const data = await res.json();
      if (!res.ok) {
        setLoadError(data.message || "Host or Admin login required.");
        return;
      }
      setLoadError(null);
      if (data.plans) {
        const allPlans = data.plans as EventPlan[];
        const scopedPlans = orgSlug
          ? allPlans.filter(
              (p) =>
                p.linkedEventSlug === orgSlug ||
                (p.orgId && p.orgId.toLowerCase().includes(orgSlug.toLowerCase()))
            )
          : allPlans;
        const effectivePlans = scopedPlans.length > 0 ? scopedPlans : allPlans;
        setPlansList(effectivePlans);
        if (!targetId && effectivePlans.length > 0) {
          setCurrentPlanId(effectivePlans[0].id);
        }
      }
      if (Array.isArray(data.blueprints)) {
        setBlueprintsList(data.blueprints);
      }
      if (data.plan) {
        setPlanData(data);
        onPlanSyncedRef.current?.(data);
      }
    } catch (err) {
      console.error("Failed to load plans list", err);
      setLoadError("Could not connect to Event Planner.");
    } finally {
      setIsLoading(false);
    }
  }, [initialPlanId, orgSlug]);

  // Load specific full plan
  const loadFullPlan = useCallback(async (planId: string) => {
    try {
      const res = await fetch(`/api/event-planner?planId=${encodeURIComponent(planId)}`);
      const data = await res.json();
      if (data.plan) {
        setPlanData(data);
        onPlanSyncedRef.current?.(data);
      }
    } catch (err) {
      console.error("Failed to load full plan", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlansList();
  }, [loadPlansList]);

  useEffect(() => {
    if (currentPlanId && externalSyncVersion > 0 && externalSyncVersion !== lastSyncVersionRef.current) {
      lastSyncVersionRef.current = externalSyncVersion;
      void loadFullPlan(currentPlanId);
    }
  }, [externalSyncVersion, currentPlanId, loadFullPlan]);

  useEffect(() => {
    if (currentPlanId && planData && planData.plan?.id !== currentPlanId) {
      setIsLoading(true);
      void loadFullPlan(currentPlanId);
    }
  }, [currentPlanId, planData, loadFullPlan]);

  // Generic POST dispatcher to /api/event-planner
  const dispatchAction = async (action: string, payload: any) => {
    const res = await fetch("/api/event-planner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...payload }),
    });
    const result = await res.json();
    const isOk = result.ok ?? result.success;
    if (!isOk) {
      throw new Error(result.message || result.error || `Action ${action} failed`);
    }
    return result;
  };

  // Switch Plan
  const handleSelectPlan = (id: string) => {
    setSyncedWebsiteResult(null);
    setCurrentPlanId(id);
    setShowLibraryModal(false);
  };

  // Create New Plan from Template
  const handleCreateFromTemplate = async (templateId: string, name?: string, location?: string) => {
    try {
      const res = await dispatchAction("createFromTemplate", {
        templateId,
        name: name?.trim() || undefined,
      });
      if (location?.trim() && res.plan?.id) {
        await dispatchAction("savePlan", {
          planId: res.plan.id,
          patch: { location: location.trim() },
        });
      }
      await loadPlansList();
      if (res.plan) {
        setCurrentPlanId(res.plan.id);
      }
      setShowNewPlanModal(false);
      setShowLibraryModal(false);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Clone Plan
  const handleClonePlan = async (sourcePlanId: string, mode: "setup_only" | "exact") => {
    try {
      const res = await dispatchAction("duplicatePlan", {
        planId: sourcePlanId,
        mode: mode === "exact" ? "exact_copy" : "copy_setup",
      });
      await loadPlansList();
      if (res.plan) {
        setCurrentPlanId(res.plan.id);
      }
      setShowLibraryModal(false);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Save current 2D Layout + Stalls + Stage + Gates + Passes as a reusable Venue Blueprint
  const handleSaveAsBlueprint = async (overwriteId?: string) => {
    if (!planData) return;
    const targetName = blueprintSaveName.trim() || `${planData.plan.name} · Venue Layout`;
    try {
      const res = await dispatchAction("saveVenueBlueprint", {
        blueprintId: overwriteId || undefined,
        planId: planData.plan.id,
        name: targetName,
        venueName: planData.plan.location || planData.plan.name,
        venueLocation: planData.plan.location || "Pune",
        eventType: planData.plan.type,
        venueWidthFt: planData.plan.venueWidthFt,
        venueDepthFt: planData.plan.venueDepthFt,
        snapFt: planData.plan.snapFt,
        items: planData.items,
        passes: planData.passes.map((p) => ({
          name: p.name,
          price: p.price,
          quantity: p.quantity,
          description: p.description,
        })),
        offers: planData.offers.map((o) => ({
          code: o.code,
          type: o.type,
          value: o.value,
          maxUses: o.maxUses,
        })),
      });
      await loadPlansList();
      if (res.data?.id) {
        await dispatchAction("savePlan", { planId: planData.plan.id, patch: { blueprintId: res.data.id } });
        await loadFullPlan(planData.plan.id);
      }
      setBlueprintSaveName("");
      setBlueprintTargetId("");
      alert(res.message || "Saved reusable 2D venue layout!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Reuse an existing saved 2D Blueprint on the current plan (resets stall bookings, keeps structure & optionally passes)
  const handleApplyBlueprint = async (blueprintId: string) => {
    if (!planData) return;
    try {
      const res = await dispatchAction("applyBlueprintToPlan", {
        planId: planData.plan.id,
        blueprintId,
        includePasses: blueprintIncludePasses,
        includeOffers: blueprintIncludePasses,
      });
      if (res.plan) {
        setPlanData(res.data || res);
      } else {
        await loadFullPlan(planData.plan.id);
      }
      setShowBlueprintsModal(false);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Start a brand new event plan directly from a saved 2D Venue Blueprint
  const handleCreatePlanFromBlueprint = async (blueprintId: string) => {
    const bp = blueprintsList.find((b) => b.id === blueprintId);
    try {
      const res = await dispatchAction("createPlanFromBlueprint", {
        blueprintId,
        name: newPlanName.trim() || `${bp?.name || "Venue"} Edition`,
        location: bp?.venueLocation || bp?.venueName,
      });
      await loadPlansList();
      if (res.plan) {
        setCurrentPlanId(res.plan.id);
      }
      setShowBlueprintsModal(false);
      setShowNewPlanModal(false);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteBlueprint = async (blueprintId: string) => {
    if (!confirm("Delete this saved 2D venue blueprint?")) return;
    try {
      await dispatchAction("deleteVenueBlueprint", { blueprintId });
      await loadPlansList();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Publish / Sync 2D Layout + Stalls + Gates + Passes into a customizable Event Website + Studio
  const handlePublishToWebsite = async () => {
    if (!planData) return;
    setIsSyncingWebsite(true);
    try {
      const res = await dispatchAction("publishPlanToLiveEvent", {
        planId: planData.plan.id,
        title: planData.plan.name,
        date: planData.plan.date,
      });
      const payload = res.data || res;
      if (payload?.eventSlug) {
        setSyncedWebsiteResult({
          eventSlug: payload.eventSlug,
          studioUrl: payload.studioUrl || `/studio?type=host&slug=${payload.eventSlug}`,
          publicUrl: payload.publicUrl || `/events/${payload.eventSlug}`,
          message: res.message || "Event website synced with latest 2D layout & passes.",
        });
        await loadFullPlan(planData.plan.id);
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSyncingWebsite(false);
    }
  };

  // Delete Plan
  const handleDeletePlan = async (planId: string) => {
    if (!confirm("Are you sure you want to delete this event plan? This cannot be undone.")) return;
    try {
      await dispatchAction("deletePlan", { planId });
      const updated = plansList.filter((p) => p.id !== planId);
      setPlansList(updated);
      if (currentPlanId === planId) {
        if (updated.length > 0) {
          setCurrentPlanId(updated[0].id);
        } else {
          await handleCreateFromTemplate("blank", "My First Event");
        }
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Update Plan Settings
  const handleUpdatePlan = async (updatedFields: Partial<EventPlan>) => {
    if (!currentPlanId) return;
    try {
      const res = await dispatchAction("savePlan", {
        planId: currentPlanId,
        patch: updatedFields,
      });
      const updatedPlan = res.data || res.plan;
      if (updatedPlan && planData) {
        setPlanData({ ...planData, plan: updatedPlan });
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Locate on map helper
  const handleLocateOnMap = (itemId: string) => {
    setSelectedItemIdOnMap(itemId);
    setActiveTab("layout");
  };

  // JSON Export
  const handleExportJson = () => {
    if (!planData) return;
    const blob = new Blob([JSON.stringify(planData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${planData.plan.name.replace(/\s+/g, "_")}_event_plan.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // JSON Import
  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await dispatchAction("importPlanJson", { planJson: text });
      if (res.ok && res.data?.id) {
        await loadPlansList();
        await loadFullPlan(res.data.id);
        alert("Event Plan imported successfully!");
      } else {
        alert(res.message || "Failed to import JSON plan.");
      }
    } catch (err: any) {
      alert("Failed to import JSON: " + err.message);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[500px] flex items-center justify-center p-12 bg-slate-50">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#E23744] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-700">Loading Event Management Suite...</p>
        </div>
      </div>
    );
  }

  if (loadError || !planData) {
    return (
      <div className="min-h-[420px] flex items-center justify-center p-8 bg-[#FCF7EF]">
        <div className="max-w-md w-full rounded-2xl border border-[#ECE5D8] bg-white p-6 text-center space-y-3 shadow-xs">
          <h3 className="text-lg font-bold text-slate-900">Host Access Required</h3>
          <p className="text-xs text-slate-600">{loadError || "Sign in with a Host or Admin account to open Event Planner."}</p>
          <div className="pt-2 flex justify-center gap-2">
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition"
            >
              Sign in as Host
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { plan, items, passes, offers, bookings, expenses, vendors, staff, guests, sponsors, risks, tasks, schedule } = planData;

  return (
    <div className={`${hideHeader ? "rounded-2xl border border-slate-200 overflow-hidden shadow-xs" : "min-h-screen"} bg-slate-50 flex flex-col font-sans text-slate-900`}>
      {/* =========================================================
          TOP SUITE HEADER (Inline bar when embedded inside /host/new to avoid double sticky navbar)
         ========================================================= */}
      <header
        className={`bg-white border-b border-slate-200 text-slate-900 px-4 md:px-6 py-3 ${
          hideHeader ? "" : "sticky top-0 z-40 shadow-xs"
        }`}
      >
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Plan Title & Switcher */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowLibraryModal(true)}
              className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100 text-slate-900 px-3.5 py-1.5 rounded-xl border border-slate-200 transition"
            >
              <span className="text-[#E23744]"><SuiteIcon name="festival" className="w-4 h-4" /></span>
              <div className="text-left">
                <p className="text-xs font-bold leading-tight text-slate-900">{plan.name}</p>
                <p className="text-[10px] text-slate-500 capitalize">{plan.type} · Switch Plan ▾</p>
              </div>
            </button>

            <span className="text-slate-300 hidden md:inline">|</span>

            {/* Mode Toggle: Simple vs Advanced */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => handleUpdatePlan({ simpleMode: true })}
                className={`px-2.5 py-1 rounded-md font-semibold transition ${
                  plan.simpleMode
                    ? "bg-gradient-to-r from-[#C81E2B] to-[#E23744] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Guided (Simple)
              </button>
              <button
                type="button"
                onClick={() => handleUpdatePlan({ simpleMode: false })}
                className={`px-2.5 py-1 rounded-md font-semibold transition ${
                  !plan.simpleMode
                    ? "bg-gradient-to-r from-[#C81E2B] to-[#E23744] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Advanced CAD
              </button>
            </div>
          </div>

          {/* Quick Actions & Exit */}
          <div className="flex flex-wrap items-center gap-2 self-end md:self-auto">
            <button
              type="button"
              onClick={() => setShowBlueprintsModal(true)}
              className="px-3 py-1.5 bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 hover:from-[#FFE4E6] hover:via-[#FFEDD5] hover:to-[#FDE68A]/80 text-[#9A3412] border border-[#FDBA74]/60 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <SuiteIcon name="blueprint" className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>Venue Blueprints ({blueprintsList.length})</span>
            </button>

            <button
              type="button"
              disabled={isSyncingWebsite}
              onClick={handlePublishToWebsite}
              className="px-3 py-1.5 bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] hover:from-[#CB202D] hover:via-[#C2410C] hover:to-[#B45309] disabled:opacity-60 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-sm shadow-orange-500/20 cursor-pointer"
            >
              <SuiteIcon name="globe" className="w-3.5 h-3.5" />
              <span>{isSyncingWebsite ? "Syncing…" : "Sync Event Website"}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowNewPlanModal(true)}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition flex items-center gap-1.5 shadow-xs"
            >
              <SuiteIcon name="plus" className="w-3.5 h-3.5" />
              <span>New Plan</span>
            </button>

            {/* Hidden JSON file input */}
            <input
              type="file"
              ref={fileInputRef}
              accept=".json"
              onChange={handleImportJsonFile}
              className="hidden"
            />

            <button
              type="button"
              onClick={handleExportJson}
              title="Export Full Event Plan as JSON"
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium border border-slate-200 transition inline-flex items-center gap-1.5"
            >
              <SuiteIcon name="download" className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Import Event Plan from JSON"
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium border border-slate-200 transition inline-flex items-center gap-1.5"
            >
              <SuiteIcon name="upload" className="w-3.5 h-3.5" />
              <span>Import JSON</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPrintModal(true)}
              title="Print Complete Plan Document / Export PDF"
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium border border-slate-200 transition inline-flex items-center gap-1.5"
            >
              <SuiteIcon name="printer" className="w-3.5 h-3.5" />
              <span>PDF Doc</span>
            </button>

            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="px-3 py-1.5 text-slate-600 hover:text-slate-900 text-xs font-medium transition inline-flex items-center gap-1"
              >
                <SuiteIcon name="close" className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* =========================================================
          6-STEP GUIDED ONBOARDING BAR (Simple & Advanced Mode)
         ========================================================= */}
      <div className="bg-white border-b border-slate-200 px-4 md:px-8 py-2.5 shadow-2xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 overflow-x-auto text-xs">
          {(
            [
              { key: "dashboard", label: "1. Overview & Health", icon: "overview" },
              { key: "layout", label: "2. 2D Layout CAD", icon: "cad" },
              { key: "stalls", label: "3. Stalls Roster", icon: "stalls" },
              { key: "tickets", label: "4. Passes & POS", icon: "tickets" },
              { key: "finance", label: "5. P&L & Expenses", icon: "finance" },
              { key: "team", label: "6. Team & Safety", icon: "team" },
            ] as { key: string; label: string; icon: SuiteIconName }[]
          ).map((step) => {
            const isActive = activeTab === step.key;
            return (
              <button
                key={step.key}
                type="button"
                onClick={() => setActiveTab(step.key)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? "bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 text-[#9A3412] border border-[#FDBA74]/60 shadow-2xs"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent"
                }`}
              >
                <SuiteIcon name={step.icon} className="w-3.5 h-3.5" />
                <span>{step.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================
          MAIN TAB CONTENT AREA
         ========================================================= */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8">
        {/* TAB 1: DASHBOARD */}
        {activeTab === "dashboard" && (
          <AlertsDashboardView
            plan={plan}
            items={items}
            passes={passes}
            bookings={bookings}
            expenses={expenses}
            vendors={vendors}
            staff={staff}
            risks={risks}
            sponsors={sponsors}
            onNavigateTab={(tabKey) => setActiveTab(tabKey)}
          />
        )}

        {/* LIVE WEBSITE SYNC BAR */}
        {(syncedWebsiteResult || plan.linkedEventSlug) && (
          <div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-emerald-950">
              <p className="font-bold flex items-center gap-1.5">
                <SuiteIcon name="check" className="w-4 h-4 text-emerald-600" />
                <span>{syncedWebsiteResult?.message || `Linked Event Website ready for ${plan.name}`}</span>
              </p>
              <p className="text-[11px] text-emerald-700 mt-0.5">
                2D layout ({items.filter((i) => i.kind === "stall").length} stalls, {items.filter((i) => i.kind === "stage").length} stages, {items.filter((i) => i.kind === "gate" || i.kind === "exit").length} gates) &amp; {passes.length} visitor pass tiers synced.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={syncedWebsiteResult?.publicUrl || `/events/${plan.linkedEventSlug}`}
                target="_blank"
                className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition"
              >
                View Live Event Site ↗
              </Link>
              <Link
                href={syncedWebsiteResult?.studioUrl || `/studio?type=host&slug=${plan.linkedEventSlug}`}
                className="px-3.5 py-1.5 rounded-lg bg-[#E23744] text-white text-xs font-bold hover:bg-[#CB202D] transition"
              >
                Customize in Website Studio →
              </Link>
            </div>
          </div>
        )}

        {/* TAB 2: 2D LAYOUT EDITOR */}
        {activeTab === "layout" && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded-full bg-[#FFF0F1] border border-[#E23744]/25 font-bold text-[#C81E2B]">
                  {plan.blueprintId
                    ? `Blueprint: ${blueprintsList.find((b) => b.id === plan.blueprintId)?.name || "Custom Saved"}`
                    : "Custom 2D Layout"}
                </span>
                <span className="text-slate-500">
                  {items.filter((i) => i.kind === "stall").length} stalls · {items.filter((i) => i.kind === "stage").length} stages · {items.filter((i) => i.kind === "gate" || i.kind === "exit").length} gates · {passes.length} pass tiers
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBlueprintSaveName(`${plan.location || plan.name} Layout`);
                    setShowBlueprintsModal(true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 hover:from-[#FFE4E6] hover:via-[#FFEDD5] hover:to-[#FDE68A]/80 border border-[#FDBA74]/60 text-[#9A3412] text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SuiteIcon name="save" className="w-3.5 h-3.5 text-[#EA580C]" />
                  <span>Save / Reuse Venue Blueprint</span>
                </button>
                <button
                  type="button"
                  disabled={isSyncingWebsite}
                  onClick={handlePublishToWebsite}
                  className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] hover:from-[#CB202D] hover:via-[#C2410C] hover:to-[#B45309] text-white text-xs font-bold transition inline-flex items-center gap-1.5 shadow-sm shadow-orange-500/20 cursor-pointer"
                >
                  <SuiteIcon name="globe" className="w-3.5 h-3.5" />
                  <span>{isSyncingWebsite ? "Syncing…" : "Sync Layout to Event Website →"}</span>
                </button>
              </div>
            </div>

            <LayoutCanvas2D
              plan={plan}
              items={items}
              onChange={async (newItems: LayoutItem[]) => {
                await dispatchAction("saveLayoutItems", { planId: plan.id, items: newItems });
                await loadFullPlan(plan.id);
              }}
              onUpdatePlan={async (patch: Partial<EventPlan>) => {
                await handleUpdatePlan(patch);
              }}
              selectedItemId={selectedItemIdOnMap}
              onSelectItem={(id: string | null) => setSelectedItemIdOnMap(id)}
              simpleMode={plan.simpleMode}
            />
          </div>
        )}

        {/* TAB 3: STALLS ROSTER */}
        {activeTab === "stalls" && (
          <StallsRosterView
            plan={plan}
            items={items}
            onUpdateItem={async (item: LayoutItem) => {
              await dispatchAction("saveLayoutItem", { planId: plan.id, item });
              await loadFullPlan(plan.id);
            }}
            onDeleteItem={async (id: string) => {
              await dispatchAction("deleteLayoutItem", { itemId: id });
              await loadFullPlan(plan.id);
            }}
            onLocateOnMap={handleLocateOnMap}
          />
        )}

        {/* TAB 4: PASSES & TICKETING */}
        {activeTab === "tickets" && (
          <PassesOffersView
            plan={plan}
            passes={passes}
            offers={offers}
            bookings={bookings}
            onAddPass={async (pass) => {
              await dispatchAction("addPass", { planId: plan.id, pass });
              await loadFullPlan(plan.id);
            }}
            onDeletePass={async (passId: string) => {
              await dispatchAction("deletePass", { planId: plan.id, passId });
              await loadFullPlan(plan.id);
            }}
            onAddOffer={async (offer) => {
              await dispatchAction("addOffer", { planId: plan.id, offer });
              await loadFullPlan(plan.id);
            }}
            onDeleteOffer={async (offerId: string) => {
              await dispatchAction("deleteOffer", { planId: plan.id, offerId });
              await loadFullPlan(plan.id);
            }}
            onCreateBooking={async (data) => {
              await dispatchAction("createTicketBooking", { planId: plan.id, ...data });
              await loadFullPlan(plan.id);
            }}
            onUpdateBookingPaid={async (bookingId: string, additionalPaidPaise: number) => {
              await dispatchAction("recordTicketPayment", { planId: plan.id, bookingId, additionalPaidPaise });
              await loadFullPlan(plan.id);
            }}
            onDeleteBooking={async (bookingId: string) => {
              await dispatchAction("deleteTicketBooking", { planId: plan.id, bookingId });
              await loadFullPlan(plan.id);
            }}
            onCheckInTicket={async (ticketNo: string, count?: number) => {
              await dispatchAction("checkInTicket", { planId: plan.id, ticketNo, count });
              await loadFullPlan(plan.id);
            }}
          />
        )}

        {/* TAB 5: P&L & FINANCE */}
        {activeTab === "finance" && (
          <FinancePnlView
            plan={plan}
            items={items}
            passes={passes}
            bookings={bookings}
            expenses={expenses}
            sponsors={sponsors}
            onUpdatePlan={handleUpdatePlan}
            onAddExpense={async (expense) => {
              await dispatchAction("addExpense", { planId: plan.id, expense });
              await loadFullPlan(plan.id);
            }}
            onUpdateExpense={async (expense: Expense) => {
              await dispatchAction("updateExpense", { planId: plan.id, expense });
              await loadFullPlan(plan.id);
            }}
            onDeleteExpense={async (expenseId: string) => {
              await dispatchAction("deleteExpense", { planId: plan.id, expenseId });
              await loadFullPlan(plan.id);
            }}
          />
        )}

        {/* TAB 6: TEAM & SAFETY */}
        {activeTab === "team" && (
          <TeamOperationsView
            plan={plan}
            vendors={vendors}
            staff={staff}
            guests={guests}
            sponsors={sponsors}
            risks={risks}
            tasks={tasks}
            schedule={schedule}
            onAddVendor={async (vendor) => {
              await dispatchAction("addVendor", { planId: plan.id, vendor });
              await loadFullPlan(plan.id);
            }}
            onUpdateVendor={async (vendor: VendorContact) => {
              await dispatchAction("updateVendor", { planId: plan.id, vendor });
              await loadFullPlan(plan.id);
            }}
            onDeleteVendor={async (vendorId: string) => {
              await dispatchAction("deleteVendor", { planId: plan.id, vendorId });
              await loadFullPlan(plan.id);
            }}
            onAddStaff={async (member) => {
              await dispatchAction("addStaff", { planId: plan.id, member });
              await loadFullPlan(plan.id);
            }}
            onDeleteStaff={async (staffId: string) => {
              await dispatchAction("deleteStaff", { planId: plan.id, staffId });
              await loadFullPlan(plan.id);
            }}
            onAddGuest={async (guest) => {
              await dispatchAction("addGuest", { planId: plan.id, guest });
              await loadFullPlan(plan.id);
            }}
            onBulkAddGuests={async (names: string[], group?: string) => {
              await dispatchAction("bulkAddGuests", { planId: plan.id, names, group });
              await loadFullPlan(plan.id);
            }}
            onUpdateGuest={async (guest: GuestContact) => {
              await dispatchAction("updateGuest", { planId: plan.id, guest });
              await loadFullPlan(plan.id);
            }}
            onDeleteGuest={async (guestId: string) => {
              await dispatchAction("deleteGuest", { planId: plan.id, guestId });
              await loadFullPlan(plan.id);
            }}
            onAddSponsor={async (sponsor) => {
              await dispatchAction("addSponsor", { planId: plan.id, sponsor });
              await loadFullPlan(plan.id);
            }}
            onUpdateSponsor={async (sponsor: SponsorPlan) => {
              await dispatchAction("updateSponsor", { planId: plan.id, sponsor });
              await loadFullPlan(plan.id);
            }}
            onDeleteSponsor={async (sponsorId: string) => {
              await dispatchAction("deleteSponsor", { planId: plan.id, sponsorId });
              await loadFullPlan(plan.id);
            }}
            onAddRisk={async (risk) => {
              await dispatchAction("addRisk", { planId: plan.id, risk });
              await loadFullPlan(plan.id);
            }}
            onUpdateRisk={async (risk: RiskItem) => {
              await dispatchAction("updateRisk", { planId: plan.id, risk });
              await loadFullPlan(plan.id);
            }}
            onDeleteRisk={async (riskId: string) => {
              await dispatchAction("deleteRisk", { planId: plan.id, riskId });
              await loadFullPlan(plan.id);
            }}
            onAddTask={async (task) => {
              await dispatchAction("saveTask", { planId: plan.id, task });
              await loadFullPlan(plan.id);
            }}
            onToggleTask={async (taskId: string) => {
              await dispatchAction("toggleTask", { planId: plan.id, taskId });
              await loadFullPlan(plan.id);
            }}
            onDeleteTask={async (taskId: string) => {
              await dispatchAction("deleteTask", { planId: plan.id, taskId });
              await loadFullPlan(plan.id);
            }}
            onAddScheduleSlot={async (slot) => {
              await dispatchAction("addScheduleSlot", { planId: plan.id, slot });
              await loadFullPlan(plan.id);
            }}
            onDeleteScheduleSlot={async (slotId: string) => {
              await dispatchAction("deleteScheduleSlot", { planId: plan.id, slotId });
              await loadFullPlan(plan.id);
            }}
          />
        )}
      </main>

      {/* =========================================================
          PLAN LIBRARY MODAL
         ========================================================= */}
      {showLibraryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 md:p-8 shadow-2xl border border-slate-200 space-y-6">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Event Plan Library</h3>
                <p className="text-xs text-slate-500">Switch between plans, clone layouts, or create new events</p>
              </div>
              <button
                type="button"
                onClick={() => setShowLibraryModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto">
              {plansList.map((p) => {
                const isSelected = p.id === currentPlanId;
                return (
                  <div
                    key={p.id}
                    className={`p-4 rounded-2xl border flex items-center justify-between transition ${
                      isSelected ? "bg-[#FCF7EF] border-[#E23744]/25" : "bg-slate-50 border-slate-200 hover:bg-white"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{p.name}</span>
                        {isSelected && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E23744] text-white">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {p.type.toUpperCase()} · {p.location || "Venue TBD"} · {p.venueWidthFt}×{p.venueDepthFt} ft
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!isSelected && (
                        <button
                          type="button"
                          onClick={() => handleSelectPlan(p.id)}
                          className="px-3 py-1 bg-[#E23744] text-white text-xs font-semibold rounded-lg hover:bg-[#CB202D] transition"
                        >
                          Open
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleClonePlan(p.id, "setup_only")}
                        title="Copy setup: keeps layout, passes, vendors & expenses (resets bookings & dates)"
                        className="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 transition"
                      >
                        Copy Setup
                      </button>

                      <button
                        type="button"
                        onClick={() => handleClonePlan(p.id, "exact")}
                        title="Exact copy: duplicates all items including bookings"
                        className="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 transition"
                      >
                        Exact Copy
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeletePlan(p.id)}
                        title="Delete Plan"
                        className="p-1 text-slate-400 hover:text-red-600 transition"
                      >
                        <SuiteIcon name="close" className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
              <button
                type="button"
                onClick={() => {
                  setShowLibraryModal(false);
                  setShowNewPlanModal(true);
                }}
                className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition"
              >
                + Create New From Template
              </button>

              <button
                type="button"
                onClick={() => setShowLibraryModal(false)}
                className="px-4 py-2 text-xs text-slate-600 hover:text-slate-800 font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          NEW PLAN FROM TEMPLATE MODAL
         ========================================================= */}
      {showNewPlanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 md:p-8 shadow-2xl border border-slate-200 space-y-6">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Start a New Event Plan</h3>
                <p className="text-xs text-slate-500">Pick a pre-configured template or start with a blank plot</p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewPlanModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Event Name</label>
                <input
                  type="text"
                  placeholder="e.g. Pune Tech Expo 2026"
                  value={newPlanName}
                  onChange={(e) => setNewPlanName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Venue / Ground Location</label>
                <input
                  type="text"
                  placeholder="e.g. Amanora Central Courtyard Quad"
                  value={newPlanLocation}
                  onChange={(e) => setNewPlanLocation(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-2">Choose Template</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {(
                    [
                      { id: "expo", name: "Expo / Trade Fair", size: "200×150 ft", icon: "building" },
                      { id: "food_fest", name: "Food & Flea Festival", size: "180×120 ft", icon: "utensils" },
                      { id: "concert", name: "Concert / Show", size: "250×150 ft", icon: "music" },
                      { id: "wedding", name: "Wedding / Party", size: "120×80 ft", icon: "festival" },
                      { id: "blank", name: "Blank Venue", size: "150×100 ft", icon: "cad" },
                    ] as { id: string; name: string; size: string; icon: SuiteIconName }[]
                  ).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setNewTemplateType(tpl.id)}
                      className={`p-3 text-left rounded-2xl border transition ${
                        newTemplateType === tpl.id
                          ? "bg-[#FFF0F1] border-[#E23744] ring-2 ring-[#E23744]/20"
                          : "bg-slate-50 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <SuiteIcon name={tpl.icon} className="w-5 h-5 text-[#E23744]" />
                      <p className="font-bold text-slate-900 text-xs mt-1.5">{tpl.name}</p>
                      <p className="text-[10px] text-slate-400">{tpl.size}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewPlanModal(false)}
                className="px-4 py-2 text-xs text-slate-600 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleCreateFromTemplate(newTemplateType, newPlanName, newPlanLocation)}
                className="px-5 py-2 bg-[#E23744] text-white text-xs font-bold rounded-xl hover:bg-[#CB202D] transition"
              >
                Create Event Plan
              </button>
            </div>
          </div>
        </div>
      )}
      {/* =========================================================
          SAVED VENUE 2D BLUEPRINTS MODAL (SAVE / REUSE / MODIFY)
         ========================================================= */}
      {showBlueprintsModal && planData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 md:p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Reusable 2D Venue Layout Blueprints</h3>
                <p className="text-xs text-slate-500">
                  Save stalls, stages, gates, walkways &amp; passes for a venue once — reuse or modify anytime for future events.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBlueprintsModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            {/* Save Current 2D Setup Box */}
            <div className="p-4 rounded-2xl bg-[#FCF7EF] border border-[#E23744]/25 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Save Current 2D Plan ({items.length} elements · {passes.length} pass tiers)
                </span>
                <span className="text-[11px] text-[#C81E2B] font-semibold">
                  Booking statuses are auto-reset for reuse
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="Blueprint Name (e.g. Amanora Courtyard Standard)"
                  value={blueprintSaveName}
                  onChange={(e) => setBlueprintSaveName(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-[#E23744]/25 bg-white"
                />
                <select
                  value={blueprintTargetId}
                  onChange={(e) => setBlueprintTargetId(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-[#E23744]/25 bg-white"
                >
                  <option value="">Save as New Blueprint</option>
                  {blueprintsList.map((bp) => (
                    <option key={bp.id} value={bp.id}>
                      Modify Existing: {bp.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleSaveAsBlueprint(blueprintTargetId || undefined)}
                  className="px-4 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition shadow-xs"
                >
                  {blueprintTargetId ? "Update Selected Blueprint" : "+ Save Current Layout as Reusable Blueprint"}
                </button>
              </div>
            </div>

            {/* Saved Blueprints List */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Saved Venue Blueprints ({blueprintsList.length})
                </h4>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={blueprintIncludePasses}
                    onChange={(e) => setBlueprintIncludePasses(e.target.checked)}
                    className="rounded text-[#E23744]"
                  />
                  <span>Also load pass tiers &amp; promo codes on apply</span>
                </label>
              </div>

              {blueprintsList.map((bp) => {
                const stallCount = bp.items.filter((i) => i.kind === "stall").length;
                const stageCount = bp.items.filter((i) => i.kind === "stage").length;
                const gateCount = bp.items.filter((i) => i.kind === "gate" || i.kind === "exit").length;
                const isActiveBp = plan.blueprintId === bp.id;
                return (
                  <div
                    key={bp.id}
                    className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isActiveBp ? "bg-emerald-50/50 border-emerald-300" : "bg-slate-50 border-slate-200"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{bp.name}</span>
                        {isActiveBp && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                            Active Blueprint
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {bp.venueLocation || bp.venueName} · {bp.venueWidthFt}×{bp.venueDepthFt} ft · {stallCount} Stalls · {stageCount} Stages · {gateCount} Gates · {bp.passes.length} Passes
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleApplyBlueprint(bp.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold transition"
                      >
                        Load Into This Plan
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCreatePlanFromBlueprint(bp.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                      >
                        + New Event From This
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveAsBlueprint(bp.id)}
                        title="Overwrite this blueprint with your current 2D edits"
                        className="px-2.5 py-1.5 rounded-lg border border-[#E23744]/25 bg-white text-[#C81E2B] text-xs font-semibold hover:bg-[#FFF0F1] transition"
                      >
                        Update
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBlueprint(bp.id)}
                        title="Delete blueprint"
                        className="p-1.5 text-slate-400 hover:text-red-600 transition"
                      >
                        <SuiteIcon name="close" className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          OFFICIAL PRINTABLE SUMMARY MODAL
         ========================================================= */}
      {showPrintModal && planData && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 print:p-0 print:bg-white print:static">
          <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 print:max-h-none print:shadow-none print:border-none print:rounded-none">
            <EventPlanPrintDoc data={planData} onClose={() => setShowPrintModal(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
