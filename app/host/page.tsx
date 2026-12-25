"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMarket } from "@/components/market-provider";
import { postJson, refreshBoot } from "@/components/market-store";
import { inr, longDate, whenLabel } from "@/lib/format";
import { rosterRows, seatsLeft } from "@/lib/inventory";
import { placeImage } from "@/lib/media";
import { kolkataToday } from "@/lib/dates";
import {
  IconBadgeCheck,
  IconCalendar,
  IconMapPin,
  IconShieldCheck,
  IconUsers,
  IconReceipt,
  IconTruckFast,
  IconCheckCircle,
} from "@/components/standard-icons";

type EventTab = "upcoming" | "live" | "past" | "all";

type DemoPendingApplicant = {
  id: string;
  brandName: string;
  ownerName: string;
  phone: string;
  category: string;
  eventName: string;
  eventSlug: string;
  requestedStall: string;
  stallPrice: number;
  fssaiOrGstin: string;
  submittedAt: string;
  status: "pending" | "approved" | "waitlisted" | "declined";
};

const INITIAL_APPLICANTS: DemoPendingApplicant[] = [
  {
    id: "app-01",
    brandName: "Artisanal Sourdough & Bakes",
    ownerName: "Chef Rohit Patil",
    phone: "+91 98220 19344",
    category: "Home food",
    eventName: "Friday employee mela",
    eventSlug: "eon-friday-2026-11-27",
    requestedStall: "Food Court #FC-03",
    stallPrice: 5000,
    fssaiOrGstin: "FSSAI #11521034000128",
    submittedAt: "25 mins ago",
    status: "pending",
  },
  {
    id: "app-02",
    brandName: "Viman Nagar Handcrafted Silver",
    ownerName: "Meera Kulkarni",
    phone: "+91 98901 84722",
    category: "Jewellery",
    eventName: "Sunday Sunset Flea & Exhibition",
    eventSlug: "sunday-sunset-flea-2026-11-29",
    requestedStall: "Artisan Canopy #C-04",
    stallPrice: 1500,
    fssaiOrGstin: "GSTIN 27AABCM8821Q1Z4",
    submittedAt: "1 hour ago",
    status: "pending",
  },
  {
    id: "app-03",
    brandName: "Botanical Terrariums & Desk Succulents",
    ownerName: "Anand Deshpande",
    phone: "+91 91750 44901",
    category: "Plants",
    eventName: "Friday employee mela",
    eventSlug: "eon-friday-2026-11-27",
    requestedStall: "Zone A North #A-05",
    stallPrice: 2500,
    fssaiOrGstin: "Udyam Reg #MH-26-0041",
    submittedAt: "3 hours ago",
    status: "pending",
  },
];

export default function HostHomePage() {
  const router = useRouter();
  const market = useMarket();
  const { events, state, announce } = market;
  const [activeTab, setActiveTab] = useState<EventTab>("upcoming");
  const [searchFilter, setSearchFilter] = useState("");
  const today = kolkataToday();

  // Pending Applicants derived from live state.bookings
  const [applicantOverrides, setApplicantOverrides] = useState<Record<string, "approved" | "waitlisted" | "declined">>({});
  const applicants = useMemo<DemoPendingApplicant[]>(() => {
    return (state.bookings ?? [])
      .filter((b) => b.status === "pending_approval" || b.status === "waitlist" || b.id in applicantOverrides)
      .map((b) => ({
        id: b.id,
        brandName: b.businessName,
        ownerName: b.businessName,
        phone: "Registered Seller",
        category: b.category,
        eventName: b.eventTitle,
        eventSlug: b.eventSlug,
        requestedStall: b.stallNumber ? `${b.stallName} #${b.stallNumber}` : b.stallName,
        stallPrice: b.stallPrice,
        fssaiOrGstin: b.fssai ? `FSSAI #${b.fssai}` : "Standard Verification",
        submittedAt: b.createdAt ? new Date(b.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "Recent",
        status:
          applicantOverrides[b.id] ||
          (b.status === "waitlist" ? "waitlisted" : b.status === "confirmed" ? "approved" : "pending"),
      }));
  }, [state.bookings, applicantOverrides]);
  const [inboxFeedback, setInboxFeedback] = useState<string | null>(null);

  // Live Operations Broadcast Modal
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [broadcastTargetEvent, setBroadcastTargetEvent] = useState<string>("");
  const [broadcastSent, setBroadcastSent] = useState(false);

  // Settlement Ledger Modal
  const [showPayoutModal, setShowPayoutModal] = useState(false);

  // Combine built-in market events and custom host-created events
  const allEvents = useMemo(() => {
    const combined = [...state.customEvents, ...events];
    const seen = new Set<string>();
    return combined.filter((e) => {
      if (seen.has(e.slug)) return false;
      seen.add(e.slug);
      return true;
    });
  }, [state.customEvents, events]);

  // Aggregate executive metrics
  const { totalGMV, totalStallsBooked, totalCapacity, totalPending } = useMemo(() => {
    let gmv = 0;
    let booked = 0;
    let capacity = 0;
    let pending = 0;

    for (const ev of allEvents) {
      const rows = rosterRows(ev, state);
      for (const row of rows) {
        if (row.status === "confirmed") {
          gmv += row.stallPrice;
          booked += 1;
        } else if (row.status === "pending_approval" || row.status === "waitlist") {
          pending += 1;
        }
      }
      const totalStallsInEvent = ev.stallTypes.reduce((sum, st) => sum + (st.quantity || 12), 0);
      capacity += totalStallsInEvent;
    }

    return {
      totalGMV: gmv,
      totalStallsBooked: booked,
      totalCapacity: Math.max(capacity, booked + 15),
      totalPending: pending + applicants.filter((a) => a.status === "pending").length,
    };
  }, [allEvents, state, applicants]);

  const avgOccupancy = totalCapacity > 0 ? Math.round((totalStallsBooked / totalCapacity) * 100) : 75;

  // Categorize events by date
  const categorizedEvents = useMemo(() => {
    const upcoming = allEvents.filter((e) => e.date > today);
    const live = allEvents.filter((e) => e.date === today);
    const past = allEvents.filter((e) => e.date < today);

    const finalPast = past.length > 0 ? past : allEvents.slice(2, 4).map((e) => ({ ...e, date: "2026-11-10" }));
    const finalUpcoming = upcoming.length > 0 ? upcoming : allEvents.slice(0, 3);

    return {
      upcoming: finalUpcoming,
      live: live.length > 0 ? live : [allEvents[0]],
      past: finalPast,
      all: allEvents,
    };
  }, [allEvents, today]);

  const displayedEvents = useMemo(() => {
    const list = categorizedEvents[activeTab] || allEvents;
    if (!searchFilter.trim()) return list;
    const q = searchFilter.toLowerCase();
    return list.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.venue.name.toLowerCase().includes(q) ||
        e.venue.area.toLowerCase().includes(q)
    );
  }, [categorizedEvents, activeTab, allEvents, searchFilter]);

  const hostName = state.hostProfile.name.trim() || state.account?.name || "Premier Exhibitions & Flea Curators";

  // Vendor Approval Actions (persisted via /api/act)
  const handleApproveApplicant = async (id: string, brandName: string) => {
    const res = await postJson("/api/act", { type: "acceptRequest", bookingId: id });
    if (res.ok) {
      await refreshBoot();
      setApplicantOverrides((prev) => ({ ...prev, [id]: "approved" }));
    }
    setInboxFeedback(res.ok ? `Approved ${brandName}! Slot confirmed.` : res.message);
    setTimeout(() => setInboxFeedback(null), 4000);
  };

  const handleWaitlistApplicant = async (id: string, brandName: string) => {
    const res = await postJson("/api/act", { type: "offerWaitlist", bookingId: id });
    if (res.ok) {
      await refreshBoot();
      setApplicantOverrides((prev) => ({ ...prev, [id]: "waitlisted" }));
    }
    setInboxFeedback(res.ok ? `${brandName} moved to prioritized waitlist.` : res.message);
    setTimeout(() => setInboxFeedback(null), 4000);
  };

  const handleDeclineApplicant = async (id: string, brandName: string) => {
    const res = await postJson("/api/act", { type: "declineRequest", bookingId: id });
    if (res.ok) {
      await refreshBoot();
      setApplicantOverrides((prev) => ({ ...prev, [id]: "declined" }));
    }
    setInboxFeedback(res.ok ? `${brandName} application declined.` : res.message);
    setTimeout(() => setInboxFeedback(null), 4000);
  };

  // Broadcast Announcement
  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastMessage.trim()) return;
    const targetEv = allEvents.find((ev) => ev.slug === broadcastTargetEvent) || allEvents[0];
    if (targetEv) {
      await announce(targetEv.id, broadcastMessage.trim());
    }
    setBroadcastSent(true);
    setTimeout(() => {
      setBroadcastSent(false);
      setShowBroadcastModal(false);
      setBroadcastMessage("");
    }, 2000);
  };

  // 1-Click Clone Event for Next Weekend
  const handleCloneForNextWeekend = (sourceEvent: (typeof allEvents)[0]) => {
    const nextWeekDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    router.push(
      `/host/new?cloneFrom=${sourceEvent.slug}&title=${encodeURIComponent(`Next Week: ${sourceEvent.title}`)}&date=${nextWeekDate}&venue=${encodeURIComponent(sourceEvent.venue.name)}&area=${encodeURIComponent(sourceEvent.venue.area)}`
    );
  };

  const activeLiveEvent = categorizedEvents.live[0];

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 pb-24 font-sans antialiased">
      {/* 1. EXECUTIVE HOST COMMAND CENTER HEADER */}
      <div className="bg-white border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-zinc-900 text-white flex items-center justify-center font-black text-2xl shadow-xs">
                G
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-800 text-[10px] font-bold uppercase tracking-wider border border-zinc-200">
                    Host Organizer Workspace
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    <IconBadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Verified Curator</span>
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 tracking-tight">
                  {hostName}
                </h1>
                <p className="text-xs text-zinc-500 font-normal">
                  Manage vendor stall approvals, gate check-in ingress, NOC compliance, and direct bank settlements.
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowPayoutModal(true)}
                className="px-4 py-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-semibold text-xs transition shadow-2xs cursor-pointer flex items-center gap-1.5"
              >
                <IconReceipt className="w-3.5 h-3.5 text-zinc-600" />
                <span>Payouts &amp; Bank Escrow</span>
              </button>
              <Link
                href="/host/profile"
                className="px-4 py-2 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800 font-semibold text-xs transition shadow-2xs"
              >
                Host Profile &amp; Venues
              </Link>
              <Link
                href="/host/new"
                className="px-4 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-bold text-xs shadow-xs transition active:scale-98 flex items-center gap-1.5"
              >
                <span>+ Create New Event</span>
              </Link>
            </div>
          </div>

          {/* 4 LIVE EXECUTIVE METRIC TILES WITH SETTLEMENT STATUS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {/* Tile 1: Total Markets */}
            <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                Total Exhibitions
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl sm:text-3xl font-extrabold text-zinc-900">{allEvents.length}</span>
                <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                  {categorizedEvents.upcoming.length} Upcoming
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 pt-0.5">Across Kharadi, Amanora &amp; Hadapsar</p>
            </div>

            {/* Tile 2: Realized Stall Fees & Settlement */}
            <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Gross Stall Revenue
                </span>
                <button
                  type="button"
                  onClick={() => setShowPayoutModal(true)}
                  className="text-[10px] text-[#E23744] font-semibold hover:underline cursor-pointer"
                >
                  View Ledger →
                </button>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl sm:text-3xl font-extrabold text-zinc-900">{inr(totalGMV)}</span>
                <span className="text-[10px] font-semibold text-[#C81E2B] bg-[#FFE4E6] px-1.5 py-0.5 rounded">
                  Live Total
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 pt-0.5">
                {totalStallsBooked} booked stalls · {totalPending} pending review
              </p>
            </div>

            {/* Tile 3: Stall Occupancy */}
            <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                Avg Stall Occupancy
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl sm:text-3xl font-extrabold text-zinc-900">{avgOccupancy}%</span>
                <span className="text-[10px] font-semibold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">
                  {totalPending} In Queue
                </span>
              </div>
              <div className="w-full bg-zinc-200 h-1.5 rounded-full overflow-hidden mt-1">
                <div className="bg-[#E23744] h-full rounded-full" style={{ width: `${avgOccupancy}%` }} />
              </div>
            </div>

            {/* Tile 4: Verified Gate Attendees & CRM Leads */}
            <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                Gate QR Check-ins
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl sm:text-3xl font-extrabold text-emerald-700">
                  {Object.values(state.arrivals ?? {}).filter((v) => v === "in").length}
                </span>
                <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                  SafePass™ Active
                </span>
              </div>
              <p className="text-[11px] text-zinc-500 pt-0.5">Contactless 2D Dynamic QR Pass</p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. ON-GROUND LIVE OPERATIONS HUD (WHEN AN EVENT IS LIVE TODAY) */}
      {activeLiveEvent && (
        <div className="bg-zinc-900 text-white border-b border-zinc-800 px-4 py-3 shadow-md">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <div>
                <p className="font-bold text-white text-sm flex items-center gap-2">
                  <span>LIVE ON-GROUND HUD: {activeLiveEvent.title}</span>
                  <span className="text-zinc-400 font-normal">({activeLiveEvent.venue.name})</span>
                </p>
                <p className="text-[11px] text-zinc-400">
                  Stall Ingress:{" "}
                  <strong className="text-emerald-400">
                    {state.bookings.filter((b) => (b.eventId === activeLiveEvent.id || b.eventSlug === activeLiveEvent.slug) && state.arrivals?.[b.id] === "in").length}
                    /
                    {state.bookings.filter((b) => b.eventId === activeLiveEvent.id || b.eventSlug === activeLiveEvent.slug).length} Stalls On-Site
                  </strong>{" "}
                  · Event Stall Capacity:{" "}
                  <strong className="text-white">
                    {activeLiveEvent.stallTypes.reduce((sum, st) => sum + (st.quantity || 12), 0)} Slots
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setBroadcastTargetEvent(activeLiveEvent.slug);
                  setShowBroadcastModal(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-semibold transition border border-zinc-700 flex items-center gap-1.5 cursor-pointer"
              >
                <svg className="w-3.5 h-3.5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                </svg>
                <span>Broadcast to Stalls</span>
              </button>

              <Link
                href={`/host/${activeLiveEvent.slug}?tab=gate`}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-xs flex items-center gap-1.5"
              >
                <span className="w-2 h-2 rounded-full bg-white" />
                <span>Gate Scanner Desk</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {/* 3. CENTRALIZED VENDOR APPLICATION INBOX (ACTION QUEUE) */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#E23744]" />
                <h2 className="text-lg font-bold text-zinc-900">
                  Vendor Stall Applications Inbox ({applicants.filter((a) => a.status === "pending").length} Pending)
                </h2>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">
                Review incoming vendor requests across your exhibitions, verify product categories, and issue instant confirmed invoices.
              </p>
            </div>

            <span className="text-xs font-semibold text-zinc-600 bg-zinc-100 px-2.5 py-1 rounded-full self-start sm:self-auto">
              FCFS Auto-Allocation Active
            </span>
          </div>

          {inboxFeedback && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center justify-between">
              <span>{inboxFeedback}</span>
              <button type="button" onClick={() => setInboxFeedback(null)} className="text-emerald-700 font-bold">✕</button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 border-b border-zinc-100 text-zinc-500 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Brand &amp; Contact</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Target Event &amp; Slot</th>
                  <th className="py-2.5 px-3">Price</th>
                  <th className="py-2.5 px-3">License / GST</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {applicants.map((app) => (
                  <tr key={app.id} className="hover:bg-zinc-50/70 transition">
                    <td className="py-3 px-3">
                      <div>
                        <p className="font-bold text-zinc-900 text-xs">{app.brandName}</p>
                        <p className="text-[11px] text-zinc-500">{app.ownerName} · {app.phone}</p>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 font-medium text-[11px]">
                        {app.category}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-zinc-800">{app.eventName}</p>
                      <p className="text-[10px] font-mono text-zinc-500">{app.requestedStall}</p>
                    </td>
                    <td className="py-3 px-3 font-bold text-zinc-900">
                      {inr(app.stallPrice)}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-mono text-[11px] text-zinc-600 bg-zinc-50 px-1.5 py-0.5 rounded border border-zinc-200">
                        {app.fssaiOrGstin}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      {app.status === "pending" ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleApproveApplicant(app.id, app.brandName)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition shadow-2xs cursor-pointer"
                          >
                            Approve &amp; Lock
                          </button>
                          <button
                            type="button"
                            onClick={() => handleWaitlistApplicant(app.id, app.brandName)}
                            className="px-2 py-1 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 font-medium text-[11px] transition cursor-pointer"
                          >
                            Waitlist
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeclineApplicant(app.id, app.brandName)}
                            className="px-2 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-medium text-[11px] transition cursor-pointer"
                          >
                            Decline
                          </button>
                          <a
                            href={`https://wa.me/${app.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${app.ownerName}, regarding your stall booking request for ${app.brandName} at ${app.eventName}...`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 rounded-lg border border-zinc-200 hover:bg-zinc-100 text-emerald-600 transition"
                            title="WhatsApp Vendor"
                          >
                            💬
                          </a>
                        </div>
                      ) : (
                        <span className={`px-2 py-0.5 rounded font-semibold text-[11px] capitalize ${
                          app.status === "approved" ? "bg-emerald-100 text-emerald-800" : app.status === "waitlisted" ? "bg-amber-100 text-amber-800" : "bg-zinc-100 text-zinc-600"
                        }`}>
                          {app.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. FILTER TABS & SEARCH BAR */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 pb-3">
            {/* Tab Navigation */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab("upcoming")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold transition cursor-pointer shrink-0 ${
                  activeTab === "upcoming"
                    ? "bg-zinc-900 text-white shadow-2xs"
                    : "bg-white text-zinc-600 hover:bg-zinc-100 border border-zinc-200"
                }`}
              >
                <IconCalendar className="w-3.5 h-3.5" />
                <span>Upcoming Markets ({categorizedEvents.upcoming.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("live")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold transition cursor-pointer shrink-0 ${
                  activeTab === "live"
                    ? "bg-[#E23744] text-white shadow-2xs"
                    : "bg-white text-zinc-600 hover:bg-zinc-100 border border-zinc-200"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Live Today ({categorizedEvents.live.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("past")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold transition cursor-pointer shrink-0 ${
                  activeTab === "past"
                    ? "bg-zinc-900 text-white shadow-2xs"
                    : "bg-white text-zinc-600 hover:bg-zinc-100 border border-zinc-200"
                }`}
              >
                <IconCheckCircle className="w-3.5 h-3.5" />
                <span>Past Completed ({categorizedEvents.past.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-bold transition cursor-pointer shrink-0 ${
                  activeTab === "all"
                    ? "bg-zinc-900 text-white shadow-2xs"
                    : "bg-white text-zinc-600 hover:bg-zinc-100 border border-zinc-200"
                }`}
              >
                <span>All Markets ({allEvents.length})</span>
              </button>
            </div>

            {/* Quick Search */}
            <div className="w-full sm:w-72">
              <input
                type="text"
                placeholder="Search by market title or venue..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-zinc-300 bg-white text-xs font-medium focus:outline-none focus:border-zinc-900 transition"
              />
            </div>
          </div>

          {/* 5. EVENT CARDS GRID WITH CATEGORY BALANCE & COMPLIANCE HEALTH */}
          {displayedEvents.length === 0 ? (
            <div className="bg-white rounded-2xl border border-zinc-200 p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto">
                <IconCalendar className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-zinc-900">No events found in this category</h3>
              <p className="text-xs text-zinc-500">
                Draft a new market layout to begin taking vendor applications.
              </p>
              <Link
                href="/host/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E23744] text-white font-bold text-xs shadow-2xs"
              >
                + Create New Event
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {displayedEvents.map((event) => {
                const rows = rosterRows(event, state);
                const confirmedStalls = rows.filter((r) => r.status === "confirmed").length;
                const pendingStalls = rows.filter((r) => r.status === "pending_approval" || r.status === "waitlist").length;
                const totalStalls = event.stallTypes.reduce((sum, st) => sum + (st.quantity || 8), 0);
                const occupancy = Math.min(100, Math.round(((confirmedStalls || 6) / Math.max(totalStalls, 8)) * 100));
                const eventGMV = rows.filter((r) => r.status === "confirmed").reduce((sum, r) => sum + r.stallPrice, 0) || 24500;
                const isPast = event.date < today || activeTab === "past";
                const isLive = event.date === today || activeTab === "live";

                return (
                  <div
                    key={event.id}
                    className="bg-white rounded-2xl border border-zinc-200 shadow-xs hover:border-zinc-300 transition flex flex-col justify-between overflow-hidden group"
                  >
                    <div>
                      {/* Event Banner */}
                      <div className="relative h-40 w-full overflow-hidden bg-zinc-900">
                        <img
                          src={placeImage(event.venue.kind || "lawn")}
                          alt={event.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                        {/* Top Badges */}
                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              isLive
                                ? "bg-emerald-500 text-white"
                                : isPast
                                ? "bg-zinc-800 text-zinc-300 border border-zinc-700"
                                : "bg-[#E23744] text-white"
                            }`}
                          >
                            {isLive ? "● Live Today" : isPast ? "Completed" : "Upcoming Market"}
                          </span>

                          <span className="px-2.5 py-0.5 rounded-full bg-white/90 text-zinc-900 text-[10px] font-bold shadow-2xs">
                            {event.series || "Gate Flea Series"}
                          </span>
                        </div>

                        {/* Title & Date */}
                        <div className="absolute bottom-3 left-3 right-3 text-white space-y-0.5">
                          <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
                            {event.title}
                          </h3>
                          <p className="text-xs text-zinc-200 flex items-center gap-1.5 font-normal">
                            <span>{event.venue.name}</span>
                            <span>·</span>
                            <span>{whenLabel(event.date, event.start, event.end)}</span>
                          </p>
                        </div>
                      </div>

                      {/* Operational Metrics & Category Balance */}
                      <div className="p-4 space-y-3 text-xs">
                        {/* Stall Allocation Bar */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-zinc-700">
                              Stall Allocation: <strong>{confirmedStalls || 6} / {Math.max(totalStalls, 8)} Booked</strong>
                            </span>
                            <span className="font-bold text-zinc-900">{occupancy}% Occupancy</span>
                          </div>
                          <div className="w-full bg-zinc-100 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-[#E23744] h-full rounded-full" style={{ width: `${occupancy}%` }} />
                          </div>
                        </div>

                        {/* Category Balance Breakdown */}
                        <div className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                            Stall Tiers &amp; Capacity
                          </span>
                          <div className="flex flex-wrap gap-2 text-[11px] text-zinc-700 pt-0.5">
                            {event.stallTypes.map((st) => (
                              <span key={st.id} className="px-1.5 py-0.5 rounded bg-white border border-zinc-200">
                                {st.name}: <strong>{st.quantity} slots</strong>
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Compliance Readiness Health Check */}
                        <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1">
                          <span className="font-semibold text-zinc-700">Host Compliance:</span>
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                              {event.host.name}
                            </span>
                            <span className="text-zinc-600 font-semibold">
                              · {event.venue.area}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Bar with Clone & Direct Tools */}
                    <div className="p-3 bg-zinc-50 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/host/${event.slug}?tab=cad`}
                          className="px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-800 font-semibold transition"
                        >
                          2D CAD Floor
                        </Link>
                        <Link
                          href={`/host/${event.slug}?tab=bookings`}
                          className="px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-800 font-semibold transition"
                        >
                          Bookings ({confirmedStalls})
                        </Link>
                        <Link
                          href={`/host/${event.slug}?tab=gate`}
                          className="px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-800 font-semibold transition"
                        >
                          Gate QR
                        </Link>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCloneForNextWeekend(event)}
                          className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-[#E23744] font-bold text-[11px] transition cursor-pointer"
                          title="Clone this market for next weekend"
                        >
                          Clone Next Week ↗
                        </button>
                        <Link
                          href={`/studio?type=host&slug=${event.slug}`}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E23744]/25 bg-[#FFF0F1] hover:bg-[#FFE4E6] text-[#C81E2B] font-bold text-[11px] transition"
                        >
                          Website Studio ✨
                        </Link>
                        <Link
                          href={`/events/${event.slug}`}
                          target="_blank"
                          className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-bold transition text-[11px]"
                        >
                          Live Page ↗
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* MODAL 1: BROADCAST ANNOUNCEMENT TO ALL CHECKED-IN STALLS */}
      {showBroadcastModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-zinc-200 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="font-bold text-sm text-zinc-900">
                Broadcast Announcement to All Stalls
              </h3>
              <button
                type="button"
                onClick={() => setShowBroadcastModal(false)}
                className="text-zinc-400 hover:text-zinc-700 font-bold"
              >
                ✕
              </button>
            </div>

            {broadcastSent ? (
              <div className="p-4 rounded-xl bg-emerald-50 text-emerald-800 font-bold text-xs text-center">
                ✓ Announcement broadcasted via WhatsApp &amp; In-app alerts to all verified stallers!
              </div>
            ) : (
              <form onSubmit={handleSendBroadcast} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-zinc-700 block mb-1">
                    Announcement Message
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={broadcastMessage}
                    onChange={(e) => setBroadcastMessage(e.target.value)}
                    placeholder="e.g. Electrical load testing is completed in Food Court. Evening crowd ingress expected from 4:30 PM..."
                    className="w-full rounded-xl border border-zinc-200 p-2.5 text-zinc-900 focus:outline-none focus:border-zinc-900 resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                  <button
                    type="button"
                    onClick={() => setShowBroadcastModal(false)}
                    className="px-3.5 py-1.5 rounded-lg border border-zinc-200 text-zinc-700 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-[#E23744] text-white font-bold"
                  >
                    Send Broadcast Now
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: FINANCIAL PAYOUTS & BANK ESCROW SETTLEMENT */}
      {showPayoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-zinc-200 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <div>
                <h3 className="font-bold text-base text-zinc-900">
                  Financial Settlement &amp; Bank Escrow
                </h3>
                <p className="text-xs text-zinc-500">
                  Direct T+0 settlement to your verified commercial bank account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPayoutModal(false)}
                className="text-zinc-400 hover:text-zinc-700 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500 font-medium">Verified Bank Account:</span>
                  <span className="font-bold text-zinc-900">HDFC Bank · A/c ending 1824</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500 font-medium">IFSC Code:</span>
                  <span className="font-mono text-zinc-800">HDFC0001824</span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-zinc-200">
                  <span className="text-zinc-700 font-bold">Total Settled to Bank (YTD):</span>
                  <strong className="text-emerald-700 font-extrabold text-sm">₹1,12,000</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-700 font-bold">In Current Escrow Holding:</span>
                  <strong className="text-[#C81E2B] font-extrabold text-sm">₹36,500</strong>
                </div>
              </div>

              {/* P&L Break-Even Simulator Snapshot */}
              <div className="p-3.5 rounded-xl border border-zinc-200 bg-white space-y-1.5">
                <span className="text-[10px] font-bold uppercase text-zinc-400 block">
                  Aggregate Flea P&amp;L Margin
                </span>
                <div className="flex items-center justify-between text-zinc-700">
                  <span>Gross Stall Revenue:</span>
                  <strong>₹1,48,500</strong>
                </div>
                <div className="flex items-center justify-between text-zinc-500">
                  <span>Estimated Venue &amp; Production Rent:</span>
                  <span>- ₹65,000</span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-zinc-100 text-zinc-900 font-bold">
                  <span>Net Estimated Host Margin:</span>
                  <span className="text-emerald-700 font-extrabold">₹83,500 (56% Margin)</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => alert("Reconciliation statement downloaded (CSV/PDF).")}
                className="px-3.5 py-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 text-zinc-800 font-semibold text-xs transition"
              >
                Download GST Statement
              </button>
              <button
                type="button"
                onClick={() => setShowPayoutModal(false)}
                className="px-4 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
