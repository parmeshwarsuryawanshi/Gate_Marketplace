"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { WorkspaceShell, formatBytes } from "@/components/workspace/workspace-shell";
import { ArrowRightIcon, btnForwardLink } from "@/components/ui";
import { useMarket } from "@/components/market-provider";
import { inr } from "@/lib/format";

export default function WorkspaceOverviewPage() {
  const params = useParams<{ orgSlug: string }>();
  const { state, events } = useMarket();
  const orgSlug = params.orgSlug;
  const org = state.myOrganizations?.find((o) => o.slug === orgSlug) ?? state.activeOrganization;
  const shop = state.shop;
  const usage = state.orgUsage;

  const onlineOrdersTotal = state.orders
    .filter((o) => (!shop || o.shopId === shop.id) && o.status !== "declined" && o.returnRequest?.status !== "refunded")
    .reduce((sum, o) => sum + o.total, 0);
  const counterSalesTotal = (shop?.counterSales ?? []).reduce((sum, c) => sum + c.amount, 0);
  const expensesTotal = (shop?.expenses ?? []).reduce((sum, e) => sum + e.amount, 0);
  const orgEvents = [...events, ...state.customEvents].filter(
    (e) => e.organizationId === org?.id || (org?.linkedHostId && e.host.id === org.linkedHostId)
  );
  const recentHistory = (state.activityHistory ?? []).slice(0, 6);

  return (
    <WorkspaceShell
      orgSlug={orgSlug}
      section="overview"
      title={org?.name || "Organization Workspace"}
      subtitle="Multi-tenant command center for storefront routes, storage, team, and reports"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">Gross Business Revenue</p>
          <p className="mt-2 text-2xl font-extrabold text-[#0F172A] font-mono">
            {inr(onlineOrdersTotal + counterSalesTotal)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Online {inr(onlineOrdersTotal)} · Counter {inr(counterSalesTotal)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">Net Margin (After Expenses)</p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-700 font-mono">
            {inr(onlineOrdersTotal + counterSalesTotal - expensesTotal)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Expenses logged: {inr(expensesTotal)}</p>
        </div>
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">Storage &amp; Media Assets</p>
          <p className="mt-2 text-2xl font-extrabold text-[#0F172A] font-mono">
            {formatBytes(usage?.storageUsedBytes ?? org?.storageUsedBytes ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {usage?.mediaCount ?? 0} vault files · {usage?.productCount ?? 0} SKUs
          </p>
        </div>
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">Active Team &amp; Events</p>
          <p className="mt-2 text-2xl font-extrabold text-[#0F172A] font-mono">
            {usage?.memberCount ?? state.orgMemberships?.length ?? 1} members
          </p>
          <p className="mt-1 text-[11px] text-slate-500">{orgEvents.length} linked events</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#0F172A]">Quick Launch Operations</h2>
            <Link href={`/workspace/${orgSlug}/reports`} className={btnForwardLink}>
              <span>Full Analytics</span>
              <ArrowRightIcon />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/sell"
              className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] p-4 hover:border-[#E23744]/40 transition"
            >
              <p className="text-xs font-extrabold text-[#0F172A]">Staller Operations Hub</p>
              <p className="mt-1 text-[11px] text-slate-600">Orders, POS billing, inventory &amp; catalog SKUs.</p>
            </Link>
            <Link
              href="/studio"
              className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] p-4 hover:border-[#E23744]/40 transition"
            >
              <p className="text-xs font-extrabold text-[#0F172A]">Website Studio</p>
              <p className="mt-1 text-[11px] text-slate-600">Customize /{orgSlug}/website with dev/uat staging.</p>
            </Link>
            <Link
              href={`/catalogue/${shop?.slug || orgSlug}`}
              className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] p-4 hover:border-[#E23744]/40 transition"
            >
              <p className="text-xs font-extrabold text-[#0F172A]">Product Catalogue</p>
              <p className="mt-1 text-[11px] text-slate-600">Open full shareable product catalog, specs &amp; QR.</p>
            </Link>
            <Link
              href="/studio"
              className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] p-4 hover:border-[#E23744]/40 transition"
            >
              <p className="text-xs font-extrabold text-[#0F172A]">Design Studio</p>
              <p className="mt-1 text-[11px] text-slate-600">Create flyers, QR standees &amp; banners synced to cloud.</p>
            </Link>
            <Link
              href="/host"
              className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] p-4 hover:border-[#E23744]/40 transition"
            >
              <p className="text-xs font-extrabold text-[#0F172A]">Event Organizer Console</p>
              <p className="mt-1 text-[11px] text-slate-600">Manage 2D CAD floor plans, stalls, passes &amp; check-ins.</p>
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#0F172A]">Recent Activity</h2>
            <Link href={`/workspace/${orgSlug}/history`} className={btnForwardLink}>
              <span>All History</span>
              <ArrowRightIcon />
            </Link>
          </div>
          {recentHistory.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No activity recorded yet for this organization.</p>
          ) : (
            <div className="space-y-2.5">
              {recentHistory.map((item) => (
                <div key={item.id} className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] p-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-[#0F172A]">{item.action}</span>
                    <span className="text-slate-500">{new Date(item.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600 line-clamp-2">{item.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
}
