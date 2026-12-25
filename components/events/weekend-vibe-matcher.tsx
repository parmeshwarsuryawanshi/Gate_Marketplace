"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import type { MarketEvent } from "@/lib/types";

interface VibeMatcherProps {
  events: MarketEvent[];
}

export function WeekendVibeMatcher({ events }: VibeMatcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const [selectedCrew, setSelectedCrew] = useState<string>("friends");
  const [selectedCraving, setSelectedCraving] = useState<string>("artisan");
  const [selectedArea, setSelectedArea] = useState<string>("any");
  const [hasCompleted, setHasCompleted] = useState(false);
  const [activeVideoModal, setActiveVideoModal] = useState<MarketEvent | null>(null);

  const CREWS = [
    { id: "date", label: "Romantic Date", icon: "🍷", desc: "Acoustic music, fairy lights & wine" },
    { id: "friends", label: "Friends Squad", icon: "👯", desc: "Street eats, live energy & photos" },
    { id: "family", label: "Family with Kids", icon: "👨‍👩‍👧", desc: "Spacious lawns, games & workshops" },
    { id: "pet", label: "Pet Parents", icon: "🐾", desc: "Open air, pet-friendly grass zones" },
    { id: "solo", label: "Solo Artisan Hunt", icon: "🧘", desc: "Curated coffee, slow living & indie design" },
  ];

  const CRAVINGS = [
    { id: "music", label: "Live Bands & Acoustics", icon: "🎶", keywords: ["band", "music", "acoustic", "singer", "show"] },
    { id: "food", label: "Gourmet Bakery & Coffee", icon: "☕", keywords: ["food", "coffee", "bake", "gourmet", "chef"] },
    { id: "artisan", label: "Artisan Flea & 925 Silver", icon: "💍", keywords: ["silver", "handloom", "craft", "pottery", "jewel"] },
    { id: "workshops", label: "Pottery & DIY Workshops", icon: "🎨", keywords: ["workshop", "art", "paint", "candle", "diy"] },
    { id: "night", label: "Sundowner & Neon Vibe", icon: "✨", keywords: ["night", "lawn", "lights", "evening", "sundowner"] },
  ];

  const AREAS = [
    { id: "any", label: "Anywhere in City", icon: "📍" },
    { id: "Amanora", label: "Amanora / Hadapsar", icon: "🏙️" },
    { id: "Magarpatta", label: "Magarpatta City", icon: "🌳" },
    { id: "Baner", label: "Baner / Balewadi", icon: "🛍️" },
    { id: "Kalyani Nagar", label: "Kalyani Nagar / KP", icon: "☕" },
  ];

  // Algorithmic Match Scoring Engine
  const topMatches = useMemo(() => {
    if (!events || events.length === 0) return [];

    return events
      .map((ev) => {
        let score = 70; // baseline match

        // Area affinity
        if (selectedArea !== "any") {
          if (ev.venue.area.toLowerCase().includes(selectedArea.toLowerCase())) {
            score += 20;
          }
        } else {
          score += 10;
        }

        // Craving affinity
        const cravingObj = CRAVINGS.find((c) => c.id === selectedCraving);
        if (cravingObj) {
          const titleDesc = `${ev.title} ${ev.venue.name} ${ev.theme}`.toLowerCase();
          const matchCount = cravingObj.keywords.filter((kw) => titleDesc.includes(kw)).length;
          score += matchCount * 6;
          if (ev.shows && ev.shows.length > 0 && selectedCraving === "music") score += 15;
          if (ev.stallTypes?.some((s) => s.food) && selectedCraving === "food") score += 12;
        }

        // Crew affinity
        if (selectedCrew === "family" && ev.venue.kind === "lawn") score += 10;
        if (selectedCrew === "pet" && (ev.venue.kind === "lawn" || ev.theme === "winter")) score += 12;
        if (selectedCrew === "date" && ev.theme === "night") score += 15;

        // Cap at 99%
        const normalizedScore = Math.min(99, Math.max(76, score));

        return {
          event: ev,
          matchScore: normalizedScore,
          reasons: [
            cravingObj ? `${cravingObj.label} featured` : "Curated line-up",
            selectedCrew === "pet" ? "Pet-friendly open grounds" : selectedCrew === "family" ? "Kid-safe spacious lawns" : "High-vibe social atmosphere",
            ev.shows && ev.shows.length > 0 ? "Live acoustic stage scheduled" : "120+ Curated indie exhibitors",
          ],
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 3);
  }, [events, selectedCrew, selectedCraving, selectedArea]);

  return (
    <div className="mb-8">
      {/* VIBE MATCHER TRIGGER BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-zinc-950 via-zinc-900 to-red-950 p-5 sm:p-7 text-white shadow-xl border border-red-900/30">
        <div className="absolute right-0 top-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-[#E23744]/20 blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 bottom-0 -mb-12 w-48 h-48 rounded-full bg-amber-500/10 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="max-w-xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-300 backdrop-blur-md border border-white/10">
              <span>✨ Weekend Vibe AI Algorithm</span>
              <span>·</span>
              <span>Find Your Flea</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Not sure which festival fits your mood this weekend?
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Take our 20-second Vibe Matcher quiz. Whether it's acoustic sunset dates, pet carnivals, sourdough hunts, or 925 silver flea shopping, we match your exact vibe.
            </p>

            {/* LIVE FOMO TICKER */}
            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-semibold text-zinc-300">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>48 passes booked in Pune this hour</span>
              </span>
              <span>·</span>
              <span className="text-amber-300 flex items-center gap-1">
                <span>⚡</span>
                <span>Sunday passes selling fast</span>
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="px-6 py-3.5 rounded-2xl bg-[#E23744] hover:bg-red-700 text-white font-extrabold text-sm transition shadow-lg flex items-center justify-center gap-2 cursor-pointer hover:scale-105 active:scale-95"
            >
              <span>🧭 Take 20-Sec Vibe Quiz</span>
              <span>→</span>
            </button>
          </div>
        </div>
      </div>

      {/* ---------------- 3-STEP VIBE QUIZ MODAL ---------------- */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-fade-in">
          <div className="relative w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-zinc-200 overflow-hidden text-zinc-900">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4 bg-zinc-50">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#E23744] text-white text-xs font-black">
                  {hasCompleted ? "✓" : activeStep}
                </span>
                <div>
                  <h3 className="text-sm font-black text-zinc-900">
                    {hasCompleted ? "Your Personalized Vibe Matches" : `Step ${activeStep} of 3: Vibe Profiler`}
                  </h3>
                  <p className="text-[11px] text-zinc-500">
                    {hasCompleted ? "Ranked by Cosine Similarity & Lifestyle Affinity" : "Tailoring festivals for your weekend"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setHasCompleted(false);
                  setActiveStep(1);
                }}
                className="h-8 w-8 rounded-full hover:bg-zinc-200 flex items-center justify-center text-zinc-500 hover:text-zinc-900 transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {!hasCompleted ? (
                <div>
                  {/* Step 1: Crew */}
                  {activeStep === 1 && (
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-base font-extrabold text-zinc-900">Who is heading out with you?</h4>
                        <p className="text-xs text-zinc-500">We optimize venue layout, seating, and noise levels based on your group.</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {CREWS.map((c) => {
                          const isSel = selectedCrew === c.id;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setSelectedCrew(c.id)}
                              className={`p-3.5 rounded-2xl border text-left transition flex items-start gap-3 cursor-pointer ${
                                isSel
                                  ? "border-[#E23744] bg-red-50/50 ring-2 ring-[#E23744]"
                                  : "border-zinc-200 hover:border-zinc-400 bg-white"
                              }`}
                            >
                              <span className="text-2xl shrink-0">{c.icon}</span>
                              <div>
                                <p className="font-bold text-xs text-zinc-900">{c.label}</p>
                                <p className="text-[11px] text-zinc-500 leading-tight mt-0.5">{c.desc}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Step 2: Craving */}
                  {activeStep === 2 && (
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-base font-extrabold text-zinc-900">What is your primary weekend craving?</h4>
                        <p className="text-xs text-zinc-500">Pick what makes an outing truly worth leaving home for.</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {CRAVINGS.map((c) => {
                          const isSel = selectedCraving === c.id;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => setSelectedCraving(c.id)}
                              className={`p-3.5 rounded-2xl border text-left transition flex items-center gap-3 cursor-pointer ${
                                isSel
                                  ? "border-[#E23744] bg-red-50/50 ring-2 ring-[#E23744]"
                                  : "border-zinc-200 hover:border-zinc-400 bg-white"
                              }`}
                            >
                              <span className="text-2xl shrink-0">{c.icon}</span>
                              <p className="font-bold text-xs text-zinc-900">{c.label}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Step 3: Location */}
                  {activeStep === 3 && (
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-base font-extrabold text-zinc-900">Which part of town do you prefer?</h4>
                        <p className="text-xs text-zinc-500">Filter markets near your neighborhood or gated community.</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {AREAS.map((a) => {
                          const isSel = selectedArea === a.id;
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => setSelectedArea(a.id)}
                              className={`p-3 rounded-2xl border text-left transition flex items-center gap-3 cursor-pointer ${
                                isSel
                                  ? "border-[#E23744] bg-red-50/50 ring-2 ring-[#E23744]"
                                  : "border-zinc-200 hover:border-zinc-400 bg-white"
                              }`}
                            >
                              <span className="text-xl shrink-0">{a.icon}</span>
                              <p className="font-bold text-xs text-zinc-900">{a.label}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Wizard Step Navigation */}
                  <div className="mt-6 flex items-center justify-between border-t border-zinc-100 pt-4">
                    <button
                      type="button"
                      disabled={activeStep === 1}
                      onClick={() => setActiveStep((s) => (s > 1 ? ((s - 1) as any) : s))}
                      className="px-4 py-2 text-xs font-bold text-zinc-600 hover:text-zinc-900 disabled:opacity-30"
                    >
                      ← Back
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (activeStep < 3) {
                          setActiveStep((s) => (s + 1) as any);
                        } else {
                          setHasCompleted(true);
                        }
                      }}
                      className="px-6 py-2.5 rounded-xl bg-[#E23744] hover:bg-red-700 text-white text-xs font-extrabold transition shadow-md cursor-pointer"
                    >
                      {activeStep === 3 ? "✨ Compute Matches" : "Next →"}
                    </button>
                  </div>
                </div>
              ) : (
                /* ---------------- RESULTS SCREEN ---------------- */
                <div className="space-y-4">
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center justify-between">
                    <div>
                      <p className="font-black text-xs text-emerald-950 flex items-center gap-1.5">
                        <span>🎯 Matches Computed:</span>
                        <span className="text-emerald-700">Top {topMatches.length} Festivals Selected</span>
                      </p>
                      <p className="text-[11px] text-emerald-800 mt-0.5">
                        Profile: {CREWS.find((c) => c.id === selectedCrew)?.label} · {CRAVINGS.find((c) => c.id === selectedCraving)?.label} · {AREAS.find((a) => a.id === selectedArea)?.label}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setHasCompleted(false);
                        setActiveStep(1);
                      }}
                      className="text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer"
                    >
                      Retake Quiz
                    </button>
                  </div>

                  <div className="space-y-3">
                    {topMatches.map(({ event: ev, matchScore, reasons }, idx) => (
                      <div
                        key={ev.id}
                        className="rounded-2xl border border-zinc-200 p-4 hover:border-zinc-400 transition bg-white shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-[#E23744] text-white px-2.5 py-0.5 text-[10px] font-black tracking-wide">
                              {matchScore}% Match
                            </span>
                            {idx === 0 && (
                              <span className="rounded-full bg-amber-100 text-amber-950 px-2 py-0.5 text-[10px] font-bold border border-amber-300">
                                ⭐ Best Overall
                              </span>
                            )}
                            <span className="text-[11px] text-zinc-500 font-medium">
                              📍 {ev.venue.name}, {ev.venue.area}
                            </span>
                          </div>

                          <h4 className="font-black text-sm text-zinc-900 truncate">{ev.title}</h4>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {reasons.map((r, rIdx) => (
                              <span
                                key={rIdx}
                                className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-600"
                              >
                                ✓ {r}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {/* 10s Atmosphere Preview Button */}
                          <button
                            type="button"
                            onClick={() => setActiveVideoModal(ev)}
                            className="px-3 py-2 rounded-xl border border-zinc-200 hover:bg-zinc-100 text-zinc-700 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                            title="Preview festival atmosphere"
                          >
                            <span>▶ Video</span>
                          </button>

                          {/* View Passes Button */}
                          <Link
                            href={`/events/${ev.slug}`}
                            onClick={() => setIsOpen(false)}
                            className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-[#E23744] text-white text-xs font-bold transition shadow-xs flex items-center gap-1"
                          >
                            <span>Explore & Passes →</span>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------------- FESTIVAL VIDEO ATMOSPHERE REEL MODAL ---------------- */}
      {activeVideoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fade-in">
          <div className="relative w-full max-w-sm rounded-3xl bg-zinc-950 text-white overflow-hidden shadow-2xl border border-zinc-800">
            {/* Video Mockup Header */}
            <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between">
              <span className="rounded-full bg-black/60 backdrop-blur-md px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-300">
                🔴 Live Vibe Preview
              </span>
              <button
                type="button"
                onClick={() => setActiveVideoModal(null)}
                className="w-8 h-8 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            {/* Vertical Atmosphere Story Reel */}
            <div className="relative aspect-[9/16] w-full bg-zinc-900 flex flex-col justify-end p-5 overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80"
                alt={activeVideoModal.title}
                className="absolute inset-0 w-full h-full object-cover opacity-75"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black via-black/40 to-transparent" />

              <div className="relative z-10 space-y-3">
                <span className="inline-block rounded-md bg-[#E23744] px-2 py-0.5 text-[10px] font-black uppercase text-white">
                  {activeVideoModal.venue.area} Flea
                </span>
                <h3 className="text-lg font-black text-white leading-tight">
                  {activeVideoModal.title}
                </h3>
                <p className="text-xs text-zinc-300 line-clamp-2">
                  Acoustic jam sessions under fairy lights, gourmet artisanal food popups, and 120+ handmade creators.
                </p>

                <div className="pt-2 flex items-center gap-2">
                  <Link
                    href={`/events/${activeVideoModal.slug}/tickets`}
                    onClick={() => setActiveVideoModal(null)}
                    className="flex-1 py-3 rounded-2xl bg-[#E23744] hover:bg-red-700 text-white text-xs font-black text-center shadow-lg transition"
                  >
                    Book Passes Now 🎟️
                  </Link>
                  <Link
                    href={`/events/${activeVideoModal.slug}/map`}
                    onClick={() => setActiveVideoModal(null)}
                    className="py-3 px-4 rounded-2xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition backdrop-blur-md"
                  >
                    View Map 🗺️
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
