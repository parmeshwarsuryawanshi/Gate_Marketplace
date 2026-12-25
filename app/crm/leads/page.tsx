"use client";

import React, { useState } from "react";
import { useMarket } from "@/components/market-provider";
import { postJson, refreshBoot } from "@/components/market-store";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";
import { btnPrimary, btnSecondary, field, Note } from "@/components/ui";
import { inr } from "@/lib/format";

const STAGES = [
  { id: "new", label: "New Leads", color: "bg-blue-50 text-blue-700 border-blue-200" },
  { id: "contacted", label: "Contacted", color: "bg-amber-50 text-amber-700 border-amber-200" },
  { id: "interested", label: "Interested", color: "bg-red-50 text-[#E23744] border-red-200" },
  { id: "negotiating", label: "Negotiating", color: "bg-rose-50 text-rose-700 border-rose-200" },
  { id: "converted", label: "Converted", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { id: "lost", label: "Lost", color: "bg-zinc-100 text-zinc-600 border-zinc-200" },
];

export default function CrmLeadsPage() {
  const { state, createLead, updateLeadStage } = useMarket();
  const [feedback, setFeedback] = useState<string | null>(null);

  // New / Edit Lead Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState("stall_visit");
  const stage = "new";
  const [estimatedValue, setEstimatedValue] = useState<number>(0);
  const [notes, setNotes] = useState("");

  const leads = state.leads ?? [];

  const totalValue = leads.reduce((acc, l) => acc + (l.estimatedValue ?? 0), 0);
  const convertedCount = leads.filter((l) => l.stage === "converted").length;

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setFeedback(null);
    const res = editingLeadId
      ? await postJson("/api/act", {
          type: "updateLeadStage",
          leadId: editingLeadId,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || "",
          estimatedValue: estimatedValue || 0,
          notes: notes.trim(),
        })
      : await createLead({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          source,
          stage,
          estimatedValue: estimatedValue || undefined,
          notes: notes.trim() || undefined,
        });
    if (editingLeadId && res.ok) await refreshBoot();
    setFeedback(res.message);
    if (res.ok) {
      setEditingLeadId(null);
      setName("");
      setPhone("");
      setEmail("");
      setNotes("");
      setEstimatedValue(0);
      setModalOpen(false);
    }
  };

  const handleStageChange = async (leadId: string, nextStage: string) => {
    const res = await updateLeadStage({ leadId, stage: nextStage });
    setFeedback(res.message);
  };

  return (
    <DashboardLayout
      title="Leads & Sales Pipeline"
      subtitle="Track customer enquiries from physical stalls, website forms, WhatsApp chats, and digital campaigns."
      actions={
        <button
          onClick={() => {
            setEditingLeadId(null);
            setName("");
            setPhone("");
            setEmail("");
            setNotes("");
            setEstimatedValue(0);
            setModalOpen(true);
          }}
          className={btnPrimary}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add New Lead
        </button>
      }
    >
      <div className="max-w-7xl mx-auto space-y-6">
        <Note>{feedback}</Note>

        {/* Pipeline Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Total Leads in Pipeline</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">{leads.length}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Pipeline Pipeline Value</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">{inr(totalValue)}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Converted Customers</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{convertedCount}</p>
          </div>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-4">
            <p className="text-xs font-medium text-zinc-500">Conversion Rate</p>
            <p className="text-2xl font-bold text-zinc-900 mt-1">
              {leads.length > 0 ? Math.round((convertedCount / leads.length) * 100) : 0}%
            </p>
          </div>
        </div>

        {/* Visual Pipeline Board (Kanban Columns) */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {STAGES.map((col) => {
            const columnLeads = leads.filter((l) => l.stage === col.id);
            return (
              <div key={col.id} className="flex flex-col rounded-2xl bg-zinc-100/70 p-3 min-h-[400px]">
                {/* Column Header */}
                <div className="flex items-center justify-between pb-3 border-b border-zinc-200/70 mb-3">
                  <span className="text-xs font-bold text-zinc-800">{col.label}</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white border border-zinc-200 text-zinc-600">
                    {columnLeads.length}
                  </span>
                </div>

                {/* Column Cards */}
                <div className="flex-1 space-y-3">
                  {columnLeads.length === 0 ? (
                    <div className="h-24 border border-dashed border-zinc-200 rounded-xl flex items-center justify-center text-[11px] text-zinc-400">
                      No leads
                    </div>
                  ) : (
                    columnLeads.map((lead) => (
                      <div
                        key={lead.id}
                        className="rounded-xl border border-zinc-200/80 bg-white p-3.5 shadow-2xs hover:border-[#E23744]/60 transition"
                      >
                        <div className="flex items-start justify-between gap-1">
                          <h4 className="font-bold text-xs text-zinc-900 leading-tight">{lead.name}</h4>
                          {lead.estimatedValue ? (
                            <span className="text-[11px] font-bold text-[#E23744] shrink-0">
                              {inr(lead.estimatedValue)}
                            </span>
                          ) : null}
                        </div>

                        <p className="text-[11px] text-zinc-500 mt-1 font-mono">{lead.phone}</p>
                        {lead.notes && (
                          <p className="text-[11px] text-zinc-600 mt-2 bg-zinc-50 p-2 rounded-lg line-clamp-2">
                            {lead.notes}
                          </p>
                        )}

                        <div className="mt-3 flex items-center justify-between pt-2 border-t border-zinc-100">
                          {/* Quick WhatsApp / Call */}
                          <div className="flex items-center gap-1.5">
                            <a
                              href={`https://wa.me/91${lead.phone.replace(/\D/g, "")}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              title="Message on WhatsApp"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                              </svg>
                            </a>
                            <a
                              href={`tel:${lead.phone}`}
                              className="p-1 rounded bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                              title="Call Phone"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                            </a>
                          </div>

                          {/* Quick Stage Dropdown */}
                          <select
                            value={lead.stage}
                            onChange={(e) => handleStageChange(lead.id, e.target.value)}
                            className="text-[10px] bg-zinc-50 border border-zinc-200 rounded px-1.5 py-0.5 font-medium text-zinc-700 outline-none"
                          >
                            {STAGES.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLeadId(lead.id);
                              setName(lead.name);
                              setPhone(lead.phone);
                              setEmail(lead.email || "");
                              setEstimatedValue(lead.estimatedValue || 0);
                              setNotes(lead.notes || "");
                              setModalOpen(true);
                            }}
                            title="Edit lead"
                            className="p-1 rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await postJson("/api/act", { type: "deleteLead", leadId: lead.id });
                              if (res.ok) await refreshBoot();
                              setFeedback(res.message);
                            }}
                            title="Delete lead"
                            className="p-1 rounded text-zinc-400 hover:bg-rose-50 hover:text-rose-600 transition"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Lead Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <h3 className="text-base font-bold text-zinc-900">
                {editingLeadId ? "Edit Lead Details" : "Add New Enquiry / Lead"}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-zinc-400 hover:text-zinc-700">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCreateLead} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Customer / Lead Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Priya Deshmukh"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={field}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={field}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Email (Optional)</label>
                  <input
                    type="email"
                    placeholder="priya@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={field}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Acquisition Source</label>
                  <select value={source} onChange={(e) => setSource(e.target.value)} className={field}>
                    <option value="stall_visit">Physical Stall Visit</option>
                    <option value="website_enquiry">Website Studio Form</option>
                    <option value="whatsapp">Direct WhatsApp</option>
                    <option value="social_campaign">Social Media Campaign</option>
                    <option value="marketplace">Gate Marketplace</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Estimated Value (₹)</label>
                  <input
                    type="number"
                    placeholder="1200"
                    value={estimatedValue || ""}
                    onChange={(e) => setEstimatedValue(Number(e.target.value))}
                    className={field}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Requirement Notes</label>
                <textarea
                  rows={3}
                  placeholder="Interested in bulk box sets for wedding return gifts..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={field}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
                <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>
                  Cancel
                </button>
                <button type="submit" className={btnPrimary}>
                  Save Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

