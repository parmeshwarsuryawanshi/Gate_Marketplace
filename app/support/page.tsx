"use client";

import { useMarket } from "@/components/market-provider";
import { allShops } from "@/lib/shops";
import { Note, btnAccent, btnGhost, field } from "@/components/ui";
import { isOlderThanHours } from "@/lib/dates";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState, useMemo } from "react";

export default function SupportPage() {
  return (
    <Suspense fallback={<p className="px-5 py-10 text-sm text-[#696969]">Loading support…</p>}>
      <SupportDesk />
    </Suspense>
  );
}

function SupportDesk() {
  const params = useSearchParams();
  const { state, booted, openTicket, replyTicket, setTicketStatus } = useMarket();
  const [subject, setSubject] = useState(params.get("order") ? `Order ${params.get("order")}` : "");
  const [body, setBody] = useState("");
  const [orderId, setOrderId] = useState(params.get("order") ?? "");
  const [shopId, setShopId] = useState("");
  const [category, setCategory] = useState<"delivery" | "refund" | "stall_domain" | "event_host" | "other">("delivery");
  const [priority, setPriority] = useState<"normal" | "urgent">("normal");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "in_progress" | "resolved" | "urgent">("all");
  const [note, setNote] = useState<string | null>(null);
  const [reply, setReply] = useState<Record<string, string>>({});

  const shops = useMemo(() => allShops(state), [state]);
  const visibleTickets = useMemo(() => {
    return state.tickets.filter((t) => {
      if (statusFilter === "all") return true;
      if (statusFilter === "urgent") return t.priority === "urgent" || (t.status !== "resolved" && isOlderThanHours(t.createdAt, 48));
      return t.status === statusFilter;
    });
  }, [state.tickets, statusFilter]);

  if (!booted) return <p className="px-5 py-10 text-sm text-[#696969]">Loading support…</p>;
  if (!state.account) {
    return (
      <div className="mx-auto max-w-lg px-5 py-16">
        <h1 className="text-2xl font-semibold">Log in to reach support</h1>
        <Link href="/login" className={`${btnAccent} mt-4`}>Log in</Link>
      </div>
    );
  }

  const admin = state.role === "admin";

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-8">
      <h1 className="text-[28px] font-semibold">Support for the stall and the order</h1>
      <p className="mt-1 text-sm leading-6 text-[#6d5e52]">
        Orders, a stall page, a domain saved on the stall, or a market application. A Gate admin reads every open ticket. If it sits more than two days, this page and the admin desk both mark it. There is no phone line.
      </p>
      <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
        <li className="rounded-2xl bg-[#fffdf8] px-3 py-3">Order not delivered</li>
        <li className="rounded-2xl bg-[#fffdf8] px-3 py-3">Stall page or domain</li>
        <li className="rounded-2xl bg-[#fffdf8] px-3 py-3">Host did not reply</li>
      </ul>

      <form
        className="mt-6 grid gap-3 rounded-2xl border border-[#f0f0f0] p-4"
        onSubmit={(event) => {
          event.preventDefault();
          void openTicket({ subject, body, orderId, shopId: shopId || undefined, category, priority }).then((result) => {
            setNote(result.message);
            if (result.ok) {
              setSubject("");
              setBody("");
              setOrderId("");
              setShopId("");
            }
          });
        }}
      >
        <h2 className="font-semibold">New support request / complaint</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <select className={field} value={category} onChange={(e) => setCategory(e.target.value as typeof category)}>
            <option value="delivery">Order Delivery / Rider Issue</option>
            <option value="refund">Return &amp; Refund Request</option>
            <option value="stall_domain">Stall Page / Custom Domain</option>
            <option value="event_host">Event / Expo Host Enquiry</option>
            <option value="other">Other Issue</option>
          </select>
          <select className={field} value={priority} onChange={(e) => setPriority(e.target.value as typeof priority)}>
            <option value="normal">Normal Priority</option>
            <option value="urgent">Urgent Priority (Same-Day SLA)</option>
          </select>
        </div>
        <input className={field} placeholder="Subject" value={subject} onChange={(input) => setSubject(input.target.value)} />
        <div className="grid gap-2 sm:grid-cols-2">
          <select className={field} value={orderId} onChange={(input) => setOrderId(input.target.value)}>
            <option value="">Not about a specific order</option>
            {state.orders.map((order) => (
              <option key={order.id} value={order.id}>
                {order.shopName} · {order.id}
              </option>
            ))}
          </select>
          <select className={field} value={shopId} onChange={(e) => setShopId(e.target.value)}>
            <option value="">Route to Gate Platform Desk</option>
            {shops.map((sh) => (
              <option key={sh.id} value={sh.id}>
                Route to Seller: {sh.name}
              </option>
            ))}
          </select>
        </div>
        <textarea className={`${field} min-h-24`} placeholder="What happened?" value={body} onChange={(input) => setBody(input.target.value)} />
        <button type="submit" className={`${btnAccent} w-fit`}>Send</button>
        <Note>{note}</Note>
      </form>

      <div className="mt-8 flex flex-wrap items-center gap-1.5">
        {([
          { id: "all", label: `All (${state.tickets.length})` },
          { id: "open", label: "Open" },
          { id: "in_progress", label: "In Progress" },
          { id: "resolved", label: "Resolved" },
          { id: "urgent", label: "Urgent / >48h" },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
              statusFilter === tab.id
                ? "bg-zinc-900 text-white border-zinc-900"
                : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <ul className="mt-4 space-y-4">
        {visibleTickets.map((ticket) => (
          <li key={ticket.id} className="rounded-2xl border border-[#f0f0f0] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{ticket.subject}</p>
                  {ticket.category ? (
                    <span className="px-2 py-0.5 rounded bg-zinc-100 text-[10px] font-bold uppercase text-zinc-700">
                      {ticket.category.replace("_", " ")}
                    </span>
                  ) : null}
                  {ticket.priority === "urgent" ? (
                    <span className="px-2 py-0.5 rounded bg-rose-50 text-[#E23744] border border-rose-200 text-[10px] font-bold uppercase">
                      Urgent
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-[#696969]">
                  {ticket.userName} · {ticket.status.replace("_", " ")}
                  {ticket.shopName ? ` · Seller: ${ticket.shopName}` : ""}
                  {ticket.orderId ? ` · ${ticket.orderId}` : ""}
                </p>
                {ticket.status !== "resolved" && isOlderThanHours(ticket.createdAt, 48) ? (
                  <p className="text-xs font-semibold text-[#9a2e1c]">Waiting more than 2 days</p>
                ) : null}
              </div>
              {admin || state.role === "seller" ? (
                <select
                  className="rounded-lg border border-[#e8e8e8] px-2 py-1 text-sm"
                  value={ticket.status}
                  onChange={(input) => void setTicketStatus(ticket.id, input.target.value as "open" | "in_progress" | "resolved")}
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              ) : null}
            </div>
            <p className="mt-2 text-sm">{ticket.body}</p>
            <ul className="mt-3 space-y-2">
              {ticket.replies.map((item) => (
                <li key={item.id} className="rounded-lg bg-[#fafafa] px-3 py-2 text-sm">
                  <span className="font-semibold">{item.author}</span>
                  <span className="text-[#696969]"> · {item.role}</span>
                  <p>{item.text}</p>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex gap-2">
              <input
                className={field}
                placeholder="Reply"
                value={reply[ticket.id] ?? ""}
                onChange={(input) => setReply({ ...reply, [ticket.id]: input.target.value })}
              />
              <button
                type="button"
                className={btnGhost}
                onClick={() => void replyTicket(ticket.id, reply[ticket.id] ?? "").then(() => setReply({ ...reply, [ticket.id]: "" }))}
              >
                Reply
              </button>
            </div>
          </li>
        ))}
        {visibleTickets.length === 0 ? <li className="text-sm text-[#696969]">No tickets match this filter.</li> : null}
      </ul>
    </div>
  );
}
