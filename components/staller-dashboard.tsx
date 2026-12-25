"use client";

import type { OrderStatus, Shop, ShopOrder, StallerExpense, StallSaleEntry, StallCoupon } from "@/lib/types";
import { inr, orderLabel } from "@/lib/format";
import { field } from "@/components/ui";
import React, { useState } from "react";

// ==========================================
// STANDARD PROFESSIONAL SVG ICONS
// ==========================================
function IconPackage({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  );
}

function IconClock({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function IconCheckCircle({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function IconTrendingUp({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
    </svg>
  );
}

function IconWhatsApp({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M12.031 2C6.496 2 2 6.496 2 12.031a9.96 9.96 0 001.375 5.031L2 22l5.094-1.344A9.954 9.954 0 0012.03 22c5.535 0 10.031-4.496 10.031-10.031S17.566 2 12.031 2zm5.82 14.281c-.242.68-1.22 1.258-1.742 1.305-.484.047-1.11.078-3.328-.844-2.836-1.18-4.664-4.062-4.805-4.25-.14-.188-1.148-1.531-1.148-2.922 0-1.39.726-2.078.984-2.359.258-.281.562-.352.75-.352.187 0 .375.008.539.016.172.008.406-.062.633.484.234.562.797 1.945.867 2.086.07.14.117.305.023.492-.094.188-.14.305-.281.469-.14.164-.297.367-.422.492-.14.14-.289.297-.125.578.164.281.727 1.195 1.563 1.938 1.07.953 1.976 1.25 2.257 1.39.281.14.445.117.61-.07.164-.188.703-.82.89-1.102.188-.281.375-.234.633-.14.258.094 1.64.773 1.922.914.281.14.469.21.539.328.07.117.07.68-.172 1.359z" />
    </svg>
  );
}

function IconPhone({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
    </svg>
  );
}

function IconTag({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
    </svg>
  );
}

function IconReceipt({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
    </svg>
  );
}

function IconPlus({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
  );
}

function IconTruck({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8h4.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a2 2 0 104 0m-10 0a2 2 0 104 0" />
    </svg>
  );
}

function IconSearch({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  );
}

// ==========================================
// 1. ORDER TRACKING & DISPATCH CRM
// ==========================================
export function OrdersTrackerCRM({
  orders,
  shop,
  onMoveOrder,
  onUpdateTracking,
  onResolveReturn,
}: {
  orders: ShopOrder[];
  shop: Shop | null;
  onMoveOrder: (orderId: string, to: OrderStatus) => Promise<void>;
  onUpdateTracking?: (input: { orderId: string; courierName?: string; trackingCode?: string; trackingUrl?: string }) => Promise<{ ok: boolean; message: string }>;
  onResolveReturn?: (input: { orderId: string; status: "approved" | "refunded" | "rejected"; note?: string }) => Promise<{ ok: boolean; message: string }>;
}) {
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, { courierName: string; trackingCode: string }>>({});
  const [crmNotice, setCrmNotice] = useState<string | null>(null);

  const shopOrders = orders.filter((o) => !shop || o.shopId === shop.id);
  
  // Search and status filter
  const filtered = shopOrders.filter((o) => {
    const matchesFilter = filter === "all" ? true : o.status === filter;
    const query = searchQuery.trim().toLowerCase();
    if (!query) return matchesFilter;
    const matchesQuery =
      o.id.toLowerCase().includes(query) ||
      (o.customerName || "").toLowerCase().includes(query) ||
      (o.customerPhone || "").includes(query) ||
      (o.address || "").toLowerCase().includes(query);
    return matchesFilter && matchesQuery;
  });

  // Summary Metrics
  const totalCount = shopOrders.length;
  const activeCount = shopOrders.filter((o) => ["placed", "accepted", "ready", "out"].includes(o.status)).length;
  const deliveredCount = shopOrders.filter((o) => o.status === "delivered").length;
  const totalRevenue = shopOrders.filter((o) => o.status === "delivered").reduce((sum, o) => sum + o.total, 0);

  function whatsAppCustomer(order: ShopOrder) {
    const text = encodeURIComponent(
      `Hello ${order.customerName || "Customer"}! This is ${shop?.name || "Gate Stall"}.\n` +
      `Regarding your order #${order.id.slice(-5)}:\n` +
      order.lines.map((l) => `• ${l.name} x${l.qty} (₹${l.price * l.qty})`).join("\n") +
      `\nTotal Amount: ₹${order.total}\nCurrent Status: ${orderLabel(order.status)}\n` +
      `Delivery Address: ${order.address}\n\nPlease let us know if you have any questions!`
    );
    const phone = (order.customerPhone || "").replace(/\D/g, "");
    if (phone.length === 10) {
      window.open(`https://wa.me/91${phone}?text=${text}`, "_blank");
    } else {
      setCrmNotice("Customer phone number is missing or invalid.");
    }
  }

  async function handleStatusChange(orderId: string, to: OrderStatus) {
    setUpdatingId(orderId);
    try {
      await onMoveOrder(orderId, to);
    } finally {
      setUpdatingId(null);
    }
  }

  // Stepper Stage Definitions
  const stages: { key: OrderStatus; label: string; stepNumber: number }[] = [
    { key: "placed", label: "Placed", stepNumber: 1 },
    { key: "accepted", label: "Accepted", stepNumber: 2 },
    { key: "ready", label: "Ready", stepNumber: 3 },
    { key: "out", label: "Dispatched", stepNumber: 4 },
    { key: "delivered", label: "Delivered", stepNumber: 5 },
  ];

  function getStageIndex(status: OrderStatus): number {
    if (status === "declined") return -1;
    const idx = stages.findIndex((s) => s.key === status);
    return idx >= 0 ? idx : 0;
  }

  return (
    <div className="space-y-6">
      {/* Executive Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#64748B]">
            <p className="text-xs font-bold uppercase tracking-wider">Total Orders</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-[#0F172A]">
              <IconPackage className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-3xl font-extrabold text-[#0F172A]">{totalCount}</span>
            <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">+100% fulfill</span>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">Total lifetime customer orders</p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-amber-600">
            <p className="text-xs font-bold uppercase tracking-wider">In-Progress</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <IconClock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-3xl font-extrabold text-amber-600">{activeCount}</span>
            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">Active dispatch</span>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">Placed, accepted, or on bike</p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-emerald-600">
            <p className="text-xs font-bold uppercase tracking-wider">Delivered Orders</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <IconCheckCircle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-3xl font-extrabold text-emerald-600">{deliveredCount}</span>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">Completed</span>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">Doorstep delivery completed</p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#E23744]">
            <p className="text-xs font-bold uppercase tracking-wider">Delivered Revenue</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-[#E23744]">
              <IconTrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-3xl font-extrabold text-[#E23744]">{inr(totalRevenue)}</span>
            <span className="text-[11px] font-semibold text-[#E23744] bg-rose-50 px-2 py-0.5 rounded-full">Gross Cash/UPI</span>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">Settled &amp; collected on delivery</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex flex-wrap gap-1.5 text-xs font-bold">
            {(
              [
                { id: "all", label: "All Orders", count: totalCount },
                { id: "placed", label: "Placed", count: shopOrders.filter((o) => o.status === "placed").length },
                { id: "accepted", label: "Accepted", count: shopOrders.filter((o) => o.status === "accepted").length },
                { id: "ready", label: "Ready", count: shopOrders.filter((o) => o.status === "ready").length },
                { id: "out", label: "Dispatched", count: shopOrders.filter((o) => o.status === "out").length },
                { id: "delivered", label: "Delivered", count: deliveredCount },
                { id: "declined", label: "Declined", count: shopOrders.filter((o) => o.status === "declined").length },
              ] as const
            ).map((t) => {
              const active = filter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilter(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-[#E23744] text-white shadow-xs"
                      : "bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0] hover:bg-slate-100 hover:text-[#0F172A]"
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                      active ? "bg-white/20 text-white" : "bg-slate-200 text-[#0F172A]"
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick Search */}
          <div className="relative min-w-56">
            <IconSearch className="absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              placeholder="Search by ID, name or phone…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] pl-9 pr-3 py-1.5 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#E23744] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-[#E2E8F0] bg-white p-12 text-center shadow-2xs">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-50 text-[#64748B]">
            <IconPackage className="h-8 w-8 text-[#94A3B8]" />
          </div>
          <p className="mt-4 font-display text-lg font-bold text-[#0F172A]">No orders found</p>
          <p className="mt-1 text-xs text-[#64748B] max-w-sm mx-auto">
            {searchQuery
              ? `No orders matching "${searchQuery}". Try clearing your search.`
              : "When shoppers place doorstep delivery orders on your stall website, they will appear here in real time."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const isUpdating = updatingId === order.id;
            const currentStageIndex = getStageIndex(order.status);

            let badgeStyle = "bg-slate-100 text-slate-800 border border-slate-200";
            if (order.status === "placed") badgeStyle = "bg-blue-50 text-blue-700 border border-blue-200";
            if (order.status === "accepted") badgeStyle = "bg-amber-50 text-amber-700 border border-amber-200";
            if (order.status === "ready") badgeStyle = "bg-purple-50 text-purple-700 border border-purple-200";
            if (order.status === "out") badgeStyle = "bg-cyan-50 text-cyan-700 border border-cyan-200";
            if (order.status === "delivered") badgeStyle = "bg-emerald-50 text-emerald-700 border border-emerald-200";
            if (order.status === "declined") badgeStyle = "bg-rose-50 text-rose-700 border border-rose-200";

            return (
              <div
                key={order.id}
                className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xs transition hover:border-[#CBD5E1]"
              >
                {/* Order Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold text-[#0F172A] bg-white px-2.5 py-1 rounded-lg border border-[#E2E8F0]">
                      #{order.id.slice(-6).toUpperCase()}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badgeStyle}`}>
                      {orderLabel(order.status)}
                    </span>
                    <span className="text-xs text-[#64748B]">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  {/* CRM Quick Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => whatsAppCustomer(order)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:brightness-105 transition"
                      title="Send WhatsApp update to customer"
                    >
                      <IconWhatsApp />
                      <span>WhatsApp Customer</span>
                    </button>
                    {order.customerPhone ? (
                      <a
                        href={`tel:${order.customerPhone}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:bg-slate-50 transition"
                      >
                        <IconPhone />
                        <span>Call</span>
                      </a>
                    ) : null}
                  </div>
                </div>

                {/* 5-Stage Visual Fulfillment Stepper */}
                {order.status !== "declined" ? (
                  <div className="border-b border-[#E2E8F0] bg-white px-5 py-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8] mb-2.5">
                      Fulfillment Progress
                    </p>
                    <div className="grid grid-cols-5 gap-2 relative">
                      {stages.map((st, i) => {
                        const isPast = i < currentStageIndex;
                        const isCurrent = i === currentStageIndex;

                        return (
                          <div key={st.key} className="flex flex-col items-center text-center">
                            <div className="flex items-center w-full">
                              <div
                                className={`h-1 flex-1 ${
                                  i === 0 ? "opacity-0" : isPast || isCurrent ? "bg-[#E23744]" : "bg-slate-200"
                                }`}
                              />
                              <div
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                                  isCurrent
                                    ? "bg-[#E23744] text-white ring-4 ring-[#E23744]/20 scale-105"
                                    : isPast
                                    ? "bg-[#E23744] text-white"
                                    : "bg-slate-100 text-[#94A3B8] border border-slate-200"
                                }`}
                              >
                                {isPast ? "✓" : st.stepNumber}
                              </div>
                              <div
                                className={`h-1 flex-1 ${
                                  i === stages.length - 1 ? "opacity-0" : isPast ? "bg-[#E23744]" : "bg-slate-200"
                                }`}
                              />
                            </div>
                            <span
                              className={`mt-1.5 text-[11px] font-bold ${
                                isCurrent
                                  ? "text-[#E23744]"
                                  : isPast
                                  ? "text-[#0F172A]"
                                  : "text-[#94A3B8]"
                              }`}
                            >
                              {st.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {/* Body: Items & Customer Details */}
                <div className="grid gap-6 p-5 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Order Items</p>
                    <div className="mt-2.5 divide-y divide-slate-100 rounded-xl border border-[#E2E8F0] p-3 bg-white">
                      {order.lines.map((line, idx) => (
                        <div key={idx} className="flex items-center justify-between py-2 text-xs first:pt-0 last:pb-0">
                          <div className="min-w-0 pr-2">
                            <span className="font-semibold text-[#0F172A]">{line.name}</span>
                            <span className="ml-2 font-bold text-[#64748B] bg-slate-100 px-1.5 py-0.5 rounded">
                              × {line.qty}
                            </span>
                          </div>
                          <span className="font-bold text-[#0F172A] shrink-0">{inr(line.price * line.qty)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 p-3 font-bold text-xs">
                      <span className="text-[#64748B]">Total Amount (Pay on Delivery)</span>
                      <span className="text-base text-[#E23744] font-extrabold">{inr(order.total)}</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <p className="font-bold text-[#0F172A] uppercase tracking-wider">Customer Delivery Details</p>
                      <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-[#0F172A] border border-slate-200">
                        {order.area || "Pune"}
                      </span>
                    </div>
                    <p>
                      <span className="text-[#64748B]">Name:</span>{" "}
                      <strong className="text-[#0F172A]">{order.customerName || "Customer"}</strong>
                    </p>
                    <p>
                      <span className="text-[#64748B]">Phone:</span>{" "}
                      <strong className="text-[#0F172A]">{order.customerPhone || "N/A"}</strong>
                    </p>
                    <p>
                      <span className="text-[#64748B]">Address:</span>{" "}
                      <span className="text-[#0F172A]">{order.address}</span>
                    </p>
                    {order.note ? (
                      <div className="mt-2 rounded-lg bg-amber-50/80 p-2 text-amber-900 border border-amber-200/60">
                        <span className="font-bold">Customer Note:</span> &ldquo;{order.note}&rdquo;
                      </div>
                    ) : null}
                    {order.couponCode ? (
                      <p className="text-emerald-700 font-semibold">
                        Coupon Applied: <span className="font-mono">{order.couponCode}</span> (Saved {inr(order.discountAmount || 0)})
                      </p>
                    ) : null}

                    {/* Return / Refund Request Management */}
                    {order.returnRequest ? (
                      <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-950 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                            Return / Refund: {order.returnRequest.status}
                          </span>
                          <span className="text-[10px] text-amber-700">{order.returnRequest.requestedAt.slice(0, 10)}</span>
                        </div>
                        <p className="text-xs">Reason: {order.returnRequest.reason}</p>
                        {onResolveReturn && order.returnRequest.status === "requested" && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={async () => {
                                setUpdatingId(order.id);
                                try {
                                  const res = await onResolveReturn({ orderId: order.id, status: "approved" });
                                  setCrmNotice(res.message);
                                } finally {
                                  setUpdatingId(null);
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 cursor-pointer"
                            >
                              Approve Return
                            </button>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={async () => {
                                setUpdatingId(order.id);
                                try {
                                  const res = await onResolveReturn({ orderId: order.id, status: "refunded" });
                                  setCrmNotice(res.message);
                                } finally {
                                  setUpdatingId(null);
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 cursor-pointer"
                            >
                              Mark Refunded
                            </button>
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={async () => {
                                setUpdatingId(order.id);
                                try {
                                  const res = await onResolveReturn({ orderId: order.id, status: "rejected" });
                                  setCrmNotice(res.message);
                                } finally {
                                  setUpdatingId(null);
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg border border-rose-200 bg-white text-rose-700 text-[11px] font-bold hover:bg-rose-50 cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ) : null}

                    {/* Delivery Tracking & AWB */}
                    {onUpdateTracking && order.status !== "declined" ? (
                      <div className="mt-2 rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            Courier &amp; AWB Tracking
                          </span>
                          {order.trackingCode ? (
                            <span className="font-mono text-[10px] font-bold text-emerald-700">
                              {order.courierName || "Courier"} · {order.trackingCode}
                            </span>
                          ) : null}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5">
                          <input
                            className="sm:col-span-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px]"
                            placeholder="Courier / Delivery Runner"
                            value={trackingDrafts[order.id]?.courierName ?? order.courierName ?? ""}
                            onChange={(e) =>
                              setTrackingDrafts((prev) => ({
                                ...prev,
                                [order.id]: {
                                  courierName: e.target.value,
                                  trackingCode: prev[order.id]?.trackingCode ?? order.trackingCode ?? "",
                                },
                              }))
                            }
                          />
                          <input
                            className="sm:col-span-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-mono"
                            placeholder="AWB / Tracking ID"
                            value={trackingDrafts[order.id]?.trackingCode ?? order.trackingCode ?? ""}
                            onChange={(e) =>
                              setTrackingDrafts((prev) => ({
                                ...prev,
                                [order.id]: {
                                  courierName: prev[order.id]?.courierName ?? order.courierName ?? "",
                                  trackingCode: e.target.value,
                                },
                              }))
                            }
                          />
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={async () => {
                              const draft = trackingDrafts[order.id] ?? {
                                courierName: order.courierName ?? "",
                                trackingCode: order.trackingCode ?? "",
                              };
                              setUpdatingId(order.id);
                              try {
                                const res = await onUpdateTracking({
                                  orderId: order.id,
                                  courierName: draft.courierName,
                                  trackingCode: draft.trackingCode,
                                });
                                setCrmNotice(res.message);
                              } finally {
                                setUpdatingId(null);
                              }
                            }}
                            className="rounded-lg bg-slate-900 text-white text-[11px] font-bold px-2.5 py-1.5 hover:bg-[#E23744] transition cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Footer Controls & Next Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-slate-50/60 px-5 py-3">
                  <div className="flex items-center gap-2 text-xs text-[#64748B]">
                    <span>Current Status:</span>
                    <strong className="text-[#0F172A] font-bold">{orderLabel(order.status)}</strong>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {order.status === "placed" ? (
                      <>
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleStatusChange(order.id, "accepted")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-emerald-700 disabled:opacity-50 transition"
                        >
                          <IconCheckCircle className="h-3.5 w-3.5" />
                          <span>Accept Order</span>
                        </button>
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleStatusChange(order.id, "declined")}
                          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition"
                        >
                          Decline
                        </button>
                      </>
                    ) : null}

                    {order.status === "accepted" ? (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleStatusChange(order.id, "ready")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#E23744] px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#CB202D] disabled:opacity-50 transition"
                      >
                        <IconPackage className="h-3.5 w-3.5" />
                        <span>Mark Ready for Dispatch</span>
                      </button>
                    ) : null}

                    {order.status === "ready" ? (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleStatusChange(order.id, "out")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-cyan-800 disabled:opacity-50 transition"
                      >
                        <IconTruck className="h-3.5 w-3.5" />
                        <span>Dispatch / Out for Delivery</span>
                      </button>
                    ) : null}

                    {order.status === "out" ? (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleStatusChange(order.id, "delivered")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-emerald-700 disabled:opacity-50 transition"
                      >
                        <IconCheckCircle className="h-3.5 w-3.5" />
                        <span>Mark Delivered &amp; Paid (Collect Cash/UPI)</span>
                      </button>
                    ) : null}

                    {order.status === "delivered" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-800">
                        <IconCheckCircle className="h-3.5 w-3.5" />
                        <span>Delivered &amp; Paid on Arrival ✓</span>
                      </span>
                    ) : null}
                    {crmNotice ? (
                      <span className="text-[11px] font-semibold text-emerald-700 ml-2">{crmNotice}</span>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ==========================================
// 2. FINANCIAL PROFIT & LOSS LEDGER
// ==========================================
export function InvestmentProfitLedger({
  shop,
  deliveredRevenue,
  onAddExpense,
  onRemoveExpense,
  onAddSale,
  onRemoveSale,
}: {
  shop: Shop | null;
  deliveredRevenue: number;
  onAddExpense: (data: { title: string; category: string; amount: number; notes?: string }) => Promise<void>;
  onRemoveExpense: (expenseId: string) => Promise<void>;
  onAddSale: (data: { title: string; amount: number; paymentMode?: string }) => Promise<void>;
  onRemoveSale: (saleId: string) => Promise<void>;
}) {
  const [activeTab, setActiveTab] = useState<"summary" | "addExpense" | "addSale">("summary");

  // Form states for Expense
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState("stall_fee");
  const [expAmount, setExpAmount] = useState("");
  const [expNotes, setExpNotes] = useState("");
  const [expSubmitting, setExpSubmitting] = useState(false);

  // Form states for Offline Sale
  const [saleTitle, setSaleTitle] = useState("");
  const [saleAmount, setSaleAmount] = useState("");
  const [saleMode, setSaleMode] = useState<"upi" | "cash" | "card">("upi");
  const [saleSubmitting, setSaleSubmitting] = useState(false);

  const expenses: StallerExpense[] = shop?.expenses || [];
  const counterSales: StallSaleEntry[] = shop?.counterSales || [];

  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalCounterSales = counterSales.reduce((sum, s) => sum + s.amount, 0);
  const totalRevenue = deliveredRevenue + totalCounterSales;
  const netProfit = totalRevenue - totalExpenses;
  const profitMargin = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;
  const roi = totalExpenses > 0 ? Math.round((netProfit / totalExpenses) * 100) : 0;

  async function handleExpenseSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!expTitle.trim() || !amt || amt <= 0) {
      alert("Please enter a valid title and amount.");
      return;
    }
    setExpSubmitting(true);
    try {
      await onAddExpense({
        title: expTitle.trim(),
        category: expCategory,
        amount: amt,
        notes: expNotes.trim() || undefined,
      });
      setExpTitle("");
      setExpAmount("");
      setExpNotes("");
      setActiveTab("summary");
    } finally {
      setExpSubmitting(false);
    }
  }

  async function handleSaleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(saleAmount);
    if (!amt || amt <= 0) {
      alert("Please enter a valid amount.");
      return;
    }
    setSaleSubmitting(true);
    try {
      await onAddSale({
        title: saleTitle.trim() || "Counter Cash/UPI Sale",
        amount: amt,
        paymentMode: saleMode,
      });
      setSaleTitle("");
      setSaleAmount("");
      setActiveTab("summary");
    } finally {
      setSaleSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Executive Financial Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#64748B]">
            <p className="text-xs font-bold uppercase tracking-wider">Gross Revenue</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <IconTrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#0F172A]">{inr(totalRevenue)}</p>
          <div className="mt-2 text-[11px] text-[#64748B] flex justify-between border-t border-slate-100 pt-1.5">
            <span>Online: {inr(deliveredRevenue)}</span>
            <span>Counter: {inr(totalCounterSales)}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-rose-600">
            <p className="text-xs font-bold uppercase tracking-wider">Total Expenses</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <IconReceipt className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-rose-600">{inr(totalExpenses)}</p>
          <p className="mt-1 text-xs text-[#64748B]">{expenses.length} expense entries recorded</p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#64748B]">
            <p className="text-xs font-bold uppercase tracking-wider">Net Operating Profit</p>
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                netProfit >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
              }`}
            >
              <IconCheckCircle className="h-4 w-4" />
            </div>
          </div>
          <p className={`mt-2 font-display text-3xl font-extrabold ${netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
            {inr(netProfit)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            {netProfit >= 0 ? `+${roi}% ROI on costs` : "Operating at loss"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-[#E23744]">
            <p className="text-xs font-bold uppercase tracking-wider">Net Margin</p>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-[#E23744]">
              <IconTag className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#E23744]">{profitMargin}%</p>
          <p className="mt-1 text-xs text-[#64748B]">Net margin on gross turnover</p>
        </div>
      </div>

      {/* Action Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("summary")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === "summary"
                ? "bg-[#0F172A] text-white shadow-xs"
                : "bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0] hover:bg-slate-100"
            }`}
          >
            <IconReceipt className="h-3.5 w-3.5" />
            <span>Ledger History ({expenses.length + counterSales.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("addExpense")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === "addExpense"
                ? "bg-rose-600 text-white shadow-xs"
                : "bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0] hover:bg-slate-100"
            }`}
          >
            <IconPlus className="h-3.5 w-3.5" />
            <span>Record Expense</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("addSale")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === "addSale"
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0] hover:bg-slate-100"
            }`}
          >
            <IconPlus className="h-3.5 w-3.5" />
            <span>Record Counter Sale</span>
          </button>
        </div>
      </div>

      {/* MODAL / FORM: RECORD EXPENSE */}
      {activeTab === "addExpense" ? (
        <div className="rounded-3xl border border-rose-200 bg-white p-6 shadow-sm">
          <h3 className="font-display text-xl font-bold text-[#0F172A]">Record Stall Expense or Cost</h3>
          <p className="mt-1 text-xs text-[#64748B]">
            Log stall fees, transport, raw materials, packaging, or staff expenses to track your net profit accurately.
          </p>

          <form onSubmit={handleExpenseSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-[#64748B]">Expense Description</label>
              <input
                required
                className={`${field} mt-1`}
                placeholder="e.g. Amanora Mall Stall Rent / Packaging Boxes / Cab"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#64748B]">Amount (in ₹)</label>
              <input
                required
                type="number"
                min="1"
                className={`${field} mt-1`}
                placeholder="3500"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#64748B]">Category</label>
              <select
                className={`${field} mt-1`}
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value)}
              >
                <option value="stall_fee">Stall Booking Fee / Event Rent</option>
                <option value="materials">Raw Materials &amp; Stock Purchase</option>
                <option value="travel">Travel, Fuel &amp; Transport Logistics</option>
                <option value="packaging">Packaging Bags &amp; Boxes</option>
                <option value="helper">Staff &amp; Helper Daily Wage</option>
                <option value="marketing">Marketing, Banners &amp; Printing</option>
                <option value="other">Other Miscellaneous</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#64748B]">Notes (Optional)</label>
              <input
                className={`${field} mt-1`}
                placeholder="e.g. Paid via UPI to event organizer"
                value={expNotes}
                onChange={(e) => setExpNotes(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab("summary")}
                className="rounded-xl px-4 py-2 text-xs font-bold text-[#64748B] hover:text-[#0F172A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={expSubmitting}
                className="rounded-xl bg-rose-600 px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-rose-700"
              >
                {expSubmitting ? "Saving…" : "Save Expense"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* MODAL / FORM: RECORD COUNTER SALE */}
      {activeTab === "addSale" ? (
        <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm">
          <h3 className="font-display text-xl font-bold text-[#0F172A]">Record Counter Cash &amp; UPI Sales</h3>
          <p className="mt-1 text-xs text-[#64748B]">
            Log offline direct sales collected at your physical stall on event days to calculate combined profit.
          </p>

          <form onSubmit={handleSaleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-[#64748B]">Sale Description / Event</label>
              <input
                className={`${field} mt-1`}
                placeholder="e.g. Amanora Flea Day 1 Counter Cash/UPI"
                value={saleTitle}
                onChange={(e) => setSaleTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#64748B]">Sale Amount (in ₹)</label>
              <input
                required
                type="number"
                min="1"
                className={`${field} mt-1`}
                placeholder="8500"
                value={saleAmount}
                onChange={(e) => setSaleAmount(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#64748B]">Payment Mode</label>
              <select
                className={`${field} mt-1`}
                value={saleMode}
                onChange={(e) => setSaleMode(e.target.value as "upi" | "cash" | "card")}
              >
                <option value="upi">UPI (Google Pay, PhonePe, Paytm)</option>
                <option value="cash">Cash in hand</option>
                <option value="card">Card POS Machine</option>
              </select>
            </div>

            <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab("summary")}
                className="rounded-xl px-4 py-2 text-xs font-bold text-[#64748B] hover:text-[#0F172A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saleSubmitting}
                className="rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
              >
                {saleSubmitting ? "Saving…" : "Save Counter Sale"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* COMBINED TRANSACTION TABLE */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3.5">
          <h3 className="font-display text-base font-bold text-[#0F172A]">Transaction History</h3>
          <span className="text-xs font-bold text-[#64748B]">
            {expenses.length + counterSales.length} Total Entries
          </span>
        </div>

        {expenses.length === 0 && counterSales.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#64748B]">
            No expense or sales entries recorded yet. Use the buttons above to add your first transaction.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {/* Show offline sales */}
            {counterSales.map((sale) => (
              <div key={sale.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50/60 transition">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 font-bold text-xs">
                    +₹
                  </span>
                  <div>
                    <p className="font-bold text-[#0F172A] text-xs sm:text-sm">{sale.title}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {new Date(sale.date).toLocaleDateString("en-IN", { month: "short", day: "numeric" })} · {sale.paymentMode?.toUpperCase() || "UPI"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-emerald-700 text-sm">+{inr(sale.amount)}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveSale(sale.id)}
                    className="text-xs font-bold text-slate-400 hover:text-rose-600 px-1 transition"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}

            {/* Show expenses */}
            {expenses.map((exp) => (
              <div key={exp.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50/60 transition">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-700 font-bold text-xs">
                    -₹
                  </span>
                  <div>
                    <p className="font-bold text-[#0F172A] text-xs sm:text-sm">{exp.title}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {new Date(exp.date).toLocaleDateString("en-IN", { month: "short", day: "numeric" })} · {exp.category.replace("_", " ").toUpperCase()}
                      {exp.notes ? ` · ${exp.notes}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-rose-700 text-sm">-{inr(exp.amount)}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveExpense(exp.id)}
                    className="text-xs font-bold text-slate-400 hover:text-rose-600 px-1 transition"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 3. OFFERS & DISCOUNTS COUPONS
// ==========================================
export function OffersCouponsManager({
  shop,
  onAddCoupon,
  onToggleCoupon,
  onRemoveCoupon,
}: {
  shop: Shop | null;
  onAddCoupon: (data: { code: string; title?: string; discountType: "percentage" | "flat"; discountValue: number; minOrderValue?: number }) => Promise<void>;
  onToggleCoupon: (couponId: string, active?: boolean) => Promise<void>;
  onRemoveCoupon: (couponId: string) => Promise<void>;
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "flat">("percentage");
  const [discountValue, setDiscountValue] = useState("");
  const [minOrderValue, setMinOrderValue] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const coupons: StallCoupon[] = shop?.coupons || [];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const val = Number(discountValue);
    if (!code.trim() || !val || val <= 0) {
      alert("Please enter a valid coupon code and discount value.");
      return;
    }
    setSubmitting(true);
    try {
      await onAddCoupon({
        code: code.trim().toUpperCase(),
        title: title.trim() || undefined,
        discountType,
        discountValue: val,
        minOrderValue: Number(minOrderValue) || 0,
      });
      setCode("");
      setTitle("");
      setDiscountValue("");
      setMinOrderValue("");
      setShowAddForm(false);
    } finally {
      setSubmitting(false);
    }
  }

  function shareCouponWhatsApp(c: StallCoupon) {
    const text = encodeURIComponent(
      `Special Offer from ${shop?.name || "Our Stall"}!\n` +
      `Use Coupon Code: *${c.code}* to get ${c.discountType === "percentage" ? `${c.discountValue}% OFF` : `₹${c.discountValue} FLAT OFF`} on your order!\n` +
      (c.minOrderValue > 0 ? `Minimum order: ₹${c.minOrderValue}\n` : "") +
      `Order directly here: https://gate.market/shops/${shop?.slug || ""}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank");
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs">
        <div>
          <h3 className="font-display text-xl font-bold text-[#0F172A]">Offers &amp; Coupon Manager</h3>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Create promotional codes and festive discounts to boost orders across your store and WhatsApp campaigns.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#E23744] px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#CB202D] transition"
        >
          <IconPlus className="h-3.5 w-3.5" />
          <span>{showAddForm ? "Close Form" : "Create Coupon"}</span>
        </button>
      </div>

      {/* CREATE COUPON FORM */}
      {showAddForm ? (
        <div className="rounded-3xl border border-[#E23744]/30 bg-white p-6 shadow-sm">
          <h4 className="font-display text-lg font-bold text-[#0F172A]">Create Discount Coupon</h4>
          <p className="mt-0.5 text-xs text-[#64748B]">This coupon will be validated automatically when customers place orders.</p>

          <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-[#64748B]">Coupon Code</label>
              <input
                required
                className={`${field} mt-1 uppercase font-mono tracking-wider`}
                placeholder="e.g. FESTIVE20 / AMANORA100"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#64748B]">Campaign Title / Description</label>
              <input
                className={`${field} mt-1`}
                placeholder="e.g. Diwali Weekend Special 20% Off"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#64748B]">Discount Type</label>
              <select
                className={`${field} mt-1`}
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as "percentage" | "flat")}
              >
                <option value="percentage">Percentage Discount (%)</option>
                <option value="flat">Flat Rupee Discount (₹)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-[#64748B]">
                Discount Value ({discountType === "percentage" ? "Percentage %" : "Flat Amount ₹"})
              </label>
              <input
                required
                type="number"
                min="1"
                className={`${field} mt-1`}
                placeholder={discountType === "percentage" ? "15" : "150"}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[#64748B]">Minimum Order Amount (₹ - Optional)</label>
              <input
                type="number"
                min="0"
                className={`${field} mt-1`}
                placeholder="500"
                value={minOrderValue}
                onChange={(e) => setMinOrderValue(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2 flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-xl px-4 py-2 text-xs font-bold text-[#64748B] hover:text-[#0F172A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#E23744] px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#CB202D]"
              >
                {submitting ? "Creating…" : "Publish Coupon"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* ACTIVE COUPONS LIST */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xs">
        <h4 className="font-display text-lg font-bold text-[#0F172A]">Active Coupons &amp; Offers ({coupons.length})</h4>

        {coupons.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#64748B]">
            No promotional coupons created yet. Use the button above to launch your first coupon.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {coupons.map((c) => (
              <div
                key={c.id}
                className={`rounded-2xl border p-4 transition ${
                  c.active ? "border-[#E23744]/40 bg-[#F8FAFC]" : "border-[#E2E8F0] bg-slate-50 opacity-60"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="rounded-lg bg-[#0F172A] px-2.5 py-1 font-mono text-xs font-bold text-white tracking-widest">
                      {c.code}
                    </span>
                    <h5 className="mt-2 font-bold text-sm text-[#0F172A]">{c.title || c.code}</h5>
                    <p className="mt-0.5 text-xs font-semibold text-[#E23744]">
                      {c.discountType === "percentage" ? `${c.discountValue}% OFF` : `₹${c.discountValue} FLAT OFF`}
                    </p>
                    {c.minOrderValue > 0 ? (
                      <p className="text-[11px] text-[#64748B]">Min. order: {inr(c.minOrderValue)}</p>
                    ) : (
                      <p className="text-[11px] text-[#64748B]">No minimum order required</p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleCoupon(c.id, !c.active)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        c.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {c.active ? "● Active" : "Paused"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveCoupon(c.id)}
                      className="text-[11px] font-bold text-rose-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-200 pt-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => shareCouponWhatsApp(c)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-1 text-xs font-bold text-white hover:brightness-105 transition"
                  >
                    <IconWhatsApp className="h-3 w-3" />
                    <span>Share on WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(c.code);
                      alert(`Copied coupon code ${c.code} to clipboard!`);
                    }}
                    className="text-xs font-bold text-[#64748B] hover:text-[#0F172A] transition"
                  >
                    Copy Code
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
