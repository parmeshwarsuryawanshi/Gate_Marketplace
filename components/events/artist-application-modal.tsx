"use client";

import type { MarketEvent } from "@/lib/types";
import React, { useState } from "react";
import { CheckCircleIcon, MicrophoneIcon, MusicNoteIcon } from "./icons";

export function ArtistApplicationModal({
  event,
  isOpen,
  onClose,
}: {
  event: MarketEvent;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [actName, setActName] = useState("");
  const [actType, setActType] = useState("acoustic");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [demoLink, setDemoLink] = useState("");
  const [equipment, setEquipment] = useState("");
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
          kind: "artist",
          name: contactName.trim(),
          phone: contactPhone.trim(),
          title: actName.trim(),
          category: actType,
          notes: `Demo: ${demoLink.trim() || "N/A"} | Tech: ${equipment.trim() || "N/A"}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.message || "Could not submit application.");
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit application.");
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
        <div className="p-6 bg-gradient-to-r from-purple-900 to-indigo-950 text-white relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center transition cursor-pointer"
          >
            ✕
          </button>

          <div className="flex items-center gap-2 mb-1.5">
            <span className="p-1.5 bg-white/15 rounded-lg">
              <MicrophoneIcon className="w-5 h-5 text-amber-300" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-purple-200">
              Stage &amp; Entertainment
            </span>
          </div>

          <h3 className="text-2xl font-black text-white">
            Apply to Perform at {event.title}
          </h3>
          <p className="text-xs text-purple-200 mt-1">
            Perform in front of {event.footfall} on {event.date} at {event.venue.name}.
          </p>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto p-6">
          {submitted ? (
            <div className="text-center py-8 space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircleIcon className="w-8 h-8" />
              </div>
              <h4 className="text-xl font-bold text-zinc-900">Application Submitted!</h4>
              <p className="text-xs text-zinc-600 max-w-sm mx-auto">
                The event host ({event.host.name}) has received your artist profile. They will reach out to you on WhatsApp at {contactPhone} within 48 hours.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-4 px-5 py-2.5 bg-[#E23744] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
              >
                Close Window
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-zinc-800 mb-1">
                  Artist / Band / Act Name *
                </label>
                <input
                  required
                  type="text"
                  value={actName}
                  onChange={(e) => setActName(e.target.value)}
                  placeholder="e.g. Pune Acoustic Collective, DJ Rohan"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-zinc-800 mb-1">Act Category *</label>
                  <select
                    value={actType}
                    onChange={(e) => setActType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-purple-600 bg-white"
                  >
                    <option value="acoustic">Live Acoustic / Singer-Songwriter</option>
                    <option value="band">Live Band / Rock / Fusion</option>
                    <option value="dj">DJ / Electronic Atrium Set</option>
                    <option value="comedy">Stand-up Comedy / Open Mic</option>
                    <option value="dance">Cultural / Dance Troupe</option>
                    <option value="workshop">Interactive Workshop / Art Host</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-zinc-800 mb-1">
                    Demo / Instagram / YouTube Link *
                  </label>
                  <input
                    required
                    type="url"
                    value={demoLink}
                    onChange={(e) => setDemoLink(e.target.value)}
                    placeholder="https://instagram.com/your-handle"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-zinc-800 mb-1">Contact Person *</label>
                  <input
                    required
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>

                <div>
                  <label className="block font-bold text-zinc-800 mb-1">WhatsApp Phone *</label>
                  <input
                    required
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-purple-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-zinc-800 mb-1">
                  Technical &amp; Stage Requirements
                </label>
                <input
                  type="text"
                  value={equipment}
                  onChange={(e) => setEquipment(e.target.value)}
                  placeholder="e.g. 2 Vocal mics, 1 Guitar DI input, 1 Monitor"
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-purple-600"
                />
              </div>

              <div className="p-3 bg-[#FFF0F1] rounded-xl text-purple-900 text-[11px] flex items-center gap-2">
                <MusicNoteIcon className="w-4 h-4 text-[#C81E2B] shrink-0" />
                <span>
                  Stage slots range from 45 mins to 90 mins. PA sound desk and ambient stage lights are provided by the venue.
                </span>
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
                  className="px-6 py-2.5 bg-[#CB202D] hover:bg-purple-800 text-white font-bold rounded-xl shadow-xs transition"
                >
                  Submit Application
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
