"use client";

import { useMarket } from "@/components/market-provider";
import { ArrowRightIcon, Note, StorefrontIcon, TruckIcon, btnAccent, btnForwardLink, btnGhost, field } from "@/components/ui";
import { inr, orderLabel } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import Link from "next/link";
import { useMemo, useState } from "react";

export default function OrdersPage() {
  const { state, booted, moveOrder, updateOrderTracking, requestOrderReturn, resolveOrderReturn } = useMarket();
  const [note, setNote] = useState<string | null>(null);
  const [trackingDraft, setTrackingDraft] = useState<Record<string, { courier: string; code: string }>>({});
  const [returnOrderOpen, setReturnOrderOpen] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [fulfillmentFilter, setFulfillmentFilter] = useState<"all" | "delivery" | "flea">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const manage = state.role === "seller" || state.role === "admin";
  const customerView = state.role === "customer";
  const allOrders = useMemo(
    () => [...state.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.orders]
  );

  const orders = useMemo(() => {
    return allOrders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      const isFlea = o.address.toLowerCase().includes("flea") || o.note.toLowerCase().includes("flea pickup");
      if (fulfillmentFilter === "flea" && !isFlea) return false;
      if (fulfillmentFilter === "delivery" && isFlea) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const itemNames = o.lines.map((l) => l.name.toLowerCase()).join(" ");
        return (
          o.id.toLowerCase().includes(q) ||
          o.shopName.toLowerCase().includes(q) ||
          o.area.toLowerCase().includes(q) ||
          itemNames.includes(q)
        );
      }
      return true;
    });
  }, [allOrders, statusFilter, fulfillmentFilter, searchQuery]);

  const totalSpendOrVolume = allOrders.reduce((s, o) => s + o.total, 0);
  const activeCount = allOrders.filter((o) => o.status !== "delivered" && o.status !== "declined").length;
  const deliveredCount = allOrders.filter((o) => o.status === "delivered").length;

  function copyOrderId(id: string) {
    if (typeof navigator !== "undefined") {
      void navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    }
  }

  if (booted && !state.account) {
    return (
      <div className="mx-auto w-full max-w-lg px-5 py-16">
        <h1 className="text-2xl font-semibold">Log in to track orders</h1>
        <p className="mt-2 text-sm text-[#696969]">Customers see their deliveries here. Stallers see incoming orders.</p>
        <Link href="/login" className={`${btnAccent} mt-4`}>
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FCF7EF] px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#E23744]">
              Gate Order Management &amp; Tracking
            </p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#0F172A]">
              {state.role === "admin" ? "All Platform Orders" : manage ? "Shop Orders" : "Your Orders"}
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              {manage
                ? "Accept incoming orders, update dispatch tracking, and settle on delivery or flea pickup."
                : "Track every storefront and flea-pickup order with instant digital E-Receipts & QR."}
            </p>
          </div>
          <Link href="/receipts" className={btnForwardLink}>
            <span>Receipts &amp; Spend History</span>
            <ArrowRightIcon />
          </Link>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-semibold text-slate-500">Total Orders</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F172A] font-mono">{allOrders.length}</p>
          </div>
          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-semibold text-slate-500">Active / In Progress</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-700 font-mono">{activeCount}</p>
          </div>
          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-semibold text-slate-500">Delivered</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700 font-mono">{deliveredCount}</p>
          </div>
          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-semibold text-slate-500">Total Value</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F172A] font-mono">{inr(totalSpendOrVolume)}</p>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="rounded-2xl border border-[#ECE5D8] bg-white p-3.5 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Order ID (ord-...), stall, item, or area…"
              className="w-full sm:w-80 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3.5 py-2 text-xs font-semibold text-[#0F172A]"
            />
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All Fulfillment" },
                  { id: "delivery", label: "Doorstep Delivery" },
                  { id: "flea", label: "Flea Pickup" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFulfillmentFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    fulfillmentFilter === f.id
                      ? "bg-[#0F172A] text-white"
                      : "bg-[#FCF7EF] text-slate-600 hover:text-[#0F172A]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", "placed", "accepted", "ready", "out", "delivered", "declined"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                  statusFilter === st
                    ? "bg-[#E23744] text-white shadow-2xs"
                    : "border border-[#ECE5D8] bg-[#FCF7EF] text-slate-600 hover:text-[#0F172A]"
                }`}
              >
                {st === "all" ? `All (${allOrders.length})` : orderLabel(st)}
              </button>
            ))}
          </div>
        </div>

        <Note>{note}</Note>
        {state.role === "seller" && !state.shop ? (
          <p className="text-sm">
            Create a shop before orders can arrive. <Link href="/sell" className="underline">Open your shop</Link>
          </p>
        ) : null}
        {orders.length === 0 ? (
          <div className="rounded-2xl border border-[#ECE5D8] bg-white p-10 text-center space-y-2 shadow-2xs">
            <p className="text-sm font-bold text-[#0F172A]">No orders match the active filters</p>
            <Link href="/marketplace" className={btnForwardLink}>
              <span>Browse Marketplace</span>
              <ArrowRightIcon />
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {orders.map((order) => {
              const isFlea = order.address.toLowerCase().includes("flea") || order.note.toLowerCase().includes("flea pickup");
              return (
                <li key={order.id} className="rounded-2xl border border-[#ECE5D8] bg-white p-5 shadow-2xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyOrderId(order.id)}
                          className="rounded-lg bg-[#FCF7EF] border border-[#ECE5D8] px-2.5 py-0.5 text-[11px] font-mono font-bold text-[#0F172A] hover:border-[#E23744] cursor-pointer"
                          title="Copy Order ID"
                        >
                          {copiedId === order.id ? "Copied!" : order.id}
                        </button>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                          {isFlea ? <StorefrontIcon className="h-3 w-3" /> : <TruckIcon className="h-3 w-3" />}
                          <span>{isFlea ? "Flea Stall Pickup" : "Doorstep Delivery"}</span>
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(order.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <h2 className="text-base font-extrabold text-[#0F172A]">
                        <Link href={`/${order.shopSlug}/store`} className="hover:text-[#E23744] transition">
                          {order.shopName}
                        </Link>
                      </h2>
                      <p className="text-xs text-slate-600">
                        {order.area} · {order.address}
                      </p>
                    </div>
                    <span className="self-start rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                      {orderLabel(order.status)}
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#FCF7EF] border border-[#ECE5D8] p-3">
                    <ul className="space-y-1 text-xs font-medium text-[#0F172A]">
                      {order.lines.map((line) => (
                        <li key={line.productId + line.name} className="flex items-center justify-between">
                          <span>{line.qty} × {line.name}</span>
                          <span className="font-mono font-bold">{inr(line.price * line.qty)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <p className="text-sm font-extrabold text-[#0F172A] font-mono">
                      Pay on delivery · {inr(order.total)}
                    </p>
                    <Link
                      href={`/receipts/${encodeURIComponent(order.id)}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] hover:border-[#E23744]/50 text-xs font-bold text-[#0F172A] transition group"
                      title="Open official digital receipt with QR code"
                    >
                      <span>Digital E-Receipt &amp; QR</span>
                      <ArrowRightIcon />
                    </Link>
                  </div>
              <Track status={order.status} />
              {(order.courierName || order.trackingCode) && (
                <div className="mt-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-700 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong>Dispatch:</strong> {order.courierName || "Courier"} · Tracking:{" "}
                    <span className="font-mono font-bold text-zinc-900">{order.trackingCode || "Pending AWB"}</span>
                  </span>
                  {order.trackingUrl ? (
                    <a href={order.trackingUrl} target="_blank" rel="noreferrer" className="text-[#E23744] font-semibold underline">
                      Track Shipment →
                    </a>
                  ) : null}
                </div>
              )}
              {order.returnRequest && (
                <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-950 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold uppercase text-[10px]">
                      Return / Refund Status: {order.returnRequest.status}
                    </span>
                    <span className="text-[10px] text-amber-700">{order.returnRequest.requestedAt.slice(0, 10)}</span>
                  </div>
                  <p>Reason: {order.returnRequest.reason}</p>
                  {order.returnRequest.note ? <p className="font-semibold">Note: {order.returnRequest.note}</p> : null}
                  {manage && order.returnRequest.status === "requested" && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void resolveOrderReturn({ orderId: order.id, status: "approved" }).then((r) => setNote(r.message))}
                        className="px-2.5 py-1 rounded bg-zinc-900 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Approve Return
                      </button>
                      <button
                        type="button"
                        onClick={() => void resolveOrderReturn({ orderId: order.id, status: "refunded" }).then((r) => setNote(r.message))}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Mark Refunded
                      </button>
                      <button
                        type="button"
                        onClick={() => void resolveOrderReturn({ orderId: order.id, status: "rejected" }).then((r) => setNote(r.message))}
                        className="px-2.5 py-1 rounded border border-zinc-300 bg-white text-zinc-700 text-[11px] font-bold cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              )}
              {customerView && order.status === "out" ? (
                <p className="mt-2 text-sm font-semibold">The stall has left. Pay them when it arrives.</p>
              ) : null}
              {customerView && (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {order.customerId ? (
                    <Link href={`/support?order=${order.id}`} className="text-sm text-[#e23744] font-semibold">
                      Raise a complaint
                    </Link>
                  ) : null}
                  {order.status === "delivered" && !order.returnRequest && (
                    <button
                      type="button"
                      onClick={() => setReturnOrderOpen(returnOrderOpen === order.id ? null : order.id)}
                      className="text-xs font-semibold text-zinc-700 underline cursor-pointer"
                    >
                      Request Return / Refund
                    </button>
                  )}
                </div>
              )}
              {customerView && returnOrderOpen === order.id && (
                <form
                  className="mt-2 flex flex-col sm:flex-row gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-2.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void requestOrderReturn({ orderId: order.id, reason: returnReason }).then((res) => {
                      setNote(res.message);
                      if (res.ok) {
                        setReturnReason("");
                        setReturnOrderOpen(null);
                      }
                    });
                  }}
                >
                  <input
                    className={field}
                    placeholder="Reason (e.g. damaged item, wrong size)"
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value)}
                    required
                  />
                  <button type="submit" className={btnAccent}>Submit Request</button>
                </form>
              )}
              {customerView
                ? order.lines.map((line) => (
                    <ReviewBox key={line.productId} orderId={order.id} productId={line.productId} productName={line.name} delivered={order.status === "delivered"} />
                  ))
                : null}
              {order.note ? <p className="mt-1 text-sm text-muted">{order.note}</p> : null}
              {customerView && order.shopPhone ? (
                <a href={`tel:${order.shopPhone}`} className={`${btnGhost} mt-3`}>
                  Call seller
                </a>
              ) : null}
              {manage && order.status === "placed" ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Action label="Accept" onClick={() => void moveOrder(order.id, "accepted").then((result) => setNote(result.message))} />
                  <Action label="Decline" ghost onClick={() => void moveOrder(order.id, "declined").then((result) => setNote(result.message))} />
                </div>
              ) : null}
              {manage && (order.status === "accepted" || order.status === "out") ? (
                <div className="mt-3 pt-3 border-t border-zinc-100 space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      className={`${field} text-xs`}
                      placeholder="Courier (e.g. Porter / Delhivery)"
                      value={trackingDraft[order.id]?.courier ?? order.courierName ?? ""}
                      onChange={(e) =>
                        setTrackingDraft((prev) => ({
                          ...prev,
                          [order.id]: { courier: e.target.value, code: prev[order.id]?.code ?? order.trackingCode ?? "" },
                        }))
                      }
                    />
                    <input
                      className={`${field} text-xs font-mono`}
                      placeholder="Tracking AWB / Rider Phone"
                      value={trackingDraft[order.id]?.code ?? order.trackingCode ?? ""}
                      onChange={(e) =>
                        setTrackingDraft((prev) => ({
                          ...prev,
                          [order.id]: { courier: prev[order.id]?.courier ?? order.courierName ?? "", code: e.target.value },
                        }))
                      }
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const d = trackingDraft[order.id];
                        void updateOrderTracking({
                          orderId: order.id,
                          courierName: d?.courier ?? order.courierName,
                          trackingCode: d?.code ?? order.trackingCode,
                        }).then((res) => setNote(res.message));
                      }}
                      className="px-3 py-1.5 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-100 text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Save AWB
                    </button>
                  </div>
                  {order.status === "accepted" ? (
                    <Action label="Out for delivery" onClick={() => void moveOrder(order.id, "out").then((result) => setNote(result.message))} />
                  ) : (
                    <Action label="Mark delivered" onClick={() => void moveOrder(order.id, "delivered").then((result) => setNote(result.message))} />
                  )}
                </div>
              ) : null}
            </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function Action({ label, onClick, ghost }: { label: string; onClick: () => void; ghost?: boolean }) {
  return (
    <button type="button" className={`${ghost ? btnGhost : btnAccent} mt-3`} onClick={onClick}>
      {label}
    </button>
  );
}

const STEPS = ["placed", "accepted", "out", "delivered"] as const;

function Track({ status }: { status: string }) {
  if (status === "declined") return <p className="mt-2 text-sm text-[#c4161c]">Declined by the stall</p>;
  const at = STEPS.indexOf(status as (typeof STEPS)[number]);
  return (
    <p className="mt-2 text-xs text-[#696969]">
      {STEPS.map((step, index) => (
        <span key={step} className={index <= at ? "font-semibold text-[#24963f]" : ""}>
          {index > 0 ? " → " : ""}
          {step === "out" ? "out for delivery" : step}
        </span>
      ))}
    </p>
  );
}

function ReviewBox({ orderId, productId, productName, delivered }: { orderId: string; productId: string; productName: string; delivered: boolean }) {
  const { state, addReview } = useMarket();
  const [rating, setRating] = useState("5");
  const [text, setText] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const existing = state.reviews.find((review) => review.orderId === orderId && review.productId === productId);
  if (existing) return <p className="mt-2 text-xs text-[#24963f]">You rated {productName} {existing.rating} ★</p>;
  if (!delivered) return null;
  return (
    <form
      className="mt-3 grid gap-2 rounded-lg bg-[#fafafa] p-3"
      onSubmit={(event) => {
        event.preventDefault();
        void addReview({ orderId, productId, rating: Number(rating), text }).then((result) => setNote(result.message));
      }}
    >
      <p className="text-xs font-semibold">Review {productName}</p>
      <select className={field} value={rating} onChange={(input) => setRating(input.target.value)} aria-label={`Rating for ${productName}`}>
        <option value="5">5 ★</option>
        <option value="4">4 ★</option>
        <option value="3">3 ★</option>
        <option value="2">2 ★</option>
        <option value="1">1 ★</option>
      </select>
      <input className={field} placeholder="How was it?" value={text} onChange={(input) => setText(input.target.value)} />
      <button type="submit" className={btnGhost}>Post review</button>
      <Note>{note}</Note>
    </form>
  );
}
