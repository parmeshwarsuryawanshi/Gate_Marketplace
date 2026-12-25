"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useMarket } from "@/components/market-provider";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";
import { field, Badge, btnSecondary, Note } from "@/components/ui";
import { inr } from "@/lib/format";
import { buildUnifiedCustomer360, type UnifiedCustomer360 } from "@/lib/crm/customer-360";
import type { BookingOrder, LayoutItem } from "@/lib/event-planner/types";

export default function CustomersPage() {
  const { state, createLead } = useMarket();
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState<"all" | "products" | "events" | "vip">("all");
  const [crmEventsData, setCrmEventsData] = useState<{
    eventBookings: BookingOrder[];
    bookedStalls: LayoutItem[];
    planNamesById: Record<string, string>;
  }>({ eventBookings: [], bookedStalls: [], planNamesById: {} });
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/event-planner?crm360=1")
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data?.ok) return;
        setCrmEventsData({
          eventBookings: data.eventBookings || [],
          bookedStalls: data.bookedStalls || [],
          planNamesById: data.planNamesById || {},
        });
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  const shop = state.shop;
  const orders = useMemo(() => {
    if (!shop) return state.orders;
    return state.orders.filter((o) => o.shopId === shop.id);
  }, [state.orders, shop]);

  const invoices = useMemo(() => {
    const all = state.invoices ?? [];
    if (!shop) return all;
    return all.filter((inv) => inv.shopId === shop.id);
  }, [state.invoices, shop]);

  const customerList: UnifiedCustomer360[] = useMemo(
    () =>
      buildUnifiedCustomer360({
        orders,
        invoices,
        eventBookings: crmEventsData.eventBookings,
        bookedStalls: crmEventsData.bookedStalls,
        planNamesById: crmEventsData.planNamesById,
      }),
    [orders, invoices, crmEventsData]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customerList.filter((c) => {
      const matchQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.company && c.company.toLowerCase().includes(q)) ||
        c.eventNames.some((ev) => ev.toLowerCase().includes(q));
      if (!matchQuery) return false;
      if (channelFilter === "products") {
        return c.channels.includes("E-Commerce") || c.channels.includes("Retail POS");
      }
      if (channelFilter === "events") {
        return c.channels.includes("Event Pass") || c.channels.includes("Exhibitor");
      }
      if (channelFilter === "vip") {
        return c.segment === "High Value VIP" || c.segment === "Multi-Channel (Product + Event)";
      }
      return true;
    });
  }, [customerList, search, channelFilter]);

  const totalSpentAll = customerList.reduce((acc, c) => acc + c.totalSpent, 0);
  const avgOrderValue = customerList.length > 0 ? Math.round(totalSpentAll / customerList.length) : 0;
  const eventAttendeesCount = customerList.filter(
    (c) => c.channels.includes("Event Pass") || c.channels.includes("Exhibitor")
  ).length;

  function handleExportCsv() {
    const headers = ["Name", "Phone", "Company", "GSTIN", "Segment", "Channels", "Orders", "Events", "LTV (INR)"];
    const rows = filtered.map((c) => [
      `"${c.name.replace(/"/g, '""')}"`,
      `"${c.phone}"`,
      `"${(c.company || "").replace(/"/g, '""')}"`,
      `"${c.gstin || ""}"`,
      `"${c.segment}"`,
      `"${c.channels.join(" + ")}"`,
      c.totalOrders,
      `"${c.eventNames.join("; ").replace(/"/g, '""')}"`,
      c.totalSpent,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gate-customer-360-crm.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <DashboardLayout
      title="Unified Customer 360 CRM"
      subtitle="Consolidated directory combining E-Commerce Buyers, Retail POS Walk-ins, Event Ticket Holders, and Exhibitor Stalls."
      actions={
        <button type="button" onClick={handleExportCsv} className={btnSecondary}>
          Export CSV ({filtered.length})
        </button>
      }
    >
      <div className="max-w-6xl mx-auto space-y-6">
        <Note>{note}</Note>

        {/* KPI Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Total Unique Contacts</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">{customerList.length}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Average Lifetime Value</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">{inr(avgOrderValue)}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Event &amp; Expo Contacts</p>
            <p className="text-2xl font-bold text-[#E23744] mt-1">{eventAttendeesCount}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">VIP &amp; Multi-Channel</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">
              {
                customerList.filter(
                  (c) =>
                    c.segment === "High Value VIP" ||
                    c.segment === "Multi-Channel (Product + Event)"
                ).length
              }
            </p>
          </div>
        </div>

        {/* Search + Channel Filter Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:w-80">
            <input
              type="text"
              placeholder="Search name, phone, company, or event..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={field}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { id: "all", label: "All Contacts" },
              { id: "products", label: "Product Buyers" },
              { id: "events", label: "Event & Exhibitors" },
              { id: "vip", label: "VIP & Cross-Channel" },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChannelFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  channelFilter === tab.id
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Customer Table */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50/70 border-b border-zinc-100 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Customer / Organization</th>
                  <th className="px-5 py-3.5">Segment &amp; Channels</th>
                  <th className="px-5 py-3.5">Products &amp; Events</th>
                  <th className="px-5 py-3.5">Combined LTV</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-zinc-50/50 transition">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-zinc-900">{c.name}</div>
                      <div className="text-xs text-zinc-500 font-mono">{c.phone}</div>
                      {c.company ? (
                        <div className="text-[11px] text-zinc-500 mt-0.5">{c.company}</div>
                      ) : null}
                    </td>
                    <td className="px-5 py-4 space-y-1.5">
                      <Badge
                        variant={
                          c.segment === "High Value VIP"
                            ? "primary"
                            : c.segment === "Multi-Channel (Product + Event)" ||
                              c.segment === "Repeat Customer"
                            ? "success"
                            : "neutral"
                        }
                      >
                        {c.segment}
                      </Badge>
                      <div className="flex flex-wrap gap-1">
                        {c.channels.map((ch) => (
                          <span
                            key={ch}
                            className="px-1.5 py-0.5 rounded bg-zinc-100 text-[10px] font-semibold text-zinc-700"
                          >
                            {ch}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <p className="font-semibold text-zinc-900">
                        {c.totalOrders} orders · {c.eventsCount} events
                      </p>
                      {c.eventNames.length > 0 && (
                        <p className="text-[11px] text-zinc-500 truncate max-w-[220px] mt-0.5">
                          {c.eventNames.join(", ")}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 font-bold text-zinc-900">{inr(c.totalSpent)}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {c.phone !== "N/A" && (
                          <a
                            href={`https://wa.me/91${c.phone.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg"
                          >
                            WhatsApp
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (c.phone === "N/A" || !c.phone.trim()) {
                              setNote(`Cannot create lead for ${c.name}: no phone number on file.`);
                              return;
                            }
                            void createLead({
                              name: c.name,
                              phone: c.phone,
                              source: c.eventsCount > 0 ? "event_attendee" : "repeat_buyer",
                              stage: "contacted",
                              estimatedValue: Math.max(500, c.totalSpent),
                              notes: `Channels: ${c.channels.join(", ")} ${c.eventNames.length ? `· Events: ${c.eventNames.join(", ")}` : ""}`,
                            }).then((r) => setNote(r.message));
                          }}
                          className="text-xs font-semibold text-zinc-700 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200 px-2.5 py-1 rounded-lg cursor-pointer"
                        >
                          + Lead
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-xs text-zinc-500">
                      No matching contacts found across orders, POS, passes, or event exhibitors.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
