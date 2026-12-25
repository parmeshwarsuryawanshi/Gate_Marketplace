"use client";

import React, { useState } from "react";
import { inr } from "@/lib/format";
import { QrCodeSvg } from "@/lib/event-planner/qr-code";
import type { BrandKit, MarketEvent, Product, Shop } from "@/lib/types";
import type { BackgroundStyle, CanvasFormat, CanvasLayer } from "./banner-studio";

export interface SavedStudioProjectMeta {
  id: string;
  title: string;
  scope: "stall" | "event";
  format: CanvasFormat;
  pageCount: number;
  updatedAt: string;
}

export type CanvaToolTab =
  | "templates"
  | "elements"
  | "text"
  | "styles"
  | "uploads"
  | "background"
  | "buttons"
  | "layers"
  | "qr"
  | "designs";

export interface CanvaStyleTheme {
  id: string;
  name: string;
  bg: BackgroundStyle;
  headingFont: string;
  bodyFont: string;
  primaryText: string;
  secondaryText: string;
  accentFill: string;
  accentText: string;
}

interface CanvaLeftPanelProps {
  activeTab: CanvaToolTab;
  collapsed: boolean;
  onSelectTab: (tab: CanvaToolTab) => void;
  onToggleCollapse: () => void;
  studioScope: "stall" | "event";
  onChangeScope: (scope: "stall" | "event") => void;
  shop?: Shop | null;
  stallProducts: Product[];
  allEvents: MarketEvent[];
  selectedEventSlug?: string;
  onSelectEventSlug: (slug: string) => void;
  selectedProductId?: string;
  onSelectProductId: (id: string) => void;
  onApplyTemplate: (templateId: string, format?: CanvasFormat) => void;
  onAddLayer: (layer: Omit<CanvasLayer, "id" | "zIndex">) => void;
  onApplyStyleTheme: (theme: CanvaStyleTheme) => void;
  styleThemes: CanvaStyleTheme[];
  bgPresets: BackgroundStyle[];
  stockBackgrounds: { name: string; src: string }[];
  canvasBg: BackgroundStyle;
  onSetCanvasBg: (bg: BackgroundStyle) => void;
  onTriggerUpload: () => void;
  onTriggerBgUpload: () => void;
  customPhotoInput: string;
  onChangeCustomPhotoInput: (val: string) => void;
  layers: CanvasLayer[];
  selectedIds: string[];
  onSelectLayer: (id: string, additive?: boolean) => void;
  onUpdateLayerById: (id: string, updates: Partial<CanvasLayer>) => void;
  onMoveLayerStep: (id: string, dir: "up" | "down") => void;
  onDeleteLayerById: (id: string) => void;
  onToggleGroup: () => void;
  stickerPresets: { id: string; label: string; icon: string }[];
  renderButtonSvgIcon: (icon?: string, className?: string) => React.ReactNode;
  savedBrandKit?: Partial<BrandKit> | null;
  onApplyBrandKit?: () => void;
  onOpenBrandKitModal?: () => void;
  onBulkCreate?: (mode: "stall_products" | "event_promos") => void;
  onMagicWrite?: (tone: "urgent" | "warm" | "hinglish" | "marathi") => void;
  savedProjects?: SavedStudioProjectMeta[];
  onSaveProject?: (title?: string) => void;
  onLoadProject?: (id: string) => void;
  onDeleteProject?: (id: string) => void;
}

const RAIL_ITEMS: { id: CanvaToolTab; label: string; path: string }[] = [
  { id: "templates", label: "Design", path: "M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" },
  { id: "elements", label: "Elements", path: "M4 6a2 2 0 012-2h5a2 2 0 012 2v5a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 15a4 4 0 108 0 4 4 0 00-8 0zM4 20l4-6 4 6H4z" },
  { id: "text", label: "Text", path: "M4 6h16M12 6v13M8 19h8" },
  { id: "styles", label: "Brand", path: "M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485" },
  { id: "uploads", label: "Uploads", path: "M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" },
  { id: "background", label: "Backdrop", path: "M4 6a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm3 9l3-3 3 3 4-4" },
  { id: "buttons", label: "Buttons", path: "M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5" },
  { id: "layers", label: "Layers", path: "M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" },
  { id: "qr", label: "QR & UPI", path: "M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 3h2v3h-2v-3zm3-3h3v2h-3v-2zm0 4h3v2h-3v-2z" },
  { id: "designs", label: "Saved", path: "M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" },
];

/**
 * Light-themed Canva Pro Left Navigation Rail and Contextual Asset Drawer.
 */
export function CanvaLeftPanel({
  activeTab,
  collapsed,
  onSelectTab,
  onToggleCollapse,
  studioScope,
  onChangeScope,
  shop,
  stallProducts,
  allEvents,
  selectedEventSlug,
  onSelectEventSlug,
  selectedProductId,
  onSelectProductId,
  onApplyTemplate,
  onAddLayer,
  onApplyStyleTheme,
  styleThemes,
  bgPresets,
  stockBackgrounds,
  canvasBg,
  onSetCanvasBg,
  onTriggerUpload,
  onTriggerBgUpload,
  customPhotoInput,
  onChangeCustomPhotoInput,
  layers,
  selectedIds,
  onSelectLayer,
  onUpdateLayerById,
  onMoveLayerStep,
  onDeleteLayerById,
  onToggleGroup,
  stickerPresets,
  renderButtonSvgIcon,
  savedBrandKit,
  onApplyBrandKit,
  onOpenBrandKitModal,
  onBulkCreate,
  onMagicWrite,
  savedProjects = [],
  onSaveProject,
  onLoadProject,
  onDeleteProject,
}: CanvaLeftPanelProps) {
  const [templateSearch, setTemplateSearch] = useState("");
  const [layerSearch, setLayerSearch] = useState("");
  const [projectTitleInput, setProjectTitleInput] = useState("");
  const [qrMode, setQrMode] = useState<"link" | "upi">("link");
  const [upiId, setUpiId] = useState("gate@upi");
  const [upiName, setUpiName] = useState(shop?.name || "Gate Merchant");
  const [upiAmount, setUpiAmount] = useState("");
  const [qrInput, setQrInput] = useState(
    studioScope === "event"
      ? `https://gate.market/events/${selectedEventSlug || "sunset-flea"}/checkin`
      : `https://gate.market/store/${shop?.slug || "stall"}`
  );

  const activeQrPayload =
    qrMode === "upi"
      ? `upi://pay?pa=${encodeURIComponent(upiId.trim() || "gate@upi")}&pn=${encodeURIComponent(upiName.trim() || "Gate Store")}${upiAmount.trim() ? `&am=${encodeURIComponent(upiAmount.trim())}` : ""}&cu=INR`
      : qrInput || "https://gate.market";

  const stallTemplates: { id: string; title: string; desc: string; format: CanvasFormat; tag: string }[] = [
    { id: "product_launch", title: "New Product Launch Drop", desc: "Photo hero, price pill, Order CTA", format: "instagram_post", tag: "Square 1:1" },
    { id: "flea_location", title: "Weekend Flea Stall Location", desc: "Event name, stall code, direction pin", format: "story_status", tag: "Story 9:16" },
    { id: "festive_sale", title: "Festive Mega Sale", desc: "Bold typography, offer pill, WhatsApp CTA", format: "instagram_post", tag: "Square 1:1" },
    { id: "counter_qr_standee", title: "Countertop UPI & IG Standee", desc: "Printable 5×7 QR payment & menu card", format: "standee_a5", tag: "Print A5" },
    { id: "food_menu", title: "Gourmet Food & Rate Special", desc: "Appetizing dish focus + price tag", format: "product_square", tag: "Menu 1:1" },
  ];

  const eventTemplates: { id: string; title: string; desc: string; format: CanvasFormat; tag: string }[] = [
    { id: "event_launch", title: "Official Event Launch Poster", desc: "Venue hero, date pill, free gate pass RSVP", format: "story_status", tag: "Story 9:16" },
    { id: "vendor_calling", title: "Vendor Calling & Stall Booking", desc: "Stalls open, FCFS instant confirmation", format: "instagram_post", tag: "Square 1:1" },
    { id: "artist_lineup", title: "Live Music & Stage Schedule", desc: "Acoustic band, DJ lineup, timings", format: "story_status", tag: "Story 9:16" },
    { id: "gate_signage", title: "Gate Entrance & Directional Sign", desc: "Printable high-contrast check-in sign", format: "standee_a5", tag: "Print A5" },
    { id: "floor_plan_blueprint", title: "2D Venue Blueprint & Floor Map", desc: "CAD stall rows, stage & entry gate", format: "floor_plan", tag: "Blueprint 3:2" },
  ];

  const visibleTemplates = (studioScope === "stall" ? stallTemplates : eventTemplates).filter(
    (t) =>
      !templateSearch.trim() ||
      t.title.toLowerCase().includes(templateSearch.toLowerCase()) ||
      t.desc.toLowerCase().includes(templateSearch.toLowerCase())
  );

  return (
    <div className="flex shrink-0 z-10 bg-white">
      {/* VERTICAL CANVA ICON RAIL */}
      <div className="w-[70px] border-r border-[#ECE5D8] bg-white flex flex-col items-center py-2.5 gap-1 shrink-0">
        {RAIL_ITEMS.map((item) => {
          const isActive = activeTab === item.id && !collapsed;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (activeTab === item.id && !collapsed) onToggleCollapse();
                else {
                  onSelectTab(item.id);
                  if (collapsed) onToggleCollapse();
                }
              }}
              className={`w-14 py-2 rounded-xl flex flex-col items-center justify-center text-[10px] font-bold transition cursor-pointer ${
                isActive
                  ? "bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white shadow-sm shadow-orange-500/20"
                  : "text-slate-600 hover:text-slate-900 hover:bg-[#FCF7EF]"
              }`}
            >
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.85}>
                <path strokeLinecap="round" strokeLinejoin="round" d={item.path} />
              </svg>
              <span className="mt-1 leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* EXPANDED TOOL DRAWER */}
      {!collapsed && (
        <aside className="w-76 border-r border-[#ECE5D8] bg-white p-4 overflow-y-auto shrink-0 text-xs space-y-4">
          {/* TAB 1: DESIGN TEMPLATES */}
          {activeTab === "templates" && (
            <div className="space-y-3.5">
              {/* Dual Mode Scope Switcher: Stall Studio vs Event Studio */}
              <div className="flex rounded-xl bg-[#FCF7EF] p-1 border border-[#ECE5D8] text-xs">
                <button
                  type="button"
                  onClick={() => onChangeScope("stall")}
                  className={`flex-1 py-1.5 rounded-lg font-bold text-center transition cursor-pointer ${
                    studioScope === "stall"
                      ? "bg-gradient-to-r from-[#C81E2B] via-[#E23744] to-[#F43F5E] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Stall Studio
                </button>
                <button
                  type="button"
                  onClick={() => onChangeScope("event")}
                  className={`flex-1 py-1.5 rounded-lg font-bold text-center transition cursor-pointer ${
                    studioScope === "event"
                      ? "bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Event Studio
                </button>
              </div>

              {/* Live Context Source Picker (Hydrates real data into templates) */}
              {studioScope === "event" && allEvents.length > 0 && (
                <div className="p-2.5 rounded-xl bg-[#FCF7EF] border border-[#ECE5D8] space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#9A3412] block">
                    Active Event Data Source
                  </label>
                  <select
                    value={selectedEventSlug || ""}
                    onChange={(e) => onSelectEventSlug(e.target.value)}
                    className="w-full rounded-lg border border-[#ECE5D8] bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-900 outline-none"
                  >
                    {allEvents.map((ev) => (
                      <option key={ev.id} value={ev.slug}>
                        {ev.title} ({ev.venue.area})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {studioScope === "stall" && stallProducts.length > 0 && (
                <div className="p-2.5 rounded-xl bg-[#FCF7EF] border border-[#ECE5D8] space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-[#9A3412] block">
                    Feature Stall Product
                  </label>
                  <select
                    value={selectedProductId || ""}
                    onChange={(e) => onSelectProductId(e.target.value)}
                    className="w-full rounded-lg border border-[#ECE5D8] bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-900 outline-none"
                  >
                    <option value="">All Products (Shop Showcase)</option>
                    {stallProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {inr(p.price)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {onBulkCreate && (
                <button
                  type="button"
                  onClick={() => onBulkCreate(studioScope === "stall" ? "stall_products" : "event_promos")}
                  className="w-full p-2.5 rounded-xl bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] border border-[#FDBA74]/80 hover:border-[#E23744] text-left cursor-pointer transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black text-[#9A3412]">
                      {studioScope === "stall" ? "Magic Bulk Create Catalogue" : "Magic Bulk Create Exhibitor Deck"}
                    </span>
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-white text-[#E23744] border border-[#FDBA74]/60">
                      Auto Deck
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-600 mt-0.5 leading-snug">
                    {studioScope === "stall"
                      ? `Generate ${Math.min(Math.max(stallProducts.length, 3), 6)} product slide pages in 1 click`
                      : "Generate multi-page event pass & booth highlight cards"}
                  </p>
                </button>
              )}

              <input
                type="text"
                value={templateSearch}
                onChange={(e) => setTemplateSearch(e.target.value)}
                placeholder="Search Canva templates..."
                className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#E23744] outline-none"
              />

              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {studioScope === "stall" ? "Stall Business Templates" : "Event Organizer Templates"}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Click any layout to auto-populate with live store/event data.
                </p>
              </div>

              <div className="space-y-2">
                {visibleTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onApplyTemplate(tpl.id, tpl.format)}
                    className="w-full text-left p-3 rounded-xl border border-[#ECE5D8] bg-white hover:bg-gradient-to-r hover:from-[#FFF1F2] hover:to-[#FFF7ED] hover:border-[#FDBA74] transition group cursor-pointer shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-slate-900 group-hover:text-[#C81E2B] text-xs">{tpl.title}</p>
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#FCF7EF] text-[#9A3412] border border-[#ECE5D8] shrink-0">
                        {tpl.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{tpl.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: ELEMENTS, SHAPES & PHOTO FRAMES */}
          {activeTab === "elements" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Shapes &amp; Geometry</h3>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {[
                    {
                      label: "Card Box",
                      preview: <div className="h-7 w-11 rounded-md bg-slate-200 border border-slate-300" />,
                      layer: { type: "shape" as const, name: "Card Container", x: 50, y: 50, width: 50, height: 28, shapeType: "rectangle" as const, fillColor: "#FFFFFF", borderRadius: 12, shadow: "elevated" as const },
                    },
                    {
                      label: "Flame Pill",
                      preview: <div className="h-5 w-12 rounded-full bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706]" />,
                      layer: { type: "shape" as const, name: "Flame Accent", x: 50, y: 50, width: 58, height: 9, shapeType: "pill" as const, fillColor: "#E23744", gradientFill: "linear-gradient(135deg, #E23744 0%, #EA580C 50%, #D97706 100%)", borderRadius: 99, shadow: "soft" as const },
                    },
                    {
                      label: "Circle Badge",
                      preview: <div className="h-7 w-7 rounded-full bg-[#E23744]" />,
                      layer: { type: "shape" as const, name: "Circle Seal", x: 50, y: 50, width: 22, height: 22, shapeType: "circle" as const, fillColor: "#E23744", shadow: "glow" as const },
                    },
                    {
                      label: "Divider Rule",
                      preview: <div className="h-0.5 w-12 bg-slate-400 my-3" />,
                      layer: { type: "shape" as const, name: "Divider Line", x: 50, y: 50, width: 70, height: 1, shapeType: "line" as const, fillColor: "#FFFFFF", opacity: 0.5 },
                    },
                  ].map((el, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onAddLayer(el.layer)}
                      className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] p-3 hover:border-[#E23744]/40 hover:bg-[#FFF0F1] flex flex-col items-center gap-1.5 cursor-pointer transition"
                    >
                      {el.preview}
                      <span className="text-[11px] font-semibold text-slate-800">{el.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#ECE5D8]">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Photo Frame Cutouts</h3>
                <p className="text-[10px] text-slate-500 mb-2">Drop masked product photos</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["circle", "arch", "hexagon", "star", "rounded"] as const).map((mask) => (
                    <button
                      key={mask}
                      type="button"
                      onClick={() =>
                        onAddLayer({
                          type: "image",
                          name: `${mask} Frame`,
                          x: 50,
                          y: 48,
                          width: 44,
                          height: 44,
                          src: "/media/jewellery.jpg",
                          imageMask: mask,
                          borderRadius: mask === "rounded" ? 20 : 12,
                          shadow: "elevated",
                        })
                      }
                      className="py-2 px-1 rounded-xl border border-[#ECE5D8] bg-white hover:bg-[#FFF7ED] hover:border-[#FDBA74] text-[10px] font-bold text-slate-800 capitalize cursor-pointer"
                    >
                      {mask}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#ECE5D8]">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Trust &amp; Price Badges</h3>
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {stickerPresets.map((stk) => (
                    <button
                      key={stk.id}
                      type="button"
                      onClick={() =>
                        onAddLayer({
                          type: "badge",
                          name: stk.label,
                          x: 50,
                          y: 50,
                          badgeLabel: stk.label,
                          fillColor: "#FFFFFF",
                          color: "#0F172A",
                        })
                      }
                      className="w-full text-left px-3 py-2 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] hover:bg-[#FFF0F1] font-semibold text-[11px] text-slate-800 cursor-pointer transition"
                    >
                      {stk.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TEXT & TYPOGRAPHY LOCKUPS */}
          {activeTab === "text" && (
            <div className="space-y-3">
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Add Text Box</h3>
                <p className="text-[11px] text-slate-500">Double-click any text on canvas to edit inline</p>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAddLayer({
                    type: "text",
                    name: "Main Heading",
                    x: 50,
                    y: 30,
                    width: 80,
                    height: 14,
                    text: "Add a Headline",
                    fontSize: 34,
                    fontFamily: "'Playfair Display', serif",
                    fontWeight: "900",
                    color: "#FFFFFF",
                    textAlign: "center",
                    textEffect: "shadow",
                  })
                }
                className="w-full text-left rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] hover:bg-[#FFF0F1] p-3 cursor-pointer transition"
              >
                <p className="font-bold text-lg text-slate-900">Add a heading</p>
                <p className="text-[10px] text-slate-500">Playfair Display · 34px Bold</p>
              </button>

              <button
                type="button"
                onClick={() =>
                  onAddLayer({
                    type: "text",
                    name: "Subheading",
                    x: 50,
                    y: 46,
                    width: 76,
                    height: 10,
                    text: "Add a supporting subheading",
                    fontSize: 18,
                    fontFamily: "'Montserrat', sans-serif",
                    fontWeight: "600",
                    color: "#FFFFFF",
                    textAlign: "center",
                  })
                }
                className="w-full text-left rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] hover:bg-[#FFF0F1] p-3 cursor-pointer transition"
              >
                <p className="font-semibold text-sm text-slate-800">Add a subheading</p>
                <p className="text-[10px] text-slate-500">Montserrat · 18px SemiBold</p>
              </button>

              <button
                type="button"
                onClick={() =>
                  onAddLayer({
                    type: "text",
                    name: "Body Copy",
                    x: 50,
                    y: 62,
                    width: 78,
                    height: 10,
                    text: "Add stall timing, booth code & offer details here.",
                    fontSize: 13,
                    fontFamily: "var(--font-outfit), sans-serif",
                    fontWeight: "normal",
                    color: "#FFFFFF",
                    textAlign: "center",
                  })
                }
                className="w-full text-left rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] hover:bg-[#FFF0F1] p-3 cursor-pointer transition"
              >
                <p className="text-xs text-slate-700">Add a little bit of body text</p>
                <p className="text-[10px] text-slate-500">Outfit · 13px Regular</p>
              </button>

              <div className="pt-2 border-t border-[#ECE5D8] space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Font Combination Lockups
                </span>
                {[
                  {
                    title: "MEGA FLEA DROP",
                    font: "'Bebas Neue', sans-serif",
                    size: 40,
                    effect: "lift" as const,
                    color: "#FDE68A",
                  },
                  {
                    title: "Handmade in Pune",
                    font: "'Caveat', cursive",
                    size: 32,
                    effect: "shadow" as const,
                    color: "#FFFFFF",
                  },
                  {
                    title: "CURVED STALL ARCH",
                    font: "'Montserrat', sans-serif",
                    size: 24,
                    effect: "curved" as const,
                    color: "#FDE68A",
                  },
                ].map((lockup, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      onAddLayer({
                        type: "text",
                        name: lockup.title,
                        x: 50,
                        y: 50,
                        width: 78,
                        height: lockup.effect === "curved" ? 22 : 14,
                        text: lockup.title,
                        fontSize: lockup.size,
                        fontFamily: lockup.font,
                        fontWeight: "bold",
                        color: lockup.color,
                        textAlign: "center",
                        textEffect: lockup.effect,
                      })
                    }
                    className="w-full text-left p-2.5 rounded-xl border border-[#ECE5D8] bg-gradient-to-r from-[#FFF1F2] to-[#FFF7ED] hover:border-[#FDBA74] cursor-pointer"
                  >
                    <p className="font-black text-sm text-[#9A3412]" style={{ fontFamily: lockup.font }}>
                      {lockup.title}
                    </p>
                    <p className="text-[10px] text-slate-600">
                      {lockup.effect === "curved" ? "Curved Arch Vector Text" : "1-Click Font Combination"}
                    </p>
                  </button>
                ))}
              </div>

              {onMagicWrite && (
                <div className="pt-2 border-t border-[#ECE5D8] space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Magic Write Copy (1-Click)
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {([
                      { id: "urgent", label: "Festive Urgent", sub: "Flat offer CTA" },
                      { id: "warm", label: "Friendly Local", sub: "Warm showcase" },
                      { id: "hinglish", label: "Hinglish Drop", sub: "Desi flea tone" },
                      { id: "marathi", label: "मराठी Copy", sub: "Devanagari script" },
                    ] as const).map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onMagicWrite(w.id)}
                        className="p-2 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] hover:bg-[#FFF0F1] hover:border-[#FDBA74] text-left cursor-pointer transition"
                      >
                        <p className="font-bold text-[11px] text-slate-900">{w.label}</p>
                        <p className="text-[9px] text-slate-500">{w.sub}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: CANVA PRO STYLES & SAVED BRAND KIT */}
          {activeTab === "styles" && (
            <div className="space-y-3">
              {/* Saved Brand Kit Card */}
              <div className="p-3 rounded-xl bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] border border-[#FDBA74]/80 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#9A3412]">My Saved Brand Kit</span>
                  {onOpenBrandKitModal && (
                    <button
                      type="button"
                      onClick={onOpenBrandKitModal}
                      className="text-[10px] font-bold text-[#E23744] hover:underline cursor-pointer"
                    >
                      Edit Kit
                    </button>
                  )}
                </div>
                {savedBrandKit && (savedBrandKit.primaryColor || savedBrandKit.businessName) ? (
                  <>
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {savedBrandKit.businessName || shop?.name || "Gate Brand"}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <span className="h-5 w-8 rounded border border-white shadow-2xs" style={{ backgroundColor: savedBrandKit.primaryColor || "#E23744" }} />
                      <span className="h-5 w-8 rounded border border-white shadow-2xs" style={{ backgroundColor: savedBrandKit.secondaryColor || "#FFF7ED" }} />
                      <span className="h-5 w-8 rounded border border-white shadow-2xs" style={{ backgroundColor: savedBrandKit.accentColor || "#F59E0B" }} />
                      <span className="text-[10px] text-slate-600 ml-auto truncate">{savedBrandKit.fontFamily || "Outfit"}</span>
                    </div>
                    {onApplyBrandKit && (
                      <button
                        type="button"
                        onClick={onApplyBrandKit}
                        className="w-full py-2 rounded-xl bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white font-bold text-[11px] shadow-xs cursor-pointer"
                      >
                        Apply Brand Kit to Page
                      </button>
                    )}
                  </>
                ) : (
                  <p className="text-[11px] text-slate-600">
                    Save your stall logo, fonts &amp; 3 brand colors once to style every flyer in 1 click.
                  </p>
                )}
              </div>
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">1-Click Brand Styles</h3>
                <p className="text-[11px] text-slate-500">Instant color palette &amp; font pairing across entire page</p>
              </div>

              <div className="space-y-2">
                {styleThemes.map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => onApplyStyleTheme(th)}
                    className="w-full p-3 rounded-xl border border-[#ECE5D8] bg-white hover:border-[#E23744] hover:shadow-xs text-left cursor-pointer transition space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{th.name}</span>
                      <span className="text-[10px] font-semibold text-[#E23744]">Apply →</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="h-5 flex-1 rounded-md border border-slate-200" style={{ background: th.bg.value }} />
                      <span className="h-5 w-6 rounded-md border border-slate-200" style={{ background: th.primaryText }} />
                      <span className="h-5 w-6 rounded-md border border-slate-200" style={{ background: th.accentFill }} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: UPLOADS & STALL CATALOG */}
          {activeTab === "uploads" && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={onTriggerUpload}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                <span>Upload Image from Device</span>
              </button>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-500">Or Paste Image URL</label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="https://..."
                    value={customPhotoInput}
                    onChange={(e) => onChangeCustomPhotoInput(e.target.value)}
                    className="flex-1 rounded-lg bg-[#FCF7EF] border border-[#ECE5D8] px-2.5 py-1.5 text-xs text-slate-900 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!customPhotoInput.trim()) return;
                      onAddLayer({
                        type: "image",
                        name: "Web Image",
                        x: 50,
                        y: 50,
                        width: 55,
                        height: 36,
                        src: customPhotoInput.trim(),
                        borderRadius: 16,
                        shadow: "elevated",
                      });
                      onChangeCustomPhotoInput("");
                    }}
                    className="px-3 py-1 rounded-lg bg-gradient-to-r from-[#FFF1F2] to-[#FFF7ED] border border-[#FDBA74] text-[#9A3412] font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              {stallProducts.length > 0 && (
                <div className="pt-3 border-t border-[#ECE5D8]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                    Your Stall Catalogue Photos
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {stallProducts.slice(0, 6).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          onAddLayer({
                            type: "image",
                            name: p.name,
                            x: 50,
                            y: 50,
                            width: 52,
                            height: 34,
                            src: p.image || "/media/jewellery.jpg",
                            borderRadius: 14,
                            shadow: "elevated",
                          })
                        }
                        className="rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] p-1.5 text-left hover:border-[#E23744] cursor-pointer transition"
                      >
                        <img src={p.image || "/media/jewellery.jpg"} alt={p.name} className="h-16 w-full rounded-lg object-cover mb-1" />
                        <p className="font-bold text-[11px] truncate text-slate-900">{p.name}</p>
                        <p className="text-[10px] text-[#E23744] font-bold">{inr(p.price)}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: BACKDROP */}
          {activeTab === "background" && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={onTriggerBgUpload}
                className="w-full py-2 px-3 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] hover:bg-[#FFF0F1] text-xs font-bold text-slate-800 cursor-pointer transition"
              >
                Upload Custom Background Photo
              </button>

              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2">Stock Textures</span>
                <div className="grid grid-cols-2 gap-2">
                  {stockBackgrounds.map((sb, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        onSetCanvasBg({
                          type: "image",
                          value: sb.src,
                          name: sb.name,
                          imageFit: "cover",
                          imageOpacity: 0.9,
                          imageBlur: 0,
                          tintColor: "#000000",
                          tintOpacity: 0.25,
                        })
                      }
                      className="group relative h-14 rounded-xl overflow-hidden border border-[#ECE5D8] hover:border-[#E23744] cursor-pointer"
                    >
                      <img src={sb.src} alt={sb.name} className="w-full h-full object-cover group-hover:scale-105 transition" />
                      <div className="absolute inset-0 bg-black/45 flex items-end p-1.5">
                        <span className="text-[9px] font-bold text-white truncate">{sb.name}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-[#ECE5D8]">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                  Gate Brand Gradients &amp; Solids
                </span>
                <div className="space-y-1.5">
                  {bgPresets.map((bg, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onSetCanvasBg(bg)}
                      className={`w-full flex items-center gap-3 p-2 rounded-xl border cursor-pointer transition ${
                        canvasBg.name === bg.name
                          ? "border-[#E23744] bg-[#FFF0F1]"
                          : "border-[#ECE5D8] bg-white hover:bg-[#FCF7EF]"
                      }`}
                    >
                      <span className="h-6 w-6 rounded-lg border border-slate-300 shrink-0" style={{ background: bg.value }} />
                      <span className="text-xs font-bold text-slate-900">{bg.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: BUTTONS & INTERACTIVE LINKS */}
          {activeTab === "buttons" && (
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Clickable CTAs &amp; Social Pills</p>
              {[
                { label: "Chat on WhatsApp", icon: "whatsapp" as const, bg: "#25D366", type: "whatsapp" as const },
                { label: "Follow on Instagram", icon: "instagram" as const, bg: "#E1306C", type: "social" as const },
                { label: "Order on Gate Storefront", icon: "cart" as const, bg: "#E23744", type: "store" as const },
                { label: "View Digital Catalogue", icon: "arrow" as const, bg: "#EA580C", type: "catalogue" as const },
                { label: "Book Visitor Pass", icon: "globe" as const, bg: "#D97706", type: "url" as const },
                { label: "Call Now for Booking", icon: "phone" as const, bg: "#C81E2B", type: "call" as const },
              ].map((b, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    onAddLayer({
                      type: "button",
                      name: b.label,
                      x: 50,
                      y: 80,
                      width: 54,
                      height: 9,
                      buttonLabel: b.label,
                      buttonIcon: b.icon,
                      buttonBg: b.bg,
                      buttonColor: "#FFFFFF",
                      borderRadius: 12,
                      shadow: "elevated",
                      buttonAction: {
                        type: b.type,
                        phone: "+919876543210",
                        url: `https://gate.market/${studioScope === "event" ? "events" : "shops"}`,
                        whatsappMessage: "Hello! Interested in your listing on Gate.",
                        openInNewTab: true,
                      },
                    })
                  }
                  className="w-full flex items-center gap-2.5 p-2 rounded-xl bg-[#FCF7EF] border border-[#ECE5D8] hover:border-[#E23744]/40 cursor-pointer transition"
                >
                  <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0" style={{ background: b.bg }}>
                    {renderButtonSvgIcon(b.icon, "w-3.5 h-3.5 text-white")}
                  </div>
                  <span className="font-bold text-xs text-slate-900">{b.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* TAB 8: PHOTOSHOP/CANVA LAYERS STACK */}
          {activeTab === "layers" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Layers Stack</h3>
                  <p className="text-[10px] text-slate-500">{layers.length} layers · Shift+Click to multi-select</p>
                </div>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={onToggleGroup}
                    className="px-2 py-1 rounded-lg bg-[#FFF0F1] border border-[#E23744]/30 text-[10px] font-bold text-[#C81E2B] cursor-pointer"
                  >
                    Group
                  </button>
                )}
              </div>

              <input
                type="text"
                value={layerSearch}
                onChange={(e) => setLayerSearch(e.target.value)}
                placeholder="Filter layers..."
                className="w-full rounded-lg border border-[#ECE5D8] bg-[#FCF7EF] px-2.5 py-1.5 text-xs outline-none"
              />

              <div className="space-y-1.5">
                {layers
                  .slice()
                  .sort((a, b) => b.zIndex - a.zIndex)
                  .filter((l) => !layerSearch.trim() || l.name.toLowerCase().includes(layerSearch.toLowerCase()))
                  .map((layer) => {
                    const isSelected = selectedIds.includes(layer.id);
                    return (
                      <div
                        key={layer.id}
                        className={`flex items-center justify-between p-2 rounded-xl border transition ${
                          isSelected
                            ? "border-[#E23744] bg-[#FFF0F1]"
                            : "border-[#ECE5D8] bg-[#FCF7EF] hover:bg-white"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={(e) => onSelectLayer(layer.id, e.shiftKey)}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-white border border-[#ECE5D8] text-slate-600 shrink-0">
                            {layer.type}
                          </span>
                          <span className={`font-semibold text-xs truncate ${layer.hidden ? "text-slate-400 line-through" : "text-slate-900"}`}>
                            {layer.name}
                          </span>
                        </button>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onMoveLayerStep(layer.id, "up")}
                            className="px-1 py-0.5 text-[10px] text-slate-500 hover:text-slate-900 cursor-pointer"
                            title="Move Forward"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            onClick={() => onMoveLayerStep(layer.id, "down")}
                            className="px-1 py-0.5 text-[10px] text-slate-500 hover:text-slate-900 cursor-pointer"
                            title="Move Backward"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateLayerById(layer.id, { locked: !layer.locked })}
                            className={`px-1 py-0.5 text-[10px] cursor-pointer ${layer.locked ? "text-[#E23744] font-bold" : "text-slate-400"}`}
                            title={layer.locked ? "Unlock" : "Lock"}
                          >
                            {layer.locked ? "L" : "U"}
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateLayerById(layer.id, { hidden: !layer.hidden })}
                            className={`px-1 py-0.5 text-[10px] cursor-pointer ${layer.hidden ? "text-amber-600 font-bold" : "text-slate-500"}`}
                            title={layer.hidden ? "Show" : "Hide"}
                          >
                            {layer.hidden ? "Off" : "On"}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteLayerById(layer.id)}
                            className="px-1 py-0.5 text-[10px] text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Delete"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* TAB 9: ISO-18004 VECTOR QR & UPI PAYMENT STUDIO */}
          {activeTab === "qr" && (
            <div className="space-y-3">
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">QR &amp; UPI Code Studio</h3>
                <p className="text-[11px] text-slate-500">Scannable ISO-18004 vector codes for standees &amp; passes</p>
              </div>

              <div className="grid grid-cols-2 rounded-xl bg-[#FCF7EF] p-1 border border-[#ECE5D8]">
                <button
                  type="button"
                  onClick={() => setQrMode("link")}
                  className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                    qrMode === "link"
                      ? "bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  URL / Gate Link
                </button>
                <button
                  type="button"
                  onClick={() => setQrMode("upi")}
                  className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                    qrMode === "upi"
                      ? "bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white shadow-2xs"
                      : "text-slate-600"
                  }`}
                >
                  UPI Payment
                </button>
              </div>

              {qrMode === "link" ? (
                <>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-600">Destination Link</label>
                    <input
                      type="text"
                      value={qrInput}
                      onChange={(e) => setQrInput(e.target.value)}
                      className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-2 text-xs font-mono text-slate-900"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setQrInput(`https://gate.market/store/${shop?.slug || "stall"}`)}
                      className="px-2 py-1 rounded-lg bg-[#FCF7EF] border border-[#ECE5D8] text-[10px] font-semibold text-slate-700 cursor-pointer"
                    >
                      My Store Link
                    </button>
                    <button
                      type="button"
                      onClick={() => setQrInput(`https://gate.market/events/${selectedEventSlug || "sunset-flea"}/checkin`)}
                      className="px-2 py-1 rounded-lg bg-[#FCF7EF] border border-[#ECE5D8] text-[10px] font-semibold text-slate-700 cursor-pointer"
                    >
                      Gate Check-in
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Merchant UPI ID</label>
                    <input
                      type="text"
                      placeholder="merchant@okicici"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-3 py-1.5 text-xs font-mono text-slate-900"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Payee Name</label>
                      <input
                        type="text"
                        value={upiName}
                        onChange={(e) => setUpiName(e.target.value)}
                        className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Fixed INR (Opt)</label>
                      <input
                        type="number"
                        min={1}
                        placeholder="Any"
                        value={upiAmount}
                        onChange={(e) => setUpiAmount(e.target.value)}
                        className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Live Scannable Preview */}
              <div className="p-3 rounded-xl bg-[#FCF7EF] border border-[#ECE5D8] flex flex-col items-center gap-1.5">
                <QrCodeSvg value={activeQrPayload} size={116} />
                <span className="text-[10px] font-mono text-slate-500 break-all line-clamp-1 text-center">{activeQrPayload}</span>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAddLayer({
                    type: "qr",
                    name: qrMode === "upi" ? `UPI QR · ${upiName || "Pay"}` : "Scannable QR Code",
                    x: 50,
                    y: 55,
                    width: 28,
                    height: 28,
                    qrData: activeQrPayload,
                  })
                }
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white font-bold text-xs shadow-xs cursor-pointer"
              >
                + Insert Scannable {qrMode === "upi" ? "UPI Payment" : "Link"} QR
              </button>
            </div>
          )}

          {/* TAB 10: SAVED PROJECTS GALLERY (MY DESIGNS) */}
          {activeTab === "designs" && (
            <div className="space-y-3">
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">My Saved Designs</h3>
                <p className="text-[11px] text-slate-500">Save multi-page decks to switch between campaigns instantly</p>
              </div>

              {onSaveProject && (
                <div className="p-2.5 rounded-xl bg-[#FCF7EF] border border-[#ECE5D8] space-y-2">
                  <input
                    type="text"
                    placeholder="Campaign name (e.g. Diwali Stall 1)"
                    value={projectTitleInput}
                    onChange={(e) => setProjectTitleInput(e.target.value)}
                    className="w-full rounded-lg border border-[#ECE5D8] bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-[#E23744]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onSaveProject(projectTitleInput.trim() || undefined);
                      setProjectTitleInput("");
                    }}
                    className="w-full py-2 rounded-xl bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white font-bold text-xs shadow-xs cursor-pointer"
                  >
                    + Save Current Design
                  </button>
                </div>
              )}

              {savedProjects.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-[#ECE5D8] text-center text-[11px] text-slate-500">
                  No saved designs yet. Save your active flyer or carousel above.
                </div>
              ) : (
                <div className="space-y-2">
                  {savedProjects.map((proj) => (
                    <div
                      key={proj.id}
                      className="p-2.5 rounded-xl border border-[#ECE5D8] bg-white hover:border-[#FDBA74] space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 text-xs truncate">{proj.title}</p>
                          <p className="text-[10px] text-slate-500">
                            {proj.scope === "event" ? "Event" : "Stall"} · {proj.pageCount} page{proj.pageCount > 1 ? "s" : ""} ·{" "}
                            {new Date(proj.updatedAt).toLocaleDateString()}
                          </p>
                        </div>
                        {onDeleteProject && (
                          <button
                            type="button"
                            onClick={() => onDeleteProject(proj.id)}
                            className="text-[10px] text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Delete Saved Design"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                      {onLoadProject && (
                        <button
                          type="button"
                          onClick={() => onLoadProject(proj.id)}
                          className="w-full py-1.5 rounded-lg bg-[#FCF7EF] hover:bg-gradient-to-r hover:from-[#FFF1F2] hover:to-[#FEF3C7] border border-[#ECE5D8] font-bold text-[11px] text-[#9A3412] cursor-pointer"
                        >
                          Open Design
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
