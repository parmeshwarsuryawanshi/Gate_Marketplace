"use client";

import React, { useState } from "react";
import type {
  NestedBlockType,
  PageInstance,
  SectionInstance,
} from "@/lib/builder/types";
import {
  NESTED_BLOCK_CATALOG,
  buildTargetOptions,
  createDefaultNestedBlock,
  insertNestedBlockIntoTarget,
} from "@/components/builder/nested-element-inspector";
import { DEFAULT_HERO_SLIDES, resolveTextElementOrder } from "@/components/builder/section-registry";

interface SectionStructurePanelProps {
  activePage: PageInstance;
  selectedSection: SectionInstance | null;
  selectedTargetKey: string;
  viewMode: "desktop" | "tablet" | "mobile";
  showLayoutGuides?: boolean;
  onToggleLayoutGuides?: () => void;
  onChangeViewMode: (mode: "desktop" | "tablet" | "mobile") => void;
  onSelectSection: (sectionId: string) => void;
  onSelectTarget: (targetKey: string) => void;
  onUpdateSection: (sectionId: string, patch: Partial<SectionInstance>) => void;
}

const REORDERABLE_SLOTS = new Set(["badge", "heading", "subheading", "cta"]);

type BlueprintArchetype =
  | "navbar"
  | "announcement"
  | "footer"
  | "slider"
  | "split"
  | "card_grid"
  | "centered";

function classifySectionArchetype(sec: SectionInstance): BlueprintArchetype {
  const tk = sec.typeKey;
  if (tk === "main_header" || tk === "desktop_nav" || tk === "mobile_nav") return "navbar";
  if (tk === "announcement_bar") return "announcement";
  if (tk === "main_footer") return "footer";
  if (tk === "hero_slider") return "slider";
  if (sec.variant === "centered_text" || tk === "call_to_action" || tk === "newsletter") return "centered";
  if (
    tk === "product_grid" ||
    tk === "best_sellers" ||
    tk === "shop_by_category" ||
    tk === "why_choose_us" ||
    tk === "policy_cards" ||
    tk === "shipping_information" ||
    tk === "return_exchange_policy" ||
    tk === "warranty_information" ||
    tk === "customer_reviews" ||
    tk === "lookbook_gallery" ||
    tk === "trust_badges"
  ) {
    return "card_grid";
  }
  if (tk === "hero_banner" || tk === "brand_story" || Boolean(sec.content?.mediaUrl)) {
    return "split";
  }
  return sec.content?.items && sec.content.items.length > 0 ? "card_grid" : "centered";
}

export function SectionStructurePanel({
  activePage,
  selectedSection,
  selectedTargetKey,
  viewMode,
  showLayoutGuides = false,
  onToggleLayoutGuides,
  onChangeViewMode,
  onSelectSection,
  onSelectTarget,
  onUpdateSection,
}: SectionStructurePanelProps) {
  const [quickAddType, setQuickAddType] = useState<NestedBlockType>("textbox");

  if (!selectedSection) {
    return (
      <div className="space-y-3">
        <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-4 text-center space-y-2">
          <p className="text-xs font-extrabold text-zinc-800">
            Select a Section to Inspect Its Content Layout
          </p>
          <p className="text-[11px] text-zinc-500">
            Click any section on the canvas or pick one below to see how its badges, headings, descriptions, media, and CTA buttons are arranged across Desktop, Tablet, and Mobile.
          </p>
        </div>

        <div className="space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            Sections on {activePage?.title || "Page"}
          </span>
          {(activePage?.sections || []).map((sec, idx) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => onSelectSection(sec.id)}
              className="w-full flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-3 py-2 text-left hover:border-[#E23744] hover:bg-red-50/30 transition"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-zinc-900 truncate">
                  {idx + 1}. {sec.displayName || sec.content.heading || sec.typeKey}
                </p>
                <p className="text-[10px] font-mono text-zinc-500 truncate">
                  {sec.typeKey} · {sec.variant}
                </p>
              </div>
              <span className="text-[10px] font-bold text-[#E23744]">Inspect →</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const c = selectedSection.content;
  const styles = selectedSection.styles;
  const mediaPos = styles.mediaPosition || "right";
  const mediaPosMobile = styles.mediaPositionMobile || "bottom";
  const ctaPlacement = String(c.customFields?.ctaPlacement || "in_text_column");
  const ctaList = c.ctaButtons || [];
  const isSmallPreview = viewMode === "mobile" || viewMode === "tablet";
  const isStackedDesktop = mediaPos === "top" || mediaPos === "bottom";
  const archetype = classifySectionArchetype(selectedSection);
  const itemsList = c.items || [];
  const nestedRootList = c.nestedBlocks || [];

  // Slider-aware slides + active slide derivation
  const sliderSlides =
    archetype === "slider"
      ? itemsList.length > 0
        ? itemsList
        : DEFAULT_HERO_SLIDES
      : [];
  const activeSlideIdx =
    archetype === "slider"
      ? Math.min(
          Math.max(0, Number(c.customFields?.activeSlideIndex ?? 0)),
          Math.max(0, sliderSlides.length - 1)
        )
      : 0;
  const activeSlideObj =
    archetype === "slider"
      ? ((sliderSlides[activeSlideIdx] || sliderSlides[0] || {}) as Record<string, unknown>)
      : null;

  const effectiveCtaList =
    archetype === "slider" && ctaList.length === 0 && activeSlideObj
      ? [
          ...(activeSlideObj.ctaText
            ? [{ id: "slide-0", label: String(activeSlideObj.ctaText), href: String(activeSlideObj.ctaUrl || "#"), variant: "primary" as const }]
            : []),
          ...(activeSlideObj.secondaryCtaText
            ? [{ id: "slide-1", label: String(activeSlideObj.secondaryCtaText), href: String(activeSlideObj.secondaryCtaUrl || "#"), variant: "secondary" as const }]
            : []),
        ]
      : ctaList;

  const elementOrder = resolveTextElementOrder(c.customFields, effectiveCtaList);
  const targetOptions = buildTargetOptions(selectedSection);

  const renderCtaWireframeChips = () => {
    const orderedCtaKeys = elementOrder.filter((k) => k.startsWith("cta:"));
    if (orderedCtaKeys.length === 0) return null;
    return orderedCtaKeys.map((btnKey) => {
      const i = effectiveCtaList.findIndex((b, idx) => `cta:${b.id || idx}` === btnKey);
      if (i === -1) return null;
      const btn = effectiveCtaList[i];
      const isSel = selectedTargetKey === btnKey;
      const shortLbl = btn.label ? btn.label.slice(0, 13) : `Button ${i + 1}`;
      return (
        <button
          key={btnKey}
          type="button"
          onClick={() => onSelectTarget(btnKey)}
          title={`Select CTA #${i + 1}: ${btn.label || "Button"}`}
          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase border transition ${isSel
              ? "border-zinc-900 bg-zinc-900 text-white"
              : "border-rose-200 bg-rose-50 text-rose-900 hover:border-rose-400"
            }`}
        >
          CTA #{i + 1}: {shortLbl}
        </button>
      );
    });
  };

  const updateCustomFields = (patch: Record<string, unknown>) => {
    onUpdateSection(selectedSection.id, {
      content: {
        ...c,
        customFields: {
          ...(c.customFields || {}),
          ...patch,
        },
      },
    });
  };

  const moveOrderSlot = (slotKey: string, dir: "up" | "down") => {
    const idx = elementOrder.indexOf(slotKey);
    if (idx === -1) return;
    const targetIdx = dir === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= elementOrder.length) return;
    const nextOrder = [...elementOrder];
    const [moved] = nextOrder.splice(idx, 1);
    nextOrder.splice(targetIdx, 0, moved);
    updateCustomFields({ textElementOrder: nextOrder });
  };

  const toggleSlotVisibility = (slotKey: string) => {
    const curStyle = c.elementStyles?.[slotKey] || {};
    if (curStyle.responsiveSyncAll === false && (viewMode === "tablet" || viewMode === "mobile")) {
      const curScr = curStyle[viewMode] || {};
      onUpdateSection(selectedSection.id, {
        content: {
          ...c,
          elementStyles: {
            ...(c.elementStyles || {}),
            [slotKey]: {
              ...curStyle,
              [viewMode]: { ...curScr, hidden: !curScr.hidden },
            },
          },
        },
      });
    } else {
      onUpdateSection(selectedSection.id, {
        content: {
          ...c,
          elementStyles: {
            ...(c.elementStyles || {}),
            [slotKey]: {
              ...curStyle,
              hidden: !curStyle.hidden,
            },
          },
        },
      });
    }
  };

  const isSlotHidden = (slotKey: string): boolean => {
    const st = c.elementStyles?.[slotKey];
    if (!st) return false;
    if (st.responsiveSyncAll === false && (viewMode === "tablet" || viewMode === "mobile")) {
      return Boolean(st[viewMode]?.hidden);
    }
    return Boolean(st.hidden);
  };

  return (
    <div className="space-y-3">
      {/* Header + Screen Switcher */}
      <div className="rounded-xl border border-zinc-200 bg-zinc-900 p-2.5 text-white space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-[9px] font-mono uppercase text-zinc-400">
              Selected Section Content Layout
            </span>
            <p className="text-xs font-extrabold truncate">
              #{selectedSection.typeId}{" "}
              {selectedSection.displayName ||
                c.heading ||
                selectedSection.typeKey.replace(/_/g, " ")}
            </p>
          </div>
          <span className="shrink-0 rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold uppercase">
            {selectedSection.variant}
          </span>
        </div>

        {/* Screen size switcher synced directly with Canvas */}
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-black/35 p-0.5">
          {(["desktop", "tablet", "mobile"] as const).map((scr) => (
            <button
              key={scr}
              type="button"
              onClick={() => onChangeViewMode(scr)}
              className={`rounded-md py-1 text-[10px] font-bold capitalize transition ${viewMode === scr
                ? "bg-white text-zinc-900 shadow-xs"
                : "text-zinc-300 hover:text-white"
                }`}
            >
              {scr}
            </button>
          ))}
        </div>

        {/* Toggle Visual X-Ray Outlines directly on the Canvas */}
        {onToggleLayoutGuides && (
          <button
            type="button"
            onClick={onToggleLayoutGuides}
            className={`w-full flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[10px] font-bold transition ${showLayoutGuides
              ? "border-sky-400 bg-sky-500/20 text-sky-200"
              : "border-white/15 bg-white/10 text-zinc-200 hover:bg-white/15"
              }`}
          >
            <span>Canvas X-Ray Outlines</span>
            <span
              className={`rounded px-1.5 py-0.5 text-[9px] uppercase ${showLayoutGuides ? "bg-sky-400 text-zinc-950" : "bg-black/40 text-zinc-300"
                }`}
            >
              {showLayoutGuides ? "ON" : "OFF"}
            </span>
          </button>
        )}
      </div>

      {/* Live Visual Structural Wireframe Engine (Works for ALL 75 sections) */}
      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-700">
            Visual Layout Wireframe ({viewMode.toUpperCase()})
          </span>
          <span className="rounded bg-zinc-200/80 px-1.5 py-0.5 text-[8px] font-extrabold uppercase text-zinc-700">
            {archetype.replace("_", " ")}
          </span>
        </div>

        {/* 1. NAVBAR WIREFRAME */}
        {archetype === "navbar" && (
          <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-2 space-y-1.5">
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => onSelectTarget("heading")}
                className="rounded border border-sky-200 bg-sky-50 px-2 py-1 text-[9px] font-bold text-sky-900"
              >
                Brand / Logo
              </button>
              <div className="flex-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-center text-[9px] font-semibold text-zinc-600">
                {viewMode === "mobile"
                  ? "☰ Drawer"
                  : `Nav Links (${c.navLinks?.length || 0})`}
              </div>
              <div className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-1 text-[9px] font-bold text-emerald-800">
                Actions
              </div>
            </div>
          </div>
        )}

        {/* 2. ANNOUNCEMENT BAR WIREFRAME */}
        {archetype === "announcement" && (
          <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-2 text-center">
            <button
              type="button"
              onClick={() => onSelectTarget("heading")}
              className="w-full rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-900"
            >
              [Full-Width Promo Strip] {c.heading || "Announcement Copy"}
            </button>
          </div>
        )}

        {/* 3. FOOTER WIREFRAME */}
        {archetype === "footer" && (
          <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-2 space-y-1.5">
            <div className={`grid gap-1.5 ${viewMode === "mobile" ? "grid-cols-1" : "grid-cols-3"}`}>
              <button
                type="button"
                onClick={() => onSelectTarget("heading")}
                className="rounded border border-sky-200 bg-sky-50 p-1.5 text-[9px] font-bold text-sky-900"
              >
                Col 1: Brand
              </button>
              <div className="rounded border border-zinc-200 bg-zinc-50 p-1.5 text-[9px] font-semibold text-zinc-600 text-center">
                Col 2: Links
              </div>
              <div className="rounded border border-zinc-200 bg-zinc-50 p-1.5 text-[9px] font-semibold text-zinc-600 text-center">
                Col 3: Contact
              </div>
            </div>
            <div className="rounded border border-zinc-200 bg-zinc-100 py-0.5 text-center text-[8px] font-bold text-zinc-500">
              Bottom Copyright Bar
            </div>
          </div>
        )}

        {/* 4. SLIDER WIREFRAME & LIVE SLIDE DECK CONTROLS */}
        {archetype === "slider" && (
          <div className="space-y-2.5">
            {/* Interactive Slide Tabs */}
            <div className="flex flex-wrap items-center gap-1">
              {sliderSlides.map((sl, i) => {
                const isActiveSl = activeSlideIdx === i;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      updateCustomFields({ activeSlideIndex: i });
                      onSelectTarget(`item:${i}`);
                    }}
                    title={String((sl as Record<string, unknown>).title || `Slide #${i + 1}`)}
                    className={`rounded-lg px-2 py-1 text-[9px] font-extrabold uppercase border transition ${
                      isActiveSl
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    Slide #{i + 1}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  const baseSlides = itemsList.length > 0 ? [...itemsList] : DEFAULT_HERO_SLIDES.map((s) => ({ ...s }));
                  const newIdx = baseSlides.length;
                  baseSlides.push({
                    badge: "NEW PROMO",
                    title: `Slide #${newIdx + 1} Headline`,
                    subtitle: "Edit headline, image, and CTAs on the right panel.",
                    bgType: "gradient",
                    bgGradient: "linear-gradient(135deg, #09090b 0%, #1e1b4b 100%)",
                    image: "",
                    ctaText: "Explore Now",
                    ctaUrl: "#catalogue",
                  });
                  onUpdateSection(selectedSection.id, {
                    content: {
                      ...c,
                      items: baseSlides,
                      customFields: { ...(c.customFields || {}), activeSlideIndex: newIdx },
                    },
                  });
                  onSelectTarget(`item:${newIdx}`);
                }}
                className="rounded-lg border border-dashed border-[#E23744] bg-red-50/70 px-2 py-1 text-[9px] font-extrabold text-[#E23744] hover:bg-red-100"
              >
                + Slide
              </button>
            </div>

            {/* Active Slide Visual Blueprint */}
            <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-2 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => onSelectTarget("media")}
                  className={`rounded px-1.5 py-0.5 text-[8px] font-bold uppercase border ${
                    selectedTargetKey === "media"
                      ? "bg-zinc-900 text-white border-zinc-900"
                      : "bg-amber-50 text-amber-900 border-amber-200"
                  }`}
                >
                  Slide Frame / Bg
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTarget(`item:${activeSlideIdx}`)}
                  className={`rounded px-1.5 py-0.5 text-[8px] font-bold uppercase border ${
                    selectedTargetKey === `item:${activeSlideIdx}`
                      ? "bg-zinc-900 text-white border-zinc-900"
                      : "bg-emerald-50 text-emerald-900 border-emerald-200"
                  }`}
                >
                  Edit Slide #{activeSlideIdx + 1} Content
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {c.customFields?.showArrows !== false && (
                  <span className="rounded bg-zinc-100 px-1.5 py-3 text-[9px] font-bold text-zinc-500">◀</span>
                )}
                <div className="flex-1 rounded border border-sky-200 bg-sky-50/70 p-2 space-y-1">
                  <div className="flex flex-wrap justify-center gap-1">
                    {elementOrder.map((k) => {
                      if (k.startsWith("cta:")) {
                        const cIdx = effectiveCtaList.findIndex((b, j) => `cta:${b.id || j}` === k);
                        if (cIdx === -1) return null;
                        const btn = effectiveCtaList[cIdx];
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => onSelectTarget(k)}
                            className={`rounded px-1.5 py-0.5 text-[8px] font-bold uppercase border ${
                              selectedTargetKey === k
                                ? "bg-zinc-900 text-white border-zinc-900"
                                : "bg-rose-50 text-rose-900 border-rose-200"
                            }`}
                          >
                            CTA #{cIdx + 1}: {btn.label.slice(0, 12)}
                          </button>
                        );
                      }
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => onSelectTarget(k)}
                          className={`rounded px-1.5 py-0.5 text-[8px] font-bold uppercase border ${
                            selectedTargetKey === k
                              ? "bg-zinc-900 text-white border-zinc-900"
                              : "bg-white text-sky-900 border-sky-200"
                          }`}
                        >
                          {k === "subheading" ? "Subtitle" : k}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {c.customFields?.showArrows !== false && (
                  <span className="rounded bg-zinc-100 px-1.5 py-3 text-[9px] font-bold text-zinc-500">▶</span>
                )}
              </div>

              {c.customFields?.showDots !== false && (
                <div className="flex justify-center gap-1 pt-0.5">
                  {sliderSlides.map((_, dIdx) => (
                    <button
                      key={dIdx}
                      type="button"
                      onClick={() => updateCustomFields({ activeSlideIndex: dIdx })}
                      className={`h-1.5 rounded-full transition ${
                        dIdx === activeSlideIdx ? "w-4 bg-[#E23744]" : "w-1.5 bg-zinc-300"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Quick Slider Settings */}
            <div className="space-y-1.5 rounded-lg border border-zinc-200 bg-white p-2">
              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <span className="block text-[8px] font-bold uppercase text-zinc-500 mb-0.5">Slider Height</span>
                  <div className="grid grid-cols-3 gap-0.5">
                    {(["compact", "medium", "tall"] as const).map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => updateCustomFields({ sliderHeight: h })}
                        className={`rounded border py-0.5 text-[8px] font-bold capitalize ${
                          String(c.customFields?.sliderHeight || "medium") === h
                            ? "bg-zinc-900 text-white border-zinc-900"
                            : "bg-zinc-50 text-zinc-600 border-zinc-200"
                        }`}
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[8px] font-bold uppercase text-zinc-500 mb-0.5">Text Align</span>
                  <div className="grid grid-cols-3 gap-0.5">
                    {(["left", "center", "right"] as const).map((al) => (
                      <button
                        key={al}
                        type="button"
                        onClick={() =>
                          onUpdateSection(selectedSection.id, {
                            styles: { ...styles, contentAlign: al },
                          })
                        }
                        className={`rounded border py-0.5 text-[8px] font-bold capitalize ${
                          (styles.contentAlign || "center") === al
                            ? "bg-zinc-900 text-white border-zinc-900"
                            : "bg-zinc-50 text-zinc-600 border-zinc-200"
                        }`}
                      >
                        {al}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => updateCustomFields({ showArrows: c.customFields?.showArrows === false })}
                  className={`rounded border py-1 text-[9px] font-bold ${
                    c.customFields?.showArrows !== false
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-zinc-200 bg-zinc-50 text-zinc-500"
                  }`}
                >
                  Arrows: {c.customFields?.showArrows !== false ? "Visible" : "Hidden"}
                </button>
                <button
                  type="button"
                  onClick={() => updateCustomFields({ showDots: c.customFields?.showDots === false })}
                  className={`rounded border py-1 text-[9px] font-bold ${
                    c.customFields?.showDots !== false
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-zinc-200 bg-zinc-50 text-zinc-500"
                  }`}
                >
                  Dots: {c.customFields?.showDots !== false ? "Visible" : "Hidden"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 5. MULTI-CARD GRID WIREFRAME (Product Grid, Categories, Why Choose Us, Policies, Reviews) */}
        {archetype === "card_grid" && (
          <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-2 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1 rounded border border-sky-200 bg-sky-50/80 p-1.5">
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => onSelectTarget("badge")}
                  className={`rounded px-1.5 py-0.5 text-[8px] font-bold uppercase border ${selectedTargetKey === "badge"
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-white text-sky-900 border-sky-200"
                    }`}
                >
                  Tag
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTarget("heading")}
                  className={`rounded px-1.5 py-0.5 text-[8px] font-bold uppercase border ${selectedTargetKey === "heading"
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-white text-sky-900 border-sky-200"
                    }`}
                >
                  Heading
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTarget("subheading")}
                  className={`rounded px-1.5 py-0.5 text-[8px] font-bold uppercase border ${selectedTargetKey === "subheading"
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-white text-sky-900 border-sky-200"
                    }`}
                >
                  Desc
                </button>
              </div>
              {ctaList.length > 0 && (
                <div className="flex flex-wrap gap-1">{renderCtaWireframeChips()}</div>
              )}
            </div>

            <div
              className={`grid gap-1 ${viewMode === "mobile"
                ? "grid-cols-2"
                : viewMode === "tablet"
                  ? "grid-cols-2"
                  : itemsList.length <= 3
                    ? "grid-cols-3"
                    : "grid-cols-4"
                }`}
            >
              {(itemsList.length > 0 ? itemsList.slice(0, 8) : [{}, {}, {}, {}]).map((_, i) => {
                const slotKey = `item:${i}`;
                const isSel = selectedTargetKey === slotKey;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => onSelectTarget(slotKey)}
                    className={`rounded border py-2 px-1 text-center text-[8px] font-extrabold uppercase transition ${isSel
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:border-emerald-400"
                      }`}
                  >
                    Card #{i + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 6. CENTERED / FORM / ACCORDION / GENERIC WIREFRAME */}
        {archetype === "centered" && (
          <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-2 space-y-1.5 text-center">
            <div className="flex flex-wrap justify-center gap-1">
              {c.badge !== undefined && (
                <button
                  type="button"
                  onClick={() => onSelectTarget("badge")}
                  className={`rounded px-2 py-0.5 text-[8px] font-bold uppercase border ${selectedTargetKey === "badge"
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-sky-50 text-sky-900 border-sky-200"
                    }`}
                >
                  Badge
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelectTarget("heading")}
                className={`rounded px-2 py-0.5 text-[8px] font-bold uppercase border ${selectedTargetKey === "heading"
                  ? "bg-zinc-900 text-white border-zinc-900"
                  : "bg-sky-50 text-sky-900 border-sky-200"
                  }`}
              >
                Heading
              </button>
              <button
                type="button"
                onClick={() => onSelectTarget("subheading")}
                className={`rounded px-2 py-0.5 text-[8px] font-bold uppercase border ${selectedTargetKey === "subheading"
                  ? "bg-zinc-900 text-white border-zinc-900"
                  : "bg-sky-50 text-sky-900 border-sky-200"
                  }`}
              >
                Description
              </button>
            </div>
            {c.bodyText && (
              <button
                type="button"
                onClick={() => onSelectTarget("body")}
                className="w-full rounded border border-zinc-200 bg-zinc-50 py-1 text-[8px] font-bold text-zinc-700"
              >
                Body Copy Block
              </button>
            )}
            {ctaList.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1 pt-0.5">
                {renderCtaWireframeChips()}
              </div>
            )}
          </div>
        )}

        {/* 7. SPLIT HERO / BRAND STORY WIREFRAME */}
        {archetype === "split" && (
          <div
            className={`grid gap-1.5 rounded-lg border border-dashed border-zinc-300 bg-white p-2 ${isSmallPreview || isStackedDesktop ? "grid-cols-1" : "grid-cols-2"
              }`}
          >
            {/* Text Group Box */}
            <div
              className={`rounded-md border border-sky-200 bg-sky-50/70 p-1.5 space-y-1 ${isSmallPreview
                ? mediaPosMobile === "top"
                  ? "order-2"
                  : "order-1"
                : mediaPos === "left" || mediaPos === "top"
                  ? "order-2"
                  : "order-1"
                }`}
            >
              <span className="block text-[8px] font-extrabold uppercase text-sky-700">
                Text Column Stack
              </span>
              <div className="flex flex-wrap gap-1">
                {elementOrder
                  .filter((k) => !(k.startsWith("cta:") && ctaPlacement === "full_bottom"))
                  .map((k) => {
                    if (k.startsWith("cta:")) {
                      const idx = ctaList.findIndex((b, i) => `cta:${b.id || i}` === k);
                      if (idx === -1) return null;
                      const btn = ctaList[idx];
                      const shortLbl = btn.label ? btn.label.slice(0, 13) : `Button ${idx + 1}`;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => onSelectTarget(k)}
                          title={`Select CTA #${idx + 1}: ${btn.label || "Button"}`}
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase border transition ${selectedTargetKey === k
                              ? "border-zinc-900 bg-zinc-900 text-white"
                              : "border-rose-200 bg-rose-50 text-rose-900 hover:border-rose-400"
                            }`}
                        >
                          CTA #{idx + 1}: {shortLbl}
                        </button>
                      );
                    }
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => onSelectTarget(k)}
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase border transition ${selectedTargetKey === k
                            ? "border-zinc-900 bg-zinc-900 text-white"
                            : "border-sky-200 bg-white text-sky-900 hover:border-sky-400"
                          }`}
                      >
                        {k === "subheading" ? "Desc" : k}
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Media Box */}
            {(!isSmallPreview || mediaPosMobile !== "hidden") && (
              <button
                type="button"
                onClick={() => onSelectTarget("media")}
                className={`rounded-md border p-2 text-center transition ${selectedTargetKey === "media"
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-amber-200 bg-amber-50/80 text-amber-900 hover:border-amber-400"
                  } ${isSmallPreview
                    ? mediaPosMobile === "top"
                      ? "order-1"
                      : "order-2"
                    : mediaPos === "left" || mediaPos === "top"
                      ? "order-1"
                      : "order-2"
                  }`}
              >
                <span className="block text-[9px] font-extrabold uppercase">
                  Media (Image)
                </span>
                <span className="block text-[8px] opacity-75">
                  {isSmallPreview
                    ? mediaPosMobile === "top"
                      ? "Mobile: Above Text"
                      : "Mobile: Under Text"
                    : `Desktop: ${mediaPos}`}
                </span>
              </button>
            )}

            {/* Optional Full Width CTA Row */}
            {ctaPlacement === "full_bottom" && ctaList.length > 0 && (
              <div
                className={`${!isSmallPreview && !isStackedDesktop ? "col-span-2" : ""
                  } order-3 flex flex-wrap items-center gap-1 rounded-md border border-rose-200 bg-rose-50/70 p-1.5`}
              >
                <span className="text-[8px] font-extrabold uppercase text-rose-700 mr-1">
                  Below Split:
                </span>
                {renderCtaWireframeChips()}
              </div>
            )}
          </div>
        )}

        {/* Custom Nested Children Zone appended to section */}
        {nestedRootList.length > 0 && (
          <div className="rounded-lg border border-dashed border-violet-300 bg-violet-50/60 p-1.5 space-y-1">
            <span className="block text-[8px] font-extrabold uppercase text-violet-700">
              Custom Nested Blocks Below ({nestedRootList.length})
            </span>
            <div className="flex flex-wrap gap-1">
              {nestedRootList.map((nb) => (
                <button
                  key={nb.id}
                  type="button"
                  onClick={() => onSelectTarget(`nested:${nb.id}`)}
                  className={`rounded px-1.5 py-0.5 text-[8px] font-bold uppercase border ${selectedTargetKey === `nested:${nb.id}`
                    ? "bg-zinc-900 text-white border-zinc-900"
                    : "bg-white text-violet-900 border-violet-200"
                    }`}
                >
                  [{nb.type}] {nb.text?.slice(0, 14) || nb.label || nb.type}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Desktop & Mobile Placement Switches for Split Layouts */}
        {archetype === "split" && (
          <div className="space-y-2 pt-1">
            <div>
              <span className="block text-[9px] font-bold uppercase text-zinc-500 mb-1">
                Desktop Arrangement
              </span>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ["right", "Img Right"],
                    ["left", "Img Left"],
                    ["top", "Img Top"],
                    ["bottom", "Img Below"],
                  ] as const
                ).map(([pos, lbl]) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() =>
                      onUpdateSection(selectedSection.id, {
                        styles: { ...styles, mediaPosition: pos },
                      })
                    }
                    className={`rounded border py-1 text-[9px] font-bold transition ${mediaPos === pos
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
                      }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-[9px] font-bold uppercase text-red-700 mb-1">
                Mobile View Only ({viewMode === "mobile" ? "Active Preview" : "375px"})
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    ["bottom", "Under Text"],
                    ["top", "Above Text"],
                    ["hidden", "Hide Media"],
                  ] as const
                ).map(([mPos, lbl]) => (
                  <button
                    key={mPos}
                    type="button"
                    onClick={() => {
                      onUpdateSection(selectedSection.id, {
                        styles: { ...styles, mediaPositionMobile: mPos },
                      });
                      if (viewMode !== "mobile") onChangeViewMode("mobile");
                    }}
                    className={`rounded border py-1 text-[9px] font-bold transition ${mediaPosMobile === mPos
                      ? "border-[#E23744] bg-[#E23744] text-white"
                      : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
                      }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-[9px] font-bold uppercase text-zinc-500 mb-1">
                CTA Buttons Placement
              </span>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => updateCustomFields({ ctaPlacement: "in_text_column" })}
                  className={`rounded border py-1 text-[9px] font-bold ${ctaPlacement === "in_text_column"
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-600"
                    }`}
                >
                  Inside Text Column
                </button>
                <button
                  type="button"
                  onClick={() => updateCustomFields({ ctaPlacement: "full_bottom" })}
                  className={`rounded border py-1 text-[9px] font-bold ${ctaPlacement === "full_bottom"
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-600"
                    }`}
                >
                  Full Width Below Split
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Text Column Element Stack Order & Tree */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            Elements &amp; Nested Tree (2-Way Sync)
          </span>
          <span className="text-[9px] text-zinc-400">Click to edit →</span>
        </div>

        {/* Text stack reorderable slots first */}
        <div className="rounded-xl border border-zinc-200 bg-white p-2 space-y-1">
          <span className="block text-[9px] font-bold uppercase text-zinc-400 px-1">
            Text Column Stack Order
          </span>
          {elementOrder.map((slotKey, idx) => {
            const isIndividualCta = slotKey.startsWith("cta:");
            const ctaIdx = isIndividualCta
              ? effectiveCtaList.findIndex((b, i) => `cta:${b.id || i}` === slotKey)
              : -1;
            const ctaBtn = ctaIdx >= 0 ? effectiveCtaList[ctaIdx] : undefined;

            const activeBadgeText =
              archetype === "slider" && activeSlideObj
                ? String(activeSlideObj.badge || "No Badge")
                : c.badge || "Tag";
            const activeHeadingText =
              archetype === "slider" && activeSlideObj
                ? String(activeSlideObj.title || "Slide Title")
                : c.heading || "Title";
            const activeSubText =
              archetype === "slider" && activeSlideObj
                ? String(activeSlideObj.subtitle || "Slide Subtitle")
                : c.subheading || "Subtitle";

            const labelText = isIndividualCta
              ? `CTA #${ctaIdx + 1}: ${ctaBtn?.label || "Button"}`
              : slotKey === "badge"
                ? `Badge: ${activeBadgeText}`
                : slotKey === "heading"
                  ? `Heading: ${activeHeadingText}`
                  : slotKey === "subheading"
                    ? `Description: ${activeSubText}`
                    : slotKey;

            const targetKeyToSelect = slotKey;
            const isSelected = selectedTargetKey === slotKey;
            const canToggleVisibility = REORDERABLE_SLOTS.has(slotKey) || isIndividualCta;
            const hidden = canToggleVisibility ? isSlotHidden(slotKey) : false;

            return (
              <div
                key={slotKey}
                className={`flex items-center justify-between gap-1 rounded-lg border px-2 py-1 text-xs transition ${isSelected
                  ? "border-[#E23744] bg-red-50/70 font-bold text-zinc-900"
                  : "border-zinc-100 bg-zinc-50/60 hover:bg-zinc-100 text-zinc-700"
                  }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectTarget(targetKeyToSelect)}
                  className="flex-1 min-w-0 text-left truncate text-[11px]"
                >
                  {labelText}
                </button>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveOrderSlot(slotKey, "up")}
                    className="rounded px-1 py-0.5 text-[10px] font-bold text-zinc-500 hover:bg-white disabled:opacity-25"
                    title="Move up in stack"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === elementOrder.length - 1}
                    onClick={() => moveOrderSlot(slotKey, "down")}
                    className="rounded px-1 py-0.5 text-[10px] font-bold text-zinc-500 hover:bg-white disabled:opacity-25"
                    title="Move down in stack"
                  >
                    ↓
                  </button>
                  {canToggleVisibility && (
                    <button
                      type="button"
                      onClick={() => toggleSlotVisibility(slotKey)}
                      className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${hidden
                        ? "bg-red-100 text-red-700"
                        : "bg-emerald-50 text-emerald-700"
                        }`}
                      title={`Toggle visibility (${viewMode})`}
                    >
                      {hidden ? "Off" : "On"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Complete Selectable Hierarchy Tree */}
        <div className="rounded-xl border border-zinc-200 bg-white p-2 space-y-1">
          <span className="block text-[9px] font-bold uppercase text-zinc-400 px-1">
            All Section Targets &amp; Nested Blocks
          </span>
          {targetOptions.map((opt) => {
            const isSelected = selectedTargetKey === opt.key;
            const hidden =
              opt.kind === "slot" ? isSlotHidden(opt.key) : false;
            return (
              <div
                key={opt.key}
                style={{ paddingLeft: `${opt.depth * 10 + 6}px` }}
                className={`flex items-center justify-between gap-1.5 rounded-lg py-1 pr-1.5 text-[11px] transition ${isSelected
                  ? "bg-zinc-900 text-white font-bold"
                  : "hover:bg-zinc-100 text-zinc-700"
                  }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectTarget(opt.key)}
                  className="flex items-center gap-1.5 min-w-0 flex-1 text-left"
                >
                  <span
                    className={`rounded px-1 py-0.2 text-[8px] font-extrabold uppercase shrink-0 ${isSelected
                      ? "bg-[#E23744] text-white"
                      : "bg-zinc-200 text-zinc-700"
                      }`}
                  >
                    {opt.badgeText}
                  </span>
                  <span className="truncate">{opt.label}</span>
                </button>
                {opt.kind === "slot" && (
                  <button
                    type="button"
                    onClick={() => toggleSlotVisibility(opt.key)}
                    className={`rounded px-1 py-0.5 text-[9px] font-bold ${hidden
                      ? "bg-red-500/20 text-red-300"
                      : isSelected
                        ? "bg-white/15 text-white"
                        : "bg-zinc-100 text-zinc-600"
                      }`}
                  >
                    {hidden ? "Off" : "On"}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Add Nested Block directly inside selected target */}
        <div className="flex items-center gap-1.5 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-2">
          <select
            value={quickAddType}
            onChange={(e) => setQuickAddType(e.target.value as NestedBlockType)}
            className="flex-1 min-w-0 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-semibold text-zinc-800"
          >
            {NESTED_BLOCK_CATALOG.map((item) => (
              <option key={item.type} value={item.type}>
                + {item.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              const newNode = createDefaultNestedBlock(quickAddType);
              const nextContent = insertNestedBlockIntoTarget(
                c,
                selectedTargetKey,
                newNode
              );
              onUpdateSection(selectedSection.id, { content: nextContent });
              onSelectTarget(`nested:${newNode.id}`);
            }}
            className="shrink-0 rounded-lg bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#E23744]"
          >
            Add Inside
          </button>
        </div>
      </div>
    </div>
  );
}
