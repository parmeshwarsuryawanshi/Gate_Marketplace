"use client";

import type { MarketEvent } from "@/lib/types";
import React, { useState } from "react";
import { BriefcaseIcon, CheckCircleIcon, SparklesIcon } from "./icons";

export function SponsorInquiryModal({
  event,
  isOpen,
  onClose,
}: {
  event: MarketEvent;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [brandName, setBrandName] = useState("");
  const [tier, setTier] = useState("activation");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [budget, setBudget] = useState("50k_100k");
  const [objective, setObjective] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/event-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submitEventInquiry",
          slug: event.slug,
          kind: "sponsor",
          name: contactName.trim(),
          phone: contactPhone.trim(),
          email: contactEmail.trim() || undefined,
          title: brandName.trim(),
          category: `${tier} (${budget})`,
          notes: objective.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.message || "Could not submit inquiry.");
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit inquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Dialog */}
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl transition-all max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-zinc-900 to-zinc-950 text-white relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center transition cursor-pointer"
          >
            ✕
          </button>

          <div className="flex items-center gap-2 mb-1.5">
            <span className="p-1.5 bg-amber-500/20 text-amber-400 rounded-lg">
              <SparklesIcon className="w-5 h-5 text-amber-400" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Corporate &amp; Brand Partnership
            </span>
          </div>

          <h3 className="text-2xl font-black text-white">
            Partner with {event.title}
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            Reach {event.footfall} high-intent Pune shoppers and families on {event.date}.
          </p>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto p-6">
          {submitted ? (
            <div className="text-center py-8 space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircleIcon className="w-8 h-8" />
              </div>
              <h4 className="text-xl font-bold text-zinc-900">Partnership Inquiry Sent!</h4>
              <p className="text-xs text-zinc-600 max-w-sm mx-auto">
                Thank you, {contactName}. The sponsorship desk will send the official pitch deck, floor layout options, and rate card to {contactEmail} and call you on {contactPhone}.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-4 px-5 py-2.5 bg-[#E23744] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-zinc-800 mb-1">Company / Brand Name *</label>
                  <input
                    required
                    type="text"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="e.g. Tata Motors, Red Bull, Cult.fit"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-800 mb-1">Partnership Package *</label>
                  <select
                    value={tier}
                    onChange={(e) => setTier(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#E23744] bg-white"
                  >
                    <option value="activation">10×10 ft Brand Activation Canopy &amp; Sampling</option>
                    <option value="title">Title Sponsor ("Brand Presents")</option>
                    <option value="powered">Powered By Co-Sponsor</option>
                    <option value="banners">Walkway Perimeter Banners &amp; Standees</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-zinc-800 mb-1">Contact Person *</label>
                  <input
                    required
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Riya Kapoor"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-800 mb-1">Work Email *</label>
                  <input
                    required
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="riya@brand.com"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-800 mb-1">Phone Number *</label>
                  <input
                    required
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-zinc-800 mb-1">Estimated Budget</label>
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#E23744] bg-white"
                >
                  <option value="25k_50k">₹25,000 – ₹50,000 (Sampling Stalls &amp; Banners)</option>
                  <option value="50k_100k">₹50,000 – ₹1,00,000 (10×10 ft Activation Zone)</option>
                  <option value="100k_plus">₹1,00,000+ (Title / Powered-by Partnership)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-zinc-800 mb-1">
                  Campaign Goals &amp; Special Requests
                </label>
                <textarea
                  rows={2}
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="e.g. Sampling cold brew coffees, collecting 500+ test drive leads, app downloads..."
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#E23744]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-zinc-600 hover:bg-zinc-100 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-zinc-900 hover:bg-black text-white font-bold rounded-xl shadow-xs transition"
                >
                  Send Inquiry
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
