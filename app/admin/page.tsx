"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useMarket } from "@/components/market-provider";
import { postJson, refreshBoot } from "@/components/market-store";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";
import { btnPrimary, btnSecondary, btnOutline, field, Note, Badge } from "@/components/ui";
import { inr } from "@/lib/format";
import { CATEGORIES, SUBSCRIPTION_PLANS, type AdminUser, type PlanId } from "@/lib/types";

type AdminTab = "overview" | "stallers" | "hosters" | "customers" | "metering" | "taxonomy" | "audits";
type PlanTier = "Free" | "Pro Studio" | "Enterprise";

const VALID_TABS: AdminTab[] = ["overview", "stallers", "hosters", "customers", "metering", "taxonomy", "audits"];

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout title="System Administration">
          <div className="p-12 text-center text-xs text-slate-500">Loading admin desk…</div>
        </DashboardLayout>
      }
    >
      <AdminDeskContent />
    </Suspense>
  );
}

function AdminDeskContent() {
  const { state, booted, events, setActive, setTicketStatus, replyTicket, savePlatformTaxonomy, saveAccountPlan } = useMarket();
  const searchParams = useSearchParams();
  const router = useRouter();
  const urlTab = searchParams.get("tab") as AdminTab | null;

  const [activeTab, setActiveTab] = useState<AdminTab>(
    urlTab && VALID_TABS.includes(urlTab) ? urlTab : "overview"
  );

  useEffect(() => {
    if (urlTab && VALID_TABS.includes(urlTab)) {
      setActiveTab(urlTab);
    } else if (!urlTab) {
      setActiveTab("overview");
    }
  }, [urlTab]);

  const switchTab = (tab: AdminTab) => {
    setActiveTab(tab);
    router.replace(`/admin?tab=${tab}`, { scroll: false });
  };

  const [feedback, setFeedback] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paused">("all");

  // Dynamic Categories State (synced to DB)
  const [categoriesList, setCategoriesList] = useState<string[]>(
    state.platformCategories?.length ? state.platformCategories : [...CATEGORIES]
  );
  const [newCatName, setNewCatName] = useState("");
  const [pendingDeleteCat, setPendingDeleteCat] = useState<string | null>(null);

  // Subscriptions Mapping (userId -> Plan, synced to DB)
  const [accountPlans, setAccountPlans] = useState<Record<string, PlanTier>>(
    (state.platformPlans as Record<string, PlanTier>) || {}
  );

  useEffect(() => {
    if (state.platformCategories && state.platformCategories.length > 0) {
      setCategoriesList(state.platformCategories);
    }
  }, [state.platformCategories]);

  useEffect(() => {
    if (state.platformPlans && Object.keys(state.platformPlans).length > 0) {
      setAccountPlans(state.platformPlans as Record<string, PlanTier>);
    }
  }, [state.platformPlans]);

  // Ticket reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Modal for inspecting / editing user credentials
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [editRole, setEditRole] = useState<string>("customer");
  const [resetPassword, setResetPassword] = useState("");
  const [savingUser, setSavingUser] = useState(false);

  // Create User Modal
  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPhone, setNewUserPhone] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState<"customer" | "seller" | "host" | "admin">("seller");

  const allPeople = useMemo<AdminUser[]>(() => state.people, [state.people]);

  const stallers = useMemo(() => allPeople.filter((p) => p.role === "seller"), [allPeople]);
  const hosters = useMemo(() => allPeople.filter((p) => p.role === "host"), [allPeople]);
  const customers = useMemo(() => allPeople.filter((p) => p.role === "customer"), [allPeople]);

  const filterPeople = (list: AdminUser[]) => {
    const q = searchQuery.trim().toLowerCase();
    return list.filter((u) => {
      if (statusFilter === "active" && !u.active) return false;
      if (statusFilter === "paused" && u.active) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q)
      );
    });
  };

  if (!booted) {
    return (
      <DashboardLayout title="System Administration">
        <div className="max-w-6xl mx-auto p-12 rounded-2xl border border-[#ECE5D8] bg-white text-center text-xs text-slate-500">
          Loading platform governance desk…
        </div>
        {createUserOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#ECE5D8] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECE5D8]">
              <h3 className="text-base font-bold text-[#0F172A]">Create Platform Account</h3>
              <button
                type="button"
                onClick={() => setCreateUserOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingUser(true);
                const res = await postJson("/api/act", {
                  type: "adminCreateUser",
                  name: newUserName,
                  email: newUserEmail,
                  phone: newUserPhone,
                  password: newUserPassword,
                  role: newUserRole,
                });
                if (res.ok) {
                  await refreshBoot();
                  setCreateUserOpen(false);
                  setNewUserName("");
                  setNewUserEmail("");
                  setNewUserPhone("");
                  setNewUserPassword("");
                }
                setFeedback(res.message);
                setSavingUser(false);
              }}
              className="mt-4 space-y-3 text-xs"
            >
              <input
                type="text"
                required
                placeholder="Full Name / Business Name"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                className={field}
              />
              <input
                type="email"
                required
                placeholder="Email address"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                className={field}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="tel"
                  required
                  placeholder="10-digit Phone"
                  value={newUserPhone}
                  onChange={(e) => setNewUserPhone(e.target.value)}
                  className={field}
                />
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as "customer" | "seller" | "host" | "admin")}
                  className={field}
                >
                  <option value="seller">Seller</option>
                  <option value="host">Host</option>
                  <option value="customer">Customer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Initial Password (min 6 chars)"
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                className={field}
              />
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setCreateUserOpen(false)} className={`${btnOutline} py-2 px-4 text-xs`}>
                  Cancel
                </button>
                <button type="submit" disabled={savingUser} className={`${btnPrimary} py-2 px-4 text-xs`}>
                  {savingUser ? "Creating…" : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
    );
  }

  const filteredStallers = filterPeople(stallers);
  const filteredHosters = filterPeople(hosters);
  const filteredCustomers = filterPeople(customers);

  const deliveredGmv = state.orders
    .filter((o) => o.status === "delivered")
    .reduce((sum, o) => sum + o.total, 0);
  const allEventsCount = events.length + state.customEvents.length;
  const openTicketsCount = state.tickets.filter((t) => t.status !== "resolved").length;
  const activePercent = allPeople.length
    ? Math.round((allPeople.filter((p) => p.active).length / allPeople.length) * 100)
    : 100;

  const planCounts = stallers.reduce(
    (acc, s) => {
      const p = accountPlans[s.id] || "Free";
      acc[p] += 1;
      return acc;
    },
    { Free: 0, "Pro Studio": 0, Enterprise: 0 } as Record<PlanTier, number>
  );

  const handleToggleActive = async (userId: string, currentActive: boolean) => {
    setFeedback(null);
    const res = await setActive(userId, !currentActive);
    setFeedback(res.message);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const name = newCatName.trim();
    if (categoriesList.some((c) => c.toLowerCase() === name.toLowerCase())) {
      setFeedback(`Category "${name}" already exists in taxonomy.`);
      return;
    }
    const next = [...categoriesList, name];
    setCategoriesList(next);
    setNewCatName("");
    const res = await savePlatformTaxonomy(next);
    setFeedback(res.ok ? `Category "${name}" saved to marketplace taxonomy.` : res.message);
  };

  const handleConfirmDeleteCategory = async (name: string) => {
    const next = categoriesList.filter((c) => c !== name);
    setCategoriesList(next);
    setPendingDeleteCat(null);
    const res = await savePlatformTaxonomy(next);
    setFeedback(res.ok ? `Category "${name}" removed from taxonomy.` : res.message);
  };

  const handleUpgradePlan = async (userId: string, plan: PlanTier) => {
    setAccountPlans((prev) => ({ ...prev, [userId]: plan }));
    const res = await saveAccountPlan(userId, plan);
    setFeedback(res.message);
  };

  const handleExportDirectoryCsv = () => {
    const rows = allPeople.map((p) => [
      `"${p.id}"`,
      `"${p.name}"`,
      `"${p.role}"`,
      `"${p.email}"`,
      `"${p.phone || ""}"`,
      `"${p.city}"`,
      p.active ? "ACTIVE" : "PAUSED",
      `"${accountPlans[p.id] || (p.role === "seller" ? "Free" : "-")}"`,
    ]);
    const csv = "data:text/csv;charset=utf-8," + ["ID,Name,Role,Email,Phone,City,Status,Plan", ...rows.map((r) => r.join(","))].join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csv);
    link.download = `Gate_Admin_Directory_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setFeedback(`Exported ${allPeople.length} platform profiles to CSV.`);
  };

  const handleTicketReply = async (ticketId: string) => {
    const msg = (replyDrafts[ticketId] || "").trim();
    if (!msg) return;
    const res = await replyTicket(ticketId, msg);
    setReplyDrafts((prev) => ({ ...prev, [ticketId]: "" }));
    setFeedback(res.message);
  };

  const planPillClass = (plan: PlanTier) => {
    if (plan === "Enterprise") {
      return "bg-amber-50 text-amber-800 border border-amber-300";
    }
    if (plan === "Pro Studio") {
      return "bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] text-[#9A3412] border border-[#FDBA74]/70";
    }
    return "bg-[#F5EFE4] text-slate-700 border border-[#ECE5D8]";
  };

  const tabsConfig: { id: AdminTab; label: string; count?: number }[] = [
    { id: "overview", label: "Executive Overview" },
    { id: "stallers", label: "Staller Profiles", count: stallers.length },
    { id: "hosters", label: "Hoster Orgs", count: hosters.length },
    { id: "customers", label: "Customers", count: customers.length },
    { id: "metering", label: "Storage & Metering", count: (state.allOrgUsage ?? []).length },
    { id: "taxonomy", label: "Taxonomy & Plans" },
    { id: "audits", label: "Audits & Tickets", count: openTicketsCount },
  ];

  return (
    <DashboardLayout
      title="Platform Governance & Super Admin Desk"
      subtitle="Unified oversight for stall businesses, event organizers, shopper accounts, marketplace taxonomy, and support compliance."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setCreateUserOpen(true)} className={`${btnPrimary} py-2 px-3.5 text-xs`}>
            + Create User
          </button>
          <button type="button" onClick={handleExportDirectoryCsv} className={`${btnSecondary} py-2 px-3.5 text-xs`}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export Directory
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-[11px] font-bold text-emerald-700">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            System Healthy
          </span>
        </div>
      }
    >
      <div className="max-w-7xl mx-auto space-y-6">
        <Note>{feedback}</Note>

        {/* Executive KPI Bento Grid — Warm Bazaar Surfaces with Distinct Role Accents */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => switchTab("stallers")}
            className="text-left rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs hover:border-[#FDBA74] transition group cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Staller Businesses</span>
              <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] border border-[#FDBA74]/60 text-[#9A3412] flex items-center justify-center">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5" />
                </svg>
              </span>
            </div>
            <p className="text-3xl font-extrabold text-[#0F172A] mt-2 font-mono">{stallers.length}</p>
            <div className="mt-2 flex items-center justify-between text-[11px]">
              <span className="font-semibold text-emerald-700">
                {stallers.filter((s) => s.active).length} active storefronts
              </span>
              <span className="text-[#EA580C] font-bold group-hover:translate-x-0.5 transition-transform">View →</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => switchTab("hosters")}
            className="text-left rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs hover:border-emerald-300 transition group cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Hoster Organizations</span>
              <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </span>
            </div>
            <p className="text-3xl font-extrabold text-[#0F172A] mt-2 font-mono">{hosters.length}</p>
            <div className="mt-2 flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-600">{allEventsCount} total markets</span>
              <span className="text-emerald-700 font-bold group-hover:translate-x-0.5 transition-transform">Inspect →</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => switchTab("customers")}
            className="text-left rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs hover:border-amber-300 transition group cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Customer Accounts</span>
              <span className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197" />
                </svg>
              </span>
            </div>
            <p className="text-3xl font-extrabold text-[#0F172A] mt-2 font-mono">{customers.length}</p>
            <div className="mt-2 flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-600">{state.orders.length} platform orders</span>
              <span className="text-amber-700 font-bold group-hover:translate-x-0.5 transition-transform">Accounts →</span>
            </div>
          </button>

          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Delivered GMV</span>
              <span className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V7m0 1v8m0 0v1" />
                </svg>
              </span>
            </div>
            <p className="text-3xl font-extrabold text-emerald-700 mt-2 font-mono">{inr(deliveredGmv)}</p>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
              <span>{activePercent}% accounts active</span>
              <span className="font-semibold text-slate-700">{openTicketsCount} open tickets</span>
            </div>
          </div>
        </div>

        {/* Clean Warm Sand Segmented Tabs Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-[#ECE5D8] p-2 shadow-2xs">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {tabsConfig.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? "bg-gradient-to-r from-[#C81E2B] via-[#E23744] to-[#F43F5E] text-white shadow-sm shadow-rose-500/15"
                      : "text-slate-600 hover:text-[#0F172A] hover:bg-[#FCF7EF]"
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === "number" && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                        isSelected ? "bg-white/20 text-white" : "bg-[#F5EFE4] text-slate-700"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {(activeTab === "stallers" || activeTab === "hosters" || activeTab === "customers") && (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-56">
                <svg
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, email, city…"
                  className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] pl-8 pr-3 py-1.5 text-xs text-[#0F172A] placeholder:text-slate-400 focus:bg-white focus:border-[#E23744] outline-none"
                />
              </div>
              <div className="flex rounded-xl bg-[#F5EFE4] p-0.5 border border-[#ECE5D8] text-[11px] font-bold">
                {(["all", "active", "paused"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg capitalize cursor-pointer transition ${
                      statusFilter === st ? "bg-white text-[#0F172A] shadow-2xs" : "text-slate-600"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* TAB 0: EXECUTIVE OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Warm Editorial Hero Banner (Light Surface, Never Solid Red or Black) */}
            <div className="rounded-3xl border border-[#FDBA74]/60 bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/85 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-2xs">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-[#FDBA74]/70 px-3 py-1 text-[11px] font-bold text-[#9A3412]">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                  <span>Gate Marketplace Operations Pulse</span>
                </div>
                <h2 className="text-xl font-extrabold text-[#0F172A] tracking-tight">
                  Every market, open all year — platform-wide KYC, booths &amp; commerce health
                </h2>
                <p className="text-xs text-[#57534E] leading-relaxed">
                  Review merchant storefronts, approve venue host committees, curate taxonomy categories, and triage live shopper support tickets from one unified cream-light workspace.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <button type="button" onClick={() => switchTab("stallers")} className={`${btnPrimary} py-2.5 px-4 text-xs`}>
                  Review Staller KYC ({stallers.length})
                </button>
                <button type="button" onClick={() => switchTab("audits")} className={`${btnOutline} py-2.5 px-4 text-xs border-[#FDBA74]/80`}>
                  Open Tickets ({openTicketsCount})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Plan Distribution Breakdown */}
              <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#ECE5D8] pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">SaaS Tier Distribution</h3>
                    <p className="text-[11px] text-slate-500">Registered merchant subscription split</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab("taxonomy")}
                    className="text-[11px] font-bold text-[#EA580C] hover:underline cursor-pointer"
                  >
                    Manage →
                  </button>
                </div>
                <div className="space-y-3">
                  {(
                    [
                      { tier: "Enterprise" as const, count: planCounts.Enterprise, bar: "bg-amber-500", tint: "text-amber-800" },
                      { tier: "Pro Studio" as const, count: planCounts["Pro Studio"], bar: "bg-gradient-to-r from-[#E23744] to-[#EA580C]", tint: "text-[#9A3412]" },
                      { tier: "Free" as const, count: planCounts.Free, bar: "bg-slate-400", tint: "text-slate-700" },
                    ]
                  ).map((row) => {
                    const pct = stallers.length ? Math.round((row.count / stallers.length) * 100) : 0;
                    return (
                      <div key={row.tier} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-bold ${row.tint}`}>{row.tier}</span>
                          <span className="font-mono text-slate-600">{row.count} ({pct}%)</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#F5EFE4] overflow-hidden">
                          <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${Math.max(pct, 6)}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Active Markets & Hosts Snapshot */}
              <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#ECE5D8] pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">Active Markets &amp; Events</h3>
                    <p className="text-[11px] text-slate-500">Live &amp; upcoming neighborhood fleas</p>
                  </div>
                  <Link href="/events" className="text-[11px] font-bold text-[#EA580C] hover:underline">
                    Directory →
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {[...events, ...state.customEvents].slice(0, 4).map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#FCF7EF] border border-[#ECE5D8]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0F172A] truncate">{ev.title}</p>
                        <p className="text-[10px] text-slate-500 truncate">
                          {ev.venue.name} · {ev.date}
                        </p>
                      </div>
                      <Link
                        href={`/events/${ev.slug}/admin`}
                        className="px-2.5 py-1 rounded-lg bg-white border border-[#ECE5D8] hover:border-[#FDBA74] text-[10px] font-bold text-[#9A3412] shrink-0"
                      >
                        Ops Desk
                      </Link>
                    </div>
                  ))}
                </div>
              </div>

              {/* Support Queue & Recent Audit Pulse */}
              <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#ECE5D8] pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#0F172A]">Governance &amp; Tickets</h3>
                    <p className="text-[11px] text-slate-500">Recent security events &amp; complaints</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab("audits")}
                    className="text-[11px] font-bold text-[#EA580C] hover:underline cursor-pointer"
                  >
                    Triage →
                  </button>
                </div>
                <div className="space-y-2.5">
                  {state.tickets.slice(0, 2).map((t) => (
                    <div key={t.id} className="p-2.5 rounded-xl bg-[#FCF7EF] border border-[#ECE5D8] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[#0F172A] truncate">{t.subject}</p>
                        <Badge variant={t.status === "resolved" ? "success" : t.status === "in_progress" ? "warning" : "primary"}>
                          {t.status.replace("_", " ")}
                        </Badge>
                      </div>
                      <p className="text-[10px] text-slate-500 truncate">{t.userName} · {t.body}</p>
                    </div>
                  ))}
                  {(state.audit ?? []).slice(-2).reverse().map((a) => (
                    <div key={a.id} className="p-2.5 rounded-xl bg-white border border-[#ECE5D8] text-[11px]">
                      <p className="font-bold text-[#0F172A] truncate">{a.action}</p>
                      <p className="text-slate-500 truncate">{a.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: STALLER PROFILES & LOGINS */}
        {activeTab === "stallers" && (
          <div className="rounded-2xl border border-[#ECE5D8] bg-white overflow-hidden shadow-2xs">
            <div className="px-6 py-4 border-b border-[#ECE5D8] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">Registered Stallers &amp; Businesses</h3>
                <p className="text-xs text-slate-500">Manage merchant profiles, KYC login credentials, and subscription tiers</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#F5EFE4] text-[11px] font-bold text-slate-700 border border-[#ECE5D8]">
                Showing {filteredStallers.length} of {stallers.length} Stallers
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FCF7EF] border-b border-[#ECE5D8] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3.5">Business &amp; Owner</th>
                    <th className="px-6 py-3.5">Category &amp; Area</th>
                    <th className="px-6 py-3.5">Login Email &amp; Phone</th>
                    <th className="px-6 py-3.5">Plan Tier</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE5D8]">
                  {filteredStallers.map((staller) => {
                    const shop = state.shops.find((s) => s.ownerId === staller.id) || state.shops.find((s) => s.name === staller.name);
                    const plan = accountPlans[staller.id] || "Free";
                    return (
                      <tr key={staller.id} className="hover:bg-[#FCF7EF]/60 transition">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] text-[#9A3412] border border-[#FDBA74]/70 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                              {staller.name.slice(0, 2)}
                            </div>
                            <div>
                              <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
                                <span>{staller.name}</span>
                                {shop && (
                                  <Link
                                    href={`/store/${shop.slug}`}
                                    target="_blank"
                                    className="text-[#EA580C] hover:text-[#C81E2B]"
                                    title="View Public Storefront"
                                  >
                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                    </svg>
                                  </Link>
                                )}
                              </div>
                              <div className="text-xs text-slate-500 font-mono">ID: {staller.id}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F5EFE4] text-slate-800 border border-[#ECE5D8]">
                            {shop?.category || "Handmade"}
                          </span>
                          <div className="text-xs text-slate-500 mt-1">{staller.city} · {shop?.area || "Hadapsar"}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-mono text-xs text-[#0F172A]">{staller.email}</div>
                          <div className="text-xs text-slate-500">{staller.phone || "No phone"}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full inline-block ${planPillClass(plan)}`}>
                            {plan}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={staller.active ? "success" : "danger"}>
                            {staller.active ? "ACTIVE" : "PAUSED"}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedUser(staller);
                                setEditRole(staller.role);
                              }}
                              className="text-xs font-bold text-[#9A3412] bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#FDBA74]/60 px-2.5 py-1 rounded-lg transition cursor-pointer"
                            >
                              Inspect
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(staller.id, staller.active)}
                              className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                                staller.active
                                  ? "border-[#ECE5D8] text-slate-700 hover:bg-slate-100"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              }`}
                            >
                              {staller.active ? "Pause" : "Restore"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredStallers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-xs text-slate-500">
                        No stallers match the current search filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: HOSTER PROFILES & LOGINS */}
        {activeTab === "hosters" && (
          <div className="rounded-2xl border border-[#ECE5D8] bg-white overflow-hidden shadow-2xs">
            <div className="px-6 py-4 border-b border-[#ECE5D8] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">Registered Event Organizers &amp; Hosts</h3>
                <p className="text-xs text-slate-500">Manage flea market curators, mall events teams, and society committees</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#F5EFE4] text-[11px] font-bold text-slate-700 border border-[#ECE5D8]">
                {filteredHosters.length} Hosts
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FCF7EF] border-b border-[#ECE5D8] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3.5">Host Organization</th>
                    <th className="px-6 py-3.5">Kind &amp; Venue City</th>
                    <th className="px-6 py-3.5">Login Email &amp; Phone</th>
                    <th className="px-6 py-3.5">Events Scheduled</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE5D8]">
                  {filteredHosters.map((hoster) => (
                    <tr key={hoster.id} className="hover:bg-[#FCF7EF]/60 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                            {hoster.name.slice(0, 2)}
                          </div>
                          <div>
                            <div className="font-bold text-[#0F172A]">{hoster.name}</div>
                            <div className="text-xs text-slate-500 font-mono">ID: {hoster.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="neutral">VENUE TEAM</Badge>
                        <div className="text-xs text-slate-500 mt-1">{hoster.city}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-mono text-xs text-[#0F172A]">{hoster.email}</div>
                        <div className="text-xs text-slate-500">{hoster.phone || "No phone"}</div>
                      </td>
                      <td className="px-6 py-4 font-semibold text-[#0F172A]">
                        {state.customEvents.filter((e) => e.host.id === hoster.id || e.host.name === hoster.name).length} custom markets
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={hoster.active ? "success" : "danger"}>
                          {hoster.active ? "ACTIVE" : "PAUSED"}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedUser(hoster);
                              setEditRole(hoster.role);
                            }}
                            className="text-xs font-bold text-[#9A3412] bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#FDBA74]/60 px-2.5 py-1 rounded-lg transition cursor-pointer"
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(hoster.id, hoster.active)}
                            className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                              hoster.active
                                ? "border-[#ECE5D8] text-slate-700 hover:bg-slate-100"
                                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            {hoster.active ? "Pause" : "Restore"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredHosters.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-xs text-slate-500">
                        No hosters match the current search filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: CUSTOMER ACCOUNTS */}
        {activeTab === "customers" && (
          <div className="rounded-2xl border border-[#ECE5D8] bg-white overflow-hidden shadow-2xs">
            <div className="px-6 py-4 border-b border-[#ECE5D8] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">Customer Logins &amp; Shoppers</h3>
                <p className="text-xs text-slate-500">Retail marketplace visitors, pass holders, and order accounts</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#F5EFE4] text-[11px] font-bold text-slate-700 border border-[#ECE5D8]">
                {filteredCustomers.length} Customers
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FCF7EF] border-b border-[#ECE5D8] text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3.5">Customer Name</th>
                    <th className="px-6 py-3.5">Email &amp; Phone</th>
                    <th className="px-6 py-3.5">City</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE5D8]">
                  {filteredCustomers.map((c) => (
                    <tr key={c.id} className="hover:bg-[#FCF7EF]/60 transition">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                            {c.name.slice(0, 2)}
                          </div>
                          <div>
                            <p className="font-bold text-[#0F172A]">{c.name}</p>
                            <p className="text-[11px] text-slate-500 font-mono">ID: {c.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-mono text-xs text-slate-800">{c.email}</div>
                        <div className="text-xs text-slate-500">{c.phone || "No phone"}</div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-700 font-medium">{c.city}</td>
                      <td className="px-6 py-4">
                        <Badge variant={c.active ? "success" : "danger"}>
                          {c.active ? "ACTIVE" : "PAUSED"}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedUser(c);
                              setEditRole(c.role);
                            }}
                            className="text-xs font-bold text-[#9A3412] bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#FDBA74]/60 px-2.5 py-1 rounded-lg transition cursor-pointer"
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(c.id, c.active)}
                            className="text-xs font-semibold text-slate-700 border border-[#ECE5D8] hover:bg-slate-100 px-2.5 py-1 rounded-lg cursor-pointer"
                          >
                            {c.active ? "Pause" : "Restore"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: TAXONOMIES & SUBSCRIPTIONS */}
        {activeTab === "taxonomy" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Dynamic Category Taxonomy */}
            <div className="rounded-2xl border border-[#ECE5D8] bg-white p-6 shadow-2xs space-y-4">
              <div className="border-b border-[#ECE5D8] pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">Marketplace Category Taxonomy</h3>
                  <p className="text-xs text-slate-500">Add or remove categories across storefront discovery</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F5EFE4] border border-[#ECE5D8] text-[11px] font-bold text-slate-700">
                  {categoriesList.length} total
                </span>
              </div>

              <form onSubmit={handleAddCategory} className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Handmade Ceramics or Organic Teas"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className={field}
                />
                <button type="submit" className={`${btnPrimary} shrink-0 py-2 px-4 text-xs`}>
                  Add Category
                </button>
              </form>

              <div className="divide-y divide-[#ECE5D8] max-h-80 overflow-y-auto pr-1">
                {categoriesList.map((cat) => (
                  <div key={cat} className="py-2.5 flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-[#0F172A]">{cat}</span>
                    {pendingDeleteCat === cat ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleConfirmDeleteCategory(cat)}
                          className="px-2 py-0.5 rounded-md bg-rose-600 text-white font-bold text-[10px] cursor-pointer"
                        >
                          Confirm Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteCat(null)}
                          className="px-2 py-0.5 rounded-md bg-[#F5EFE4] text-slate-700 font-semibold text-[10px] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPendingDeleteCat(cat)}
                        className="text-slate-400 hover:text-rose-600 font-bold px-1.5 py-0.5 rounded hover:bg-rose-50 cursor-pointer"
                        aria-label={`Remove ${cat}`}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Subscriptions & Tiers */}
            <div className="rounded-2xl border border-[#ECE5D8] bg-white p-6 shadow-2xs space-y-4">
              <div className="border-b border-[#ECE5D8] pb-3">
                <h3 className="text-base font-bold text-[#0F172A]">Subscription Plans Allocation</h3>
                <p className="text-xs text-slate-500">Assign Creative Studio &amp; Enterprise portal access per merchant</p>
              </div>

              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {stallers.map((s) => {
                  const currentPlan = accountPlans[s.id] || "Free";
                  return (
                    <div
                      key={s.id}
                      className="p-3.5 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#0F172A]">{s.name}</p>
                        <p className="text-[11px] text-slate-500 font-mono">{s.email}</p>
                      </div>
                      <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#ECE5D8]">
                        {(["Free", "Pro Studio", "Enterprise"] as const).map((pl) => {
                          const active = currentPlan === pl;
                          return (
                            <button
                              key={pl}
                              type="button"
                              onClick={() => handleUpgradePlan(s.id, pl)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                                active
                                  ? pl === "Enterprise"
                                    ? "bg-amber-500 text-white shadow-2xs"
                                    : pl === "Pro Studio"
                                    ? "bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white shadow-2xs"
                                    : "bg-[#0F172A] text-white shadow-2xs"
                                  : "text-slate-600 hover:bg-[#FCF7EF]"
                              }`}
                            >
                              {pl}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: AUDITS & COMPLAINTS */}
        {activeTab === "audits" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Live Support & Complaints Queue */}
            <div className="rounded-2xl border border-[#ECE5D8] bg-white p-6 shadow-2xs space-y-4">
              <div className="border-b border-[#ECE5D8] pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">Complaints &amp; Support Triage</h3>
                  <p className="text-xs text-slate-500">Review open disputes, vendor questions, and resolution SLA</p>
                </div>
                <Badge variant={openTicketsCount > 0 ? "warning" : "success"}>
                  {openTicketsCount} Open
                </Badge>
              </div>

              {state.tickets.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">No complaints logged across the marketplace.</div>
              ) : (
                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {state.tickets.map((t) => (
                    <div key={t.id} className="p-4 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-[#0F172A]">{t.subject}</p>
                          <p className="text-[11px] text-slate-500">
                            {t.userName} · {t.category || "General"}
                          </p>
                        </div>
                        <Badge
                          variant={
                            t.status === "resolved" ? "success" : t.status === "in_progress" ? "warning" : "primary"
                          }
                        >
                          {t.status.replace("_", " ").toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-700">{t.body}</p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <input
                          type="text"
                          value={replyDrafts[t.id] || ""}
                          onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                          placeholder="Write admin response…"
                          className="flex-1 min-w-[160px] rounded-lg border border-[#ECE5D8] bg-white px-2.5 py-1 text-xs text-[#0F172A] outline-none focus:border-[#E23744]"
                        />
                        <button
                          type="button"
                          onClick={() => handleTicketReply(t.id)}
                          className="px-2.5 py-1 rounded-lg bg-white border border-[#ECE5D8] hover:border-[#FDBA74] text-[11px] font-bold text-[#9A3412] cursor-pointer"
                        >
                          Reply
                        </button>
                        {t.status !== "resolved" && (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await setTicketStatus(t.id, "resolved");
                              setFeedback(res.message);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Resolve
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Platform Security & Activity Audit Log */}
            <div className="rounded-2xl border border-[#ECE5D8] bg-white p-6 shadow-2xs space-y-4">
              <div className="border-b border-[#ECE5D8] pb-3">
                <h3 className="text-base font-bold text-[#0F172A]">Platform Security &amp; Activity Audit Log</h3>
                <p className="text-xs text-slate-500">Immutable timeline of account toggles, bookings, and admin operations</p>
              </div>

              {(state.audit ?? []).length === 0 ? (
                <p className="text-xs text-slate-400 py-10 text-center">No platform security logs recorded yet.</p>
              ) : (
                <div className="divide-y divide-[#ECE5D8] max-h-[420px] overflow-y-auto pr-1">
                  {(state.audit ?? []).slice(-100).reverse().map((a) => (
                    <div key={a.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-bold text-[#0F172A]">{a.action}: </span>
                        <span className="text-slate-600">{a.detail}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0 font-mono">
                        {new Date(a.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: STORAGE METERING & ORG QUOTA BILLING */}
        {activeTab === "metering" && (
          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ECE5D8] pb-4">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">
                  Domain Storage Metering &amp; Organization Billing Quotas
                </h3>
                <p className="text-xs text-slate-500">
                  Track every organization&apos;s storage footprint under gate.com/&lt;org&gt;/website, SKUs, media files, and monthly SaaS billing.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[#0F172A] bg-[#FCF7EF] border border-[#ECE5D8] px-3 py-1.5 rounded-xl">
                {(state.allOrgUsage ?? []).length} Tenant Orgs
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#ECE5D8] text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-2.5 pr-4">Organization &amp; Route</th>
                    <th className="py-2.5 pr-4">Type</th>
                    <th className="py-2.5 pr-4">Storage Used / Quota</th>
                    <th className="py-2.5 pr-4">Footprint</th>
                    <th className="py-2.5 pr-4">Plan &amp; Est. Bill</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE5D8]">
                  {(state.allOrgUsage ?? []).map((u) => {
                    const usedMb = (u.storageUsedBytes / (1024 * 1024)).toFixed(2);
                    const quotaMb = Math.round(u.storageQuotaBytes / (1024 * 1024));
                    const pct = u.storageQuotaBytes > 0 ? Math.min(100, Math.round((u.storageUsedBytes / u.storageQuotaBytes) * 100)) : 0;
                    return (
                      <tr key={u.organizationId} className="hover:bg-[#FCF7EF]/60">
                        <td className="py-3 pr-4">
                          <p className="font-bold text-[#0F172A]">{u.organizationName}</p>
                          <Link
                            href={`/${u.organizationSlug}/website`}
                            className="font-mono text-[11px] text-[#E23744] hover:underline"
                          >
                            /{u.organizationSlug}/website
                          </Link>
                        </td>
                        <td className="py-3 pr-4 capitalize font-semibold text-slate-600">{u.orgType}</td>
                        <td className="py-3 pr-4">
                          <div className="font-mono font-bold text-[#0F172A]">
                            {usedMb} MB / {quotaMb} MB ({pct}%)
                          </div>
                          {u.overageFeeInr > 0 && (
                            <span className="text-[10px] font-bold text-[#C81E2B]">
                              Overage: +{inr(u.overageFeeInr)}/mo
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-[11px] text-slate-600">
                          {u.productCount} SKUs · {u.mediaCount} files · {u.eventCount} events
                        </td>
                        <td className="py-3 pr-4">
                          <select
                            aria-label={`Plan for ${u.organizationName}`}
                            value={u.planId}
                            onChange={async (e) => {
                              const res = await postJson("/api/act", {
                                type: "updateOrgPlan",
                                organizationId: u.organizationId,
                                planId: e.target.value as PlanId,
                              });
                              setFeedback(res.message);
                              await refreshBoot();
                            }}
                            className="rounded-lg border border-[#ECE5D8] bg-[#FCF7EF] px-2 py-1 text-[11px] font-bold"
                          >
                            {Object.values(SUBSCRIPTION_PLANS).map((pl) => (
                              <option key={pl.id} value={pl.id}>
                                {pl.name} ({inr(pl.monthlyPriceInr)}/mo)
                              </option>
                            ))}
                          </select>
                          <p className="mt-1 text-[10px] font-mono text-slate-500">
                            Total: {inr(u.estimatedMonthlyInr)}/mo
                          </p>
                        </td>
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={async () => {
                              const nextStatus = u.status === "suspended" ? "active" : "suspended";
                              const res = await postJson("/api/act", {
                                type: "updateOrgStatus",
                                organizationId: u.organizationId,
                                status: nextStatus,
                              });
                              setFeedback(res.message);
                              await refreshBoot();
                            }}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                              u.status === "suspended"
                                ? "bg-rose-50 text-[#C81E2B] border border-rose-200"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            }`}
                          >
                            {u.status === "suspended" ? "Suspended (Reactivate)" : "Active"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* User Login & Profile Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#ECE5D8] animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-[#ECE5D8]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">Account Inspector</span>
                <h3 className="text-base font-bold text-[#0F172A]">Profile &amp; Login Credentials</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-[#FCF7EF] cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-[#FCF7EF] border border-[#ECE5D8] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Name / Entity</span>
                  <span className="font-bold text-sm text-[#0F172A]">{selectedUser.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Login Email</span>
                  <span className="font-mono text-slate-800">{selectedUser.email}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Phone</span>
                  <span className="text-slate-800">{selectedUser.phone || "No phone provided"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">City</span>
                  <span className="text-slate-800 font-semibold">{selectedUser.city}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Platform Role</span>
                  <select
                    value={editRole || selectedUser.role}
                    onChange={(e) => setEditRole(e.target.value)}
                    className="rounded-lg border border-[#ECE5D8] bg-white px-2 py-1 text-xs font-bold text-[#0F172A]"
                  >
                    <option value="customer">CUSTOMER</option>
                    <option value="seller">SELLER</option>
                    <option value="host">HOST</option>
                    <option value="admin">ADMIN</option>
                  </select>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-slate-500 shrink-0">Reset Password</span>
                  <input
                    type="password"
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    placeholder="New password (min 6 chars)"
                    className="w-44 rounded-lg border border-[#ECE5D8] bg-white px-2.5 py-1 text-xs text-slate-800"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Account Status</span>
                  <Badge variant={selectedUser.active ? "success" : "danger"}>
                    {selectedUser.active ? "ACTIVE" : "PAUSED"}
                  </Badge>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled={savingUser}
                  onClick={async () => {
                    setSavingUser(true);
                    const res = await postJson("/api/act", {
                      type: "adminUpdateUser",
                      userId: selectedUser.id,
                      role: editRole || selectedUser.role,
                      ...(resetPassword.trim() ? { newPassword: resetPassword.trim() } : {}),
                    });
                    if (res.ok) await refreshBoot();
                    setFeedback(res.message);
                    setSavingUser(false);
                    setResetPassword("");
                    if (res.ok) setSelectedUser(null);
                  }}
                  className={`${btnPrimary} py-2 px-4 text-xs`}
                >
                  {savingUser ? "Saving…" : "Save Role / Password"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleToggleActive(selectedUser.id, selectedUser.active);
                    setSelectedUser(null);
                  }}
                  className={selectedUser.active ? `${btnSecondary} py-2 px-4 text-xs` : `${btnPrimary} py-2 px-4 text-xs`}
                >
                  {selectedUser.active ? "Pause Account" : "Activate Account"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetPassword("");
                    setSelectedUser(null);
                  }}
                  className={`${btnOutline} py-2 px-4 text-xs`}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {createUserOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#ECE5D8] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECE5D8]">
              <h3 className="text-base font-bold text-[#0F172A]">Create Platform Account</h3>
              <button
                type="button"
                onClick={() => setCreateUserOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingUser(true);
                const res = await postJson("/api/act", {
                  type: "adminCreateUser",
                  name: newUserName,
                  email: newUserEmail,
                  phone: newUserPhone,
                  password: newUserPassword,
                  role: newUserRole,
                });
                if (res.ok) {
                  await refreshBoot();
                  setCreateUserOpen(false);
                  setNewUserName("");
                  setNewUserEmail("");
                  setNewUserPhone("");
                  setNewUserPassword("");
                }
                setFeedback(res.message);
                setSavingUser(false);
              }}
              className="mt-4 space-y-3 text-xs"
            >
              <input
                type="text"
                required
                placeholder="Full Name / Business Name"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                className={field}
              />
              <input
                type="email"
                required
                placeholder="Email address"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                className={field}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="tel"
                  required
                  placeholder="10-digit Phone"
                  value={newUserPhone}
                  onChange={(e) => setNewUserPhone(e.target.value)}
                  className={field}
                />
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as "customer" | "seller" | "host" | "admin")}
                  className={field}
                >
                  <option value="seller">Seller</option>
                  <option value="host">Host</option>
                  <option value="customer">Customer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Initial Password (min 6 chars)"
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                className={field}
              />
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setCreateUserOpen(false)} className={`${btnOutline} py-2 px-4 text-xs`}>
                  Cancel
                </button>
                <button type="submit" disabled={savingUser} className={`${btnPrimary} py-2 px-4 text-xs`}>
                  {savingUser ? "Creating…" : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
