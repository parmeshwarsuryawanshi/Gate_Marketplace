"use client";

import { useMarket } from "@/components/market-provider";
import { inr } from "@/lib/format";
import { reviewScore } from "@/lib/shops";
import Link from "next/link";

export default function ReportsPage() {
  const { state, booted } = useMarket();
  const account = state.account;
  if (!booted) return <p className="px-5 py-10 text-sm text-[#696969]">Loading reports…</p>;
  if (!account) {
    return (
      <div className="mx-auto max-w-lg px-5 py-16">
        <h1 className="text-2xl font-semibold">Log in to see your reports</h1>
        <Link href="/login" className="mt-3 inline-block text-sm font-semibold text-[#e23744]">Log in</Link>
      </div>
    );
  }

  const orders = state.orders;
  const delivered = orders.filter((order) => order.status === "delivered");
  const spend = delivered.reduce((sum, order) => sum + order.total, 0);
  const openOrders = orders.filter((order) => order.status !== "delivered" && order.status !== "declined").length;
  const shop = state.shop;
  const score = shop ? reviewScore(state.reviews, shop.id) : null;
  const mine = state.bookings.filter((booking) => booking.sellerId === account.id);
  const hosted = state.role === "host" || state.role === "admin";

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-8">
      <h1 className="text-[28px] font-semibold">Reports</h1>
      <p className="mt-1 text-sm text-[#696969]">
        {account.role === "seller" ? "Your stall" : account.role === "host" ? "Your floors" : account.role === "admin" ? "The whole market" : "Your orders"}
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Orders" value={String(orders.length)} />
        <Stat label="Open" value={String(openOrders)} />
        <Stat label={account.role === "customer" ? "Paid on delivery" : "Paid to stalls"} value={inr(spend)} />
      </div>
      <p className="mt-3 text-sm text-[#696969]">These totals are what customers pay stalls when an order arrives. Gate does not collect them.</p>
      {account.role === "seller" && shop ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-4">
          <Stat label="Items" value={String(state.products.filter((product) => product.shopId === shop.id).length)} />
          <Stat label="POS & Counter" value={inr((shop.counterSales ?? []).reduce((s, c) => s + c.amount, 0))} />
          <Stat label="Expenses" value={inr((shop.expenses ?? []).reduce((s, e) => s + e.amount, 0))} />
          <Stat label="Rating" value={score ? `${score.label} ★ (${score.count})` : "New"} />
          <Stat label="Stall applications" value={String(mine.length)} />
        </div>
      ) : null}
      {hosted ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Stat label="Markets" value={String(state.role === "admin" ? state.customEvents.length : state.customEvents.filter((event) => event.host.id === account.hostId).length)} />
          <Stat label="Places" value={String(state.places.filter((place) => place.ownerId === account.id).length)} />
          <Stat label="Complaints" value={String(state.tickets.filter((ticket) => ticket.status !== "resolved").length)} />
        </div>
      ) : null}
      {account.role === "customer" ? (
        <p className="mt-6 text-sm text-[#696969]">
          Open complaints: {state.tickets.filter((ticket) => ticket.status !== "resolved").length}. Reviews you posted: {state.reviews.filter((review) => review.userId === account.id).length}.
        </p>
      ) : null}
      <ul className="mt-8 divide-y divide-[#f0f0f0]">
        {orders.slice(0, 8).map((order) => (
          <li key={order.id} className="flex items-center justify-between py-3 text-sm">
            <span>
              {order.shopName}
              <span className="text-[#696969]"> · {order.status}</span>
            </span>
            <span>{inr(order.total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#f0f0f0] p-4">
      <p className="text-xs text-[#696969]">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}
