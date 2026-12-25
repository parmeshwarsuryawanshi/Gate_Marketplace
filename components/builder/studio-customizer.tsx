"use client";

import type { CommerceIndustry, CtaButton, GlobalTheme, PageInstance, SectionInstance, WebsiteConfig, WebsiteEnvironment, SocialLinks } from "@/lib/builder/types";
import { SECTION_LIBRARY, STANDARD_PAGE_TEMPLATES } from "@/lib/builder/types";
import { getPresetForIndustry, smartMigrateIndustry } from "@/lib/builder/presets";
import {
  checkoutCheckpointToWorking,
  commitWorkingDraft,
  deployCheckpointToEnv,
  ensureVersioningState,
  hasEnvDiff,
  hasUncommittedChanges,
  prepareServerPayloadForSave,
  promoteEnvironmentSnapshot,
} from "@/lib/builder/versioning";
import { VersioningCheckpointsModal } from "./versioning-panel-modal";
import { SectionRenderer } from "./section-registry";
import { LayoutXRayProvider } from "./nested-block-renderer";
import { newId, postJson, refreshBoot } from "@/components/market-store";
import { TemplateGallery } from "./template-gallery";
import { BrandKitModal } from "@/components/brand-kit-modal";
import { useMarket } from "@/components/market-provider";
import { btnAccent, field } from "@/components/ui";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { StudioLeftPanel } from "./studio-left-panel";
import { StudioPropertyInspector } from "./studio-property-inspector";
import { StudioCanvasToolbar } from "./studio-canvas-toolbar";

// 6 CURATED LUXURY DESIGN SYSTEMS
export const THEME_PALETTES = [
  {
    id: "zomato-crimson",
    name: "Zomato Crimson Fast",
    tagline: "High-converting, energetic red with crisp dark slate contrast",
    primaryColor: "#E23744",
    accentColor: "#CB202D",
    backgroundColor: "#FFFFFF",
    textColor: "#111827",
    fontHeading: "sans" as const,
    fontBody: "sans" as const,
    radius: "xl" as const,
    previewColors: ["#E23744", "#111827", "#F3F4F6"],
  },
  {
    id: "artisanal-heritage",
    name: "Artisanal Heritage",
    tagline: "Warm terracotta, cream linen & classical editorial serif luxury",
    primaryColor: "#9A3412",
    accentColor: "#C2410C",
    backgroundColor: "#FFFDF9",
    textColor: "#292524",
    fontHeading: "serif" as const,
    fontBody: "sans" as const,
    radius: "none" as const,
    previewColors: ["#9A3412", "#FFFDF9", "#292524"],
  },
  {
    id: "midnight-gold",
    name: "Midnight Onyx & Gold",
    tagline: "Prestige luxury jewellery, deep obsidian & radiant gold highlights",
    primaryColor: "#F59E0B",
    accentColor: "#D97706",
    backgroundColor: "#09090B",
    textColor: "#F4F4F5",
    fontHeading: "serif" as const,
    fontBody: "sans" as const,
    radius: "xl" as const,
    previewColors: ["#09090B", "#F59E0B", "#27272A"],
  },
  {
    id: "royal-emerald",
    name: "Royal Emerald & Sage",
    tagline: "Organic, sustainable elegance & soothing botanicals",
    primaryColor: "#059669",
    accentColor: "#047857",
    backgroundColor: "#F0FDF4",
    textColor: "#064E3B",
    fontHeading: "sans" as const,
    fontBody: "sans" as const,
    radius: "3xl" as const,
    previewColors: ["#064E3B", "#059669", "#F0FDF4"],
  },
  {
    id: "nordic-minimalist",
    name: "Nordic Minimalist",
    tagline: "Monochrome architectural clarity with technical monospaced accents",
    primaryColor: "#18181B",
    accentColor: "#3F3F46",
    backgroundColor: "#FAFAFA",
    textColor: "#09090B",
    fontHeading: "mono" as const,
    fontBody: "sans" as const,
    radius: "none" as const,
    previewColors: ["#18181B", "#71717A", "#FAFAFA"],
  },
  {
    id: "sunset-flea",
    name: "Sunset Carnival Flea",
    tagline: "Vibrant festival energy, warm amber, magenta & weekend bazaar flair",
    primaryColor: "#EA580C",
    accentColor: "#BE185D",
    backgroundColor: "#FFF7ED",
    textColor: "#1C1917",
    fontHeading: "sans" as const,
    fontBody: "sans" as const,
    radius: "3xl" as const,
    previewColors: ["#EA580C", "#BE185D", "#FFF7ED"],
  },
];

// AI COPYWRITING ENGINE
export function generateAiCopy(typeKey: string, currentHeading: string, currentSubheading: string, industry: string) {
  const isHost = industry === "market_host";

  if (typeKey === "hero_banner") {
    if (isHost) {
      return {
        heading: "Pune's Grandest Open-Air Flea & Artisan Festival",
        subheading: "Immerse in live acoustic rhythms, over 120 curated designer stalls, gourmet chef popups, and joyful family celebrations under the open sky.",
        badge: "OFFICIAL EVENT SHOWCASE",
      };
    }
    if (industry === "jewellery") {
      return {
        heading: "Heirloom Elegance, Handcrafted for Modern Royalty",
        subheading: "Certified hallmarked gold, ethically mined gemstones, and time-honored artisanal filigree crafted to be treasured for generations.",
        badge: "HANDCRAFTED HERITAGE",
      };
    }
    if (industry === "fashion") {
      return {
        heading: "Artisanal Silhouettes & Conscious Contemporary Drapes",
        subheading: "Handwoven natural fabrics, breathable silhouettes, and handcrafted detailing made for those who celebrate authentic personal style.",
        badge: "NEW SEASON CAPSULE",
      };
    }
    return {
      heading: "Master Handcrafts & Curated Artisanal Essentials",
      subheading: "Direct from independent makers to your sanctuary. Exceptional quality, sustainable origins, and unmistakable warmth in every detail.",
      badge: "EXCLUSIVELY CURATED",
    };
  }

  if (typeKey === "announcement_bar") {
    return {
      heading: isHost
        ? "Weekend Pass Flash Sale: Early Bird 20% Off · Free Entry for Kids Under 10"
        : "Complimentary Gift Packaging & Express Shipping on Orders Over ₹2,000",
      subheading: "",
      badge: "LIMITED PERIOD",
    };
  }

  if (typeKey === "brand_introduction" || typeKey === "why_choose_us") {
    return {
      heading: "Our Commitment to Craft, Purity, and Integrity",
      subheading: "Every item in our collection is born from uncompromising standards. We work hand-in-hand with multi-generational artisans, ensuring fair trade practices and sustainable material sourcing.",
      badge: "THE ARTISAN PROMISE",
    };
  }

  if (typeKey === "trust_badges" || typeKey === "guarantee_strip") {
    return {
      heading: "Why Discerning Patrons Choose Our Atelier",
      subheading: "100% Certified Authenticity · Direct Artisan Fair Pricing · Doorstep Insured Transit · Zero-Hassle Exchange Guarantee",
      badge: "BUYER CONFIDENCE",
    };
  }

  if (typeKey === "product_grid" || typeKey === "best_sellers") {
    return {
      heading: isHost ? "Featured Exhibitors & Signature Stalls" : "Signature Creations & Best Sellers",
      subheading: isHost ? "Explore the top-rated artisan makers and bespoke creators exhibiting this weekend." : "Handcrafted in limited batches with premium materials and obsessive attention to detail.",
      badge: "ARTISAN EDITIONS",
    };
  }

  return {
    heading: currentHeading ? `The ${currentHeading} Collection` : "Signature Offerings & Highlights",
    subheading: currentSubheading || "Thoughtfully designed, sustainably sourced, and meticulously finished by local master craftsmen.",
    badge: "CURATED SELECTION",
  };
}

interface CanvasSectionItemProps {
  section: SectionInstance;
  idx: number;
  totalSections: number;
  isSelected: boolean;
  isDimmed: boolean;
  isEditingMode: boolean;
  viewMode: "desktop" | "tablet" | "mobile";
  socials?: SocialLinks;
  pages?: PageInstance[];
  activePageId?: string;
  onSelectPage?: (pageId: string) => void;
  shopName?: string;
  phone?: string;
  cartCount?: number;
  onOpenCart?: () => void;
  onAddToCart?: (item: { name: string; price: number; detail?: string; image?: string }) => void;
  draggedSectionIdx: number | null;
  dragOverSectionIdx: number | null;
  inlineEditingState: {
    sectionId: string;
    field: "heading" | "subheading" | "badge";
    value: string;
  } | null;
  onSelect: (id: string) => void;
  onMove: (index: number, direction: "up" | "down") => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onDuplicate: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onDelete: (id: string) => void;
  onInsertAfter: () => void;
  onSetDraggedIdx: (idx: number | null) => void;
  onSetDragOverIdx: (idx: number | null) => void;
  onStartInlineEdit: (field: "heading" | "subheading" | "badge", initialVal: string) => void;
  onCloseInlineEdit: () => void;
  onSaveInlineText: () => void;
  onUpdateInlineValue: (val: string) => void;
  onDoubleClick: (e: React.MouseEvent) => void;
  onAiPolish: () => void;
}

function CanvasSectionItem({
  section,
  idx,
  totalSections,
  isSelected,
  isDimmed,
  isEditingMode,
  viewMode,
  socials,
  pages,
  activePageId,
  onSelectPage,
  shopName,
  phone,
  cartCount = 0,
  onOpenCart,
  onAddToCart,
  draggedSectionIdx,
  dragOverSectionIdx,
  inlineEditingState,
  onSelect,
  onMove,
  onReorder,
  onDuplicate,
  onToggleVisibility,
  onDelete,
  onInsertAfter,
  onSetDraggedIdx,
  onSetDragOverIdx,
  onStartInlineEdit,
  onCloseInlineEdit,
  onSaveInlineText,
  onUpdateInlineValue,
  onDoubleClick,
  onAiPolish,
}: CanvasSectionItemProps) {
  const isInlineEditing = inlineEditingState?.sectionId === section.id;

  // When Editing Mode is OFF (Interactive Preview inside Studio), render pure clean website
  if (!isEditingMode) {
    if (!section.enabled) return null;
    return (
      <SectionRenderer
        section={section}
        socials={socials}
        pages={pages}
        activePageId={activePageId}
        onSelectPage={onSelectPage}
        shopName={shopName}
        phone={phone}
        onOpenCart={onOpenCart}
        onAddToCart={onAddToCart}
        cartCount={cartCount}
        viewMode={viewMode}
      />
    );
  }

  const actionControls = (
    <>
      {/* Drag Grip Handle */}
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("text/plain", String(idx));
          e.dataTransfer.effectAllowed = "move";
          onSetDraggedIdx(idx);
        }}
        onDragEnd={() => {
          onSetDraggedIdx(null);
          onSetDragOverIdx(null);
        }}
        className="cursor-grab active:cursor-grabbing p-1 hover:bg-zinc-800 rounded-md text-zinc-400 hover:text-white flex items-center gap-1 transition"
        title="Drag to reorder section directly on canvas"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
        </svg>
        <span className="text-[10px] font-mono text-zinc-400 hidden sm:inline">Drag</span>
      </div>

      <span className="text-[#E23744] font-mono font-black text-xs">#{idx + 1}</span>
      <span className="max-w-[140px] truncate text-zinc-100 font-semibold text-xs mr-0.5">
        {section.displayName || section.content.heading || section.typeKey.replace(/_/g, " ")}
      </span>

      <div className="flex items-center gap-1 ml-auto">
        {/* Quick Inline Edit Text Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onStartInlineEdit("heading", section.content.heading || "");
          }}
          className={`p-1.5 hover:bg-zinc-800 rounded-lg transition cursor-pointer flex items-center gap-1 ${
            isInlineEditing ? "bg-[#E23744] text-white shadow-xs" : "text-zinc-300 hover:text-white"
          }`}
          title="Double-click canvas text or click here to edit headlines & taglines inline"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
          <span className="text-[10px] hidden md:inline">Edit Text</span>
        </button>

        {/* Move Up */}
        <button
          type="button"
          disabled={idx === 0}
          onClick={() => onMove(idx, "up")}
          className="p-1.5 hover:bg-zinc-800 rounded-lg disabled:opacity-30 text-zinc-300 hover:text-white transition cursor-pointer"
          title="Move section up"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
          </svg>
        </button>

        {/* Move Down */}
        <button
          type="button"
          disabled={idx === totalSections - 1}
          onClick={() => onMove(idx, "down")}
          className="p-1.5 hover:bg-zinc-800 rounded-lg disabled:opacity-30 text-zinc-300 hover:text-white transition cursor-pointer"
          title="Move section down"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Duplicate */}
        <button
          type="button"
          onClick={() => onDuplicate(section.id)}
          className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-300 hover:text-white transition cursor-pointer"
          title="Duplicate section"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
          </svg>
        </button>

        {/* Visibility */}
        <button
          type="button"
          onClick={() => onToggleVisibility(section.id)}
          className={`p-1.5 hover:bg-zinc-800 rounded-lg transition cursor-pointer ${
            section.enabled ? "text-emerald-400" : "text-amber-400"
          }`}
          title={section.enabled ? "Hide section from website" : "Show section on website"}
        >
          {section.enabled ? (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          ) : (
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
            </svg>
          )}
        </button>

        {/* Delete */}
        <button
          type="button"
          onClick={() => onDelete(section.id)}
          className="p-1.5 hover:bg-red-900/60 rounded-lg text-red-400 hover:text-red-200 transition cursor-pointer"
          title="Delete section"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </>
  );

  return (
    <React.Fragment>
      {/* Insertion Guide Drop Zone indicator when dragging over this position */}
      {dragOverSectionIdx === idx && draggedSectionIdx !== null && draggedSectionIdx !== idx && (
        <div className="relative py-2 z-40">
          <div className="h-1 bg-[#E23744] rounded-full shadow-[0_0_12px_rgba(226,55,68,0.9)] flex items-center justify-center animate-pulse">
            <span className="bg-[#E23744] text-white text-[10px] font-black uppercase tracking-wider px-3.5 py-0.5 rounded-full shadow-lg">
              ↓ Drop Section #{draggedSectionIdx + 1} Here (Position #{idx + 1})
            </span>
          </div>
        </div>
      )}

      {/* In-Canvas Section Wrapper */}
      <div
        id={`canvas-section-${section.id}`}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          if (draggedSectionIdx !== null && draggedSectionIdx !== idx) {
            onSetDragOverIdx(idx);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          if (draggedSectionIdx !== null && draggedSectionIdx !== idx) {
            onReorder(draggedSectionIdx, idx);
          }
          onSetDraggedIdx(null);
          onSetDragOverIdx(null);
        }}
        onDoubleClick={onDoubleClick}
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (
            !target.closest("button") &&
            !target.closest("a") &&
            !target.closest("input") &&
            !target.closest("select") &&
            !target.closest("textarea")
          ) {
            onSelect(section.id);
          }
        }}
        className={`relative group transition-all duration-200 cursor-pointer ${
          isSelected
            ? "ring-2 ring-inset ring-[#E23744] z-20 shadow-md"
            : "hover:ring-1 hover:ring-inset hover:ring-zinc-400/80"
        } ${!section.enabled ? "opacity-60 saturate-50" : ""} ${
          isDimmed ? "opacity-20 grayscale-[50%] blur-[0.5px] pointer-events-none" : ""
        } ${
          draggedSectionIdx === idx ? "opacity-35 scale-[0.99] border-2 border-dashed border-[#E23744]" : ""
        } ${dragOverSectionIdx === idx && draggedSectionIdx !== idx ? "ring-2 ring-emerald-500/80" : ""}`}
      >
        {/* DOCKED NON-OVERLAPPING TOP ACTION BAR WHEN SELECTED */}
        {isSelected ? (
          <div
            className="w-full bg-zinc-950 text-white px-3 py-1.5 flex flex-wrap items-center gap-1.5 text-xs font-bold border-b border-[#E23744]/60 select-none"
            onClick={(e) => e.stopPropagation()}
          >
            {actionControls}
          </div>
        ) : (
          /* COMPACT HOVER PILL (bottom-right) WHEN NOT SELECTED - NEVER BLOCKS TOP CONTENT */
          <div
            className="absolute bottom-1.5 right-3 z-30 opacity-0 group-hover:opacity-100 scale-95 group-hover:scale-100 transition-all duration-150 flex items-center gap-1.5 bg-zinc-950/90 backdrop-blur-md text-white rounded-xl px-2.5 py-1 shadow-xl text-[11px] font-bold border border-zinc-700/80"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", String(idx));
                e.dataTransfer.effectAllowed = "move";
                onSetDraggedIdx(idx);
              }}
              onDragEnd={() => {
                onSetDraggedIdx(null);
                onSetDragOverIdx(null);
              }}
              className="cursor-grab active:cursor-grabbing p-0.5 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white flex items-center gap-1"
              title="Drag to reorder"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
              </svg>
            </div>
            <span className="text-[#E23744] font-mono font-black">#{idx + 1}</span>
            <span className="max-w-[110px] truncate text-zinc-100">
              {section.displayName || section.content.heading || section.typeKey.replace(/_/g, " ")}
            </span>
            <button
              type="button"
              onClick={() => onSelect(section.id)}
              className="ml-1 rounded-md bg-[#E23744] hover:bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white transition cursor-pointer"
            >
              Edit
            </button>
          </div>
        )}

        {/* Live In-Canvas Inline Text Editor Popover */}
        {isInlineEditing && (
          <div
            className="absolute top-14 left-1/2 -translate-x-1/2 z-50 w-full max-w-xl bg-zinc-950/95 backdrop-blur-xl border border-zinc-700/80 rounded-2xl p-4 shadow-2xl text-white animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-bold text-zinc-100">
                  Live Inline Canvas Editor:{" "}
                  <span className="text-[#E23744] capitalize font-black">
                    {inlineEditingState.field === "subheading" ? "Tagline / Description" : inlineEditingState.field}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                <span>
                  Press <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded text-white font-mono">Enter</kbd> to save,{" "}
                  <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded text-white font-mono">Esc</kbd> to cancel
                </span>
                <button
                  type="button"
                  onClick={onCloseInlineEdit}
                  className="p-1 hover:bg-zinc-800 rounded-md text-zinc-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="mt-3 space-y-2.5">
              {/* Field switcher pills */}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-zinc-400 mr-1">Switch Field:</span>
                {(["badge", "heading", "subheading"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      onStartInlineEdit(f, String(section.content[f] || ""));
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition capitalize ${
                      inlineEditingState.field === f
                        ? "bg-[#E23744] text-white shadow-xs"
                        : "bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700"
                    }`}
                  >
                    {f === "subheading" ? "Tagline / Description" : f}
                  </button>
                ))}
              </div>

              {inlineEditingState.field === "subheading" ? (
                <textarea
                  rows={3}
                  value={inlineEditingState.value}
                  onChange={(e) => onUpdateInlineValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      onSaveInlineText();
                    } else if (e.key === "Escape") {
                      onCloseInlineEdit();
                    }
                  }}
                  autoFocus
                  className="w-full rounded-xl bg-zinc-900 border border-zinc-700 p-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#E23744]"
                  placeholder="Enter section tagline or description..."
                />
              ) : (
                <input
                  type="text"
                  value={inlineEditingState.value}
                  onChange={(e) => onUpdateInlineValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onSaveInlineText();
                    } else if (e.key === "Escape") {
                      onCloseInlineEdit();
                    }
                  }}
                  autoFocus
                  className="w-full rounded-xl bg-zinc-900 border border-zinc-700 px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#E23744]"
                  placeholder={`Enter ${inlineEditingState.field}...`}
                />
              )}

              <div className="flex items-center justify-between pt-1">
                {/* AI Copy Suggestion */}
                <button
                  type="button"
                  onClick={onAiPolish}
                  className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
                >
                  <span>✨ AI Polish Copy</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onCloseInlineEdit}
                    className="rounded-xl border border-zinc-700 px-3 py-1.5 text-xs font-bold text-zinc-300 hover:bg-zinc-800 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={onSaveInlineText}
                    className="rounded-xl bg-[#E23744] hover:bg-red-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-md transition"
                  >
                    Save Text ↵
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Hidden section overlay */}
        {!section.enabled && (
          <div className="absolute inset-0 bg-zinc-900/40 backdrop-blur-[1px] z-10 flex items-center justify-center pointer-events-none">
            <span className="bg-black/80 text-amber-300 text-xs font-bold px-3 py-1 rounded-full border border-amber-500/30">
              Hidden from live website
            </span>
          </div>
        )}

        <SectionRenderer
          section={section}
          socials={socials}
          pages={pages}
          activePageId={activePageId}
          onSelectPage={onSelectPage}
          shopName={shopName}
          phone={phone}
          onOpenCart={onOpenCart}
          onAddToCart={onAddToCart}
          cartCount={cartCount}
          viewMode={viewMode}
        />
      </div>

      {/* In-Canvas Insert Divider on Hover */}
      <div className="relative group/divider h-3 -my-1.5 z-10 flex items-center justify-center">
        <div className="absolute inset-x-4 h-0.5 bg-transparent group-hover/divider:bg-[#E23744]/40 transition" />
        <button
          type="button"
          onClick={onInsertAfter}
          className="opacity-0 group-hover/divider:opacity-100 transition duration-150 inline-flex items-center gap-1 bg-[#E23744] hover:bg-red-700 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-md cursor-pointer"
          title="Insert a section here"
        >
          <span>+ Add Section Here</span>
        </button>
      </div>
    </React.Fragment>
  );
}

export function StudioCustomizer({
  initialConfig,
  onSave,
  publicUrl,
  storeSubtitle = "",
  storePhone,
}: {
  initialConfig?: WebsiteConfig;
  onSave: (config: WebsiteConfig) => Promise<{ ok: boolean; message: string }>;
  publicUrl?: string;
  storeSubtitle?: string;
  storePhone?: string;
}) {
  const { state, events } = useMarket();
  const [config, setConfig] = useState<WebsiteConfig>(() =>
    ensureVersioningState(initialConfig || getPresetForIndustry("jewellery", "My Artisanal Store"))
  );
  const [history, setHistory] = useState<WebsiteConfig[]>(() => [
    ensureVersioningState(initialConfig || getPresetForIndustry("jewellery", "My Artisanal Store")),
  ]);
  const [showVersioningModal, setShowVersioningModal] = useState(false);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [studioMode, setStudioMode] = useState<"quick" | "advanced" | "themes">("advanced");
  const [isCanvasEditing, setIsCanvasEditing] = useState<boolean>(true);
  const [activePageId, setActivePageId] = useState<string>(config.pages[0]?.id || "home");
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [selectedTargetBySection, setSelectedTargetBySection] = useState<Record<string, string>>({});
  const [viewMode, setViewMode] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [canvasZoom, setCanvasZoom] = useState<number>(100);
  const [insertAtIndex, setInsertAtIndex] = useState<number | null>(null);
  const [copyPolishToast, setCopyPolishToast] = useState<string | null>(null);
  const [spotlightMode, setSpotlightMode] = useState<boolean>(false);
  const [showLayoutGuides, setShowLayoutGuides] = useState<boolean>(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [showAddPageModal, setShowAddPageModal] = useState(false);
  const [showBrandKitModal, setShowBrandKitModal] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [saveTemplateName, setSaveTemplateName] = useState("");
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [draggedSectionIdx, setDraggedSectionIdx] = useState<number | null>(null);
  const [dragOverSectionIdx, setDragOverSectionIdx] = useState<number | null>(null);
  const [previewCart, setPreviewCart] = useState<
    Array<{ id: string; name: string; price: number; qty: number; detail?: string; image?: string }>
  >([]);
  const [isPreviewCartOpen, setIsPreviewCartOpen] = useState<boolean>(false);
  const [inlineEditingState, setInlineEditingState] = useState<{
    sectionId: string;
    field: "heading" | "subheading" | "badge";
    value: string;
  } | null>(null);

  const previewCartCount = previewCart.reduce((sum, item) => sum + item.qty, 0);
  const previewCartTotal = previewCart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const resolvedPhone =
    storePhone ||
    config.socialLinks?.phone ||
    (config.socialLinks?.whatsapp ? config.socialLinks.whatsapp.replace(/\D/g, "").slice(-10) : "");

  const handlePreviewAddToCart = (item: { name: string; price: number; detail?: string; image?: string }) => {
    setPreviewCart((prev) => {
      const idx = prev.findIndex((i) => i.name === item.name);
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          id: `preview-item-${Date.now()}`,
          ...item,
          qty: 1,
        },
      ];
    });
    setIsPreviewCartOpen(true);
  };

  const activePage = config.pages.find((p) => p.id === activePageId) || config.pages[0];
  const editingSection = activePage?.sections.find((s) => s.id === editingSectionId) || null;

  // Auto-scroll synchronization: whenever a section is selected for editing,
  // automatically smooth-scroll the canvas so the target section is right in the center!
  useEffect(() => {
    if (editingSectionId) {
      const timer = setTimeout(() => {
        const canvasEl = document.getElementById(`canvas-section-${editingSectionId}`);
        if (canvasEl) {
          canvasEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [editingSectionId]);

  function centerCanvasSection(sectionId: string) {
    const canvasEl = document.getElementById(`canvas-section-${sectionId}`);
    if (canvasEl) {
      canvasEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function centerInspector() {
    const inspectorEl = document.getElementById("section-inspector-panel");
    if (inspectorEl) {
      inspectorEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  // History Recording Helper
  function pushConfig(newCfg: WebsiteConfig | ((prev: WebsiteConfig) => WebsiteConfig)) {
    setConfig((prev) => {
      const next = typeof newCfg === "function" ? newCfg(prev) : newCfg;
      setHistory((h) => {
        const sliced = h.slice(0, historyIndex + 1);
        return [...sliced, next].slice(-30);
      });
      setHistoryIndex((idx) => Math.min(idx + 1, 29));
      return next;
    });
  }

  function handleUndo() {
    if (historyIndex > 0) {
      const nextIdx = historyIndex - 1;
      setHistoryIndex(nextIdx);
      setConfig(history[nextIdx]);
    }
  }

  function handleRedo() {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      setConfig(history[nextIdx]);
    }
  }

  // Keyboard shortcut listener for Undo / Redo
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        if (e.shiftKey) {
          e.preventDefault();
          handleRedo();
        } else {
          e.preventDefault();
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [history, historyIndex]);

  // Apply Curated Luxury Theme Palette
  function applyThemePalette(palette: (typeof THEME_PALETTES)[number]) {
    const updatedTheme: GlobalTheme = {
      primaryColor: palette.primaryColor,
      accentColor: palette.accentColor,
      backgroundColor: palette.backgroundColor,
      textColor: palette.textColor,
      fontHeading: palette.fontHeading,
      fontBody: palette.fontBody,
      radius: palette.radius,
    };

    const updatedConfig: WebsiteConfig = {
      ...config,
      theme: updatedTheme,
      pages: config.pages.map((p) => ({
        ...p,
        sections: p.sections.map((s) => {
          if (s.typeKey === "announcement_bar") {
            return {
              ...s,
              styles: {
                ...s.styles,
                backgroundColor: palette.primaryColor,
                textColor: "#FFFFFF",
              },
            };
          }
          if (s.typeKey === "hero_banner") {
            return {
              ...s,
              styles: {
                ...s.styles,
                borderRadius: palette.radius,
                textColor: palette.textColor,
              },
            };
          }
          return {
            ...s,
            styles: {
              ...s.styles,
              borderRadius: palette.radius,
            },
          };
        }),
      })),
    };

    pushConfig(updatedConfig);
  }

  // AI Copy Polish Handler
  function handleAiCopyPolish(sectionId: string, targetField: "heading" | "subheading" | "all") {
    const sec = activePage?.sections.find((s) => s.id === sectionId);
    if (!sec) return;
    const aiCopy = generateAiCopy(
      sec.typeKey,
      sec.content.heading || "",
      sec.content.subheading || "",
      config.industry
    );

    const patch: Partial<SectionInstance["content"]> = {};
    if (targetField === "heading" || targetField === "all") {
      patch.heading = aiCopy.heading;
    }
    if (targetField === "subheading" || targetField === "all") {
      patch.subheading = aiCopy.subheading;
    }
    if (targetField === "all" && aiCopy.badge) {
      patch.badge = aiCopy.badge;
    }

    updateSection(sectionId, {
      content: {
        ...sec.content,
        ...patch,
      },
    });

    setCopyPolishToast(`AI elevated copy applied for ${sec.typeKey.replace(/_/g, " ")}!`);
    setTimeout(() => setCopyPolishToast(null), 3000);
  }

  // Toggle Section Visibility (Hide / Show)
  function toggleSectionVisibility(sectionId: string) {
    if (!activePage) return;
    pushConfig((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePageId
          ? {
            ...p,
            sections: p.sections.map((s) => (s.id === sectionId ? { ...s, enabled: !s.enabled } : s)),
          }
          : p
      ),
    }));
  }

  // Change Industry & apply smart migration (preserving user info & products)
  function handleIndustryChange(industry: CommerceIndustry) {
    if (confirm(`Switch to ${industry.toUpperCase()} preset? This will adapt the layout and palette to this industry while preserving your store name, contact info, and products.`)) {
      const migrated = smartMigrateIndustry(config, industry);
      setConfig(migrated);
      setActivePageId(migrated.pages[0]?.id || "home");
      setEditingSectionId(null);
    }
  }

  const isHostWebsite = config.ownerType === "host" || config.industry === "market_host";

  // 1-Click Auto-Fill from Live Stall Menu or Live Host Events
  function handleSyncLiveBusinessData() {
    if (isHostWebsite) {
      const hostEvents = events.filter((e) => e.host.id === (state.account?.hostId || "host_amanora"));
      const eventsToUse = hostEvents.length > 0 ? hostEvents : events;
      const hostOrgName = state.hostProfile?.name || state.account?.name || config.businessName;

      const scheduleItems = eventsToUse.map((ev) => ({
        title: ev.title,
        count: ev.date || "Upcoming Weekend",
        image: "/media/lawn.jpg",
        detail: `${ev.venue.name}, ${ev.venue.area} · ${ev.footfall} Footfall`,
      }));

      setConfig((prev) => {
        const updatedPages = prev.pages.map((page) => {
          if (page.id !== "home" && page.id !== prev.pages[0]?.id) return page;
          const updatedSections = page.sections.map((sec) => {
            if (sec.typeKey === "our_stores" || sec.typeKey === "shop_by_category") {
              return {
                ...sec,
                content: {
                  ...sec.content,
                  heading: "Upcoming Flea Markets & Festivals",
                  items: scheduleItems,
                },
              };
            }
            if (sec.typeKey === "hero_banner") {
              return {
                ...sec,
                content: {
                  ...sec.content,
                  heading: hostOrgName,
                },
              };
            }
            return sec;
          });
          return { ...page, sections: updatedSections };
        });

        return {
          ...prev,
          businessName: hostOrgName,
          pages: updatedPages,
        };
      });

      alert(`Successfully synced ${eventsToUse.length} live flea market events from your Host Organizer desk!`);
      return;
    }

    const stallShop = state.shop || state.shops.find((s) => s.ownerId === state.actorId) || state.shops[0];
    const stallProducts = state.products.filter((p) => p.shopId === stallShop?.id);
    const productsToUse = stallProducts.length > 0 ? stallProducts : state.products.slice(0, 8);

    const newItems = productsToUse.map((p) => ({
      name: p.name,
      title: p.name,
      price: `₹${p.price.toLocaleString("en-IN")}`,
      detail: p.detail || "Artisan handcrafted product",
      image: p.image || "/media/accessories.jpg",
    }));

    const stallShelves =
      stallShop?.shelves && stallShop.shelves.length > 0
        ? stallShop.shelves.map((s) => ({ title: s.name, count: "Available", image: "/media/accessories.jpg" }))
        : [
          {
            title: stallShop?.category || "Artisanal",
            count: `${newItems.length} items`,
            image: "/media/accessories.jpg",
          },
        ];

    setConfig((prev) => {
      const updatedPages = prev.pages.map((page) => {
        if (page.id !== "home" && page.id !== prev.pages[0]?.id) return page;
        const updatedSections = page.sections.map((sec) => {
          if (sec.typeKey === "product_grid" || sec.typeKey === "best_sellers") {
            return {
              ...sec,
              content: {
                ...sec.content,
                heading: `${stallShop?.name || prev.businessName} Products`,
                items: newItems,
              },
            };
          }
          if (sec.typeKey === "shop_by_category" || sec.typeKey === "featured_collections") {
            return {
              ...sec,
              content: {
                ...sec.content,
                items: stallShelves,
              },
            };
          }
          return sec;
        });
        return { ...page, sections: updatedSections };
      });

      return {
        ...prev,
        businessName: stallShop?.name || prev.businessName,
        socialLinks: {
          ...prev.socialLinks,
          whatsapp: stallShop?.phone
            ? `https://wa.me/91${stallShop.phone.replace(/[^0-9]/g, "").slice(-10)}`
            : prev.socialLinks?.whatsapp,
        },
        pages: updatedPages,
      };
    });

    alert(
      `Successfully synced ${newItems.length} products and categories from your stall "${stallShop?.name || "Stall"}" into your website!`
    );
  }

  // Update Section in active page
  function updateSection(sectionId: string, patch: Partial<SectionInstance>) {
    pushConfig((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePageId
          ? {
            ...p,
            sections: p.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
          }
          : p
      ),
    }));
  }

  // Add a Section from the 75-Section Library
  function addSectionFromLibrary(typeKey: string, atIndex?: number) {
    const meta = SECTION_LIBRARY.find((s) => s.typeKey === typeKey);
    if (!meta || !activePage) return;

    let initialItems: Record<string, any>[] | undefined = undefined;
    let customFields: Record<string, any> | undefined = undefined;

    if (typeKey === "hero_slider") {
      customFields = { slideIntervalSec: 5, overlayOpacity: 0.45 };
      initialItems = [
        {
          title: "Artisanal Crafted Creations",
          subtitle: "Handmade heritage, ethically sourced materials and timeless luxury.",
          badge: "LIMITED FESTIVAL COLLECTION",
          image: "/media/jewellery.jpg",
          ctaText: "Explore Collection",
          ctaUrl: "#catalogue",
          secondaryCtaText: "Visit Stall S-04",
          secondaryCtaUrl: "#about",
        },
        {
          title: "Festive Exclusive Offers",
          subtitle: "Up to 30% off on signature handloom and bespoke accessories for this season only.",
          badge: "WEEKEND SPECIAL",
          image: "/media/clothing.jpg",
          ctaText: "Shop Festival Offers",
          ctaUrl: "#catalogue",
          secondaryCtaText: "WhatsApp Order",
          secondaryCtaUrl: "https://wa.me",
        },
        {
          title: "Meet the Creators at Stall S-04",
          subtitle: "Experience live craftsmanship, custom orders and instant personalization at Gate Market.",
          badge: "LIVE AT THE FAIR",
          image: "/media/accessories.jpg",
          ctaText: "Visit Our Stall",
          ctaUrl: "#about",
          secondaryCtaText: "Explore Catalog",
          secondaryCtaUrl: "#catalogue",
        },
      ];
    } else if (typeKey === "shop_by_category" || typeKey === "featured_collections") {
      initialItems = [
        { title: "Fine Rings", badge: "New", detail: "Handcrafted 18K & Silver", price: "48 items", image: "/media/jewellery.jpg" },
        { title: "Necklaces & Pendants", badge: "Trending", detail: "Precious stones & pearls", price: "32 items", image: "/media/jewellery.jpg" },
        { title: "Handwoven Textiles", badge: "Exclusive", detail: "Pure organic cotton & silk", price: "24 items", image: "/media/clothing.jpg" },
        { title: "Bespoke Accessories", badge: "Popular", detail: "Hand-tooled brass & leather", price: "16 items", image: "/media/accessories.jpg" },
      ];
    } else if (typeKey === "why_choose_us" || typeKey === "brand_highlights") {
      initialItems = [
        { title: "Direct Artisan Sourcing", badge: "Ethical", detail: "No middlemen. 100% of proceeds empower traditional craft families." },
        { title: "Certified Purity & Quality", badge: "Guaranteed", detail: "Every piece comes with authenticity hallmark & quality certification." },
        { title: "Custom Tailoring & Fit", badge: "Bespoke", detail: "Personalized adjustments and custom designs crafted at our stall." },
        { title: "Sustainable Packaging", badge: "Eco-Friendly", detail: "Plastic-free, biodegradable packaging honoring mindful living." },
      ];
    } else if (typeKey === "customer_testimonials" || typeKey === "testimonials_slider") {
      initialItems = [
        { title: "Ananya Iyer", badge: "Verified Buyer", detail: "The craftsmanship is exceptional! Purchased a necklace at the flea, and it's my favourite piece.", price: "★★★★★", image: "/media/jewellery.jpg" },
        { title: "Vikram Malhotra", badge: "Festival Attendee", detail: "Loved interacting directly with the maker at Stall S-04. Custom fitting was done on the spot!", price: "★★★★★", image: "/media/accessories.jpg" },
        { title: "Pooja Deshmukh", badge: "Repeat Patron", detail: "Gate Market allowed me to discover this studio. Top tier packaging and timeless quality.", price: "★★★★★", image: "/media/clothing.jpg" },
      ];
    } else if (typeKey === "featured_products" || typeKey === "best_sellers" || typeKey === "new_arrivals") {
      initialItems = [
        { title: "Hand-Carved Silver Cuff", badge: "Bestseller", detail: "Solid 925 sterling silver with tribal motifs", price: "₹2,499", image: "/media/jewellery.jpg" },
        { title: "Raw Silk Ikat Stole", badge: "Festival Pick", detail: "Hand-dyed natural indigo with tassel borders", price: "₹1,850", image: "/media/clothing.jpg" },
        { title: "Brass Filigree Pendant", badge: "New Launch", detail: "Vintage polished finish with semi-precious stone", price: "₹1,299", image: "/media/accessories.jpg" },
        { title: "Hand-Poured Soy Candle", badge: "Artisan", detail: "Sandalwood & Neroli aroma in ceramic cup", price: "₹750", image: "/media/accessories.jpg" },
      ];
    }

    const isHeaderType =
      typeKey === "main_header" || typeKey === "desktop_nav" || typeKey === "mobile_nav";

    const derivedPhone =
      config.socialLinks?.phone ||
      (config.socialLinks?.whatsapp ? config.socialLinks.whatsapp.replace(/\D/g, "").slice(-10) : "");

    const newSection: SectionInstance = {
      id: newId(`sec-${typeKey}`),
      typeId: meta.typeId,
      typeKey: meta.typeKey,
      variant: meta.defaultVariant,
      enabled: true,
      styles: {
        backgroundType: "color",
        backgroundColor: "#ffffff",
        textColor: "#1C1C1C",
        paddingY: isHeaderType ? "compact" : "normal",
        borderRadius: config.theme?.radius || "none",
        animation: "fade-up",
        sticky: isHeaderType ? true : undefined,
      },
      content: isHeaderType
        ? {
            brandName: config.businessName || "Boutique Store",
            heading: config.businessName || "Boutique Store",
            subtitle: "",
            subheading: "",
            badge: "",
            showCart: true,
            showWhatsApp: Boolean(config.socialLinks?.whatsapp),
            showCall: Boolean(derivedPhone),
            showSearch: false,
            customFields,
          }
        : {
            heading: meta.label,
            subheading: meta.purpose,
            badge: meta.category.toUpperCase(),
            items: initialItems,
            customFields,
          },
    };

    const nextSections = [...activePage.sections];
    let targetIdx = typeof atIndex === "number" ? atIndex : insertAtIndex;
    if (isHeaderType && targetIdx === null) {
      const announcementIdx = nextSections.findIndex((s) => s.typeKey === "announcement_bar");
      targetIdx = announcementIdx !== -1 ? announcementIdx + 1 : 0;
    }
    if (typeof targetIdx === "number" && targetIdx >= 0 && targetIdx <= nextSections.length) {
      nextSections.splice(targetIdx, 0, newSection);
    } else {
      nextSections.push(newSection);
    }

    pushConfig((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePageId
          ? {
            ...p,
            sections: nextSections,
          }
          : p
      ),
    }));

    setEditingSectionId(newSection.id);
    setShowAddSectionModal(false);
    setInsertAtIndex(null);
  }

  // Move section position
  function moveSection(index: number, direction: "up" | "down") {
    if (!activePage) return;
    const nextSections = [...activePage.sections];
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= nextSections.length) return;

    const temp = nextSections[index];
    nextSections[index] = nextSections[targetIndex];
    nextSections[targetIndex] = temp;

    pushConfig((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === activePageId ? { ...p, sections: nextSections } : p)),
    }));
  }

  function reorderSections(fromIndex: number, toIndex: number) {
    if (!activePage || fromIndex === toIndex) return;
    const nextSections = [...activePage.sections];
    if (fromIndex < 0 || fromIndex >= nextSections.length || toIndex < 0 || toIndex >= nextSections.length) return;
    const [removed] = nextSections.splice(fromIndex, 1);
    nextSections.splice(toIndex, 0, removed);
    pushConfig((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === activePageId ? { ...p, sections: nextSections } : p)),
    }));
    setEditingSectionId(removed.id);
  }

  function handleSectionDoubleClick(e: React.MouseEvent, section: SectionInstance) {
    e.stopPropagation();
    const target = e.target as HTMLElement;
    if (
      target.closest("button") ||
      target.closest("input") ||
      target.closest("select") ||
      target.closest("textarea")
    ) {
      return;
    }

    const fieldAttr =
      target.getAttribute("data-inline-field") ||
      target.closest("[data-inline-field]")?.getAttribute("data-inline-field");
    let detectedField: "heading" | "subheading" | "badge" = "heading";
    let initialVal = section.content.heading || "";

    if (
      fieldAttr === "badge" ||
      target.innerText?.trim() === section.content.badge?.trim() ||
      target.closest(".render-badge")
    ) {
      detectedField = "badge";
      initialVal = section.content.badge || "";
    } else if (
      fieldAttr === "subheading" ||
      target.tagName === "P" ||
      target.innerText?.trim() === section.content.subheading?.trim()
    ) {
      detectedField = "subheading";
      initialVal = section.content.subheading || "";
    } else {
      detectedField = "heading";
      initialVal = section.content.heading || "";
    }

    setEditingSectionId(section.id);
    setInlineEditingState({
      sectionId: section.id,
      field: detectedField,
      value: initialVal,
    });
  }

  function saveInlineText() {
    if (!inlineEditingState || !activePage) return;
    const { sectionId, field, value } = inlineEditingState;
    const sec = activePage.sections.find((s) => s.id === sectionId);
    if (!sec) return;
    updateSection(sectionId, {
      content: {
        ...sec.content,
        [field]: value,
      },
    });
    setInlineEditingState(null);
  }

  function moveContentItem(sectionId: string, itemIdx: number, direction: "up" | "down") {
    const sec = activePage?.sections.find((s) => s.id === sectionId);
    if (!sec || !sec.content.items) return;
    const targetIdx = direction === "up" ? itemIdx - 1 : itemIdx + 1;
    if (targetIdx < 0 || targetIdx >= sec.content.items.length) return;
    const next = [...sec.content.items];
    const temp = next[itemIdx];
    next[itemIdx] = next[targetIdx];
    next[targetIdx] = temp;
    updateSection(sectionId, { content: { ...sec.content, items: next } });
  }

  function transferItemToSection(fromSectionId: string, toSectionId: string, itemIdx: number) {
    const fromSec = activePage?.sections.find((s) => s.id === fromSectionId);
    const toSec = activePage?.sections.find((s) => s.id === toSectionId);
    if (!fromSec || !toSec || !fromSec.content.items) return;
    const itemToMove = fromSec.content.items[itemIdx];
    const nextFromItems = fromSec.content.items.filter((_, idx) => idx !== itemIdx);
    const nextToItems = [...(toSec.content.items || []), itemToMove];
    pushConfig((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePageId
          ? {
            ...p,
            sections: p.sections.map((s) =>
              s.id === fromSectionId
                ? { ...s, content: { ...s.content, items: nextFromItems } }
                : s.id === toSectionId
                  ? { ...s, content: { ...s.content, items: nextToItems } }
                  : s
            ),
          }
          : p
      ),
    }));
  }

  function moveSectionToPage(sectionId: string, targetPageId: string) {
    const sectionToMove = activePage?.sections.find((s) => s.id === sectionId);
    if (!sectionToMove || targetPageId === activePageId) return;
    pushConfig((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => {
        if (p.id === activePageId) {
          return { ...p, sections: p.sections.filter((s) => s.id !== sectionId) };
        }
        if (p.id === targetPageId) {
          return { ...p, sections: [...p.sections, sectionToMove] };
        }
        return p;
      }),
    }));
    setEditingSectionId(null);
  }

  // Page Management
  function addPageFromTemplate(templateId: string) {
    const tpl = STANDARD_PAGE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const pageId = `${tpl.id}_${newId("pg")}`;
    const newSections: SectionInstance[] = tpl.defaultSectionKeys.map((key) => {
      const meta = SECTION_LIBRARY.find((s) => s.typeKey === key);
      return {
        id: newId(`sec-${key}`),
        typeId: meta?.typeId || 1,
        typeKey: key,
        variant: meta?.defaultVariant || "standard",
        enabled: true,
        styles: {
          backgroundType: "color",
          backgroundColor: "#ffffff",
          textColor: "#1C1C1C",
          paddingY: "normal",
          borderRadius: "none",
          animation: "fade-up",
          containerWidth: "standard",
          headingSize: "lg",
        },
        content: {
          heading: meta?.label || key.replace(/_/g, " "),
          subheading: meta?.purpose || "",
          badge: tpl.title.toUpperCase(),
        },
      };
    });

    const newPage: PageInstance = {
      id: pageId,
      slug: tpl.slug || tpl.id,
      title: tpl.title,
      priority: tpl.priority,
      enabled: true,
      sections: newSections,
    };

    pushConfig((prev) => ({
      ...prev,
      pages: [...prev.pages, newPage],
    }));
    setActivePageId(newPage.id);
    setShowAddPageModal(false);
  }

  function removePage(pageId: string) {
    if (config.pages.length <= 1) {
      alert("A website must contain at least 1 page.");
      return;
    }
    if (confirm("Are you sure you want to delete this page and all its sections?")) {
      const remaining = config.pages.filter((p) => p.id !== pageId);
      pushConfig((prev) => ({ ...prev, pages: remaining }));
      if (activePageId === pageId) {
        setActivePageId(remaining[0]?.id || "home");
        setEditingSectionId(null);
      }
    }
  }

  function renamePage(pageId: string, newTitle: string) {
    pushConfig((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === pageId ? { ...p, title: newTitle } : p)),
    }));
  }

  function addNewCustomPage(name: string, slug: string) {
    const pageId = `page_${newId("pg")}`;
    const newPage: PageInstance = {
      id: pageId,
      title: name,
      slug: slug.startsWith("/") ? slug.slice(1) : slug,
      priority: "Optional",
      enabled: true,
      sections: [
        {
          id: newId("sec-hero"),
          typeId: 13,
          typeKey: "hero_banner",
          variant: "split",
          enabled: true,
          styles: {
            backgroundType: "color",
            backgroundColor: "#ffffff",
            textColor: "#1C1C1C",
            paddingY: "normal",
            containerWidth: "standard",
            headingSize: "lg",
          },
          content: {
            heading: name,
            subheading: `Welcome to the ${name} page. Explore our collection.`,
            badge: "NEW PAGE",
          },
        },
      ],
    };
    pushConfig((prev) => ({
      ...prev,
      pages: [...prev.pages, newPage],
    }));
    setActivePageId(newPage.id);
  }

  function insertElementIntoSection(sectionId: string, elementType: string) {
    const targetSection = activePage?.sections.find((s) => s.id === sectionId);
    if (!targetSection) return;
    if (elementType === "cta_button") {
      const newBtn: CtaButton = {
        id: newId("btn"),
        label: "New Action",
        href: "#cart",
        variant: "primary",
      };
      updateSection(sectionId, {
        content: {
          ...targetSection.content,
          ctaButtons: [...(targetSection.content.ctaButtons || []), newBtn],
        },
      });
    } else {
      const newItem = {
        title: "New Highlighted Item",
        badge: "Featured",
        detail: "Premium craft item specification",
        price: "₹1,499",
        image: "/media/jewellery.jpg",
      };
      updateSection(sectionId, {
        content: {
          ...targetSection.content,
          items: [...(targetSection.content.items || []), newItem],
        },
      });
    }
  }

  // CTA Button Management
  function addCtaButton(sectionId: string) {
    if (!editingSection) return;
    const newBtn: CtaButton = {
      id: newId("btn"),
      label: "Enquire on WhatsApp",
      href: config.socialLinks?.whatsapp || "https://wa.me/919822001101",
      variant: "whatsapp",
    };
    updateSection(sectionId, {
      content: {
        ...editingSection.content,
        ctaButtons: [...(editingSection.content.ctaButtons || []), newBtn],
      },
    });
  }

  function removeCtaButton(sectionId: string, buttonId: string) {
    if (!editingSection) return;
    updateSection(sectionId, {
      content: {
        ...editingSection.content,
        ctaButtons: (editingSection.content.ctaButtons || []).filter((b) => b.id !== buttonId),
      },
    });
  }

  // Content Items Management
  function addContentItem(sectionId: string) {
    if (!editingSection) return;
    const newItem = {
      title: "New Featured Item",
      desc: "Detailed description of this offering or specification highlight.",
      image: "/media/jewellery.jpg",
      price: "₹4,500",
    };
    updateSection(sectionId, {
      content: {
        ...editingSection.content,
        items: [...(editingSection.content.items || []), newItem],
      },
    });
  }

  function removeContentItem(sectionId: string, itemIdx: number) {
    if (!editingSection) return;
    const nextItems = [...(editingSection.content.items || [])];
    nextItems.splice(itemIdx, 1);
    updateSection(sectionId, {
      content: {
        ...editingSection.content,
        items: nextItems,
      },
    });
  }

  // Delete section
  function removeSection(id: string) {
    if (!activePage) return;
    pushConfig((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === activePageId
          ? {
            ...p,
            sections: p.sections.filter((s) => s.id !== id),
          }
          : p
      ),
    }));
    if (editingSectionId === id) setEditingSectionId(null);
  }

  // Duplicate / Copy any section
  function duplicateSection(sectionId: string) {
    if (!activePage) return;
    const targetIdx = activePage.sections.findIndex((s) => s.id === sectionId);
    if (targetIdx === -1) return;
    const original = activePage.sections[targetIdx];
    const cloned: SectionInstance = {
      ...JSON.parse(JSON.stringify(original)),
      id: newId(`sec-${original.typeKey}`),
      content: {
        ...JSON.parse(JSON.stringify(original.content)),
        heading: original.content.heading
          ? `${original.content.heading} (Copy)`
          : `${original.typeKey.replace(/_/g, " ")} (Copy)`,
      },
    };
    const nextSections = [...activePage.sections];
    nextSections.splice(targetIdx + 1, 0, cloned);
    pushConfig((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === activePageId ? { ...p, sections: nextSections } : p)),
    }));
    setEditingSectionId(cloned.id);
  }

  const hasUnsavedDev = hasUncommittedChanges(config);
  const hasPendingProdRelease =
    hasUnsavedDev || hasEnvDiff(config, "dev", "prod") || hasEnvDiff(config, "uat", "prod");

  // Save changes to target environment ("dev" checkpoint by default so PROD stays untouched)
  async function persistVersionedConfig(nextWorkingConfig: WebsiteConfig, statusLabel: string) {
    setSaving(true);
    setSaveStatus(null);
    try {
      setConfig(nextWorkingConfig);
      const serverPayload = prepareServerPayloadForSave(
        nextWorkingConfig,
        state.account?.name || config.businessName
      );
      const res = await onSave(serverPayload);
      setSaveStatus(res.ok ? statusLabel : res.message);
      return res;
    } catch {
      setSaveStatus("Failed to save checkpoint.");
      return { ok: false, message: "Failed to save checkpoint." };
    } finally {
      setSaving(false);
    }
  }

  async function handleCommitCheckpoint(message?: string, targetEnv: WebsiteEnvironment = "dev") {
    const { nextWorkingConfig, checkpoint } = commitWorkingDraft(config, {
      message,
      targetEnv,
      author: state.account?.name || config.businessName,
    });
    const label =
      targetEnv === "prod"
        ? `Deployed ${checkpoint.shortHash} live to PROD ✓`
        : targetEnv === "uat"
          ? `Staged ${checkpoint.shortHash} to UAT`
          : `Saved DEV checkpoint #${checkpoint.number} (${checkpoint.shortHash})`;
    return persistVersionedConfig(nextWorkingConfig, label);
  }

  async function handlePromoteEnvironment(fromEnv: WebsiteEnvironment, toEnv: WebsiteEnvironment) {
    const nextWorkingConfig = promoteEnvironmentSnapshot(
      config,
      fromEnv,
      toEnv,
      state.account?.name || config.businessName
    );
    return persistVersionedConfig(
      nextWorkingConfig,
      `Promoted ${fromEnv.toUpperCase()} → ${toEnv.toUpperCase()} ✓`
    );
  }

  function handleCheckoutCheckpoint(checkpointId: string) {
    const checkedOut = checkoutCheckpointToWorking(config, checkpointId);
    const cp = checkedOut.versioning?.checkpoints.find((c) => c.id === checkpointId);
    setConfig(checkedOut);
    setHistory((prev) => [...prev.slice(0, historyIndex + 1), checkedOut].slice(-25));
    setHistoryIndex((prev) => Math.min(prev + 1, 24));
    setShowVersioningModal(false);
    setSaveStatus(cp ? `Checked out #${cp.number} (${cp.shortHash}) into Studio` : "Checked out checkpoint");
  }

  async function handleDeployCheckpointToEnv(
    checkpointId: string,
    targetEnv: WebsiteEnvironment
  ) {
    const nextWorkingConfig = deployCheckpointToEnv(
      config,
      checkpointId,
      targetEnv,
      state.account?.name || config.businessName
    );
    const cp = nextWorkingConfig.versioning?.checkpoints.find((c) => c.id === checkpointId);
    return persistVersionedConfig(
      nextWorkingConfig,
      `Restored ${cp?.shortHash || "checkpoint"} to ${targetEnv.toUpperCase()}`
    );
  }

  // Default Save button -> Saves checkpoint in DEV without touching PROD
  async function handleSave() {
    return handleCommitCheckpoint(undefined, "dev");
  }

  // Publish button -> Deploys working changes live to PROD
  async function handlePublishProd() {
    return handleCommitCheckpoint("Publish Studio updates to PROD", "prod");
  }

  // Save latest DEV checkpoint first, then open DEV preview URL (?env=dev) without changing live PROD
  async function handleSaveAndPreview() {
    if (!publicUrl) return;
    const previewWin = window.open("", "_blank");
    await handleSave();
    const devPreviewUrl = `${publicUrl}${publicUrl.includes("?") ? "&" : "?"}env=dev`;
    if (previewWin) {
      previewWin.location.href = devPreviewUrl;
    } else {
      window.open(devPreviewUrl, "_blank", "noopener,noreferrer");
    }
  }

  // Shared Live Canvas Renderer used across Advanced and Quick/Themes modes
  function renderLiveCanvasSections() {
    if (!activePage) return null;

    const hasExplicitPageHeader = activePage.sections.some(
      (s) => (s.typeKey === "main_header" || s.typeKey === "desktop_nav" || s.typeKey === "mobile_nav") && s.enabled
    );

    const globalHeaderSec = !hasExplicitPageHeader
      ? config.pages
          .flatMap((p) => p.sections)
          .find((s) => (s.typeKey === "main_header" || s.typeKey === "desktop_nav" || s.typeKey === "mobile_nav") && s.enabled)
      : undefined;

    const resolvedHeaderSection: SectionInstance = globalHeaderSec || {
      id: "studio-fallback-header-preview",
      typeId: 2,
      typeKey: "main_header",
      variant: "standard",
      enabled: true,
      content: {
        brandName: config.businessName || "Boutique Store",
        subtitle: storeSubtitle || "",
        showCart: true,
        showWhatsApp: Boolean(config.socialLinks?.whatsapp),
        showCall: Boolean(resolvedPhone),
        showSearch: false,
      },
      styles: {
        backgroundType: "color",
        backgroundColor: "#ffffff",
        textColor: "#1C1C1C",
        paddingY: "compact",
        sticky: isCanvasEditing ? false : true,
      },
    };

    return (
      <LayoutXRayProvider
        value={{
          enabled: Boolean(isCanvasEditing && showLayoutGuides),
          activeSectionId: editingSectionId,
          selectedTargetKey: editingSectionId ? selectedTargetBySection[editingSectionId] || "section" : "section",
          onSelectSlot: (secId, targetKey) => {
            setEditingSectionId(secId);
            setSelectedTargetBySection((prev) => ({ ...prev, [secId]: targetKey }));
          },
        }}
      >
      <div
        className={`min-h-[600px] divide-y divide-[#f4ece1] ${
          config.theme?.fontHeading === "serif"
            ? "font-serif"
            : config.theme?.fontHeading === "mono"
              ? "font-mono"
              : "font-sans"
        }`}
      >
        {!hasExplicitPageHeader ? (
          <div className={isCanvasEditing ? "relative border-b border-zinc-200" : ""}>
            {isCanvasEditing && (
              <div className="bg-zinc-100/90 border-b border-zinc-200 px-3 py-1 flex items-center justify-between text-[10px] text-zinc-600">
                <span className="font-semibold">
                  {globalHeaderSec
                    ? "🔗 Global Storefront Navbar (synced from another page · matches Preview Live)"
                    : "🔗 Default Storefront Navbar (matches Preview Live)"}
                </span>
                <button
                  type="button"
                  onClick={() => addSectionFromLibrary("main_header")}
                  className="rounded-md bg-zinc-900 hover:bg-[#E23744] text-white px-2 py-0.5 font-bold transition cursor-pointer"
                >
                  ✎ Customize Navbar on This Page
                </button>
              </div>
            )}
            <SectionRenderer
              section={resolvedHeaderSection}
              socials={config.socialLinks}
              pages={config.pages}
              activePageId={activePageId}
              onSelectPage={(pageId) => {
                setActivePageId(pageId);
                setEditingSectionId(null);
              }}
              onOpenCart={() => setIsPreviewCartOpen(true)}
              cartCount={previewCartCount}
              shopName={config.businessName}
              phone={resolvedPhone}
              viewMode={viewMode}
            />
          </div>
        ) : null}

        {activePage.sections.map((section, idx) => (
          <CanvasSectionItem
            key={section.id}
            section={section}
            idx={idx}
            totalSections={activePage.sections.length}
            isSelected={editingSectionId === section.id}
            isDimmed={Boolean(isCanvasEditing && spotlightMode && editingSectionId && editingSectionId !== section.id)}
            isEditingMode={isCanvasEditing}
            viewMode={viewMode}
            socials={config.socialLinks}
            pages={config.pages}
            activePageId={activePageId}
            onSelectPage={(pageId) => {
              setActivePageId(pageId);
              setEditingSectionId(null);
            }}
            shopName={config.businessName}
            phone={resolvedPhone}
            cartCount={previewCartCount}
            onOpenCart={() => setIsPreviewCartOpen(true)}
            onAddToCart={handlePreviewAddToCart}
            draggedSectionIdx={draggedSectionIdx}
            dragOverSectionIdx={dragOverSectionIdx}
            inlineEditingState={inlineEditingState}
            onSelect={(id) => setEditingSectionId(id)}
            onMove={(index, dir) => moveSection(index, dir)}
            onReorder={(fromIdx, toIdx) => reorderSections(fromIdx, toIdx)}
            onDuplicate={(id) => duplicateSection(id)}
            onToggleVisibility={(id) => toggleSectionVisibility(id)}
            onDelete={(id) => {
              if (confirm("Delete this section?")) removeSection(id);
            }}
            onInsertAfter={() => {
              setInsertAtIndex(idx + 1);
              setShowAddSectionModal(true);
            }}
            onSetDraggedIdx={(index) => setDraggedSectionIdx(index)}
            onSetDragOverIdx={(index) => setDragOverSectionIdx(index)}
            onStartInlineEdit={(field, initialVal) => {
              setEditingSectionId(section.id);
              setInlineEditingState({ sectionId: section.id, field, value: initialVal });
            }}
            onCloseInlineEdit={() => setInlineEditingState(null)}
            onSaveInlineText={saveInlineText}
            onUpdateInlineValue={(val) => {
              if (inlineEditingState) setInlineEditingState({ ...inlineEditingState, value: val });
            }}
            onDoubleClick={(e) => handleSectionDoubleClick(e, section)}
            onAiPolish={() => {
              if (!inlineEditingState) return;
              const ai = generateAiCopy(
                section.typeKey,
                section.content.heading || "",
                section.content.subheading || "",
                config.industry || "general"
              );
              if (inlineEditingState.field === "heading") {
                setInlineEditingState({ ...inlineEditingState, value: ai.heading });
              } else if (inlineEditingState.field === "subheading") {
                setInlineEditingState({ ...inlineEditingState, value: ai.subheading });
              } else if (inlineEditingState.field === "badge") {
                setInlineEditingState({ ...inlineEditingState, value: ai.badge });
              }
            }}
          />
        ))}
      </div>
      </LayoutXRayProvider>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#F8F8F8]">
      {/* STUDIO TOP HEADER */}
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white px-5 py-3 shadow-2xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href={isHostWebsite ? "/host" : "/sell"}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-semibold text-zinc-700 transition"
              title={isHostWebsite ? "Return to Host Desk" : "Return to Stall Hub"}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>{isHostWebsite ? "Host Desk" : "Stall Hub"}</span>
            </Link>

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#CB202D] to-[#E23744] text-white shadow-sm shadow-red-200">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-xs font-extrabold tracking-wider text-zinc-900 uppercase">
                  OFFICIAL <span className="text-[#E23744]">{isHostWebsite ? "EVENT WEBSITE" : "STOREFRONT"}</span>
                </span>
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-600 uppercase border border-zinc-200">
                  {config.industry}
                </span>
                <span
                  className="w-1.5 h-1.5 rounded-full bg-emerald-500"
                  title={isHostWebsite ? "Connected to Live Host Organization" : "Connected to Live Stall"}
                />
              </div>
              <p className="font-display text-base font-bold text-zinc-900 leading-tight">
                {config.businessName}
              </p>
            </div>
          </div>

          {/* View Mode Toggle + Zoom + Undo/Redo + Action Buttons */}
          <div className="flex items-center gap-2">
            {/* Templates & Save as Template */}
            <div className="flex items-center gap-1 border-r border-zinc-200 pr-2 mr-1">
              <button
                type="button"
                onClick={() => setShowTemplatesModal(true)}
                className="px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-bold text-zinc-800 transition cursor-pointer"
                title="Browse & Switch Website Templates"
              >
                Templates
              </button>
              <button
                type="button"
                onClick={() => {
                  setSaveTemplateName(`${config.businessName} Template`);
                  setSaveTemplateOpen(true);
                }}
                className="hidden lg:inline-flex px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-semibold text-zinc-700 transition cursor-pointer"
                title="Save current site as reusable template"
              >
                + Save Template
              </button>
            </div>

            {/* History Controls (Undo / Redo) */}
            <div className="flex items-center gap-1 border-r border-zinc-200 pr-2 mr-1">
              <button
                type="button"
                onClick={handleUndo}
                disabled={historyIndex <= 0}
                className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 disabled:opacity-30 disabled:pointer-events-none text-zinc-700 transition"
                title="Undo (Ctrl+Z)"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a5 5 0 015 5v2m0 0l-4-4m4 4l4-4" />
                </svg>
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={historyIndex >= history.length - 1}
                className="p-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 disabled:opacity-30 disabled:pointer-events-none text-zinc-700 transition"
                title="Redo (Ctrl+Y)"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 10H11a5 5 0 00-5 5v2m0 0l4-4m-4 4l-4-4" />
                </svg>
              </button>
            </div>

            {/* Viewport Controls: Desktop, Tablet (768px), Mobile (390px) */}
            <div className="hidden sm:flex rounded-xl bg-[#F4F4F5] p-1 text-xs font-bold items-center">
              <button
                type="button"
                onClick={() => setViewMode("desktop")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition ${viewMode === "desktop" ? "bg-white text-[#1C1C1C] shadow-2xs" : "text-[#71717A] hover:text-black"
                  }`}
                title="Desktop (Full Width)"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("tablet")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition ${viewMode === "tablet" ? "bg-white text-[#1C1C1C] shadow-2xs" : "text-[#71717A] hover:text-black"
                  }`}
                title="Tablet (768px iPad)"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                <span>Tablet</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("mobile")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition ${viewMode === "mobile" ? "bg-white text-[#1C1C1C] shadow-2xs" : "text-[#71717A] hover:text-black"
                  }`}
                title="Mobile (390px iPhone)"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                <span>Mobile</span>
              </button>
            </div>

            {/* Canvas Zoom Controls */}
            <div className="hidden md:flex items-center gap-1 bg-[#F4F4F5] p-1 rounded-xl text-xs font-bold text-zinc-700">
              <span className="text-[10px] text-zinc-400 uppercase px-1">Zoom:</span>
              {[100, 85, 75, 50].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setCanvasZoom(z)}
                  className={`px-2 py-1 rounded-lg text-[11px] transition ${canvasZoom === z ? "bg-white text-zinc-900 shadow-2xs" : "text-zinc-500 hover:text-zinc-900"
                    }`}
                >
                  {z === 50 ? "Fit" : `${z}%`}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowVersioningModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-zinc-50 px-3 py-2 text-xs font-bold text-[#1C1C1C] hover:bg-zinc-100 cursor-pointer"
              title="Open DEV / UAT / PROD pipeline & Git checkpoints"
            >
              <span className={`h-2 w-2 rounded-full ${hasUnsavedDev ? "bg-amber-500 animate-pulse" : hasPendingProdRelease ? "bg-sky-500" : "bg-emerald-500"}`} />
              <span>DEV · {config.versioning?.environments?.dev?.shortHash || "draft"}</span>
              {hasPendingProdRelease && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-800">
                  UAT/PROD Pending
                </span>
              )}
            </button>

            {publicUrl ? (
              <button
                type="button"
                onClick={handleSaveAndPreview}
                disabled={saving}
                className="rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-bold text-[#1C1C1C] hover:bg-[#F8F8F8] cursor-pointer disabled:opacity-60"
                title="Commit DEV checkpoint & open unpublished DEV preview"
              >
                Preview DEV ↗
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 px-3.5 py-2 text-xs font-bold shadow-xs disabled:opacity-60 cursor-pointer"
              title="Save checkpoint to DEV without updating live PROD website"
            >
              {saving ? "Saving..." : "Save Checkpoint"}
            </button>

            <button
              type="button"
              onClick={handlePublishProd}
              disabled={saving}
              className={`${btnAccent} px-4 py-2 text-xs font-bold shadow-xs`}
              title="Deploy latest changes live to original PROD website"
            >
              {saving ? "Deploying…" : "Deploy PROD ✓"}
            </button>
          </div>
        </div>
      </header>

      {/* STUDIO MODE SWITCHER & QUICK ACTIONS BANNER */}
      <div className="border-b border-[#E4E4E7] bg-white px-5 py-2.5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold text-[#52525B]">Studio Mode:</span>
            <div className="flex rounded-xl bg-[#F8F8F8] p-1 border border-[#E4E4E7] text-xs font-bold">
              <button
                type="button"
                onClick={() => setStudioMode("quick")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${studioMode === "quick"
                  ? "bg-[#1C1C1C] text-white shadow-2xs"
                  : "text-[#52525B] hover:text-[#1C1C1C]"
                  }`}
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span>Quick Setup</span>
                <span className="rounded bg-emerald-500/20 px-1 py-0.2 text-[9px] font-extrabold text-emerald-700 uppercase">
                  Simple
                </span>
              </button>
              <button
                type="button"
                onClick={() => setStudioMode("advanced")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${studioMode === "advanced"
                  ? "bg-[#1C1C1C] text-white shadow-2xs"
                  : "text-[#52525B] hover:text-[#1C1C1C]"
                  }`}
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
                <span>75-Section Studio</span>
                <span className="text-[10px] text-stone-400 font-normal">(Power Controls)</span>
              </button>
              <button
                type="button"
                onClick={() => setStudioMode("themes")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${studioMode === "themes"
                  ? "bg-[#1C1C1C] text-white shadow-2xs"
                  : "text-[#52525B] hover:text-[#1C1C1C]"
                  }`}
              >
                <svg className="h-3.5 w-3.5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
                <span>Global Styling &amp; Themes</span>
                <span className="rounded bg-amber-500/20 px-1 py-0.2 text-[9px] font-extrabold text-amber-700 uppercase">
                  Design
                </span>
              </button>
            </div>

            {/* QUICK ACTIONS FOR LIVE STALL / EVENT WEBSITE */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSyncLiveBusinessData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/30 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition shadow-2xs"
                title={
                  isHostWebsite
                    ? "Automatically sync live flea markets and festival schedule from your host desk"
                    : "Automatically sync products, categories, and contact info from your live stall"
                }
              >
                <svg className="h-3.5 w-3.5 text-emerald-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>{isHostWebsite ? "Sync Flea Market Events" : "Sync Stall Catalogue"}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowBrandKitModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 transition shadow-2xs"
                title={isHostWebsite ? "Configure event host brand colors, fonts and logo" : "Configure stall brand colors, fonts and logo"}
              >
                <svg className="h-3.5 w-3.5 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
                <span>{isHostWebsite ? "Event Brand Kit" : "Storefront Brand Kit"}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#71717A]">
            <span className="font-semibold">{config.pages.length} Pages</span>
            <span>·</span>
            <span>{activePage?.sections.length || 0} Sections on Page</span>
            <span>·</span>
            <span className="text-emerald-700 font-bold">✓ Live Sync Active</span>
          </div>
        </div>
      </div>

      {saveStatus ? (
        <div className="bg-[#f0fbf5] border-b border-[#b2e5c8] px-5 py-2.5 text-center text-xs font-bold text-[#1f7a4d] flex items-center justify-center gap-2">
          <span>✓ {saveStatus}</span>
          {publicUrl ? (
            <a
              href={publicUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-[#1f7a4d] px-3 py-0.5 text-[11px] font-bold text-white hover:brightness-110"
            >
              View Live Website ↗
            </a>
          ) : null}
        </div>
      ) : null}

      {/* WORKSPACE */}
      {studioMode === "advanced" ? (
        <div className="flex flex-1 w-full max-w-[1920px] mx-auto px-3 py-2.5 gap-3.5 items-stretch min-h-0 overflow-hidden">
          {/* 1. LEFT PANEL: SECTIONS, ELEMENTS, LAYERS, PAGES, ASSETS (300px) */}
          <aside className="w-[300px] shrink-0 h-full overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
            <StudioLeftPanel
              config={config}
              activePage={activePage}
              activePageId={activePageId}
              setActivePageId={setActivePageId}
              selectedSectionId={editingSectionId}
              selectedTargetKey={editingSectionId ? selectedTargetBySection[editingSectionId] || "section" : "section"}
              onSelectTarget={(targetKey) => {
                if (!editingSectionId) return;
                setSelectedTargetBySection((prev) => ({ ...prev, [editingSectionId]: targetKey }));
              }}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              showLayoutGuides={showLayoutGuides}
              onToggleLayoutGuides={() => setShowLayoutGuides((p) => !p)}
              onSelectSection={(id) => setEditingSectionId(id)}
              onAddSection={(typeKey) => addSectionFromLibrary(typeKey)}
              onDuplicateSection={(id) => duplicateSection(id)}
              onDeleteSection={(id) => removeSection(id)}
              onToggleSectionEnabled={(id) => {
                const s = activePage?.sections.find((x) => x.id === id);
                if (s) updateSection(id, { enabled: !s.enabled });
              }}
              onToggleSectionLocked={(id) => {
                const s = activePage?.sections.find((x) => x.id === id);
                if (s) updateSection(id, { locked: !s.locked });
              }}
              onMoveSection={(id, dir) => {
                const idx = activePage?.sections.findIndex((s) => s.id === id) ?? -1;
                if (idx !== -1) moveSection(idx, dir);
              }}
              onReorderSections={(fromIdx, toIdx) => reorderSections(fromIdx, toIdx)}
              onAddPage={(name, slug) => addNewCustomPage(name, slug)}
              onDeletePage={(id) => removePage(id)}
              onUpdatePageSeo={(pageId, seo) => {
                pushConfig((prev) => ({
                  ...prev,
                  pages: prev.pages.map((p) => (p.id === pageId ? { ...p, ...seo } : p)),
                }));
              }}
              onInsertElementIntoSection={(secId, elType) => insertElementIntoSection(secId, elType)}
              onUpdateSection={updateSection}
              onSelectAsset={(url) => {
                const targetSec =
                  (editingSectionId ? activePage?.sections.find((x) => x.id === editingSectionId) : undefined) ||
                  activePage?.sections.find((x) => x.typeKey.includes("hero")) ||
                  activePage?.sections[0];
                if (targetSec) {
                  updateSection(targetSec.id, { content: { ...targetSec.content, mediaUrl: url } });
                }
              }}
            />
          </aside>

          {/* 2. CENTER PANEL: LIVE INTERACTIVE CANVAS VIEWPORT */}
          <main className="flex-1 min-w-0 h-full flex flex-col rounded-2xl border border-zinc-200 bg-zinc-100 overflow-hidden shadow-xs">
            <StudioCanvasToolbar
              viewMode={viewMode}
              setViewMode={setViewMode}
              canvasZoom={canvasZoom}
              setCanvasZoom={setCanvasZoom}
              canUndo={historyIndex > 0}
              canRedo={historyIndex < history.length - 1}
              onUndo={handleUndo}
              onRedo={handleRedo}
              spotlightMode={spotlightMode}
              setSpotlightMode={setSpotlightMode}
              showLayoutGuides={showLayoutGuides}
              setShowLayoutGuides={setShowLayoutGuides}
              isCanvasEditing={isCanvasEditing}
              setIsCanvasEditing={(val) => {
                setIsCanvasEditing(val);
                if (!val) setEditingSectionId(null);
              }}
              saveStatus={saveStatus}
              publicUrl={publicUrl}
              isSaving={saving}
              hasUnsavedDevChanges={hasUnsavedDev}
              onSave={handleSave}
              onPublishProd={handlePublishProd}
              onOpenCheckpoints={() => setShowVersioningModal(true)}
              onSaveAndPreview={handleSaveAndPreview}
            />

            <div className="flex-1 min-w-0 h-full overflow-y-auto overflow-x-auto p-4 flex flex-col items-center">
              {/* Zoom scaling wrapper */}
              <div
                className="w-full flex justify-center transition-all duration-300 py-2"
                style={{
                  transform: canvasZoom !== 100 ? `scale(${canvasZoom / 100})` : undefined,
                  transformOrigin: "top center",
                }}
              >
                <div
                  className={`bg-white transition-all duration-300 ${viewMode === "mobile"
                    ? "w-[390px] rounded-[44px] border-[12px] border-zinc-900 shadow-2xl overflow-hidden ring-1 ring-zinc-800"
                    : viewMode === "tablet"
                      ? "w-[768px] rounded-[36px] border-[10px] border-zinc-800 shadow-2xl overflow-hidden ring-1 ring-zinc-700"
                      : "w-full max-w-full rounded-2xl border border-zinc-200 shadow-sm overflow-hidden"
                    }`}
                >
                  {/* Device Frame Notch for Mobile */}
                  {viewMode === "mobile" ? (
                    <div className="bg-zinc-900 pt-2 pb-1.5 px-6 flex items-center justify-between text-[11px] text-zinc-300 font-semibold select-none">
                      <span>9:41</span>
                      <div className="w-24 h-4 bg-black rounded-full flex items-center justify-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-zinc-800" />
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-900/60" />
                      </div>
                      <div className="flex items-center gap-1">
                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zm6-4a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zm6-3a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                        </svg>
                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 2a8 8 0 100 16 8 8 0 000-16zm-1 4a1 1 0 112 0v5a1 1 0 01-2 0V6zm1 9a1.25 1.25 0 100-2.5 1.25 1.25 0 000 2.5z" clipRule="evenodd" />
                        </svg>
                      </div>
                    </div>
                  ) : null}

                  {/* Mocked Browser Header */}
                  <div className="flex items-center justify-between border-b border-[#E4E4E7] bg-[#F8F8F8] px-4 py-2 text-xs text-[#71717A] gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-white px-3 py-1 font-mono text-[11px] text-[#1C1C1C] shadow-2xs border border-zinc-200">
                        https://gate.market/{activePage?.slug || ""}
                      </span>
                      <span className="text-[10px] font-bold text-zinc-400 hidden sm:inline">
                        {activePage?.title || "Home"} · {viewMode === "desktop" ? "Desktop" : viewMode === "tablet" ? "768px Tablet" : "390px Mobile"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCanvasEditing(!isCanvasEditing);
                          if (isCanvasEditing) setEditingSectionId(null);
                        }}
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold border transition cursor-pointer ${
                          isCanvasEditing
                            ? "bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50"
                            : "bg-emerald-600 text-white border-emerald-700 shadow-2xs"
                        }`}
                      >
                        {isCanvasEditing ? "✏️ Editing ON" : "▶ Interactive Preview"}
                      </button>
                    </div>
                  </div>

                  {/* LIVE RENDERED PAGE SECTIONS */}
                  {renderLiveCanvasSections()}
                </div>
              </div>
            </div>
          </main>

          {/* 3. RIGHT PANEL: CONTEXTUAL PROPERTY INSPECTOR (360px) */}
          <aside className="w-[360px] shrink-0 h-full overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
            <StudioPropertyInspector
              config={config}
              setConfig={setConfig}
              activePage={activePage}
              editingSection={editingSection}
              onClose={() => setEditingSectionId(null)}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              controlledTargetKey={editingSectionId ? selectedTargetBySection[editingSectionId] || "section" : "section"}
              onSelectTargetKey={(nextKey) => {
                if (!editingSectionId) return;
                setSelectedTargetBySection((prev) => ({ ...prev, [editingSectionId]: nextKey }));
              }}
              updateSection={updateSection}
              deleteSection={removeSection}
              moveContentItem={moveContentItem}
              transferItemToSection={transferItemToSection}
              moveSectionToPage={moveSectionToPage}
            />
          </aside>
        </div>
      ) : (
        <div className="flex flex-1 flex-col lg:flex-row max-w-[1700px] mx-auto w-full px-3 py-2.5 gap-5 items-stretch min-h-0 overflow-hidden">
          {/* LEFT SIDEBAR: PROPERTIES & SECTIONS LIST (440px INDEPENDENT SCROLL) */}
          <aside className="w-full lg:w-[440px] shrink-0 h-full overflow-y-auto pr-1 pb-28 space-y-4 scroll-smooth">
            {studioMode === "quick" ? (
              <div className="space-y-4">
                {/* Quick 1: Store & Industry Preset */}
                <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                      1. Brand &amp; Industry Preset
                    </label>
                    <span className="rounded bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600">
                      {config.industry.toUpperCase()}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                    {[
                      {
                        id: "jewellery",
                        label: "Jewellery",
                        desc: "Gold, silver, purity",
                        icon: (
                          <svg className="h-4 w-4 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                          </svg>
                        ),
                      },
                      {
                        id: "fashion",
                        label: "Apparel & Fashion",
                        desc: "Garments & lookbook",
                        icon: (
                          <svg className="h-4 w-4 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                          </svg>
                        ),
                      },
                      {
                        id: "retail",
                        label: "Retail & Gourmet",
                        desc: "Provisions & organic",
                        icon: (
                          <svg className="h-4 w-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                        ),
                      },
                      {
                        id: "general_commerce",
                        label: "Artisan Commerce",
                        desc: "Catalog showcase",
                        icon: (
                          <svg className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                          </svg>
                        ),
                      },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleIndustryChange(item.id as CommerceIndustry)}
                        className={`rounded-xl border p-2 text-left transition ${config.industry === item.id
                          ? "border-[#E23744] bg-[#FEF2F2] text-[#E23744] ring-1 ring-[#E23744]"
                          : "border-[#E4E4E7] bg-white text-[#1C1C1C] hover:bg-[#F8F8F8]"
                          }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold">
                          {item.icon}
                          <span>{item.label}</span>
                        </div>
                        <p className="text-[10px] text-[#71717A] font-normal mt-0.5">{item.desc}</p>
                      </button>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-stone-100 space-y-2">
                    <div>
                      <label className="text-[11px] font-bold text-[#52525B]">Business / Stall Name</label>
                      <input
                        className="mt-1 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-bold text-[#1C1C1C] focus:border-[#E23744] focus:outline-none"
                        value={config.businessName}
                        onChange={(e) => setConfig({ ...config, businessName: e.target.value })}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-bold text-[#52525B]">WhatsApp (10 digits)</label>
                        <input
                          className="mt-1 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs text-[#1C1C1C] focus:border-[#E23744] focus:outline-none"
                          placeholder="9822001101"
                          value={config.socialLinks?.whatsapp ? config.socialLinks.whatsapp.replace(/[^0-9]/g, "").slice(-10) : ""}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/[^0-9]/g, "");
                            setConfig({
                              ...config,
                              socialLinks: {
                                ...config.socialLinks,
                                whatsapp: digits ? `https://wa.me/91${digits}` : "",
                              },
                            });
                          }}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-[#52525B]">Instagram Handle</label>
                        <input
                          className="mt-1 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs text-[#1C1C1C] focus:border-[#E23744] focus:outline-none"
                          placeholder="@mystall"
                          value={config.socialLinks?.instagram || ""}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              socialLinks: { ...config.socialLinks, instagram: e.target.value },
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick 2: Announcement Bar */}
                {(() => {
                  const annSec = activePage?.sections.find((s) => s.typeKey === "announcement_bar");
                  if (!annSec) return null;
                  return (
                    <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                          2. Top Announcement Bar
                        </label>
                        <button
                          type="button"
                          onClick={() => updateSection(annSec.id, { enabled: !annSec.enabled })}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${annSec.enabled ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-600"
                            }`}
                        >
                          {annSec.enabled ? "Active ✓" : "Hidden"}
                        </button>
                      </div>
                      {annSec.enabled ? (
                        <input
                          className="w-full rounded-xl border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs text-[#1C1C1C] focus:border-[#E23744] focus:outline-none"
                          value={String(annSec.content.heading || "")}
                          onChange={(e) =>
                            updateSection(annSec.id, {
                              content: { ...annSec.content, heading: e.target.value },
                            })
                          }
                          placeholder="e.g. Free Delivery on all orders above ₹999 · Use code FESTIVE10"
                        />
                      ) : (
                        <p className="text-[11px] text-[#71717A] italic">Announcement banner is currently disabled.</p>
                      )}
                    </div>
                  );
                })()}

                {/* Quick 3: Hero Banner & Primary Action Button */}
                {(() => {
                  const heroSec = activePage?.sections.find(
                    (s) => s.typeKey === "hero_banner" || s.typeKey === "hero_slider"
                  );
                  if (!heroSec) return null;
                  const primaryBtn = heroSec.content.ctaButtons?.[0];
                  return (
                    <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs space-y-3">
                      <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                        3. Hero Banner &amp; Order CTA Button
                      </label>
                      <div className="space-y-2">
                        <div>
                          <label className="text-[11px] font-bold text-[#52525B]">Hero Headline</label>
                          <input
                            className="mt-1 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-bold text-[#1C1C1C] focus:border-[#E23744] focus:outline-none"
                            value={String(heroSec.content.heading || "")}
                            onChange={(e) =>
                              updateSection(heroSec.id, {
                                content: { ...heroSec.content, heading: e.target.value },
                              })
                            }
                            placeholder="e.g. Pure Artisanal Jewellery &amp; Master Handcraft"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-[#52525B]">Subheading / Tagline</label>
                          <input
                            className="mt-1 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs text-[#1C1C1C] focus:border-[#E23744] focus:outline-none"
                            value={String(heroSec.content.subheading || "")}
                            onChange={(e) =>
                              updateSection(heroSec.id, {
                                content: { ...heroSec.content, subheading: e.target.value },
                              })
                            }
                            placeholder="e.g. Ethically sourced gemstones handcrafted for generations"
                          />
                        </div>

                        <div className="pt-2 border-t border-stone-100 space-y-1.5">
                          <label className="text-[11px] font-bold text-[#52525B]">Primary Button Action</label>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                const newBtn: CtaButton = {
                                  id: primaryBtn?.id || newId("btn"),
                                  label: "Explore & Add to Bag",
                                  href: "#cart",
                                  variant: "primary",
                                };
                                updateSection(heroSec.id, {
                                  content: { ...heroSec.content, ctaButtons: [newBtn] },
                                });
                              }}
                              className={`rounded-xl border p-2 text-left transition ${primaryBtn?.href === "#cart"
                                ? "border-[#E23744] bg-[#FEF2F2] font-bold text-[#E23744]"
                                : "border-[#E4E4E7] text-[#1C1C1C]"
                                }`}
                            >
                              <div className="flex items-center gap-1.5 font-bold">
                                <svg className="h-3.5 w-3.5 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                                </svg>
                                <span>Open Bag Drawer</span>
                              </div>
                              <p className="text-[10px] text-[#71717A] font-normal">Direct in-place checkout</p>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                const newBtn: CtaButton = {
                                  id: primaryBtn?.id || newId("btn"),
                                  label: "Order on WhatsApp",
                                  href: config.socialLinks?.whatsapp || "https://wa.me/919822001101",
                                  variant: "whatsapp",
                                };
                                updateSection(heroSec.id, {
                                  content: { ...heroSec.content, ctaButtons: [newBtn] },
                                });
                              }}
                              className={`rounded-xl border p-2 text-left transition ${primaryBtn?.variant === "whatsapp"
                                ? "border-emerald-600 bg-emerald-50 font-bold text-emerald-800"
                                : "border-[#E4E4E7] text-[#1C1C1C]"
                                }`}
                            >
                              <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                                <svg className="h-3.5 w-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                                <span>WhatsApp Chat</span>
                              </div>
                              <p className="text-[10px] text-[#71717A] font-normal">Direct customer inquiry</p>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Quick 4: Categories & Collections (Shop by Category) */}
                {(() => {
                  const catSec = activePage?.sections.find(
                    (s) => s.typeKey === "shop_by_category" || s.typeKey === "featured_collections"
                  );
                  if (!catSec) {
                    return (
                      <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs space-y-2.5">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                            4. Categories &amp; Collections
                          </label>
                          <button
                            type="button"
                            onClick={() => addSectionFromLibrary("shop_by_category")}
                            className="rounded-xl bg-[#1C1C1C] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#E23744]"
                          >
                            + Add Category Showcase
                          </button>
                        </div>
                        <p className="text-[11px] text-[#71717A]">
                          Add visual category cards (e.g. Rings, Bangles, Necklaces) to help customers browse by type.
                        </p>
                      </div>
                    );
                  }
                  const catItems = catSec.content.items || [];
                  return (
                    <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                          4. Categories &amp; Collections ({catItems.length})
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const newCat = {
                              title: "New Category",
                              count: "10 items",
                              image: "/media/jewellery.jpg",
                            };
                            updateSection(catSec.id, {
                              content: { ...catSec.content, items: [...catItems, newCat] },
                            });
                          }}
                          className="rounded-xl bg-[#1C1C1C] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#E23744]"
                        >
                          + Add Category
                        </button>
                      </div>

                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {catItems.map((cat, idx) => (
                          <div key={idx} className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-[#F8F8F8] p-2.5">
                            <input
                              className="flex-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-bold text-[#1C1C1C]"
                              value={String(cat.title || "")}
                              placeholder="Category Name"
                              onChange={(e) => {
                                const next = [...catItems];
                                next[idx] = { ...next[idx], title: e.target.value };
                                updateSection(catSec.id, { content: { ...catSec.content, items: next } });
                              }}
                            />
                            <input
                              className="w-24 rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs text-[#71717A]"
                              value={String(cat.count || "")}
                              placeholder="Item count / note"
                              onChange={(e) => {
                                const next = [...catItems];
                                next[idx] = { ...next[idx], count: e.target.value };
                                updateSection(catSec.id, { content: { ...catSec.content, items: next } });
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...catItems];
                                next.splice(idx, 1);
                                updateSection(catSec.id, { content: { ...catSec.content, items: next } });
                              }}
                              className="text-stone-400 hover:text-red-500 font-bold px-1"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Quick 5: Featured Products & Pricing */}
                {(() => {
                  const prodSec = activePage?.sections.find(
                    (s) => s.typeKey === "product_grid" || s.typeKey === "best_sellers" || s.typeKey === "featured_collections"
                  );
                  if (!prodSec) return null;
                  const items = prodSec.content.items || [];
                  return (
                    <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                          5. Featured Products &amp; Prices ({items.length})
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const newItem = {
                              name: "New Artisanal Creation",
                              title: "New Artisanal Creation",
                              price: "₹3,500",
                              detail: "Handcrafted edition · Certified quality",
                              image: "/media/jewellery.jpg",
                            };
                            updateSection(prodSec.id, {
                              content: { ...prodSec.content, items: [...items, newItem] },
                            });
                          }}
                          className="rounded-xl bg-[#1C1C1C] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#E23744]"
                        >
                          + Add Product
                        </button>
                      </div>

                      <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                        {items.map((prod, idx) => (
                          <div key={idx} className="rounded-2xl border border-stone-200 bg-[#F8F8F8] p-3 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <input
                                className="flex-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-bold text-[#1C1C1C]"
                                value={String(prod.name || prod.title || "")}
                                placeholder="Product Title"
                                onChange={(e) => {
                                  const next = [...items];
                                  next[idx] = { ...next[idx], name: e.target.value, title: e.target.value };
                                  updateSection(prodSec.id, { content: { ...prodSec.content, items: next } });
                                }}
                              />
                              <input
                                className="w-24 rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-bold text-[#E23744] text-right"
                                value={String(prod.price || "")}
                                placeholder="₹1,500"
                                onChange={(e) => {
                                  const next = [...items];
                                  next[idx] = { ...next[idx], price: e.target.value };
                                  updateSection(prodSec.id, { content: { ...prodSec.content, items: next } });
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...items];
                                  next.splice(idx, 1);
                                  updateSection(prodSec.id, { content: { ...prodSec.content, items: next } });
                                }}
                                className="text-stone-400 hover:text-red-500 font-bold px-1"
                              >
                                ✕
                              </button>
                            </div>
                            <input
                              className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] text-[#52525B]"
                              value={String(prod.detail || prod.desc || "")}
                              placeholder="Specification (e.g. 18K Yellow Gold · 0.5ct VVS)"
                              onChange={(e) => {
                                const next = [...items];
                                next[idx] = { ...next[idx], detail: e.target.value, desc: e.target.value };
                                updateSection(prodSec.id, { content: { ...prodSec.content, items: next } });
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Quick 6: Brand Story & Trust */}
                {(() => {
                  const storySec = activePage?.sections.find(
                    (s) => s.typeKey === "brand_introduction" || s.typeKey === "why_choose_us"
                  );
                  if (!storySec) return null;
                  return (
                    <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs space-y-2.5">
                      <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                        6. Brand Story &amp; Trust Highlights
                      </label>
                      <input
                        className="w-full rounded-xl border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-bold text-[#1C1C1C]"
                        value={String(storySec.content.heading || "")}
                        onChange={(e) =>
                          updateSection(storySec.id, {
                            content: { ...storySec.content, heading: e.target.value },
                          })
                        }
                        placeholder="e.g. Our Artisanal Heritage"
                      />
                      <textarea
                        rows={3}
                        className="w-full rounded-xl border border-[#E4E4E7] bg-white px-3 py-2 text-xs text-[#1C1C1C]"
                        value={String(storySec.content.subheading || "")}
                        onChange={(e) =>
                          updateSection(storySec.id, {
                            content: { ...storySec.content, subheading: e.target.value },
                          })
                        }
                        placeholder="Share your craft story, generation of work, or township community connection..."
                      />
                    </div>
                  );
                })()}
              </div>
            ) : studioMode === "themes" ? (
              <div className="space-y-4">
                {/* Theme Presets */}
                <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                      Curated Luxury Design Systems
                    </label>
                    <span className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      1-Click Apply
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    Instantly synchronize colors, typography, and component styling across every page of your store or event microsite.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {THEME_PALETTES.map((pal) => (
                      <div
                        key={pal.id}
                        onClick={() => applyThemePalette(pal)}
                        className="group cursor-pointer rounded-2xl border border-zinc-200 p-3 hover:border-zinc-900 hover:shadow-xs transition bg-[#FAFAFA] hover:bg-white"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-zinc-900 group-hover:text-[#E23744] transition">
                            {pal.name}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {pal.previewColors.map((c, i) => (
                              <span
                                key={i}
                                className="w-3.5 h-3.5 rounded-full border border-black/10 shadow-2xs"
                                style={{ backgroundColor: c }}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-[10px] text-zinc-500 mt-1 line-clamp-2 leading-tight">
                          {pal.tagline}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Typography Engine */}
                <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                      Global Typography System
                    </label>
                    <span className="text-[10px] text-zinc-400 font-mono capitalize">
                      {config.theme?.fontHeading || "sans"}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "sans", label: "Modern Sans", sample: "Clean & Contemporary" },
                      { id: "serif", label: "Editorial Serif", sample: "Artisanal Luxury" },
                      { id: "mono", label: "Technical Mono", sample: "Precise & Minimal" },
                    ].map((font) => (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() =>
                          pushConfig({
                            ...config,
                            theme: { ...config.theme, fontHeading: font.id as GlobalTheme["fontHeading"] },
                          })
                        }
                        className={`rounded-xl border p-2.5 text-center transition ${(config.theme?.fontHeading || "sans") === font.id
                          ? "border-zinc-900 bg-zinc-900 text-white shadow-2xs"
                          : "border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50"
                          }`}
                      >
                        <span className="text-xs font-bold block">{font.label}</span>
                        <span className="text-[10px] opacity-75 block mt-0.5">{font.sample}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Corner Radius Engine */}
                <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                      Global Corner Radii
                    </label>
                    <span className="text-[10px] text-zinc-400 font-mono capitalize">
                      {config.theme?.radius || "none"}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: "none", label: "Sharp" },
                      { id: "md", label: "Soft" },
                      { id: "xl", label: "Curved" },
                      { id: "3xl", label: "Pill" },
                    ].map((rad) => (
                      <button
                        key={rad.id}
                        type="button"
                        onClick={() =>
                          pushConfig({
                            ...config,
                            theme: { ...config.theme, radius: rad.id as GlobalTheme["radius"] },
                            pages: config.pages.map((p) => ({
                              ...p,
                              sections: p.sections.map((s) => ({
                                ...s,
                                styles: {
                                  ...s.styles,
                                  borderRadius: rad.id as SectionInstance["styles"]["borderRadius"],
                                },
                              })),
                            })),
                          })
                        }
                        className={`rounded-xl border py-2 px-1 text-center text-xs font-bold transition ${(config.theme?.radius || "none") === rad.id
                          ? "border-zinc-900 bg-zinc-900 text-white shadow-2xs"
                          : "border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50"
                          }`}
                      >
                        {rad.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Color Palette Overrides */}
                <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs space-y-3">
                  <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                    Brand Color Overrides
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-zinc-600">Primary Accent</label>
                      <div className="flex items-center gap-2 mt-1">
                        <input
                          type="color"
                          value={config.theme?.primaryColor || "#E23744"}
                          onChange={(e) =>
                            pushConfig({
                              ...config,
                              theme: { ...config.theme, primaryColor: e.target.value },
                            })
                          }
                          className="w-9 h-9 rounded-lg border border-zinc-200 cursor-pointer"
                        />
                        <span className="font-mono text-xs text-zinc-700">
                          {config.theme?.primaryColor || "#E23744"}
                        </span>
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-zinc-600">Canvas Base Color</label>
                      <div className="flex items-center gap-2 mt-1">
                        <input
                          type="color"
                          value={config.theme?.backgroundColor || "#FFFFFF"}
                          onChange={(e) =>
                            pushConfig({
                              ...config,
                              theme: { ...config.theme, backgroundColor: e.target.value },
                            })
                          }
                          className="w-9 h-9 rounded-lg border border-zinc-200 cursor-pointer"
                        />
                        <span className="font-mono text-xs text-zinc-700">
                          {config.theme?.backgroundColor || "#FFFFFF"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* ADVANCED 75-SECTION STUDIO CONTROLS */}
                {/* 1. Industry Presets Selector */}
                <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs">
                  <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                    1. Industry Template
                  </label>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs font-bold">
                    {[
                      {
                        id: "jewellery",
                        label: "Jewellery",
                        desc: "Gold, silver, purity",
                        icon: (
                          <svg className="h-4 w-4 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                          </svg>
                        ),
                      },
                      {
                        id: "fashion",
                        label: "Apparel & Fashion",
                        desc: "Garments & lookbook",
                        icon: (
                          <svg className="h-4 w-4 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                          </svg>
                        ),
                      },
                      {
                        id: "retail",
                        label: "Retail & Gourmet",
                        desc: "Provisions & organic",
                        icon: (
                          <svg className="h-4 w-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                        ),
                      },
                      {
                        id: "general_commerce",
                        label: "Artisan Commerce",
                        desc: "Catalog showcase",
                        icon: (
                          <svg className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                          </svg>
                        ),
                      },
                      {
                        id: "market_host",
                        label: "Market Host",
                        desc: "Township flea & stalls",
                        icon: (
                          <svg className="h-4 w-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                        ),
                      },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleIndustryChange(item.id as CommerceIndustry)}
                        className={`rounded-xl border p-2.5 text-left transition ${config.industry === item.id
                          ? "border-[#E23744] bg-[#FEF2F2] text-[#E23744] ring-1 ring-[#E23744]"
                          : "border-[#E4E4E7] bg-white text-[#1C1C1C] hover:bg-[#F8F8F8]"
                          }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold">
                          {item.icon}
                          <span>{item.label}</span>
                        </div>
                        <p className="text-[10px] text-[#71717A] font-normal mt-0.5">{item.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Page Navigation Selector */}
                <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
                    <div>
                      <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                        2. Active Page
                      </label>
                      <span className="ml-2 text-[11px] text-[#71717A]">{config.pages.length} pages</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddPageModal(true)}
                      className="rounded-xl bg-[#1C1C1C] px-3 py-1 text-xs font-bold text-white shadow-2xs hover:bg-[#E23744] transition"
                    >
                      + Add Page
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {config.pages.map((page) => (
                      <button
                        key={page.id}
                        type="button"
                        onClick={() => {
                          setActivePageId(page.id);
                          setEditingSectionId(null);
                        }}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${activePageId === page.id
                          ? "bg-[#1C1C1C] text-[#F4F4F5] shadow-2xs"
                          : "bg-[#F8F8F8] text-[#52525B] hover:bg-[#E4E4E7]"
                          }`}
                      >
                        {page.title}
                      </button>
                    ))}
                  </div>

                  {/* Active Page Settings: Rename & Delete */}
                  {activePage ? (
                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#E4E4E7] pt-3">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[11px] font-bold text-[#71717A]">Rename:</span>
                        <input
                          value={activePage.title}
                          onChange={(e) => renamePage(activePage.id, e.target.value)}
                          className="rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-2 py-0.5 text-xs font-bold text-[#1C1C1C] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#1C1C1C]"
                        />
                      </div>
                      {config.pages.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => removePage(activePage.id)}
                          className="text-[11px] font-bold text-[#E23744] hover:underline"
                        >
                          Delete Page
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {/* 3. Section Manager for Active Page */}
                <div className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
                    <div>
                      <label className="text-xs font-bold tracking-wider text-[#52525B] uppercase">
                        3. Sections on {activePage?.title}
                      </label>
                      <p className="text-[11px] text-[#71717A]">{activePage?.sections.length || 0} sections active</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddSectionModal(true)}
                      className="rounded-xl bg-[#E23744] px-3 py-1.5 text-xs font-bold text-white shadow-2xs hover:brightness-110"
                    >
                      + Add Section
                    </button>
                  </div>

                  <div className="mt-4 space-y-2">
                    {activePage?.sections.map((section, idx) => {
                      const isSelected = editingSectionId === section.id;
                      return (
                        <div
                          key={section.id}
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData("text/plain", String(idx));
                            e.dataTransfer.effectAllowed = "move";
                            setDraggedSectionIdx(idx);
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                            if (draggedSectionIdx !== null && draggedSectionIdx !== idx) {
                              setDragOverSectionIdx(idx);
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (draggedSectionIdx !== null && draggedSectionIdx !== idx) {
                              reorderSections(draggedSectionIdx, idx);
                            }
                            setDraggedSectionIdx(null);
                            setDragOverSectionIdx(null);
                          }}
                          onDragEnd={() => {
                            setDraggedSectionIdx(null);
                            setDragOverSectionIdx(null);
                          }}
                          className={`rounded-2xl border p-3 transition flex items-center justify-between gap-2 cursor-pointer ${isSelected
                            ? "border-[#1C1C1C] bg-[#F8F8F8] ring-1 ring-[#1C1C1C]"
                            : "border-[#E4E4E7] bg-white hover:bg-[#F8F8F8]"
                            } ${draggedSectionIdx === idx ? "opacity-35 border-dashed border-[#E23744]" : ""} ${dragOverSectionIdx === idx && draggedSectionIdx !== idx ? "border-t-4 border-t-[#E23744] ring-2 ring-red-300" : ""}`}
                        >
                          <div
                            className="min-w-0 flex-1"
                            onClick={() => setEditingSectionId(isSelected ? null : section.id)}
                          >
                            <div className="flex items-center gap-1.5">
                              <span
                                className="cursor-grab active:cursor-grabbing text-zinc-400 hover:text-zinc-700 p-0.5"
                                title="Drag to reorder"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
                                </svg>
                              </span>
                              <span className="rounded-md bg-black/5 px-1.5 py-0.5 text-[10px] font-bold text-[#71717A]">
                                #{idx + 1}
                              </span>
                              <p className="font-bold text-xs text-[#1C1C1C] truncate">
                                {section.content.heading || section.typeKey.replace(/_/g, " ")}
                              </p>
                            </div>
                            <p className="text-[10px] text-[#71717A] capitalize truncate pl-5">
                              {section.typeKey.replace(/_/g, " ")} · {section.variant}
                            </p>
                          </div>

                          {/* Section Actions: Reorder & Edit */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveSection(idx, "up")}
                              disabled={idx === 0}
                              className="rounded p-1 text-xs text-[#71717A] hover:text-black disabled:opacity-30"
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSection(idx, "down")}
                              disabled={idx === (activePage?.sections.length || 0) - 1}
                              className="rounded p-1 text-xs text-[#71717A] hover:text-black disabled:opacity-30"
                            >
                              ▼
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleSectionVisibility(section.id)}
                              className={`rounded p-1 text-xs transition ${section.enabled ? "text-emerald-600 hover:text-emerald-700" : "text-amber-500 hover:text-amber-600"
                                }`}
                              title={section.enabled ? "Hide section from live website" : "Show section on website"}
                            >
                              {section.enabled ? (
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              ) : (
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                </svg>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => duplicateSection(section.id)}
                              className="rounded p-1 text-xs text-[#71717A] hover:text-[#1C1C1C]"
                              title="Duplicate / Copy this section"
                            >
                              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                              </svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSectionId(isSelected ? null : section.id)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${isSelected ? "bg-[#1C1C1C] text-white" : "bg-[#E4E4E7] text-[#1C1C1C] hover:bg-[#E4E4E7]"
                                }`}
                            >
                              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                              <span>{isSelected ? "Close" : "Edit"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSection(section.id)}
                              className="rounded p-1 text-xs text-[#E23744] hover:font-bold"
                              title="Remove section"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4. SECTION PROPERTY INSPECTOR (Opens when a section is clicked) */}
                {editingSection ? (
                  <div id="section-inspector-panel" className="rounded-3xl border-2 border-[#1C1C1C] bg-white p-5 shadow-md space-y-4">
                    <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E23744] uppercase">
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                        </svg>
                        <span className="truncate max-w-[160px]">Inspector: {editingSection.typeKey.replace(/_/g, " ")}</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => centerCanvasSection(editingSection.id)}
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 px-2 py-1 rounded-lg transition"
                          title="Auto-scroll preview canvas to center this section"
                        >
                          <span>🎯 Center Canvas</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSectionId(null)}
                          className="text-xs font-bold text-[#71717A] hover:text-black px-1"
                        >
                          Done
                        </button>
                      </div>
                    </div>

                    {/* A. Content Fields */}
                    <div className="space-y-3">
                      {/* Layout Variant Switcher */}
                      {(() => {
                        const meta = SECTION_LIBRARY.find((s) => s.typeKey === editingSection.typeKey);
                        const variants = meta?.availableVariants || [];
                        if (variants.length <= 1) return null;
                        return (
                          <div className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-3">
                            <label className="block text-xs font-bold text-[#52525B]">
                              Layout Variant (Visual Structure)
                            </label>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {variants.map((v) => (
                                <button
                                  key={v}
                                  type="button"
                                  onClick={() => updateSection(editingSection.id, { variant: v })}
                                  className={`rounded-lg px-2.5 py-1 text-xs font-bold capitalize transition ${editingSection.variant === v
                                    ? "bg-[#1C1C1C] text-white shadow-2xs"
                                    : "border border-[#E4E4E7] bg-white text-[#52525B] hover:bg-stone-100"
                                    }`}
                                >
                                  {v.replace(/_/g, " ")}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })()}

                      {/* AI Quick Polish Banner */}
                      <div className="flex items-center justify-between p-2.5 rounded-2xl bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-200">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="p-1 rounded-md bg-violet-600 text-white shrink-0">
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                          </span>
                          <span className="text-[11px] font-bold text-violet-950 truncate">
                            AI Copywriting &amp; Tone Polish
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAiCopyPolish(editingSection.id, "all")}
                          className="shrink-0 text-[10px] font-black uppercase tracking-wider bg-violet-600 hover:bg-violet-700 text-white px-2.5 py-1 rounded-lg shadow-2xs transition"
                          title="Generate artisanal, high-converting copy for heading, description and badge"
                        >
                          ⚡ Polish All
                        </button>
                      </div>

                      {/* 1. Heading Field */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-bold text-[#52525B]">Heading Text</label>
                          <button
                            type="button"
                            onClick={() => handleAiCopyPolish(editingSection.id, "heading")}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-violet-700 hover:text-violet-900 bg-violet-50 hover:bg-violet-100 px-2 py-0.5 rounded-md border border-violet-200 transition cursor-pointer"
                            title="Generate artisanal headline"
                          >
                            <svg className="w-3 h-3 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                            <span>AI Polish</span>
                          </button>
                        </div>
                        <input
                          className={`${field}`}
                          value={editingSection.content.heading || ""}
                          onChange={(e) =>
                            updateSection(editingSection.id, {
                              content: { ...editingSection.content, heading: e.target.value },
                            })
                          }
                        />
                      </div>

                      {/* 2. Section Tag & Eyebrow Badge Suite (100% Customizable) */}
                      <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-3 shadow-2xs">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-[#E23744]" />
                            <span className="text-xs font-black uppercase tracking-wider text-slate-900">
                              Section Tag &amp; Eyebrow Badge
                            </span>
                          </div>
                          {editingSection.content.badge ? (
                            <button
                              type="button"
                              onClick={() =>
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, badge: "" },
                                })
                              }
                              className="text-[10px] font-bold text-[#E23744] hover:underline cursor-pointer"
                            >
                              ✕ Clear Tag
                            </button>
                          ) : null}
                        </div>

                        {/* Badge Text Input */}
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 block mb-1">Tag / Badge Text</label>
                          <input
                            className={`${field}`}
                            placeholder="e.g. DELIVERED FRESH TODAY, 100% PURE..."
                            value={editingSection.content.badge || ""}
                            onChange={(e) =>
                              updateSection(editingSection.id, {
                                content: { ...editingSection.content, badge: e.target.value },
                              })
                            }
                          />
                        </div>

                        {/* 1-Click Quick Preset Badges */}
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                            1-Click Preset Badges
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              "DELIVERED FRESH TODAY",
                              "NEW ARRIVAL",
                              "BEST SELLER",
                              "EXCLUSIVE DROP",
                              "100% PURE & AUTHENTIC",
                              "FESTIVAL SPECIAL",
                              "HANDCRAFTED",
                              "OFFICIAL PASS",
                              "LIMITED BATCH",
                              "VERIFIED CURATOR",
                            ].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() =>
                                  updateSection(editingSection.id, {
                                    content: { ...editingSection.content, badge: preset },
                                  })
                                }
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold transition border cursor-pointer ${editingSection.content.badge === preset
                                  ? "bg-[#E23744] text-white border-[#E23744] shadow-xs"
                                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-400 hover:bg-slate-100"
                                  }`}
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Badge Style Selector */}
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 block mb-1">Badge Style</label>
                          <div className="grid grid-cols-3 gap-1.5 text-xs font-bold">
                            {[
                              { id: "soft", label: "Soft Red", sample: "bg-red-50 text-red-600 border border-red-200" },
                              { id: "solid", label: "Solid Red", sample: "bg-[#E23744] text-white border-transparent" },
                              { id: "gold", label: "Luxury Gold", sample: "bg-amber-100 text-amber-900 border border-amber-300" },
                              { id: "emerald", label: "Eco Emerald", sample: "bg-emerald-50 text-emerald-800 border border-emerald-200" },
                              { id: "dark", label: "Dark Minimal", sample: "bg-zinc-900 text-white border-zinc-700" },
                              { id: "outline", label: "Outline", sample: "bg-transparent text-slate-800 border border-slate-300" },
                            ].map((st) => (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => {
                                  const nextCustom = { ...(editingSection.content.customFields || {}), badgeStyle: st.id };
                                  updateSection(editingSection.id, {
                                    content: { ...editingSection.content, customFields: nextCustom },
                                  });
                                }}
                                className={`p-1.5 rounded-xl border text-center transition flex flex-col items-center gap-1 cursor-pointer ${(editingSection.content.customFields?.badgeStyle || "soft") === st.id
                                  ? "border-slate-900 bg-white ring-2 ring-slate-900 shadow-xs"
                                  : "border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                                  }`}
                              >
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${st.sample}`}>
                                  {st.label}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Custom Badge Colors */}
                        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/80">
                          <div className="flex items-center gap-2">
                            <label className="text-[11px] font-bold text-slate-600">Badge Bg:</label>
                            <input
                              type="color"
                              value={String(editingSection.content.customFields?.badgeBgColor || "#FEF2F2")}
                              onChange={(e) => {
                                const nextCustom = { ...(editingSection.content.customFields || {}), badgeBgColor: e.target.value };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, customFields: nextCustom },
                                });
                              }}
                              className="h-7 w-10 cursor-pointer rounded-lg border border-slate-300"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <label className="text-[11px] font-bold text-slate-600">Badge Text:</label>
                            <input
                              type="color"
                              value={String(editingSection.content.customFields?.badgeTextColor || "#E23744")}
                              onChange={(e) => {
                                const nextCustom = { ...(editingSection.content.customFields || {}), badgeTextColor: e.target.value };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, customFields: nextCustom },
                                });
                              }}
                              className="h-7 w-10 cursor-pointer rounded-lg border border-slate-300"
                            />
                          </div>
                        </div>

                        {/* Badge Shape & Icon */}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Badge Shape</label>
                            <select
                              value={String(editingSection.content.customFields?.badgeShape || "pill")}
                              onChange={(e) => {
                                const nextCustom = { ...(editingSection.content.customFields || {}), badgeShape: e.target.value };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, customFields: nextCustom },
                                });
                              }}
                              className="w-full text-xs font-bold rounded-lg border border-slate-200 bg-white px-2 py-1.5"
                            >
                              <option value="pill">Rounded Pill</option>
                              <option value="capsule">Compact Capsule</option>
                              <option value="sharp">Modern Square</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Badge Icon</label>
                            <select
                              value={String(editingSection.content.customFields?.badgeIcon || "dot")}
                              onChange={(e) => {
                                const nextCustom = { ...(editingSection.content.customFields || {}), badgeIcon: e.target.value };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, customFields: nextCustom },
                                });
                              }}
                              className="w-full text-xs font-bold rounded-lg border border-slate-200 bg-white px-2 py-1.5"
                            >
                              <option value="dot">Static Dot (•)</option>
                              <option value="pulse">Glowing Pulse Dot</option>
                              <option value="sparkle">Sparkle (✦)</option>
                              <option value="fire">Flame (🔥)</option>
                              <option value="star">Star (★)</option>
                              <option value="none">No Icon (Text Only)</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* 3. Subheading & Narrative Tagline Suite (100% Customizable) */}
                      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3 shadow-2xs">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-black uppercase tracking-wider text-slate-900">
                            Subheading &amp; Narrative Tagline
                          </label>
                          <button
                            type="button"
                            onClick={() => handleAiCopyPolish(editingSection.id, "subheading")}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-violet-700 hover:text-violet-900 bg-violet-50 hover:bg-violet-100 px-2 py-0.5 rounded-md border border-violet-200 transition cursor-pointer"
                            title="Generate storytelling description"
                          >
                            <svg className="w-3 h-3 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                            <span>AI Polish</span>
                          </button>
                        </div>
                        <textarea
                          className={`${field} min-h-18 text-xs leading-relaxed`}
                          value={editingSection.content.subheading || ""}
                          onChange={(e) =>
                            updateSection(editingSection.id, {
                              content: { ...editingSection.content, subheading: e.target.value },
                            })
                          }
                        />

                        {/* Tagline Font Controls */}
                        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Tagline Size</label>
                            <select
                              value={String(editingSection.content.customFields?.taglineSize || "base")}
                              onChange={(e) => {
                                const nextCustom = { ...(editingSection.content.customFields || {}), taglineSize: e.target.value };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, customFields: nextCustom },
                                });
                              }}
                              className="w-full text-xs font-bold rounded-lg border border-slate-200 bg-white px-2 py-1.5"
                            >
                              <option value="sm">Small (text-sm)</option>
                              <option value="base">Regular (text-base)</option>
                              <option value="lg">Large (text-lg)</option>
                              <option value="xl">Lead Banner (text-xl)</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Font Style</label>
                            <select
                              value={String(editingSection.content.customFields?.taglineStyle || "normal")}
                              onChange={(e) => {
                                const nextCustom = { ...(editingSection.content.customFields || {}), taglineStyle: e.target.value };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, customFields: nextCustom },
                                });
                              }}
                              className="w-full text-xs font-bold rounded-lg border border-slate-200 bg-white px-2 py-1.5"
                            >
                              <option value="normal">Clean Modern Sans</option>
                              <option value="serif">Classic Editorial Serif</option>
                              <option value="italic">Elegant Italic Serif</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Max Width</label>
                            <select
                              value={String(editingSection.content.customFields?.taglineMaxWidth || "normal")}
                              onChange={(e) => {
                                const nextCustom = { ...(editingSection.content.customFields || {}), taglineMaxWidth: e.target.value };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, customFields: nextCustom },
                                });
                              }}
                              className="w-full text-xs font-bold rounded-lg border border-slate-200 bg-white px-2 py-1.5"
                            >
                              <option value="narrow">Narrow (Centered Prose)</option>
                              <option value="normal">Balanced (Standard 2xl)</option>
                              <option value="wide">Wide (Spacious 4xl)</option>
                              <option value="full">Full Width (100%)</option>
                            </select>
                          </div>
                          <div className="flex items-center gap-2 pt-3">
                            <label className="text-[11px] font-bold text-slate-600">Text Color:</label>
                            <input
                              type="color"
                              value={String(editingSection.content.customFields?.taglineColor || "#64748B")}
                              onChange={(e) => {
                                const nextCustom = { ...(editingSection.content.customFields || {}), taglineColor: e.target.value };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, customFields: nextCustom },
                                });
                              }}
                              className="h-7 w-12 cursor-pointer rounded-lg border border-slate-300"
                            />
                          </div>
                        </div>
                      </div>

                      {/* 4. Image / Media URL */}
                      <div>
                        <label className="block text-xs font-bold text-[#52525B]">
                          Image / Media URL
                        </label>
                        <input
                          className={`${field} mt-1`}
                          placeholder="/media/jewellery.jpg"
                          value={editingSection.content.mediaUrl || ""}
                          onChange={(e) =>
                            updateSection(editingSection.id, {
                              content: { ...editingSection.content, mediaUrl: e.target.value },
                            })
                          }
                        />
                      </div>
                    </div>

                    {/* B. Background & Styling Controls */}
                    <div className="border-t border-[#E4E4E7] pt-3 space-y-3">
                      <label className="block text-xs font-bold text-[#52525B]">Background Type</label>
                      <div className="grid grid-cols-3 gap-2 text-xs font-bold">
                        {(["color", "gradient", "image"] as const).map((bgType) => (
                          <button
                            key={bgType}
                            type="button"
                            onClick={() =>
                              updateSection(editingSection.id, {
                                styles: { ...editingSection.styles, backgroundType: bgType },
                              })
                            }
                            className={`rounded-xl border p-2 text-center capitalize ${editingSection.styles.backgroundType === bgType
                              ? "border-[#1C1C1C] bg-[#1C1C1C] text-white"
                              : "border-[#E4E4E7] bg-white text-[#1C1C1C]"
                              }`}
                          >
                            {bgType}
                          </button>
                        ))}
                      </div>

                      {editingSection.styles.backgroundType === "color" ? (
                        <div className="flex items-center gap-3">
                          <label className="text-xs font-bold text-[#52525B]">Pick Color:</label>
                          <input
                            type="color"
                            value={editingSection.styles.backgroundColor || "#ffffff"}
                            onChange={(e) =>
                              updateSection(editingSection.id, {
                                styles: { ...editingSection.styles, backgroundColor: e.target.value },
                              })
                            }
                            className="h-8 w-14 cursor-pointer rounded-lg border border-black/10"
                          />
                          <span className="text-xs font-mono">{editingSection.styles.backgroundColor}</span>
                        </div>
                      ) : null}

                      {editingSection.styles.backgroundType === "gradient" ? (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[11px] font-bold text-[#52525B]">Gradient From</label>
                            <input
                              type="color"
                              value={editingSection.styles.gradient?.from || "#0f3322"}
                              onChange={(e) =>
                                updateSection(editingSection.id, {
                                  styles: {
                                    ...editingSection.styles,
                                    gradient: {
                                      from: e.target.value,
                                      to: editingSection.styles.gradient?.to || "#1f543a",
                                      direction: editingSection.styles.gradient?.direction || "to-br",
                                    },
                                  },
                                })
                              }
                              className="h-8 w-full cursor-pointer rounded-lg border border-black/10 mt-1"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-bold text-[#52525B]">Gradient To</label>
                            <input
                              type="color"
                              value={editingSection.styles.gradient?.to || "#1f543a"}
                              onChange={(e) =>
                                updateSection(editingSection.id, {
                                  styles: {
                                    ...editingSection.styles,
                                    gradient: {
                                      from: editingSection.styles.gradient?.from || "#0f3322",
                                      to: e.target.value,
                                      direction: editingSection.styles.gradient?.direction || "to-br",
                                    },
                                  },
                                })
                              }
                              className="h-8 w-full cursor-pointer rounded-lg border border-black/10 mt-1"
                            />
                          </div>
                        </div>
                      ) : null}

                      {editingSection.styles.backgroundType === "image" ? (
                        <div>
                          <label className="text-[11px] font-bold text-[#52525B]">Background Image URL</label>
                          <input
                            className={`${field} mt-1`}
                            placeholder="/media/lawn.jpg"
                            value={editingSection.styles.backgroundImageUrl || ""}
                            onChange={(e) =>
                              updateSection(editingSection.id, {
                                styles: { ...editingSection.styles, backgroundImageUrl: e.target.value },
                              })
                            }
                          />
                          <label className="text-[11px] font-bold text-[#52525B] mt-2 block">
                            Dark Overlay Opacity: {editingSection.styles.backgroundOverlayOpacity ?? 40}%
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={90}
                            value={editingSection.styles.backgroundOverlayOpacity ?? 40}
                            onChange={(e) =>
                              updateSection(editingSection.id, {
                                styles: { ...editingSection.styles, backgroundOverlayOpacity: Number(e.target.value) },
                              })
                            }
                            className="w-full mt-1 accent-[#E23744]"
                          />
                        </div>
                      ) : null}

                      <div className="flex items-center gap-3">
                        <label className="text-xs font-bold text-[#52525B]">Text Color:</label>
                        <input
                          type="color"
                          value={editingSection.styles.textColor || "#1C1C1C"}
                          onChange={(e) =>
                            updateSection(editingSection.id, {
                              styles: { ...editingSection.styles, textColor: e.target.value },
                            })
                          }
                          className="h-8 w-14 cursor-pointer rounded-lg border border-black/10"
                        />
                        <span className="text-xs font-mono">{editingSection.styles.textColor}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-[#52525B]">Section Padding</label>
                        <select
                          className="rounded-lg border border-[#E4E4E7] bg-white px-2 py-1 text-xs font-bold"
                          value={editingSection.styles.paddingY}
                          onChange={(e) =>
                            updateSection(editingSection.id, {
                              styles: {
                                ...editingSection.styles,
                                paddingY: e.target.value as SectionInstance["styles"]["paddingY"],
                              },
                            })
                          }
                        >
                          <option value="compact">Compact</option>
                          <option value="normal">Normal</option>
                          <option value="spacious">Spacious</option>
                          <option value="none">None</option>
                        </select>
                      </div>
                    </div>

                    {/* C. Content Positioning & Layout Alignment */}
                    <div className="border-t border-[#E4E4E7] pt-3 space-y-3">
                      <label className="block text-xs font-bold text-[#52525B]">Content Alignment</label>
                      <div className="grid grid-cols-3 gap-2 text-xs font-bold">
                        {(["left", "center", "right"] as const).map((align) => (
                          <button
                            key={align}
                            type="button"
                            onClick={() =>
                              updateSection(editingSection.id, {
                                styles: { ...editingSection.styles, contentAlign: align },
                              })
                            }
                            className={`rounded-xl border p-2 text-center capitalize ${(editingSection.styles.contentAlign || "left") === align
                              ? "border-[#1C1C1C] bg-[#1C1C1C] text-white"
                              : "border-[#E4E4E7] bg-white text-[#1C1C1C]"
                              }`}
                          >
                            {align === "left" && "← Left"}
                            {align === "center" && "↔ Center"}
                            {align === "right" && "→ Right"}
                          </button>
                        ))}
                      </div>

                      <label className="block text-xs font-bold text-[#52525B]">Image / Media Position</label>
                      <div className="grid grid-cols-4 gap-1.5 text-xs font-bold">
                        {(["left", "right", "top", "bottom"] as const).map((pos) => (
                          <button
                            key={pos}
                            type="button"
                            onClick={() =>
                              updateSection(editingSection.id, {
                                styles: { ...editingSection.styles, mediaPosition: pos },
                              })
                            }
                            className={`rounded-xl border py-1.5 px-2 text-center capitalize ${(editingSection.styles.mediaPosition || "right") === pos
                              ? "border-[#1C1C1C] bg-[#1C1C1C] text-white"
                              : "border-[#E4E4E7] bg-white text-[#1C1C1C]"
                              }`}
                          >
                            {pos}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* D. Size Management (Heading, Container, Media) */}
                    <div className="border-t border-[#E4E4E7] pt-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-[#52525B]">Heading Size</label>
                        <select
                          className="rounded-lg border border-[#E4E4E7] bg-white px-2 py-1 text-xs font-bold"
                          value={editingSection.styles.headingSize || "lg"}
                          onChange={(e) =>
                            updateSection(editingSection.id, {
                              styles: {
                                ...editingSection.styles,
                                headingSize: e.target.value as SectionInstance["styles"]["headingSize"],
                              },
                            })
                          }
                        >
                          <option value="sm">Small (text-2xl)</option>
                          <option value="md">Medium (text-3xl)</option>
                          <option value="lg">Large (text-5xl)</option>
                          <option value="xl">Extra Large (text-6xl)</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-[#52525B]">Container Width</label>
                        <select
                          className="rounded-lg border border-[#E4E4E7] bg-white px-2 py-1 text-xs font-bold"
                          value={editingSection.styles.containerWidth || "standard"}
                          onChange={(e) =>
                            updateSection(editingSection.id, {
                              styles: {
                                ...editingSection.styles,
                                containerWidth: e.target.value as SectionInstance["styles"]["containerWidth"],
                              },
                            })
                          }
                        >
                          <option value="compact">Compact (4xl)</option>
                          <option value="standard">Standard (6xl)</option>
                          <option value="wide">Wide (7xl)</option>
                          <option value="full">Full Screen (100%)</option>
                        </select>
                      </div>

                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-[#52525B]">Image / Media Height</label>
                        <select
                          className="rounded-lg border border-[#E4E4E7] bg-white px-2 py-1 text-xs font-bold"
                          value={editingSection.styles.mediaHeight || "md"}
                          onChange={(e) =>
                            updateSection(editingSection.id, {
                              styles: {
                                ...editingSection.styles,
                                mediaHeight: e.target.value as SectionInstance["styles"]["mediaHeight"],
                              },
                            })
                          }
                        >
                          <option value="sm">Compact (280px)</option>
                          <option value="md">Medium (380px)</option>
                          <option value="lg">Tall / Poster (520px)</option>
                        </select>
                      </div>
                    </div>

                    {/* E. Visual Filters & Effects */}
                    <div className="border-t border-[#E4E4E7] pt-3 space-y-3">
                      <label className="block text-xs font-bold text-[#52525B]">Visual Filters</label>
                      <div className="grid grid-cols-3 gap-1.5 text-xs font-bold">
                        {[
                          { id: "none", label: "Natural" },
                          { id: "grayscale", label: "Grayscale" },
                          { id: "sepia", label: "Sepia / Vintage" },
                          { id: "warm", label: "Golden Warm" },
                          { id: "cool", label: "Modern Cool" },
                          { id: "contrast", label: "High Contrast" },
                          { id: "blur", label: "Soft Focus" },
                        ].map((filter) => (
                          <button
                            key={filter.id}
                            type="button"
                            onClick={() =>
                              updateSection(editingSection.id, {
                                styles: {
                                  ...editingSection.styles,
                                  imageFilter: filter.id as SectionInstance["styles"]["imageFilter"],
                                },
                              })
                            }
                            className={`rounded-xl border py-1.5 px-2 text-center text-[11px] ${(editingSection.styles.imageFilter || "none") === filter.id
                              ? "border-[#E23744] bg-[#FEF2F2] text-[#E23744] ring-1 ring-[#E23744]"
                              : "border-[#E4E4E7] bg-white text-[#1C1C1C]"
                              }`}
                          >
                            {filter.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* F. Action Buttons & WhatsApp Enquiries */}
                    <div className="border-t border-[#E4E4E7] pt-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-[#52525B]">CTA & Inquiry Buttons</label>
                        <button
                          type="button"
                          onClick={() => addCtaButton(editingSection.id)}
                          className="rounded-lg bg-[#1C1C1C] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#E23744]"
                        >
                          + Add Button
                        </button>
                      </div>

                      {editingSection.content.ctaButtons && editingSection.content.ctaButtons.length > 0 ? (
                        <div className="space-y-2">
                          {editingSection.content.ctaButtons.map((btn) => (
                            <div key={btn.id} className="rounded-xl border border-stone-200 bg-[#F8F8F8] p-2.5 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <input
                                  value={btn.label}
                                  onChange={(e) => {
                                    const next = editingSection.content.ctaButtons!.map((b) =>
                                      b.id === btn.id ? { ...b, label: e.target.value } : b
                                    );
                                    updateSection(editingSection.id, { content: { ...editingSection.content, ctaButtons: next } });
                                  }}
                                  placeholder="Button Label"
                                  className="flex-1 rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-bold text-[#1C1C1C]"
                                />
                                <select
                                  value={btn.variant || "primary"}
                                  onChange={(e) => {
                                    const next = editingSection.content.ctaButtons!.map((b) =>
                                      b.id === btn.id ? { ...b, variant: e.target.value as CtaButton["variant"] } : b
                                    );
                                    updateSection(editingSection.id, { content: { ...editingSection.content, ctaButtons: next } });
                                  }}
                                  className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-[11px] font-bold"
                                >
                                  <option value="whatsapp">WhatsApp Direct</option>
                                  <option value="phone">Phone Call</option>
                                  <option value="primary">Primary Red</option>
                                  <option value="secondary">Secondary</option>
                                  <option value="outline">Outline</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => removeCtaButton(editingSection.id, btn.id)}
                                  className="text-xs font-bold text-[#E23744] px-1 hover:underline"
                                >
                                  ×
                                </button>
                              </div>
                              <input
                                value={btn.href}
                                onChange={(e) => {
                                  const next = editingSection.content.ctaButtons!.map((b) =>
                                    b.id === btn.id ? { ...b, href: e.target.value } : b
                                  );
                                  updateSection(editingSection.id, { content: { ...editingSection.content, ctaButtons: next } });
                                }}
                                placeholder="Link or WhatsApp URL (e.g. https://wa.me/...)"
                                className="w-full rounded-lg border border-stone-200 bg-white px-2 py-1 text-[11px] text-[#52525B]"
                              />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#71717A] italic">No custom buttons. Default action will display.</p>
                      )}
                    </div>

                    {/* G. Feature / Product / Category Items (100% Customizable per item) */}
                    <div className="border-t border-[#E4E4E7] pt-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black uppercase tracking-wider text-slate-900">
                            Items, Cards &amp; Products
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {editingSection.content.items?.length || 0}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => addContentItem(editingSection.id)}
                          className="rounded-xl bg-[#1C1C1C] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#E23744] transition flex items-center gap-1 cursor-pointer"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                          </svg>
                          <span>+ Add Card</span>
                        </button>
                      </div>

                      {editingSection.content.items && editingSection.content.items.length > 0 ? (
                        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                          {editingSection.content.items.map((item, idx) => (
                            <div key={idx} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 space-y-2.5 shadow-2xs">
                              <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
                                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                                  Card #{idx + 1}
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const copy = { ...item };
                                      const next = [...editingSection.content.items!];
                                      next.splice(idx + 1, 0, copy);
                                      updateSection(editingSection.id, { content: { ...editingSection.content, items: next } });
                                    }}
                                    className="p-1 hover:bg-slate-200 rounded text-slate-600 hover:text-slate-900 cursor-pointer"
                                    title="Duplicate this card"
                                  >
                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                                    </svg>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeContentItem(editingSection.id, idx)}
                                    className="p-1 hover:bg-red-50 text-slate-400 hover:text-[#E23744] rounded cursor-pointer"
                                    title="Delete this card"
                                  >
                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  </button>
                                </div>
                              </div>

                              {/* Title & Badge */}
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Title / Name</label>
                                  <input
                                    value={String(item.title || item.name || "")}
                                    onChange={(e) => {
                                      const next = [...editingSection.content.items!];
                                      next[idx] = { ...next[idx], title: e.target.value, name: e.target.value };
                                      updateSection(editingSection.id, { content: { ...editingSection.content, items: next } });
                                    }}
                                    placeholder="Product or card name"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Tag / Badge</label>
                                  <input
                                    value={String(item.badge || item.tag || "")}
                                    onChange={(e) => {
                                      const next = [...editingSection.content.items!];
                                      next[idx] = { ...next[idx], badge: e.target.value, tag: e.target.value };
                                      updateSection(editingSection.id, { content: { ...editingSection.content, items: next } });
                                    }}
                                    placeholder="e.g. Best Seller, 20% OFF"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#E23744]"
                                  />
                                </div>
                              </div>

                              {/* Subtitle / Details / Price */}
                              <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Subtitle / Price / Description</label>
                                <input
                                  value={String(item.desc || item.detail || item.count || item.price || "")}
                                  onChange={(e) => {
                                    const next = [...editingSection.content.items!];
                                    next[idx] = { ...next[idx], desc: e.target.value, detail: e.target.value, price: e.target.value };
                                    updateSection(editingSection.id, { content: { ...editingSection.content, items: next } });
                                  }}
                                  placeholder="e.g. ₹2,499 / 48 items / Pure Silver"
                                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600"
                                />
                              </div>

                              {/* Image URL & Icon */}
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Image URL</label>
                                  <input
                                    value={String(item.image || "")}
                                    onChange={(e) => {
                                      const next = [...editingSection.content.items!];
                                      next[idx] = { ...next[idx], image: e.target.value };
                                      updateSection(editingSection.id, { content: { ...editingSection.content, items: next } });
                                    }}
                                    placeholder="/media/product.jpg"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Card Icon</label>
                                  <select
                                    value={String(item.icon || "default")}
                                    onChange={(e) => {
                                      const next = [...editingSection.content.items!];
                                      next[idx] = { ...next[idx], icon: e.target.value };
                                      updateSection(editingSection.id, { content: { ...editingSection.content, items: next } });
                                    }}
                                    className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-slate-700"
                                  >
                                    <option value="default">Checkmark (Verified)</option>
                                    <option value="diamond">Diamond (Purity/Jewels)</option>
                                    <option value="sparkle">Sparkle (Craftsmanship)</option>
                                    <option value="shield">Shield (Guarantee)</option>
                                    <option value="truck">Truck (Fast Delivery)</option>
                                    <option value="return">Refresh (Easy Returns)</option>
                                    <option value="lock">Lock (Secure Payment)</option>
                                    <option value="hallmark">Certificate (Hallmark)</option>
                                    <option value="map">Map Pin (Location/Stall)</option>
                                  </select>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#71717A] italic">No custom items configured. Section displays industry default items.</p>
                      )}
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </aside>

          {/* RIGHT CANVAS: LIVE INTERACTIVE PREVIEW */}
          <main className="flex-1 w-full h-full overflow-y-auto overflow-x-auto pb-28 scroll-smooth flex flex-col items-center">
            {/* AI Copy Toast Notification */}
            {copyPolishToast ? (
              <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-zinc-950 text-white border border-zinc-700 px-4 py-2.5 rounded-2xl shadow-2xl animate-fade-up">
                <span className="p-1 rounded-md bg-violet-600 text-white">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </span>
                <span className="text-xs font-bold">{copyPolishToast}</span>
              </div>
            ) : null}

            {/* Zoom scaling wrapper */}
            <div
              className="w-full flex justify-center transition-all duration-300 py-2"
              style={{
                transform: canvasZoom !== 100 ? `scale(${canvasZoom / 100})` : undefined,
                transformOrigin: "top center",
              }}
            >
              <div
                className={`bg-white transition-all duration-300 ${viewMode === "mobile"
                  ? "w-[390px] rounded-[44px] border-[12px] border-zinc-900 shadow-2xl overflow-hidden ring-1 ring-zinc-800"
                  : viewMode === "tablet"
                    ? "w-[768px] rounded-[36px] border-[10px] border-zinc-800 shadow-2xl overflow-hidden ring-1 ring-zinc-700"
                    : "w-full max-w-full rounded-2xl border border-zinc-200 shadow-sm overflow-hidden"
                  }`}
              >
                {/* Device Frame Notch for Mobile */}
                {viewMode === "mobile" ? (
                  <div className="bg-zinc-900 pt-2 pb-1.5 px-6 flex items-center justify-between text-[11px] text-zinc-300 font-semibold select-none">
                    <span>9:41</span>
                    <div className="w-24 h-4 bg-black rounded-full flex items-center justify-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-zinc-800" />
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-900/60" />
                    </div>
                    <div className="flex items-center gap-1">
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zm6-4a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zm6-3a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                      </svg>
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 2a8 8 0 100 16 8 8 0 000-16zm-1 4a1 1 0 112 0v5a1 1 0 01-2 0V6zm1 9a1.25 1.25 0 100-2.5 1.25 1.25 0 000 2.5z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                ) : null}

                {/* Mocked Browser Header */}
                <div className="flex items-center justify-between border-b border-[#E4E4E7] bg-[#F8F8F8] px-4 py-2.5 text-xs text-[#71717A]">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-white px-3 py-1 font-mono text-[11px] text-[#1C1C1C] shadow-2xs border border-zinc-200">
                      https://gate.market/{activePage?.slug || ""}
                    </span>
                    <span className="text-[10px] font-bold text-zinc-400 hidden sm:inline">
                      {viewMode === "desktop" ? "100% Desktop" : viewMode === "tablet" ? "768px Tablet" : "390px Mobile"}
                    </span>
                  </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCanvasEditing(!isCanvasEditing);
                          if (isCanvasEditing) setEditingSectionId(null);
                        }}
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                          isCanvasEditing
                            ? "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50"
                            : "bg-emerald-600 text-white border-emerald-700 shadow-2xs"
                        }`}
                      >
                        {isCanvasEditing ? "✏️ Editing ON" : "▶ Interactive Preview"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSpotlightMode(!spotlightMode)}
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg border transition ${spotlightMode
                          ? "bg-amber-500 text-white border-amber-600 shadow-2xs"
                          : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50"
                          }`}
                        title="Spotlight Mode: Dims other sections so you only see the section currently being edited without visual clutter"
                      >
                        <span>🎯 Focus Spotlight</span>
                        <span
                          className={`text-[9px] px-1 rounded uppercase font-black ${spotlightMode ? "bg-black/20 text-white" : "bg-zinc-100 text-zinc-500"
                            }`}
                        >
                          {spotlightMode ? "ON" : "OFF"}
                        </span>
                      </button>

                      <span className="font-bold text-[10px] uppercase text-[#E23744] bg-red-50 border border-red-200 px-2 py-0.5 rounded-md">
                        {viewMode}
                      </span>
                    </div>
                  </div>

                  {/* LIVE RENDERED PAGE SECTIONS */}
                  {renderLiveCanvasSections()}
              </div>
            </div>
          </main>
        </div>
      )}

      {/* MODAL: ADD SECTION FROM 75-SECTION LIBRARY */}
      {showAddSectionModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="relative max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#1C1C1C]">75-Section Component Library</h3>
                <p className="mt-0.5 text-xs text-[#71717A]">
                  Select any section to add it immediately to your {activePage?.title} page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddSectionModal(false);
                  setInsertAtIndex(null);
                }}
                className="h-8 w-8 rounded-full bg-[#F8F8F8] font-bold text-[#71717A] hover:text-black"
              >
                ×
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {[
                { cat: "homepage", title: "Homepage Sections" },
                { cat: "catalogue", title: "Product & Catalogue Sections" },
                { cat: "brand", title: "Business & Brand Sections" },
                { cat: "trust", title: "Trust & Customer Experience" },
                { cat: "marketing", title: "Marketing & Conversion" },
                { cat: "content", title: "Content & SEO Sections" },
                { cat: "global", title: "Global Sections" },
              ].map((categoryGroup) => {
                const groupSections = SECTION_LIBRARY.filter((s) => s.category === categoryGroup.cat);
                return (
                  <div key={categoryGroup.cat}>
                    <h4 className="font-bold text-xs tracking-wider text-[#E23744] uppercase border-b border-black/5 pb-1">
                      {categoryGroup.title} ({groupSections.length})
                    </h4>
                    <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                      {groupSections.map((meta) => (
                        <div
                          key={meta.typeKey}
                          onClick={() => addSectionFromLibrary(meta.typeKey)}
                          className="group cursor-pointer rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-3 transition hover:border-[#1C1C1C] hover:bg-white hover:shadow-2xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-[#1C1C1C] group-hover:text-[#E23744]">
                              {meta.label}
                            </span>
                            <span className="rounded bg-black/5 px-1.5 py-0.5 text-[9px] font-bold text-[#71717A]">
                              #{meta.typeId}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#71717A] line-clamp-1">{meta.purpose}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
      {/* MODAL: ADD PAGE FROM 20 STANDARD PAGE TEMPLATES */}
      {showAddPageModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#1C1C1C]">20 Standard Commerce Page Templates</h3>
                <p className="mt-0.5 text-xs text-[#71717A]">
                  Select a pre-configured page template to add it to your website navigation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPageModal(false)}
                className="h-8 w-8 rounded-full bg-[#F8F8F8] font-bold text-[#71717A] hover:text-black"
              >
                ×
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {[
                { cat: "main", label: "Main Business Pages" },
                { cat: "catalogue", label: "Catalogue & Product Pages" },
                { cat: "brand", label: "Brand & Craftsmanship Pages" },
                { cat: "policy", label: "Customer Experience & Policy Pages" },
              ].map((group) => {
                const groupPages = STANDARD_PAGE_TEMPLATES.filter((p) => p.category === group.cat);
                return (
                  <div key={group.cat}>
                    <h4 className="font-bold text-xs tracking-wider text-[#E23744] uppercase border-b border-black/5 pb-1">
                      {group.label}
                    </h4>
                    <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                      {groupPages.map((tpl) => (
                        <div
                          key={tpl.id}
                          onClick={() => addPageFromTemplate(tpl.id)}
                          className="group cursor-pointer rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-3 transition hover:border-[#1C1C1C] hover:bg-white hover:shadow-2xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-[#1C1C1C] group-hover:text-[#E23744]">
                              {tpl.title}
                            </span>
                            <span className="rounded bg-black/5 px-1.5 py-0.5 text-[9px] font-bold text-[#71717A]">
                              {tpl.priority}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#71717A]">
                            Includes {tpl.defaultSectionKeys.length} standard sections
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
      {/* INTERACTIVE PREVIEW SHOPPING BAG DRAWER */}
      {isPreviewCartOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white h-full shadow-2xl flex flex-col justify-between p-5">
            <div className="space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <div>
                  <h3 className="font-bold text-base text-zinc-900">
                    Shopping Bag Preview ({previewCartCount})
                  </h3>
                  <p className="text-[11px] text-zinc-500">Test customer bag experience inside Studio</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPreviewCartOpen(false)}
                  className="h-8 w-8 rounded-full bg-zinc-100 font-bold text-zinc-600 hover:text-black cursor-pointer"
                >
                  ×
                </button>
              </div>

              {previewCart.length === 0 ? (
                <div className="py-12 text-center space-y-2 text-xs text-zinc-500">
                  <p className="text-2xl">🛍️</p>
                  <p className="font-semibold text-zinc-700">Your preview bag is empty</p>
                  <p>Click &quot;Add to Bag&quot; on any product card in the canvas to test checkout flow.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {previewCart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 p-2.5 bg-zinc-50">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-zinc-900 truncate">{item.name}</p>
                        <p className="text-[11px] text-zinc-500">₹{item.price.toLocaleString("en-IN")} × {item.qty}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewCart((prev) =>
                              prev
                                .map((x) => (x.id === item.id ? { ...x, qty: x.qty - 1 } : x))
                                .filter((x) => x.qty > 0)
                            )
                          }
                          className="w-6 h-6 rounded-md bg-white border border-zinc-300 text-xs font-bold"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold w-4 text-center">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewCart((prev) =>
                              prev.map((x) => (x.id === item.id ? { ...x, qty: x.qty + 1 } : x))
                            )
                          }
                          className="w-6 h-6 rounded-md bg-white border border-zinc-300 text-xs font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-zinc-200 pt-4 space-y-3">
              <div className="flex items-center justify-between text-sm font-bold text-zinc-900">
                <span>Subtotal</span>
                <span>₹{previewCartTotal.toLocaleString("en-IN")}</span>
              </div>
              {publicUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setIsPreviewCartOpen(false);
                    handleSaveAndPreview();
                  }}
                  className="w-full rounded-xl bg-[#E23744] hover:bg-[#c92f3b] text-white py-2.5 text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  Save &amp; Test Full Live Checkout ↗
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* BRAND KIT MODAL */}
      <BrandKitModal isOpen={showBrandKitModal} onClose={() => setShowBrandKitModal(false)} />

      {/* TEMPLATES GALLERY MODAL */}
      {showTemplatesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-6 shadow-2xl">
            <TemplateGallery
              businessName={config.businessName}
              existingConfig={config}
              customTemplates={state.customWebsiteTemplates ?? []}
              onClose={() => setShowTemplatesModal(false)}
              onApplyTemplate={async (nextCfg, tplName) => {
                const versioned = ensureVersioningState(nextCfg);
                pushConfig(versioned);
                if (versioned.pages[0]) setActivePageId(versioned.pages[0].id);
                setShowTemplatesModal(false);
                setSaveStatus(`Applied "${tplName}" template (save to publish).`);
              }}
              onDeleteCustomTemplate={async (tplId) => {
                const res = await postJson("/api/act", { type: "deleteCustomWebsiteTemplate", templateId: tplId });
                if (res.ok) await refreshBoot();
                setSaveStatus(res.message);
              }}
            />
          </div>
        </div>
      )}

      {/* SAVE AS REUSABLE TEMPLATE MODAL */}
      {saveTemplateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xl space-y-4">
            <h3 className="font-bold text-base text-zinc-900">Save Current Site as Reusable Template</h3>
            <p className="text-xs text-zinc-500">
              Save all pages, sections, and theme styling so your team can reuse this layout anytime.
            </p>
            <input
              type="text"
              value={saveTemplateName}
              onChange={(e) => setSaveTemplateName(e.target.value)}
              placeholder="Template name..."
              className={field}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSaveTemplateOpen(false)}
                className="rounded-xl border border-zinc-200 px-3.5 py-2 text-xs font-bold text-zinc-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingTemplate || saveTemplateName.trim().length < 2}
                onClick={async () => {
                  setSavingTemplate(true);
                  const res = await postJson("/api/act", {
                    type: "saveCustomWebsiteTemplate",
                    name: saveTemplateName.trim(),
                    category: "Custom",
                    styleTag: "Saved Design",
                    config,
                  });
                  if (res.ok) await refreshBoot();
                  setSaveStatus(res.message);
                  setSavingTemplate(false);
                  if (res.ok) setSaveTemplateOpen(false);
                }}
                className="rounded-xl bg-[#E23744] px-4 py-2 text-xs font-bold text-white hover:brightness-110 disabled:opacity-50"
              >
                {savingTemplate ? "Saving…" : "Save Template"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DEV / UAT / PROD CHECKPOINTS & GIT CHECKOUT MODAL */}
      <VersioningCheckpointsModal
        open={showVersioningModal}
        onClose={() => setShowVersioningModal(false)}
        config={config}
        publicUrl={publicUrl}
        isSaving={saving}
        onSaveCheckpoint={async (msg, targetEnv) => {
          await handleCommitCheckpoint(msg, targetEnv);
        }}
        onPromoteEnv={async (fromEnv, toEnv) => {
          await handlePromoteEnvironment(fromEnv, toEnv);
        }}
        onCheckoutCheckpoint={handleCheckoutCheckpoint}
        onDeployCheckpointToEnv={async (cpId, targetEnv) => {
          await handleDeployCheckpointToEnv(cpId, targetEnv);
        }}
      />
    </div>
  );
}
