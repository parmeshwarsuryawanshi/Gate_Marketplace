"use client";

import React, { useState } from "react";
import type {
  EventPlan,
  VendorContact,
  StaffMemberPlan,
  GuestContact,
  SponsorPlan,
  RiskItem,
  ScheduleSlot,
  TaskItem,
} from "@/lib/event-planner/types";
import { SuiteIcon } from "./suite-icons";

interface TeamOperationsViewProps {
  plan: EventPlan;
  vendors: VendorContact[];
  staff: StaffMemberPlan[];
  guests: GuestContact[];
  sponsors: SponsorPlan[];
  risks: RiskItem[];
  tasks?: TaskItem[];
  schedule: ScheduleSlot[];
  onAddVendor: (vendor: Omit<VendorContact, "id" | "planId" | "createdAt" | "updatedAt">) => Promise<void>;
  onUpdateVendor: (vendor: VendorContact) => Promise<void>;
  onDeleteVendor: (vendorId: string) => Promise<void>;
  onAddStaff: (member: Omit<StaffMemberPlan, "id" | "planId" | "createdAt" | "updatedAt">) => Promise<void>;
  onDeleteStaff: (staffId: string) => Promise<void>;
  onAddGuest: (guest: Omit<GuestContact, "id" | "planId" | "createdAt" | "updatedAt">) => Promise<void>;
  onBulkAddGuests: (names: string[], group?: string) => Promise<void>;
  onUpdateGuest: (guest: GuestContact) => Promise<void>;
  onDeleteGuest: (guestId: string) => Promise<void>;
  onAddSponsor: (sponsor: Omit<SponsorPlan, "id" | "planId" | "createdAt" | "updatedAt">) => Promise<void>;
  onUpdateSponsor: (sponsor: SponsorPlan) => Promise<void>;
  onDeleteSponsor: (sponsorId: string) => Promise<void>;
  onAddRisk: (risk: Omit<RiskItem, "id" | "planId" | "createdAt" | "updatedAt">) => Promise<void>;
  onUpdateRisk: (risk: RiskItem) => Promise<void>;
  onDeleteRisk: (riskId: string) => Promise<void>;
  onAddTask?: (task: { text: string; dueDate: string }) => Promise<void>;
  onToggleTask?: (taskId: string) => Promise<void>;
  onDeleteTask?: (taskId: string) => Promise<void>;
  onAddScheduleSlot: (slot: Omit<ScheduleSlot, "id" | "planId" | "createdAt" | "updatedAt">) => Promise<void>;
  onDeleteScheduleSlot: (slotId: string) => Promise<void>;
}

export function TeamOperationsView({
  plan,
  vendors,
  staff,
  guests,
  sponsors,
  risks,
  tasks = [],
  schedule,
  onAddVendor,
  onUpdateVendor,
  onDeleteVendor,
  onAddStaff,
  onDeleteStaff,
  onAddGuest,
  onBulkAddGuests,
  onUpdateGuest,
  onDeleteGuest,
  onAddSponsor,
  onUpdateSponsor,
  onDeleteSponsor,
  onAddRisk,
  onUpdateRisk,
  onDeleteRisk,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddScheduleSlot,
  onDeleteScheduleSlot,
}: TeamOperationsViewProps) {
  const [activeTab, setActiveTab] = useState<"safety" | "tasks" | "vendors" | "staff" | "guests" | "sponsors" | "schedule">("safety");

  // Task Form State
  const [taskText, setTaskText] = useState("");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [showAddTask, setShowAddTask] = useState(false);

  // Vendor Form
  const [vName, setVName] = useState("");
  const [vService, setVService] = useState("");
  const [vPhone, setVPhone] = useState("");
  const [vCostRupees, setVCostRupees] = useState("");
  const [vStatus, setVStatus] = useState<"Pending" | "Confirmed" | "Paid">("Pending");
  const [showAddVendor, setShowAddVendor] = useState(false);

  // Staff Form
  const [sName, setSName] = useState("");
  const [sRole, setSRole] = useState("");
  const [sPhone, setSPhone] = useState("");
  const [sShift, setSShift] = useState("All Day (9am - 10pm)");
  const [showAddStaff, setShowAddStaff] = useState(false);

  // Guest Bulk Paste
  const [bulkGuestText, setBulkGuestText] = useState("");
  const [bulkGroup, setBulkGroup] = useState<"General" | "VIP" | "Family" | "Staff" | "Press">("VIP");
  const [showBulkGuests, setShowBulkGuests] = useState(false);

  // Single Guest Form
  const [gName, setGName] = useState("");
  const [gPhone, setGPhone] = useState("");
  const [gGroup, setGGroup] = useState<"General" | "VIP" | "Family" | "Staff" | "Press">("General");
  const [gPeople, setGPeople] = useState("1");
  const [showAddGuest, setShowAddGuest] = useState(false);

  // Sponsor Form
  const [spName, setSpName] = useState("");
  const [spPackage, setSpPackage] = useState<"Title" | "Gold" | "Silver" | "Associate">("Gold");
  const [spPromisedRupees, setSpPromisedRupees] = useState("");
  const [spReceivedRupees, setSpReceivedRupees] = useState("");
  const [spDeliverables, setSpDeliverables] = useState("");
  const [showAddSponsor, setShowAddSponsor] = useState(false);

  // Risk Form
  const [riskText, setRiskText] = useState("");
  const [riskOwner, setRiskOwner] = useState("");
  const [showAddRisk, setShowAddRisk] = useState(false);

  // Schedule Slot Form
  const [scDay, setScDay] = useState("Day 1");
  const [scTime, setScTime] = useState("10:00 AM");
  const [scZone, setScZone] = useState("Main Stage");
  const [scActivity, setScActivity] = useState("");
  const [showAddSchedule, setShowAddSchedule] = useState(false);

  const formatRupees = (paise: number) => {
    return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
  };

  // Submit Bulk Guests
  const handleBulkGuestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const names = bulkGuestText
      .split(/[\n,]+/)
      .map((n) => n.trim())
      .filter((n) => n.length > 0);
    if (names.length === 0) return;
    await onBulkAddGuests(names, bulkGroup);
    setBulkGuestText("");
    setShowBulkGuests(false);
  };

  // Submit Single Guest
  const handleSingleGuestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gName.trim()) return;
    await onAddGuest({
      name: gName.trim(),
      phone: gPhone.trim(),
      group: gGroup,
      people: parseInt(gPeople, 10) || 1,
      status: "Invited",
    });
    setGName("");
    setGPhone("");
    setGPeople("1");
    setShowAddGuest(false);
  };

  // Total guest headcount
  const guestStats = React.useMemo(() => {
    let totalInvited = 0;
    let totalConfirmed = 0;
    let totalAttended = 0;
    for (const g of guests) {
      totalInvited += g.people;
      if (g.status === "Confirmed") totalConfirmed += g.people;
      if (g.status === "Attended") totalAttended += g.people;
    }
    return { totalInvited, totalConfirmed, totalAttended };
  }, [guests]);

  return (
    <div className="space-y-6">
      {/* Navigation Pill Tabs */}
      <div className="flex border-b border-slate-200 gap-4 text-sm font-semibold overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveTab("safety")}
          className={`pb-3 transition flex items-center gap-2 border-b-2 shrink-0 ${
            activeTab === "safety" ? "border-[#E23744] text-[#E23744]" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <SuiteIcon name="team" className="w-4 h-4" />
            <span>Safety Checklist &amp; Risks</span>
          </span>
          <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">{risks.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("tasks")}
          className={`pb-3 transition flex items-center gap-2 border-b-2 shrink-0 ${
            activeTab === "tasks" ? "border-[#E23744] text-[#E23744]" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <SuiteIcon name="clipboard" className="w-4 h-4" />
            <span>Tasks &amp; Milestones</span>
          </span>
          <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">{tasks.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("vendors")}
          className={`pb-3 transition flex items-center gap-2 border-b-2 shrink-0 ${
            activeTab === "vendors" ? "border-[#E23744] text-[#E23744]" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <SuiteIcon name="bookings" className="w-4 h-4" />
            <span>External Vendors</span>
          </span>
          <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">{vendors.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("staff")}
          className={`pb-3 transition flex items-center gap-2 border-b-2 shrink-0 ${
            activeTab === "staff" ? "border-[#E23744] text-[#E23744]" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <SuiteIcon name="users" className="w-4 h-4" />
            <span>Event Crew &amp; Staff</span>
          </span>
          <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">{staff.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("guests")}
          className={`pb-3 transition flex items-center gap-2 border-b-2 shrink-0 ${
            activeTab === "guests" ? "border-[#E23744] text-[#E23744]" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <SuiteIcon name="sparkles" className="w-4 h-4" />
            <span>VIP &amp; Guest List</span>
          </span>
          <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">{guests.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("sponsors")}
          className={`pb-3 transition flex items-center gap-2 border-b-2 shrink-0 ${
            activeTab === "sponsors" ? "border-[#E23744] text-[#E23744]" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <SuiteIcon name="building" className="w-4 h-4" />
            <span>Sponsors &amp; Brands</span>
          </span>
          <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">{sponsors.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("schedule")}
          className={`pb-3 transition flex items-center gap-2 border-b-2 shrink-0 ${
            activeTab === "schedule" ? "border-[#E23744] text-[#E23744]" : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <SuiteIcon name="clock" className="w-4 h-4" />
            <span>Schedule Run-Sheet</span>
          </span>
          <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">{schedule.length}</span>
        </button>
      </div>

      {/* TAB 1: SAFETY CHECKLIST & RISKS */}
      {activeTab === "safety" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Standard 10-Point Event Safety &amp; Compliance Protocol</h3>
                <p className="text-xs text-slate-500">Statutory fire, medical, crowd and electrical requirements</p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 bg-[#FFF0F1] text-[#C81E2B] rounded-lg">
                Mandatory Audit
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {risks.slice(0, 10).map((item) => (
                <div
                  key={item.id}
                  onClick={() =>
                    onUpdateRisk({
                      ...item,
                      status: item.status === "Done" ? "Open" : "Done",
                    })
                  }
                  className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition select-none ${
                    item.status === "Done"
                      ? "bg-emerald-50/60 border-emerald-200"
                      : "bg-slate-50/60 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={item.status === "Done"}
                    onChange={() => {}}
                    className="mt-0.5 rounded text-[#E23744] focus:ring-[#E23744]/30 pointer-events-none"
                  />
                  <div className="flex-1">
                    <p className={`text-xs font-semibold ${item.status === "Done" ? "line-through text-emerald-800" : "text-slate-800"}`}>
                      {item.text}
                    </p>
                    <div className="flex justify-between items-center mt-1 text-[10px]">
                      <span className="text-slate-400">Assigned: {item.owner || "Floor Team"}</span>
                      <span
                        className={`font-bold uppercase tracking-wider ${
                          item.status === "Done" ? "text-emerald-700" : "text-amber-600"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-slate-900 text-sm">Operational Risks &amp; Mitigation Register ({risks.length})</h4>
              <button
                type="button"
                onClick={() => setShowAddRisk(true)}
                className="px-3.5 py-1.5 bg-[#E23744] text-white rounded-lg text-xs font-semibold hover:bg-[#CB202D] transition"
              >
                + Add Risk Item
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5">Risk Description</th>
                    <th className="px-4 py-2.5">Owner / Department</th>
                    <th className="px-4 py-2.5 text-center">Status</th>
                    <th className="px-4 py-2.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {risks.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-2.5 font-medium text-slate-900">{r.text}</td>
                      <td className="px-4 py-2.5 text-slate-600">{r.owner || "Unassigned"}</td>
                      <td className="px-4 py-2.5 text-center">
                        <select
                          value={r.status}
                          onChange={(e) => onUpdateRisk({ ...r, status: e.target.value as any })}
                          className="px-2 py-0.5 rounded text-[11px] font-semibold border border-slate-200 bg-white"
                        >
                          <option value="Open">Open</option>
                          <option value="In progress">In Progress</option>
                          <option value="Done">Done</option>
                        </select>
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => onDeleteRisk(r.id)}
                          className="text-slate-400 hover:text-red-600 font-bold"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: TASKS & MILESTONES */}
      {activeTab === "tasks" && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Execution Checklist &amp; Deadlines ({tasks.length})</h3>
                <p className="text-xs text-slate-500">Track key milestones, permits, and deadlines leading up to event day</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddTask(true)}
                className="px-4 py-2 bg-[#E23744] text-white rounded-lg text-xs font-semibold hover:bg-[#CB202D] transition"
              >
                + Add Task
              </button>
            </div>

            {/* Task Progress Summary */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex justify-between text-xs text-slate-700 mb-1">
                <span>Progress: {tasks.filter((t) => t.done).length} of {tasks.length} Completed</span>
                <span className="font-bold">
                  {tasks.length > 0 ? Math.round((tasks.filter((t) => t.done).length / tasks.length) * 100) : 0}%
                </span>
              </div>
              <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all"
                  style={{
                    width: `${tasks.length > 0 ? Math.round((tasks.filter((t) => t.done).length / tasks.length) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>

            {/* Task Item List */}
            <div className="space-y-2">
              {tasks.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-6">
                  No tasks added yet. Click "+ Add Task" to set deadlines and responsibilities.
                </p>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition ${
                      task.done ? "bg-emerald-50/40 border-emerald-200 text-slate-500" : "bg-white border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={task.done}
                        onChange={() => onToggleTask && onToggleTask(task.id)}
                        className="w-4 h-4 rounded text-[#E23744] focus:ring-[#E23744]/30 cursor-pointer"
                      />
                      <span className={`text-xs font-semibold ${task.done ? "line-through text-slate-400" : "text-slate-900"}`}>
                        {task.text}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      {task.dueDate && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          Due: {task.dueDate}
                        </span>
                      )}
                      {onDeleteTask && (
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          className="text-slate-400 hover:text-red-600 font-bold p-1"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: VENDORS */}
      {activeTab === "vendors" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Third-Party Contractors &amp; Vendors ({vendors.length})</h3>
              <p className="text-xs text-slate-500">Audio visual, catering, security, decor and stage builders</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddVendor(true)}
              className="px-4 py-2 bg-[#E23744] text-white rounded-lg text-xs font-semibold hover:bg-[#CB202D] transition"
            >
              + Add Vendor
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Vendor / Company</th>
                  <th className="px-4 py-3">Service Scope</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3 text-right">Agreed Cost</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {vendors.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No vendors listed yet. Click "+ Add Vendor" to add catering, sound or tent vendors.
                    </td>
                  </tr>
                ) : (
                  vendors.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 font-semibold text-slate-900">{v.name}</td>
                      <td className="px-4 py-3 text-slate-600">{v.service}</td>
                      <td className="px-4 py-3 font-mono text-slate-500">{v.phone}</td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">{formatRupees(v.cost)}</td>
                      <td className="px-4 py-3 text-center">
                        <select
                          value={v.status}
                          onChange={(e) => onUpdateVendor({ ...v, status: e.target.value as any })}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                            v.status === "Paid"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : v.status === "Confirmed"
                              ? "bg-[#FFF0F1] text-[#C81E2B] border-[#E23744]/25"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          }`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Paid">Paid</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => onDeleteVendor(v.id)}
                          className="text-slate-400 hover:text-red-600 font-bold"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: STAFF & CREW */}
      {activeTab === "staff" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Floor Crew, Marshals &amp; Staff ({staff.length})</h3>
              <p className="text-xs text-slate-500">Security guards, badge scanners, ushering and floor managers</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddStaff(true)}
              className="px-4 py-2 bg-[#E23744] text-white rounded-lg text-xs font-semibold hover:bg-[#CB202D] transition"
            >
              + Add Crew Member
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {staff.map((m) => (
              <div key={m.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex justify-between items-start">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{m.name}</h4>
                  <p className="text-xs font-semibold text-[#E23744] mt-0.5">{m.role}</p>
                  <p className="text-xs font-mono text-slate-500 mt-1">{m.phone}</p>
                  <span className="inline-block mt-2 text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-medium">
                    Shift: {m.shift}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteStaff(m.id)}
                  className="text-slate-400 hover:text-red-600 font-bold"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: GUEST LIST & BULK PASTE */}
      {activeTab === "guests" && (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <p className="text-xs font-semibold text-slate-500 uppercase">Total Invited Pax</p>
              <p className="text-2xl font-black text-slate-900 mt-1">{guestStats.totalInvited}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <p className="text-xs font-semibold text-slate-500 uppercase">Confirmed RSVPs</p>
              <p className="text-2xl font-black text-emerald-600 mt-1">{guestStats.totalConfirmed}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <p className="text-xs font-semibold text-slate-500 uppercase">Attended On-Site</p>
              <p className="text-2xl font-black text-[#E23744] mt-1">{guestStats.totalAttended}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">VIP &amp; Delegate Guest Registry ({guests.length})</h3>
                <p className="text-xs text-slate-500">Track invitations, +1s, table seating and attendance</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowBulkGuests(true)}
                  className="px-3.5 py-1.5 bg-slate-100 text-slate-800 rounded-lg text-xs font-semibold hover:bg-slate-200 transition inline-flex items-center gap-1.5"
                >
                  <SuiteIcon name="clipboard" className="w-3.5 h-3.5" />
                  <span>Bulk Paste Names</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddGuest(true)}
                  className="px-3.5 py-1.5 bg-[#E23744] text-white rounded-lg text-xs font-semibold hover:bg-[#CB202D] transition"
                >
                  + Add Guest
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Guest Name</th>
                    <th className="px-4 py-3">Group</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3 text-center">Pax (+1)</th>
                    <th className="px-4 py-3 text-center">RSVP Status</th>
                    <th className="px-4 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {guests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        No guests added yet. Use "Bulk Paste Names" to quickly import an Excel or WhatsApp list.
                      </td>
                    </tr>
                  ) : (
                    guests.map((g) => (
                      <tr key={g.id} className="hover:bg-slate-50 transition">
                        <td className="px-4 py-3 font-semibold text-slate-900">{g.name}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#FFF0F1] text-[#C81E2B]">
                            {g.group}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-500">{g.phone || "-"}</td>
                        <td className="px-4 py-3 text-center font-bold">{g.people}</td>
                        <td className="px-4 py-3 text-center">
                          <select
                            value={g.status}
                            onChange={(e) => onUpdateGuest({ ...g, status: e.target.value as any })}
                            className="px-2 py-0.5 rounded text-[11px] font-bold border border-slate-200"
                          >
                            <option value="Invited">Invited</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Attended">Attended</option>
                            <option value="Declined">Declined</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => onDeleteGuest(g.id)}
                            className="text-slate-400 hover:text-red-600 font-bold"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SPONSORS */}
      {activeTab === "sponsors" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Corporate Sponsors &amp; Brand Partners ({sponsors.length})</h3>
              <p className="text-xs text-slate-500">Track sponsorship commitments, receipts and booth deliverables</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddSponsor(true)}
              className="px-4 py-2 bg-[#E23744] text-white rounded-lg text-xs font-semibold hover:bg-[#CB202D] transition"
            >
              + Add Sponsor
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Brand / Company</th>
                  <th className="px-4 py-3">Tier Package</th>
                  <th className="px-4 py-3 text-right">Promised</th>
                  <th className="px-4 py-3 text-right">Received</th>
                  <th className="px-4 py-3 text-right">Due Balance</th>
                  <th className="px-4 py-3">Key Deliverables</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {sponsors.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      No sponsors onboarded yet.
                    </td>
                  </tr>
                ) : (
                  sponsors.map((sp) => {
                    const duePaise = Math.max(0, sp.promised - sp.received);
                    return (
                      <tr key={sp.id} className="hover:bg-slate-50 transition">
                        <td className="px-4 py-3 font-semibold text-slate-900">{sp.name}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-800">
                            {sp.package}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-slate-900">{formatRupees(sp.promised)}</td>
                        <td className="px-4 py-3 text-right font-medium text-emerald-600">{formatRupees(sp.received)}</td>
                        <td className="px-4 py-3 text-right font-semibold">
                          <span className={duePaise > 0 ? "text-amber-600" : "text-slate-400"}>
                            {formatRupees(duePaise)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 max-w-xs truncate">{sp.deliverables}</td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => onDeleteSponsor(sp.id)}
                            className="text-slate-400 hover:text-red-600 font-bold"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: SCHEDULE RUN-SHEET */}
      {activeTab === "schedule" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Stage Timeline &amp; Event Run-Sheet ({schedule.length})</h3>
              <p className="text-xs text-slate-500">Auto-sorted chronology by day, time and stage zone</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddSchedule(true)}
              className="px-4 py-2 bg-[#E23744] text-white rounded-lg text-xs font-semibold hover:bg-[#CB202D] transition"
            >
              + Add Schedule Activity
            </button>
          </div>

          <div className="space-y-3">
            {schedule.length === 0 ? (
              <p className="text-center text-xs text-slate-400 py-8">No schedule items listed yet.</p>
            ) : (
              schedule.map((slot) => (
                <div
                  key={slot.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="text-center shrink-0 w-24">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#C81E2B] bg-[#FFF0F1] px-2 py-0.5 rounded">
                        {slot.day}
                      </span>
                      <p className="font-mono font-bold text-slate-900 text-xs mt-1">{slot.time}</p>
                    </div>

                    <div>
                      <span className="text-xs font-semibold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200 inline-flex items-center gap-1">
                        <SuiteIcon name="pin" className="w-3 h-3 text-[#E23744]" />
                        <span>{slot.zone}</span>
                      </span>
                      <p className="text-sm font-semibold text-slate-900 mt-1">{slot.activity}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteScheduleSlot(slot.id)}
                    className="text-slate-400 hover:text-red-600 font-bold"
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Add Vendor Modal */}
      {showAddVendor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Add Contractor / Vendor</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const cost = Math.round(parseFloat(vCostRupees || "0") * 100);
                await onAddVendor({
                  name: vName.trim(),
                  service: vService.trim(),
                  phone: vPhone.trim(),
                  cost: isNaN(cost) ? 0 : cost,
                  status: vStatus,
                });
                setVName("");
                setVService("");
                setVPhone("");
                setVCostRupees("");
                setShowAddVendor(false);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Company / Vendor Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pune Sound & Light Works"
                  value={vName}
                  onChange={(e) => setVName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Service</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Stage Truss, Audio Rig, Line Arrays"
                  value={vService}
                  onChange={(e) => setVService(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase mb-1">Phone</label>
                  <input
                    type="tel"
                    placeholder="+91 98765 00000"
                    value={vPhone}
                    onChange={(e) => setVPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 uppercase mb-1">Total Agreed Cost (₹)</label>
                  <input
                    type="number"
                    placeholder="45000"
                    value={vCostRupees}
                    onChange={(e) => setVCostRupees(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddVendor(false)} className="px-4 py-2 text-slate-600">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-[#E23744] text-white font-semibold rounded-lg">Save Vendor</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {showAddStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Add Crew Member</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onAddStaff({
                  name: sName.trim(),
                  role: sRole.trim(),
                  phone: sPhone.trim(),
                  shift: sShift.trim(),
                });
                setSName("");
                setSRole("");
                setSPhone("");
                setShowAddStaff(false);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Staff Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Amit Patil"
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Role</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Gate 1 Access Scanner / Floor Captain"
                  value={sRole}
                  onChange={(e) => setSRole(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase mb-1">Phone</label>
                  <input
                    type="tel"
                    placeholder="+91 99887 66554"
                    value={sPhone}
                    onChange={(e) => setSPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 uppercase mb-1">Shift</label>
                  <input
                    type="text"
                    value={sShift}
                    onChange={(e) => setSShift(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddStaff(false)} className="px-4 py-2 text-slate-600">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-[#E23744] text-white font-semibold rounded-lg">Save Staff</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Guest Modal */}
      {showBulkGuests && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Bulk Paste Guest List</h3>
            <p className="text-xs text-slate-500">
              Paste names separated by line breaks or commas. Each line will create an invited guest entry.
            </p>
            <form onSubmit={handleBulkGuestSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Assign Group</label>
                <select
                  value={bulkGroup}
                  onChange={(e) => setBulkGroup(e.target.value as any)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                >
                  <option value="VIP">VIP</option>
                  <option value="General">General</option>
                  <option value="Family">Family</option>
                  <option value="Staff">Staff</option>
                  <option value="Press">Press / Media</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Names</label>
                <textarea
                  rows={8}
                  required
                  placeholder={"Dr. S. K. Joshi\nMrs. Anjali Deshmukh\nRajiv Mehra\nVikramaditya Rao"}
                  value={bulkGuestText}
                  onChange={(e) => setBulkGuestText(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowBulkGuests(false)} className="px-4 py-2 text-slate-600">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-[#E23744] text-white font-semibold rounded-lg">Import Guests</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Single Guest Modal */}
      {showAddGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Add Single Guest</h3>
            <form onSubmit={handleSingleGuestSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Guest Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Meenakshi Sundaram"
                  value={gName}
                  onChange={(e) => setGName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase mb-1">Group</label>
                  <select
                    value={gGroup}
                    onChange={(e) => setGGroup(e.target.value as any)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  >
                    <option value="General">General</option>
                    <option value="VIP">VIP</option>
                    <option value="Family">Family</option>
                    <option value="Press">Press</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 uppercase mb-1">Pax Count (People)</label>
                  <input
                    type="number"
                    min="1"
                    value={gPeople}
                    onChange={(e) => setGPeople(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Phone</label>
                <input
                  type="tel"
                  placeholder="+91 98220 11223"
                  value={gPhone}
                  onChange={(e) => setGPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddGuest(false)} className="px-4 py-2 text-slate-600">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-[#E23744] text-white font-semibold rounded-lg">Save Guest</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Sponsor Modal */}
      {showAddSponsor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Add Sponsor &amp; Partner</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const prom = Math.round(parseFloat(spPromisedRupees || "0") * 100);
                const rec = Math.round(parseFloat(spReceivedRupees || "0") * 100);
                await onAddSponsor({
                  name: spName.trim(),
                  package: spPackage,
                  promised: isNaN(prom) ? 0 : prom,
                  received: isNaN(rec) ? 0 : rec,
                  deliverables: spDeliverables.trim(),
                });
                setSpName("");
                setSpPromisedRupees("");
                setSpReceivedRupees("");
                setSpDeliverables("");
                setShowAddSponsor(false);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Sponsor Brand Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. HDFC Bank"
                  value={spName}
                  onChange={(e) => setSpName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Sponsorship Tier</label>
                <select
                  value={spPackage}
                  onChange={(e) => setSpPackage(e.target.value as any)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                >
                  <option value="Title">Title Sponsor</option>
                  <option value="Gold">Gold Partner</option>
                  <option value="Silver">Silver Partner</option>
                  <option value="Associate">Associate Sponsor</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase mb-1">Promised (₹)</label>
                  <input
                    type="number"
                    required
                    placeholder="200000"
                    value={spPromisedRupees}
                    onChange={(e) => setSpPromisedRupees(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 uppercase mb-1">Received (₹)</label>
                  <input
                    type="number"
                    placeholder="100000"
                    value={spReceivedRupees}
                    onChange={(e) => setSpReceivedRupees(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Deliverables</label>
                <input
                  type="text"
                  placeholder="Main stage backdrop logo, 20x20 stall, 10 VIP passes"
                  value={spDeliverables}
                  onChange={(e) => setSpDeliverables(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddSponsor(false)} className="px-4 py-2 text-slate-600">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-[#E23744] text-white font-semibold rounded-lg">Save Sponsor</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Risk Modal */}
      {showAddRisk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Add Operational Risk</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onAddRisk({
                  text: riskText.trim(),
                  owner: riskOwner.trim(),
                  status: "Open",
                });
                setRiskText("");
                setRiskOwner("");
                setShowAddRisk(false);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Risk Description</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rain contingency tarpaulin covers for stage"
                  value={riskText}
                  onChange={(e) => setRiskText(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Owner / Department</label>
                <input
                  type="text"
                  placeholder="e.g. Stage Logistics Crew"
                  value={riskOwner}
                  onChange={(e) => setRiskOwner(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddRisk(false)} className="px-4 py-2 text-slate-600">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-[#E23744] text-white font-semibold rounded-lg">Add Risk</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Schedule Modal */}
      {showAddSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Add Timeline Activity</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await onAddScheduleSlot({
                  day: scDay.trim(),
                  time: scTime.trim(),
                  zone: scZone.trim(),
                  activity: scActivity.trim(),
                });
                setScActivity("");
                setShowAddSchedule(false);
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase mb-1">Day</label>
                  <input
                    type="text"
                    required
                    value={scDay}
                    onChange={(e) => setScDay(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 uppercase mb-1">Time</label>
                  <input
                    type="text"
                    required
                    value={scTime}
                    onChange={(e) => setScTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Zone / Stage</label>
                <input
                  type="text"
                  required
                  value={scZone}
                  onChange={(e) => setScZone(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Activity / Performance</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Keynote speech by Chief Guest"
                  value={scActivity}
                  onChange={(e) => setScActivity(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddSchedule(false)} className="px-4 py-2 text-slate-600">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-[#E23744] text-white font-semibold rounded-lg">Save Slot</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      {showAddTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Add Planning Task</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!taskText.trim()) return;
                if (onAddTask) {
                  await onAddTask({
                    text: taskText.trim(),
                    dueDate: taskDueDate || new Date().toISOString().split("T")[0],
                  });
                }
                setTaskText("");
                setTaskDueDate("");
                setShowAddTask(false);
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Task Description</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Finalize fire department NOC clearance"
                  value={taskText}
                  onChange={(e) => setTaskText(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 uppercase mb-1">Target Completion Date</label>
                <input
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddTask(false)} className="px-4 py-2 text-slate-600">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-[#E23744] text-white font-semibold rounded-lg">Add Task</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
