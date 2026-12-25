"use client";

import { useMarket } from "@/components/market-provider";
import { Note, btnAccent, btnGhost } from "@/components/ui";
import { isOlderThanHours } from "@/lib/dates";
import { inr, orderLabel, statusLabel } from "@/lib/format";
import { rosterRows } from "@/lib/inventory";
import { quote } from "@/lib/money";
import type { BookingStatus, ShopOrder } from "@/lib/types";
import Link from "next/link";
import { useState } from "react";

type Desk = "crm" | "csm" | "spm" | "site";

export function PlatformDesk() {
  const market = useMarket();
  const { state, moveOrder, replyTicket, setTicketStatus } = market;
  const [desk, setDesk] = useState<Desk>("crm");
  const [note, setNote] = useState<string | null>(null);
  const [reply, setReply] = useState<Record<string, string>>({});
  const host = state.role === "host";
  const seller = state.role === "seller" || state.role === "admin";
  const orders = [...state.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const applications = market.events
    .filter((event) => event.host.id === state.account?.hostId)
    .flatMap((event) => rosterRows(event, state).map((row) => ({ ...row, eventTitle: event.title })));

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-8">
      <p className="text-xs tracking-[0.22em] text-[#71717A] uppercase">Your website</p>
      <h1 className="mt-2 font-display text-5xl leading-none">
        {host ? "Host platform" : state.role === "admin" ? "Market platform" : "Stall platform"}
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#71717A]">
        {host
          ? "CRM is the stallers who applied. CSM is the state of each application. SPM is the stall fee recorded on confirmed dates. You still collect that fee yourself."
          : "CRM is the customers on your orders. CSM is delivery and complaints. SPM is what they paid the stall. Gate does not collect those payments."}
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Tab active={desk === "crm"} onClick={() => setDesk("crm")} label="CRM" hint="People" />
        <Tab active={desk === "csm"} onClick={() => setDesk("csm")} label="CSM" hint="Service" />
        <Tab active={desk === "spm"} onClick={() => setDesk("spm")} label="SPM" hint="Sales" />
        <Tab active={desk === "site"} onClick={() => setDesk("site")} label="Site" hint="Public page" />
      </div>
      <Note>{note}</Note>

      {desk === "crm" && host ? <HostPeople rows={applications} /> : null}
      {desk === "crm" && !host ? <Customers orders={orders} /> : null}

      {desk === "csm" && host ? (
        <HostService rows={applications} />
      ) : null}
      {desk === "csm" && !host ? (
        <Service
          orders={orders}
          manage={seller}
          tickets={state.tickets}
          reply={reply}
          setReply={setReply}
          onMove={(id, to) => void moveOrder(id, to).then((result) => setNote(result.message))}
          onReply={(id) =>
            void replyTicket(id, reply[id] ?? "").then((result) => {
              setNote(result.message);
              if (result.ok) setReply({ ...reply, [id]: "" });
            })
          }
          onStatus={(id, status) => void setTicketStatus(id, status).then((result) => setNote(result.message))}
        />
      ) : null}

      {desk === "spm" && host ? <HostSales rows={applications} /> : null}
      {desk === "spm" && !host ? <Sales orders={orders} /> : null}

      {desk === "site" ? <Site role={state.role} slug={state.shop?.slug} hostId={state.account?.hostId} /> : null}
    </div>
  );
}

function Tab({ active, label, hint, onClick }: { active: boolean; label: string; hint: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={active ? "rounded-full bg-[#E23744] px-4 py-2 text-sm font-semibold text-white" : "rounded-full border border-[#e4d8c8] bg-[#fffaf4] px-4 py-2 text-sm"}
    >
      {label}
      <span className={active ? "ml-2 text-white/80" : "ml-2 text-[#71717A]"}>{hint}</span>
    </button>
  );
}

function Customers({ orders }: { orders: ShopOrder[] }) {
  const people = new Map<string, ShopOrder[]>();
  for (const order of orders) {
    const key = order.customerPhone || order.customerId || order.customerName || order.id;
    people.set(key, [...(people.get(key) ?? []), order]);
  }
  const rows = [...people.values()];
  if (rows.length === 0) return <Empty>No customers yet. They appear here after an order.</Empty>;
  return (
    <ul className="mt-6 space-y-3">
      {rows.map((list) => {
        const latest = list[0];
        const paid = list.filter((order) => order.status === "delivered").reduce((sum, order) => sum + order.total, 0);
        return (
          <li key={latest.id} className="rounded-2xl border border-[#e4d8c8] bg-[#fffaf4] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{latest.customerName || "Customer"}</p>
                <p className="text-sm text-[#71717A]">
                  {latest.customerPhone || "No phone"} · {latest.area}
                </p>
              </div>
              <p className="text-sm">{list.length} order{list.length === 1 ? "" : "s"} · {inr(paid)} paid to the stall</p>
            </div>
            <ul className="mt-3 space-y-1 text-sm">
              {list.map((order) => (
                <li key={order.id}>
                  {orderLabel(order.status)} · {order.lines.map((line) => `${line.qty} ${line.name}`).join(", ")} · {inr(order.total)}
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}

function Service({
  orders,
  manage,
  tickets,
  reply,
  setReply,
  onMove,
  onReply,
  onStatus,
}: {
  orders: ShopOrder[];
  manage: boolean;
  tickets: { id: string; subject: string; body: string; status: "open" | "in_progress" | "resolved"; userName: string; orderId: string; createdAt: string; replies: { id: string; author: string; text: string }[] }[];
  reply: Record<string, string>;
  setReply: (next: Record<string, string>) => void;
  onMove: (id: string, to: ShopOrder["status"]) => void;
  onReply: (id: string) => void;
  onStatus: (id: string, status: "open" | "in_progress" | "resolved") => void;
}) {
  return (
    <div className="mt-6 space-y-6">
      <section>
        <h2 className="font-display text-3xl leading-none">Order service</h2>
        {orders.length === 0 ? <Empty>No orders to move.</Empty> : (
          <ul className="mt-3 space-y-3">
            {orders.map((order) => (
              <li key={order.id} className="rounded-2xl border border-[#e4d8c8] bg-[#fffaf4] p-4">
                <p className="font-semibold">{order.customerName || "Customer"} · {orderLabel(order.status)}</p>
                <p className="text-sm text-[#71717A]">{order.address} · {inr(order.total)} pay on delivery</p>
                {manage && order.status === "placed" ? (
                  <div className="mt-3 flex gap-2">
                    <button type="button" className={btnAccent} onClick={() => onMove(order.id, "accepted")}>Accept</button>
                    <button type="button" className={btnGhost} onClick={() => onMove(order.id, "declined")}>Decline</button>
                  </div>
                ) : null}
                {manage && order.status === "accepted" ? <button type="button" className={`${btnAccent} mt-3`} onClick={() => onMove(order.id, "out")}>Out for delivery</button> : null}
                {manage && order.status === "out" ? <button type="button" className={`${btnAccent} mt-3`} onClick={() => onMove(order.id, "delivered")}>Mark delivered</button> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="font-display text-3xl leading-none">Complaints</h2>
        {tickets.length === 0 ? <Empty>No complaints on these orders.</Empty> : (
          <ul className="mt-3 space-y-3">
            {tickets.map((ticket) => (
              <li key={ticket.id} className="rounded-2xl border border-[#e4d8c8] bg-[#fffaf4] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{ticket.subject}</p>
                  <select className="rounded-full border border-[#e4d8c8] bg-white px-2 py-1 text-sm" value={ticket.status} onChange={(input) => onStatus(ticket.id, input.target.value as "open" | "in_progress" | "resolved")}>
                    <option value="open">Open</option>
                    <option value="in_progress">In progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
                <p className="mt-1 text-xs text-[#71717A]">{ticket.userName}{ticket.orderId ? ` · ${ticket.orderId}` : ""}</p>
                <p className="mt-2 text-sm">{ticket.body}</p>
                {ticket.status !== "resolved" && isOlderThanHours(ticket.createdAt, 48) ? (
                  <p className="mt-1 text-xs font-semibold text-[#9a2e1c]">Waiting more than 2 days</p>
                ) : null}
                <ul className="mt-2 space-y-1 text-sm">
                  {ticket.replies.map((item) => (
                    <li key={item.id}><span className="font-semibold">{item.author}.</span> {item.text}</li>
                  ))}
                </ul>
                <div className="mt-3 flex gap-2">
                  <input className="w-full rounded-full border border-[#e4d8c8] px-3 py-2 text-sm" value={reply[ticket.id] ?? ""} onChange={(input) => setReply({ ...reply, [ticket.id]: input.target.value })} placeholder="Reply to the customer" />
                  <button type="button" className={btnAccent} onClick={() => onReply(ticket.id)}>Send</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Sales({ orders }: { orders: ShopOrder[] }) {
  const delivered = orders.filter((order) => order.status === "delivered");
  const paid = delivered.reduce((sum, order) => sum + order.total, 0);
  const items = new Map<string, { name: string; qty: number; value: number }>();
  for (const order of delivered) {
    for (const line of order.lines) {
      const current = items.get(line.productId) ?? { name: line.name, qty: 0, value: 0 };
      current.qty += line.qty;
      current.value += line.price * line.qty;
      items.set(line.productId, current);
    }
  }
  return (
    <div className="mt-6">
      <div className="grid gap-3 sm:grid-cols-5">
        <Stat label="Placed" value={String(orders.filter((order) => order.status === "placed").length)} />
        <Stat label="Accepted" value={String(orders.filter((order) => order.status === "accepted").length)} />
        <Stat label="Out" value={String(orders.filter((order) => order.status === "out").length)} />
        <Stat label="Delivered" value={String(delivered.length)} />
        <Stat label="Paid to the stall" value={inr(paid)} />
      </div>
      <p className="mt-3 text-sm text-[#71717A]">These figures count real orders. The money is paid to the stall on delivery. Gate does not take it.</p>
      <ul className="mt-4 divide-y divide-[#e4d8c8] rounded-2xl border border-[#e4d8c8] bg-[#fffaf4]">
        {[...items.values()].map((item) => (
          <li key={item.name} className="flex items-center justify-between px-4 py-3 text-sm">
            <span>{item.name} · {item.qty} sold</span>
            <span>{inr(item.value)}</span>
          </li>
        ))}
        {items.size === 0 ? <li className="px-4 py-3 text-sm text-[#71717A]">Nothing delivered yet, so there is no sales line.</li> : null}
      </ul>
    </div>
  );
}

function HostPeople({ rows }: { rows: HostRow[] }) {
  if (rows.length === 0) return <Empty>No stallers have applied to your dates.</Empty>;
  const names = new Map<string, HostRow[]>();
  for (const row of rows) names.set(row.businessName, [...(names.get(row.businessName) ?? []), row]);
  return (
    <ul className="mt-6 space-y-3">
      {[...names.entries()].map(([name, list]) => (
        <li key={name} className="rounded-2xl border border-[#e4d8c8] bg-[#fffaf4] p-4">
          <p className="font-semibold">{name}</p>
          <ul className="mt-2 space-y-1 text-sm text-[#71717A]">
            {list.map((row) => (
              <li key={row.id}>{row.eventTitle} · {row.stallName} · {statusLabel(row.status)}</li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function HostService({ rows }: { rows: HostRow[] }) {
  if (rows.length === 0) return <Empty>No applications to service.</Empty>;
  return (
    <div className="mt-6">
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded-2xl border border-[#e4d8c8] bg-[#fffaf4] p-4 text-sm">
            <p className="font-semibold">{row.businessName}</p>
            <p className="text-[#71717A]">{row.eventTitle} · {statusLabel(row.status)}</p>
          </li>
        ))}
      </ul>
      <Link href="/host" className={`${btnAccent} mt-4`}>Open the host desk to accept or decline</Link>
    </div>
  );
}

function HostSales({ rows }: { rows: HostRow[] }) {
  const confirmed = rows.filter((row) => row.status === "confirmed");
  const recorded = confirmed.reduce((sum, row) => sum + quote(row.stallPrice).stallPrice, 0);
  const gate = confirmed.reduce((sum, row) => sum + quote(row.stallPrice).platformFee, 0);
  return (
    <div className="mt-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Applications" value={String(rows.length)} />
        <Stat label="Confirmed stalls" value={String(confirmed.length)} />
        <Stat label="Stall fees recorded" value={inr(recorded)} />
      </div>
      <p className="mt-3 text-sm text-[#71717A]">Confirmed stall fees are {inr(recorded)}. The Gate fee on top is {inr(gate)}, recorded and not collected. You collect the stall fee.</p>
    </div>
  );
}

function Site({ role, slug, hostId }: { role: string; slug?: string; hostId?: string }) {
  return (
    <div className="mt-6 rounded-2xl border border-[#e4d8c8] bg-[#fffaf4] p-5">
      <h2 className="font-display text-3xl leading-none">The public page</h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-[#71717A]">The website customers open is separate from this desk. Arrange the sign, the blocks, and a saved name there.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {role === "seller" || role === "admin" ? <Link href="/sell?tab=pages" className={btnAccent}>Arrange the stall page</Link> : null}
        {slug ? <Link href={`/shops/${slug}`} className={btnGhost}>Open /shops/{slug}</Link> : null}
        {role === "host" ? <Link href="/host/profile" className={btnAccent}>Arrange the host page</Link> : null}
        {hostId ? <Link href={`/hosts/${hostId}`} className={btnGhost}>Open the host page</Link> : null}
        {role === "admin" ? <Link href="/websites?samples=1" className={btnGhost}>Sample websites</Link> : null}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#e4d8c8] bg-[#fffaf4] p-4">
      <p className="text-xs text-[#71717A]">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}

function Empty({ children }: { children: string }) {
  return <p className="mt-4 text-sm text-[#71717A]">{children}</p>;
}

type HostRow = {
  id: string;
  businessName: string;
  stallName: string;
  status: BookingStatus;
  stallPrice: number;
  eventTitle: string;
};
