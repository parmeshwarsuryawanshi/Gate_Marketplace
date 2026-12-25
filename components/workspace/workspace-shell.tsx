"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";
import { ArrowRightIcon, btnForwardPill } from "@/components/ui";
import { useMarket } from "@/components/market-provider";
import { postJson, refreshBoot } from "@/components/market-store";
import { CATEGORIES, SUBSCRIPTION_PLANS, type Category, type OrgType } from "@/lib/types";
import { businessWebsiteUrl, storefrontShopUrl } from "@/lib/routing/public-routes";

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function WorkspaceShell({
  orgSlug,
  section,
  title,
  subtitle,
  children,
}: {
  orgSlug: string;
  section: "overview" | "reports" | "history" | "team" | "websites";
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { state, booted } = useMarket();
  const router = useRouter();
  const pathname = usePathname();
  const [copied, setCopied] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [showNewOrg, setShowNewOrg] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newType, setNewType] = useState<OrgType>("business");
  const [newCategory, setNewCategory] = useState<Category>("Handmade");
  const [createNote, setCreateNote] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const myOrgs = state.myOrganizations ?? [];
  const activeOrg =
    myOrgs.find((o) => o.slug === orgSlug) ??
    (state.activeOrganization?.slug === orgSlug ? state.activeOrganization : null) ??
    state.activeOrganization;

  const usage = state.orgUsage;
  const plan = activeOrg ? SUBSCRIPTION_PLANS[activeOrg.planId] : SUBSCRIPTION_PLANS.plan_free;
  const usedBytes = usage?.storageUsedBytes ?? activeOrg?.storageUsedBytes ?? 0;
  const quotaBytes = usage?.storageQuotaBytes ?? activeOrg?.storageQuotaBytes ?? plan.storageQuotaBytes;
  const usagePct = quotaBytes > 0 ? Math.min(100, Math.round((usedBytes / quotaBytes) * 100)) : 0;

  const websitePath = activeOrg ? businessWebsiteUrl(activeOrg.slug) : `/${orgSlug}/website`;
  const shopPath = activeOrg ? storefrontShopUrl(activeOrg.slug) : `/shops/${orgSlug}`;

  const tabs = [
    { id: "overview", label: "Overview", href: `/workspace/${orgSlug}` },
    { id: "reports", label: "Reports & Analytics", href: `/workspace/${orgSlug}/reports` },
    { id: "history", label: "Activity History", href: `/workspace/${orgSlug}/history` },
    { id: "team", label: "Team & Roles", href: `/workspace/${orgSlug}/team` },
    { id: "websites", label: "Websites & Media Vault", href: `/workspace/${orgSlug}/websites` },
    { id: "pos", label: "POS", href: `/pos` },
    { id: "orders", label: "Orders", href: `/orders` },
    { id: "products", label: "Products", href: `/products` },
    { id: "inventory", label: "Inventory", href: `/inventory` },
    { id: "finance", label: "Finance", href: `/finance` },
  ] as const;

  async function handleSwitchOrg(nextOrgId: string) {
    setSwitching(true);
    const res = await postJson("/api/act", { type: "switchOrganization", organizationId: nextOrgId });
    await refreshBoot();
    setSwitching(false);
    const target = myOrgs.find((o) => o.id === nextOrgId);
    if (res.ok && target) {
      const sub = section === "overview" ? "" : `/${section}`;
      router.push(`/workspace/${target.slug}${sub}`);
    }
  }

  async function handleCreateOrg(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateNote(null);
    const res = await postJson("/api/act", {
      type: "createOrganization",
      name: newName,
      slug: newSlug || newName,
      orgType: newType,
      category: newCategory,
    });
    setCreating(false);
    if (!res.ok) {
      setCreateNote(res.message);
      return;
    }
    await refreshBoot();
    setShowNewOrg(false);
    setNewName("");
    setNewSlug("");
    if (typeof res.orgSlug === "string") {
      router.push(`/workspace/${res.orgSlug}`);
    }
  }

  function copyWebsiteUrl() {
    if (typeof window === "undefined") return;
    navigator.clipboard.writeText(`${window.location.origin}${websitePath}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (!booted) {
    return (
      <DashboardLayout title={title} subtitle={subtitle}>
        <div className="p-10 text-center text-xs font-semibold text-slate-500">
          Loading organization workspace…
        </div>
      </DashboardLayout>
    );
  }

  if (!state.account) {
    return (
      <DashboardLayout title="Sign in required" subtitle="Access your business or organizer workspace">
        <div className="max-w-lg rounded-2xl border border-[#ECE5D8] bg-white p-8 text-center shadow-2xs">
          <h2 className="text-lg font-extrabold text-[#0F172A]">Sign in to open your Gate Workspace</h2>
          <p className="mt-2 text-xs text-slate-600">
            Manage your business website route, storage quota, team permissions, and financial reports.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex items-center rounded-xl bg-[#E23744] px-5 py-2.5 text-xs font-bold text-white"
          >
            Sign in to Gate
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title={title}
      subtitle={subtitle}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {myOrgs.length > 0 && (
            <select
              aria-label="Switch organization"
              disabled={switching}
              value={activeOrg?.id ?? ""}
              onChange={(e) => void handleSwitchOrg(e.target.value)}
              className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-bold text-[#0F172A]"
            >
              {myOrgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({o.orgType})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setShowNewOrg(true)}
            className="rounded-xl border border-[#ECE5D8] bg-white px-3 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#FCF7EF] cursor-pointer"
          >
            + New Org
          </button>
          <Link
            href={websitePath}
            className={btnForwardPill}
          >
            <span>Open Live Site</span>
            <ArrowRightIcon />
          </Link>
        </div>
      }
    >
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Shareable Route + Storage Metering Banner */}
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                {plan.name}
              </span>
              <span className="text-xs font-semibold text-slate-500">
                Shareable Gate Route (no custom domain required):
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <code className="rounded-lg bg-[#FCF7EF] border border-[#ECE5D8] px-3 py-1 text-xs font-mono font-bold text-[#0F172A]">
                gate.com{websitePath}
              </code>
              <button
                type="button"
                onClick={copyWebsiteUrl}
                className="rounded-lg border border-[#ECE5D8] bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-[#FCF7EF] cursor-pointer"
              >
                {copied ? "Copied!" : "Copy Route"}
              </button>
              <Link
                href={shopPath}
                className="text-[11px] font-bold text-[#E23744] hover:underline"
              >
                Marketplace Storefront ({shopPath})
              </Link>
            </div>
          </div>

          <div className="min-w-[240px] space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-slate-600">Domain Storage Used</span>
              <span className="font-mono text-[#0F172A]">
                {formatBytes(usedBytes)} / {formatBytes(quotaBytes)} ({usagePct}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#F5EFE4] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  usagePct >= 90 ? "bg-[#E23744]" : usagePct >= 70 ? "bg-amber-500" : "bg-emerald-600"
                }`}
                style={{ width: `${usagePct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Workspace Section Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#ECE5D8] bg-white p-1.5 shadow-2xs">
          {tabs.map((tab) => {
            const active = section === tab.id || pathname === tab.href;
            return (
              <Link
                key={tab.id}
                href={tab.href}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                  active
                    ? "bg-[#E23744] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#0F172A] hover:bg-[#FCF7EF]"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        {children}
      </div>

      {/* Create Organization Modal */}
      {showNewOrg && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateOrg}
            className="w-full max-w-md rounded-2xl border border-[#ECE5D8] bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#0F172A]">Create Business / Event Organization</h3>
              <button
                type="button"
                onClick={() => setShowNewOrg(false)}
                className="text-xs font-bold text-slate-500 hover:text-[#0F172A] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Organization Name</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. ChocoElite"
                className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-semibold text-[#0F172A]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Shareable Route Slug (gate.com/&lt;slug&gt;/website)
              </label>
              <input
                type="text"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="chocoelite"
                className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-mono text-[#0F172A]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Type</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as OrgType)}
                  className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-semibold text-[#0F172A]"
                >
                  <option value="business">Business / Stall</option>
                  <option value="organizer">Event Organizer</option>
                  <option value="hybrid">Hybrid (Both)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as Category)}
                  className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-semibold text-[#0F172A]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {createNote && <p className="text-xs font-semibold text-[#E23744]">{createNote}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewOrg(false)}
                className="rounded-xl border border-[#ECE5D8] px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="rounded-xl bg-[#E23744] px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
              >
                {creating ? "Creating…" : "Create Organization"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
