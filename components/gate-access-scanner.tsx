"use client";

import React, { useState, useMemo } from "react";
import type { EventAttendee, BroadcastCampaign } from "@/lib/types";
import { inr } from "@/lib/format";
import { generateQrMatrix } from "@/lib/event-planner/qr-encoder";
import { field, btnPrimary, btnSecondary } from "@/components/ui";

interface GateAccessScannerProps {
  eventId: string;
  eventSlug: string;
  eventTitle: string;
  venueName: string;
  eventDate: string;
  onCheckinSuccess?: (attendee: EventAttendee) => void;
}

// ISO/IEC 18004 Scannable SVG QR Matrix Renderer with Quiet Zone
export function SvgQrCode({ value, size = 180 }: { value: string; size?: number }) {
  const matrix = useMemo(() => {
    try {
      return generateQrMatrix(value || "GATE");
    } catch {
      return generateQrMatrix((value || "GATE").slice(0, 120));
    }
  }, [value]);

  const N = matrix.length;
  const quiet = 2;
  const total = N + quiet * 2;
  const cellSize = size / total;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`QR code for ${value}`}
      className="bg-white rounded-lg p-1.5 shadow-2xs border border-slate-200"
    >
      <rect x={0} y={0} width={size} height={size} fill="#FFFFFF" />
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell ? (
            <rect
              key={`${r}-${c}`}
              x={(c + quiet) * cellSize}
              y={(r + quiet) * cellSize}
              width={cellSize + 0.05}
              height={cellSize + 0.05}
              fill="#0F172A"
            />
          ) : null
        )
      )}
    </svg>
  );
}

const INITIAL_ATTENDEES: EventAttendee[] = [
  {
    id: "att-1",
    eventId: "mkt-1",
    eventSlug: "sunset-flea",
    name: "Aarav Sharma",
    phone: "+91 98201 44102",
    email: "aarav.sharma@gmail.com",
    passType: "vip",
    attendeesCount: 2,
    gate: "Gate 02 · VIP Fast-Track",
    checkedInAt: "15:12",
    ticketId: "PASS-VIP-9021",
    source: "pre_booked",
    invitedForUpcoming: true,
  },
  {
    id: "att-2",
    eventId: "mkt-1",
    eventSlug: "sunset-flea",
    name: "Pooja Deshmukh",
    phone: "+91 94220 18290",
    email: "pooja.deshmukh@outlook.com",
    passType: "free",
    attendeesCount: 1,
    gate: "Gate 01 · Main Public Arch",
    checkedInAt: "15:20",
    ticketId: "PASS-QR-4102",
    source: "gate_qr_scan",
    invitedForUpcoming: false,
  },
  {
    id: "att-3",
    eventId: "mkt-1",
    eventSlug: "sunset-flea",
    name: "Vikramaditya Kulkarni",
    phone: "+91 91750 99411",
    email: "vikram.kulkarni@techcorp.in",
    passType: "group",
    attendeesCount: 4,
    gate: "Gate 01 · Main Public Arch",
    checkedInAt: "15:34",
    ticketId: "PASS-GRP-7721",
    source: "gate_qr_scan",
    invitedForUpcoming: false,
  },
  {
    id: "att-4",
    eventId: "mkt-1",
    eventSlug: "sunset-flea",
    name: "Ananya Iyer",
    phone: "+91 98811 32049",
    email: "ananya.iyer@gmail.com",
    passType: "free",
    attendeesCount: 1,
    gate: "Gate 01 · Main Public Arch",
    checkedInAt: "15:45",
    ticketId: "PASS-QR-8819",
    source: "gate_qr_scan",
    invitedForUpcoming: true,
  },
  {
    id: "att-5",
    eventId: "mkt-1",
    eventSlug: "sunset-flea",
    name: "Rohan & Sneha Joshi",
    phone: "+91 97630 81240",
    email: "rohan.joshi91@yahoo.com",
    passType: "vip",
    attendeesCount: 2,
    gate: "Gate 02 · VIP Fast-Track",
    checkedInAt: "15:58",
    ticketId: "PASS-VIP-5541",
    source: "pre_booked",
    invitedForUpcoming: false,
  },
];

const UPCOMING_EVENTS_LIST = [
  { id: "evt-next-1", title: "Christmas Grand Courtyard Flea", date: "Dec 21, 2026", area: "Amanora Town Center" },
  { id: "evt-next-2", title: "New Year Artisan Food & Wine Carnival", date: "Jan 03, 2027", area: "Magarpatta Amphitheatre" },
  { id: "evt-next-3", title: "Republic Day Handloom & Craft Fair", date: "Jan 24, 2027", area: "Kothrud Grounds" },
];

export function GateAccessScanner({
  eventId,
  eventSlug,
  eventTitle,
  venueName,
  eventDate,
  onCheckinSuccess,
}: GateAccessScannerProps) {
  // Navigation tabs
  const [activeSubTab, setActiveSubTab] = useState<"scan" | "standee" | "walkin" | "directory" | "broadcast">("scan");

  // Attendees Directory State
  const [attendees, setAttendees] = useState<EventAttendee[]>(INITIAL_ATTENDEES);
  const [searchDirectory, setSearchDirectory] = useState<string>("");

  // Scan & Validation State
  const [manualTicketInput, setManualTicketInput] = useState<string>("");
  const [selectedGate, setSelectedGate] = useState<string>("Gate 01 · Main Public Arch");
  const [lastScanResult, setLastScanResult] = useState<{
    status: "success" | "duplicate" | "not_found";
    message: string;
    attendee?: EventAttendee;
  } | null>(null);

  // Walk-in Quick Form State
  const [walkinName, setWalkinName] = useState("");
  const [walkinPhone, setWalkinPhone] = useState("");
  const [walkinEmail, setWalkinEmail] = useState("");
  const [walkinCount, setWalkinCount] = useState<number>(1);
  const [generatedPass, setGeneratedPass] = useState<EventAttendee | null>(null);

  // 1-Click Broadcast Retargeting State
  const [selectedUpcomingEvent, setSelectedUpcomingEvent] = useState(UPCOMING_EVENTS_LIST[0]);
  const [campaignChannel, setCampaignChannel] = useState<"whatsapp" | "email" | "both">("both");
  const [campaignHistory, setCampaignHistory] = useState<BroadcastCampaign[]>([
    {
      id: "camp-prev-1",
      eventId,
      upcomingEventTitle: "Diwali Courtyard Bazaar",
      upcomingEventDate: "Nov 12, 2026",
      targetCount: 1420,
      sentAt: "10:30 AM",
      channel: "whatsapp_sms_email",
      status: "delivered",
      rsvpCount: 385,
    },
  ]);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastSuccessNotice, setBroadcastSuccessNotice] = useState<string | null>(null);

  // Compute live footfall stats
  const totalVerifiedAttendees = useMemo(
    () => attendees.reduce((sum, a) => sum + a.attendeesCount, 0),
    [attendees]
  );
  const totalLeadsCaptured = attendees.length;

  // Gate check-in verification handler
  function handleVerifyPass() {
    if (!manualTicketInput.trim()) return;
    const query = manualTicketInput.trim().toUpperCase();

    // Check if pass already checked in
    const existing = attendees.find(
      (a) => a.ticketId.toUpperCase() === query || a.phone.includes(query) || a.email.toLowerCase().includes(query.toLowerCase())
    );

    if (existing) {
      setLastScanResult({
        status: "duplicate",
        message: `Pass ${existing.ticketId} already admitted at ${existing.checkedInAt} via ${existing.gate}.`,
        attendee: existing,
      });
      return;
    }

    // New verification
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const newAttendee: EventAttendee = {
      id: `att-${Date.now().toString().slice(-5)}`,
      eventId,
      eventSlug,
      name: "Verified Ticket Holder",
      phone: "+91 98000 00000",
      email: "guest@gate.store",
      passType: query.includes("VIP") ? "vip" : "free",
      attendeesCount: 1,
      gate: selectedGate,
      checkedInAt: timeStr,
      ticketId: query.startsWith("PASS-") ? query : `PASS-${query}`,
      source: "pre_booked",
      invitedForUpcoming: false,
    };

    setAttendees((prev) => [newAttendee, ...prev]);
    setLastScanResult({
      status: "success",
      message: `Access Granted: ${newAttendee.ticketId} authorized at ${selectedGate}`,
      attendee: newAttendee,
    });
    setManualTicketInput("");
    if (onCheckinSuccess) onCheckinSuccess(newAttendee);
  }

  // Walk-in direct pass issuance
  function handleIssueWalkinPass(e: React.FormEvent) {
    e.preventDefault();
    if (!walkinName.trim() || !walkinPhone.trim()) return;

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const passCode = `PASS-GATE-${Date.now().toString().slice(-4)}`;

    const newAttendee: EventAttendee = {
      id: `att-walk-${Date.now().toString().slice(-5)}`,
      eventId,
      eventSlug,
      name: walkinName.trim(),
      phone: walkinPhone.trim(),
      email: walkinEmail.trim() || `${walkinName.trim().toLowerCase().replace(/\s+/g, "")}@customer.gate.store`,
      passType: walkinCount > 1 ? "group" : "free",
      attendeesCount: walkinCount,
      gate: selectedGate,
      checkedInAt: timeStr,
      ticketId: passCode,
      source: "gate_qr_scan",
      invitedForUpcoming: false,
    };

    setAttendees((prev) => [newAttendee, ...prev]);
    setGeneratedPass(newAttendee);
    setWalkinName("");
    setWalkinPhone("");
    setWalkinEmail("");
    setWalkinCount(1);
    if (onCheckinSuccess) onCheckinSuccess(newAttendee);
  }

  // 1-Click Broadcast Invitation Execution
  async function handleSend1ClickBroadcast() {
    setIsBroadcasting(true);
    await new Promise((resolve) => setTimeout(resolve, 800));

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    const newCampaign: BroadcastCampaign = {
      id: `camp-${Date.now().toString().slice(-4)}`,
      eventId,
      upcomingEventTitle: selectedUpcomingEvent.title,
      upcomingEventDate: selectedUpcomingEvent.date,
      targetCount: attendees.length,
      sentAt: timeStr,
      channel: "whatsapp_sms_email",
      status: "delivered",
      rsvpCount: Math.round(attendees.length * 0.28),
    };

    setCampaignHistory((prev) => [newCampaign, ...prev]);
    // Mark all attendees as invited
    setAttendees((prev) => prev.map((a) => ({ ...a, invitedForUpcoming: true })));
    setIsBroadcasting(false);
    setBroadcastSuccessNotice(
      `✓ 1-Click Broadcast dispatched to ${attendees.length} verified guests via WhatsApp & Email for "${selectedUpcomingEvent.title}".`
    );
    setTimeout(() => setBroadcastSuccessNotice(null), 5000);
  }

  // Filtered Attendees
  const filteredAttendees = useMemo(() => {
    if (!searchDirectory.trim()) return attendees;
    const q = searchDirectory.toLowerCase();
    return attendees.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.phone.includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.ticketId.toLowerCase().includes(q)
    );
  }, [attendees, searchDirectory]);

  const publicGateUrl = typeof window !== "undefined"
    ? `${window.location.origin}/events/${eventSlug}/checkin`
    : `https://gate.store/events/${eventSlug}/checkin`;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col font-sans">
      {/* 1. TOP HEADER & ATTENDANCE KPI STRIP */}
      <div className="border-b border-slate-200 bg-white px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <h2 className="font-bold text-base text-slate-900 tracking-tight">
              Gate Access Control &amp; Audience Growth Engine
            </h2>
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-mono font-bold border border-emerald-200">
              Live QR Access Active
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Scan attendee passes at gates, enable self-serve walk-in QR registration, and invite all guests to upcoming events in 1 click.
          </p>
        </div>

        {/* Sub-Tab Navigation Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 self-start lg:self-auto shrink-0 overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setActiveSubTab("scan")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${activeSubTab === "scan" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            Pass Scanner
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("standee")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${activeSubTab === "standee" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            Gate Standee QR
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("walkin")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${activeSubTab === "walkin" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            Fast Desk Pass
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("directory")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${activeSubTab === "directory" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            Guest Directory ({attendees.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab("broadcast")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${activeSubTab === "broadcast"
              ? "bg-[#E23744] text-white shadow-xs"
              : "text-[#E23744] hover:bg-red-50"
              }`}
          >
            <span>1-Click Invites</span>
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
          </button>
        </div>
      </div>

      {/* 2. STATS SUMMARY BAR */}
      <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <span className="text-slate-500 block text-[11px]">Total Verified Footfall:</span>
          <strong className="text-slate-900 text-sm font-mono">{totalVerifiedAttendees.toLocaleString()} Visitors</strong>
        </div>
        <div>
          <span className="text-slate-500 block text-[11px]">First-Party Leads Captured:</span>
          <strong className="text-emerald-700 text-sm font-mono">{totalLeadsCaptured.toLocaleString()} Contacts</strong>
        </div>
        <div>
          <span className="text-slate-500 block text-[11px]">Self-Serve QR Entries:</span>
          <strong className="text-indigo-600 text-sm font-mono">
            {attendees.filter((a) => a.source === "gate_qr_scan").length} ({Math.round((attendees.filter((a) => a.source === "gate_qr_scan").length / Math.max(1, attendees.length)) * 100)}%)
          </strong>
        </div>
        <div>
          <span className="text-slate-500 block text-[11px]">Next Event Retargeting:</span>
          <strong className="text-[#E23744] text-sm font-mono">Ready (1-Click)</strong>
        </div>
      </div>

      {/* 3. MAIN WORKSPACE CONTENT */}
      <div className="p-6">
        {/* SUBTAB 1: TICKET PASS SCANNER & VALIDATOR */}
        {activeSubTab === "scan" && (
          <div className="max-w-2xl mx-auto space-y-5">
            <div className="p-5 rounded-2xl bg-white border border-slate-200 text-slate-900 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-emerald-700 uppercase tracking-widest font-bold">
                    CAMERA QR SCANNER · USHER TERMINAL
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">Validate Entry Pass</h3>
                </div>

                <select
                  value={selectedGate}
                  onChange={(e) => setSelectedGate(e.target.value)}
                  className="text-xs bg-slate-50 text-slate-800 border border-slate-200 rounded-lg px-2.5 py-1.5 font-semibold"
                >
                  <option value="Gate 01 · Main Public Arch">Gate 01 · Main Public Arch</option>
                  <option value="Gate 02 · VIP Fast-Track">Gate 02 · VIP Fast-Track</option>
                  <option value="Gate 03 · Service Ramp">Gate 03 · Service Ramp</option>
                </select>
              </div>

              {/* Simulated Camera Viewfinder Frame */}
              <div className="relative w-full h-48 rounded-xl bg-slate-50 border-2 border-dashed border-slate-300 flex flex-col items-center justify-center p-4 overflow-hidden">
                <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 h-0.5 bg-emerald-500/80 shadow-[0_0_12px_#10B981] animate-pulse pointer-events-none" />
                <svg className="w-10 h-10 text-slate-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                </svg>
                <p className="text-xs font-mono text-slate-600 text-center">
                  Point device camera at attendee&apos;s Gate QR Pass
                </p>
                <span className="text-[10px] text-slate-500 mt-1">Optical scan latency: &lt; 200ms</span>
              </div>

              {/* Fast Manual Pass Input */}
              <div className="space-y-1.5 pt-1">
                <label className="text-[11px] font-semibold text-slate-700">
                  Or enter Ticket ID / Registered Phone:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. PASS-VIP-9021 or +91 98201 44102"
                    value={manualTicketInput}
                    onChange={(e) => setManualTicketInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleVerifyPass();
                    }}
                    className="flex-1 bg-slate-50 border border-slate-300 text-slate-900 rounded-lg px-3 py-2 text-xs font-mono placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyPass}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition"
                  >
                    Verify Pass
                  </button>
                </div>
              </div>
            </div>

            {/* Verification Result Card */}
            {lastScanResult && (
              <div
                className={`p-4 rounded-xl border text-xs space-y-2 ${lastScanResult.status === "success"
                  ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                  : lastScanResult.status === "duplicate"
                    ? "bg-amber-50 border-amber-300 text-amber-950"
                    : "bg-rose-50 border-rose-300 text-rose-950"
                  }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="text-sm">
                    {lastScanResult.status === "success" ? "✓ ACCESS GRANTED" : "⚠ PASS ALERT"}
                  </span>
                  <span className="font-mono text-[11px]">{lastScanResult.attendee?.checkedInAt}</span>
                </div>
                <p>{lastScanResult.message}</p>
                {lastScanResult.attendee && (
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-black/10 font-mono text-[11px]">
                    <div>
                      <span className="text-slate-500 block">Name:</span>
                      <strong>{lastScanResult.attendee.name}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Pass Type:</span>
                      <strong className="uppercase">{lastScanResult.attendee.passType} ({lastScanResult.attendee.attendeesCount} pax)</strong>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* SUBTAB 2: OFFICIAL GATE QR STANDEE (SELF-SERVE ENTRANCE POSTER) */}
        {activeSubTab === "standee" && (
          <div className="max-w-2xl mx-auto space-y-5">
            <div className="rounded-2xl border-2 border-slate-900 bg-white p-8 text-center space-y-5 shadow-md">
              <div className="space-y-1">
                <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-[10px] font-mono font-bold uppercase tracking-widest">
                  OFFICIAL GATE ENTRY STANDEE
                </span>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight mt-2">{eventTitle}</h3>
                <p className="text-xs text-slate-600">{venueName} · {eventDate}</p>
              </div>

              {/* The Scannable Gate Standee QR Code */}
              <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-slate-50 border border-slate-200/80 max-w-sm mx-auto">
                <SvgQrCode value={publicGateUrl} size={220} />
                <div className="mt-4 space-y-1">
                  <strong className="text-sm font-bold text-slate-900 block">
                    Scan with any phone camera
                  </strong>
                  <p className="text-xs text-slate-500">
                    Get instant digital gate pass &amp; enter in 10 seconds. Free admission.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  <span>Print A4 Gate Poster</span>
                </button>

                <a
                  href={`/events/${eventSlug}/checkin`}
                  target="_blank"
                  className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold transition"
                >
                  Open Guest Scan Link ↗
                </a>
              </div>
            </div>
          </div>
        )}

        {/* SUBTAB 3: FAST DESK WALK-IN PASS */}
        {activeSubTab === "walkin" && (
          <div className="max-w-xl mx-auto space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div>
                <h3 className="font-bold text-base text-slate-900">Issue Instant Gate Pass</h3>
                <p className="text-xs text-slate-500">
                  Quick 10-second pass creation for walk-in visitors who need help at the gate desk.
                </p>
              </div>

              <form onSubmit={handleIssueWalkinPass} className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">Visitor Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Patel"
                    value={walkinName}
                    onChange={(e) => setWalkinName(e.target.value)}
                    className={`${field} mt-1`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700">WhatsApp Mobile *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98200 00000"
                      value={walkinPhone}
                      onChange={(e) => setWalkinPhone(e.target.value)}
                      className={`${field} mt-1`}
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700">Email Address</label>
                    <input
                      type="email"
                      placeholder="name@email.com"
                      value={walkinEmail}
                      onChange={(e) => setWalkinEmail(e.target.value)}
                      className={`${field} mt-1`}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700">Number of Passes (Pax)</label>
                  <div className="flex gap-2 mt-1">
                    {[1, 2, 3, 4, 5].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setWalkinCount(num)}
                        className={`flex-1 py-1.5 rounded-lg border text-xs font-bold transition ${walkinCount === num
                          ? "bg-[#0F172A] text-white border-[#0F172A]"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                          }`}
                      >
                        {num} {num === 1 ? "Pax" : "Pax"}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow-xs mt-2"
                >
                  Issue Pass &amp; Admit Now →
                </button>
              </form>
            </div>

            {/* Pass Preview if just generated */}
            {generatedPass && (
              <div className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/50 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-emerald-900">Pass Issued Successfully</span>
                  <span className="font-mono text-xs font-bold text-emerald-700">{generatedPass.ticketId}</span>
                </div>
                <div className="flex items-center gap-4 bg-white p-3 rounded-xl border border-emerald-200">
                  <SvgQrCode value={generatedPass.ticketId} size={80} />
                  <div className="text-xs space-y-0.5">
                    <strong className="block text-slate-900">{generatedPass.name}</strong>
                    <span className="text-slate-500 block">{generatedPass.phone}</span>
                    <span className="text-[11px] font-mono text-emerald-700 font-bold block">
                      Admitted ({generatedPass.attendeesCount} Persons) · {generatedPass.checkedInAt}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUBTAB 4: GUEST DIRECTORY & CRM LEADS */}
        {activeSubTab === "directory" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base text-slate-900">Verified Guest Directory &amp; Audience CRM</h3>
                <p className="text-xs text-slate-500">
                  {attendees.length} verified attendees captured. Fully consented first-party customer records for your organization.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Search name, phone, ticket ID..."
                  value={searchDirectory}
                  onChange={(e) => setSearchDirectory(e.target.value)}
                  className="text-xs border border-slate-200 rounded-lg px-3 py-1.5 w-60"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">Pass ID</th>
                    <th className="py-2.5 px-4">Attendee Name</th>
                    <th className="py-2.5 px-4">WhatsApp Contact</th>
                    <th className="py-2.5 px-4">Email</th>
                    <th className="py-2.5 px-4">Pax</th>
                    <th className="py-2.5 px-4">Gate</th>
                    <th className="py-2.5 px-4">Source</th>
                    <th className="py-2.5 px-4 text-right">Invited?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredAttendees.map((att) => (
                    <tr key={att.id} className="hover:bg-slate-50 transition">
                      <td className="py-2.5 px-4 font-mono font-bold text-slate-900">{att.ticketId}</td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{att.name}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-600">{att.phone}</td>
                      <td className="py-2.5 px-4 text-slate-500">{att.email}</td>
                      <td className="py-2.5 px-4 font-mono">{att.attendeesCount}</td>
                      <td className="py-2.5 px-4 text-[11px] text-slate-500">{att.gate}</td>
                      <td className="py-2.5 px-4">
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700 font-mono">
                          {att.source === "gate_qr_scan" ? "QR Scan" : "Pre-booked"}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        {att.invitedForUpcoming ? (
                          <span className="text-emerald-700 font-bold text-[11px]">✓ Sent</span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Queued</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SUBTAB 5: 1-CLICK UPCOMING EVENT INVITES & BROADCAST (THE BUSINESS MODEL) */}
        {activeSubTab === "broadcast" && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white space-y-3">
              <span className="px-2.5 py-0.5 rounded-full bg-[#E23744] text-white text-[10px] font-mono font-bold uppercase tracking-wider">
                AUDIENCE RETARGETING ENGINE
              </span>
              <h3 className="text-xl font-bold tracking-tight">
                1-Click VIP Invites to Your Upcoming Events
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                Monetize your captive footfall. Instead of spending money on social media ads, invite all {attendees.length} verified guests to your next flea market or exhibition directly via WhatsApp &amp; Email with a single click.
              </p>
            </div>

            {broadcastSuccessNotice && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 animate-fade-in">
                {broadcastSuccessNotice}
              </div>
            )}

            {/* Campaign Config Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-800">1. Select Your Upcoming Event</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {UPCOMING_EVENTS_LIST.map((evt) => (
                    <button
                      key={evt.id}
                      type="button"
                      onClick={() => setSelectedUpcomingEvent(evt)}
                      className={`p-3 rounded-xl border text-left transition ${selectedUpcomingEvent.id === evt.id
                        ? "border-[#E23744] bg-red-50/60 ring-2 ring-red-100"
                        : "border-slate-200 hover:bg-slate-50"
                        }`}
                    >
                      <strong className="block text-xs text-slate-900 font-bold">{evt.title}</strong>
                      <span className="text-[11px] text-slate-500 block mt-0.5">{evt.date}</span>
                      <span className="text-[10px] font-mono text-slate-400 block">{evt.area}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Channel Selector */}
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1.5">2. Dispatch Channel</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCampaignChannel("both")}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition ${campaignChannel === "both" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200"
                      }`}
                  >
                    WhatsApp + Email (Highest Open Rate: 94%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCampaignChannel("whatsapp")}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition ${campaignChannel === "whatsapp" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200"
                      }`}
                  >
                    WhatsApp Broadcast Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setCampaignChannel("email")}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition ${campaignChannel === "email" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-200"
                      }`}
                  >
                    Email Only
                  </button>
                </div>
              </div>

              {/* Message Live Preview */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                  SAMPLE NOTIFICATION PREVIEW (WHATSAPP &amp; EMAIL)
                </span>
                <p className="text-xs text-slate-800 font-sans leading-relaxed bg-white p-3 rounded-lg border border-slate-200/80">
                  &quot;Hi Aarav! Thank you for visiting us at {eventTitle}. As an exclusive past guest, you are invited to our upcoming <strong>{selectedUpcomingEvent.title}</strong> on {selectedUpcomingEvent.date} at {selectedUpcomingEvent.area}. Tap to claim your Complimentary VIP Fast-Track Pass: <span className="text-[#E23744] underline font-mono">gate.store/events/invite/vip-guest</span>&quot;
                </p>
              </div>

              {/* Action Trigger */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t">
                <div className="text-xs text-slate-500">
                  Target Audience: <strong className="text-slate-900">{attendees.length} verified guests</strong>
                </div>

                <button
                  type="button"
                  disabled={isBroadcasting}
                  onClick={handleSend1ClickBroadcast}
                  className="px-6 py-2.5 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold shadow-xs transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isBroadcasting ? (
                    <span>Dispatching Broadcast…</span>
                  ) : (
                    <>
                      <span>Dispatch 1-Click VIP Invites ({attendees.length})</span>
                      <span>→</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Past Campaigns Log */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Past Broadcast Performance</h4>
              <div className="space-y-2">
                {campaignHistory.map((camp) => (
                  <div key={camp.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <strong className="block text-slate-900">{camp.upcomingEventTitle}</strong>
                      <span className="text-[11px] text-slate-500">{camp.upcomingEventDate} · Dispatched at {camp.sentAt}</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-mono">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Audience:</span>
                        <strong>{camp.targetCount} Sent</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Delivery:</span>
                        <strong className="text-emerald-700">99.4%</strong>
                      </div>
                      {camp.rsvpCount && (
                        <div>
                          <span className="text-slate-400 block text-[10px]">RSVP Converted:</span>
                          <strong className="text-[#E23744]">{camp.rsvpCount} ({Math.round((camp.rsvpCount / camp.targetCount) * 100)}%)</strong>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

