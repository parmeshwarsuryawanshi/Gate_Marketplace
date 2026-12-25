"use client";

import React from "react";
import type { BackgroundStyle, ButtonActionConfig, CanvasFormat, CanvasLayer, FormatConfig } from "./banner-studio";

export interface CanvaRightInspectorProps {
  selectedLayers: CanvasLayer[];
  primaryLayer: CanvasLayer | null;
  canvasBg: BackgroundStyle;
  formats: FormatConfig[];
  currentFormat: CanvasFormat;
  fonts: { id: string; label: string }[];
  showSafeMargin: boolean;
  showGrid: boolean;
  snapEnabled: boolean;
  onToggleSafeMargin: () => void;
  onToggleGrid: () => void;
  onToggleSnap: () => void;
  onMagicResize: (fmt: CanvasFormat, scaleLayers: boolean) => void;
  onUpdateLayer: (updates: Partial<CanvasLayer>) => void;
  onUpdateBg: (updates: Partial<BackgroundStyle>) => void;
  onAlignLayers: (alignment: "left" | "center" | "right" | "top" | "middle" | "bottom") => void;
  onDistributeLayers: (axis: "h" | "v") => void;
  onMoveZ: (dir: "front" | "forward" | "backward" | "back") => void;
  onToggleGroup: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onTestButton: (layer: CanvasLayer) => void;
  onMagicWrite?: (tone: "urgent" | "warm" | "hinglish" | "marathi") => void;
  onCloseMobile?: () => void;
}

const QUICK_COLORS = [
  "#FFFFFF",
  "#FCF7EF",
  "#0F172A",
  "#E23744",
  "#EA580C",
  "#F59E0B",
  "#059669",
  "#25D366",
  "#9A3412",
  "#FDE68A",
];

const GRADIENT_SWATCHES = [
  "linear-gradient(135deg, #E23744 0%, #EA580C 50%, #D97706 100%)",
  "linear-gradient(135deg, #C81E2B 0%, #E23744 50%, #F43F5E 100%)",
  "linear-gradient(135deg, #FFF1F2 0%, #FFF7ED 55%, #FEF3C7 100%)",
  "linear-gradient(135deg, #065F46 0%, #059669 100%)",
  "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
];

/**
 * Canva Pro contextual right property inspector for text, photos, shapes, buttons, QR codes, and canvas settings.
 */
export function CanvaRightInspector({
  selectedLayers,
  primaryLayer,
  canvasBg,
  formats,
  currentFormat,
  fonts,
  showSafeMargin,
  showGrid,
  snapEnabled,
  onToggleSafeMargin,
  onToggleGrid,
  onToggleSnap,
  onMagicResize,
  onUpdateLayer,
  onUpdateBg,
  onAlignLayers,
  onDistributeLayers,
  onMoveZ,
  onToggleGroup,
  onDuplicate,
  onDelete,
  onTestButton,
  onMagicWrite,
  onCloseMobile,
}: CanvaRightInspectorProps) {
  // Multi-select inspector
  if (selectedLayers.length > 1) {
    return (
      <aside className="w-72 border-l border-[#ECE5D8] bg-white p-4 overflow-y-auto shrink-0 space-y-4 text-xs h-full">
        <div className="pb-2.5 border-b border-[#ECE5D8] flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">Multi-Selection</span>
            <h3 className="font-bold text-slate-900 text-sm mt-0.5">{selectedLayers.length} Layers Selected</h3>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden px-2.5 py-1 rounded-lg bg-[#FCF7EF] border border-[#ECE5D8] text-[10px] font-bold text-slate-700 cursor-pointer"
            >
              Done
            </button>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Align to Canvas</p>
          <div className="grid grid-cols-3 gap-1.5">
            {(["left", "center", "right", "top", "middle", "bottom"] as const).map((al) => (
              <button
                key={al}
                type="button"
                onClick={() => onAlignLayers(al)}
                className="px-2 py-1.5 rounded-lg bg-[#FCF7EF] hover:bg-[#FFF0F1] border border-[#ECE5D8] text-[11px] font-semibold text-slate-800 capitalize cursor-pointer"
              >
                {al}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tidy / Distribute</p>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onDistributeLayers("h")}
              className="px-2 py-1.5 rounded-lg bg-[#FCF7EF] hover:bg-[#FFF0F1] border border-[#ECE5D8] font-semibold text-slate-800 cursor-pointer"
            >
              Space Evenly ↔
            </button>
            <button
              type="button"
              onClick={() => onDistributeLayers("v")}
              className="px-2 py-1.5 rounded-lg bg-[#FCF7EF] hover:bg-[#FFF0F1] border border-[#ECE5D8] font-semibold text-slate-800 cursor-pointer"
            >
              Space Evenly ↕
            </button>
          </div>
        </div>

        <div className="pt-2 border-t border-[#ECE5D8] space-y-2">
          <button
            type="button"
            onClick={onToggleGroup}
            className="w-full py-2 rounded-xl bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white font-bold shadow-xs cursor-pointer"
          >
            Group Selected Layers (Ctrl+G)
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onDuplicate}
              className="py-1.5 rounded-xl bg-[#FCF7EF] border border-[#ECE5D8] text-slate-800 font-semibold hover:bg-slate-100 cursor-pointer"
            >
              Duplicate
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold hover:bg-rose-100 cursor-pointer"
            >
              Delete All
            </button>
          </div>
        </div>
      </aside>
    );
  }

  // Empty selection -> Canvas & Backdrop Inspector
  if (!primaryLayer) {
    return (
      <aside className="w-72 border-l border-[#ECE5D8] bg-white p-4 overflow-y-auto shrink-0 space-y-5 text-xs h-full">
        <div className="pb-2.5 border-b border-[#ECE5D8] flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#E23744]">Artboard Settings</span>
            <h3 className="font-bold text-slate-900 text-sm mt-0.5">Canvas &amp; Magic Resize</h3>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden px-2.5 py-1 rounded-lg bg-[#FCF7EF] border border-[#ECE5D8] text-[10px] font-bold text-slate-700 cursor-pointer"
            >
              Done
            </button>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Guides &amp; Snapping</p>
          <label className="flex items-center justify-between p-2 rounded-xl bg-[#FCF7EF] border border-[#ECE5D8] cursor-pointer">
            <span className="font-semibold text-slate-800">Magnetic Snap Lines</span>
            <input type="checkbox" checked={snapEnabled} onChange={onToggleSnap} className="accent-[#E23744]" />
          </label>
          <label className="flex items-center justify-between p-2 rounded-xl bg-[#FCF7EF] border border-[#ECE5D8] cursor-pointer">
            <span className="font-semibold text-slate-800">5% Safe Print Margin</span>
            <input type="checkbox" checked={showSafeMargin} onChange={onToggleSafeMargin} className="accent-[#E23744]" />
          </label>
          <label className="flex items-center justify-between p-2 rounded-xl bg-[#FCF7EF] border border-[#ECE5D8] cursor-pointer">
            <span className="font-semibold text-slate-800">Alignment Grid</span>
            <input type="checkbox" checked={showGrid} onChange={onToggleGrid} className="accent-[#E23744]" />
          </label>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#ECE5D8]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Magic Resize Format</p>
          <div className="space-y-1.5">
            {formats.map((f) => {
              const active = f.id === currentFormat;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onMagicResize(f.id, true)}
                  className={`w-full text-left px-3 py-2 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                    active
                      ? "bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 border-[#FDBA74]/70 text-[#9A3412]"
                      : "bg-white border-[#ECE5D8] hover:bg-[#FCF7EF] text-slate-800"
                  }`}
                >
                  <div>
                    <p className="font-bold text-xs">{f.label}</p>
                    <p className="text-[10px] opacity-75">{f.desc}</p>
                  </div>
                  {active && <span className="text-[10px] font-black uppercase">Active</span>}
                </button>
              );
            })}
          </div>
        </div>

        {canvasBg.type === "image" && (
          <div className="space-y-2.5 pt-2 border-t border-[#ECE5D8]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Backdrop Adjustments</p>
            <div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                <span>Photo Opacity</span>
                <span>{Math.round((canvasBg.imageOpacity ?? 0.9) * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={canvasBg.imageOpacity ?? 0.9}
                onChange={(e) => onUpdateBg({ imageOpacity: Number(e.target.value) })}
                className="w-full accent-[#E23744]"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                <span>Background Blur</span>
                <span>{canvasBg.imageBlur ?? 0}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={16}
                step={1}
                value={canvasBg.imageBlur ?? 0}
                onChange={(e) => onUpdateBg({ imageBlur: Number(e.target.value) })}
                className="w-full accent-[#E23744]"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                <span>Overlay Dimmer</span>
                <span>{Math.round((canvasBg.tintOpacity ?? 0.25) * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.8}
                step={0.05}
                value={canvasBg.tintOpacity ?? 0.25}
                onChange={(e) => onUpdateBg({ tintOpacity: Number(e.target.value) })}
                className="w-full accent-[#E23744]"
              />
            </div>
          </div>
        )}
      </aside>
    );
  }

  // Single Selected Element Inspector
  return (
    <aside className="w-72 border-l border-[#ECE5D8] bg-white p-4 overflow-y-auto shrink-0 space-y-4 text-xs h-full">
      <div className="pb-2.5 border-b border-[#ECE5D8] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#E23744]">{primaryLayer.type} Layer</span>
          <input
            type="text"
            value={primaryLayer.name}
            onChange={(e) => onUpdateLayer({ name: e.target.value })}
            className="w-full font-bold text-slate-900 text-sm bg-transparent border-b border-transparent focus:border-[#E23744] outline-none truncate"
          />
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onUpdateLayer({ locked: !primaryLayer.locked })}
            className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
              primaryLayer.locked ? "bg-amber-50 border-amber-300 text-amber-800" : "bg-[#FCF7EF] border-[#ECE5D8] text-slate-700"
            }`}
          >
            {primaryLayer.locked ? "Locked" : "Lock"}
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden px-2 py-1 rounded-lg bg-[#FCF7EF] border border-[#ECE5D8] text-[10px] font-bold text-slate-700 cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </div>

      {/* TEXT PROPERTIES */}
      {primaryLayer.type === "text" && (
        <div className="space-y-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
              Text Copy (or Double-Click on Canvas)
            </label>
            <textarea
              rows={2}
              value={primaryLayer.text || ""}
              onChange={(e) => onUpdateLayer({ text: e.target.value })}
              className="w-full rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] px-2.5 py-1.5 text-xs text-slate-900 focus:bg-white focus:border-[#E23744] outline-none"
            />
            {onMagicWrite && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {([
                  { id: "urgent", label: "Urgent Drop" },
                  { id: "warm", label: "Warm Local" },
                  { id: "hinglish", label: "Hinglish" },
                  { id: "marathi", label: "मराठी" },
                ] as const).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onMagicWrite(t.id)}
                    className="px-2 py-0.5 rounded-full bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] border border-[#FDBA74]/60 text-[10px] font-bold text-[#9A3412] hover:border-[#E23744] cursor-pointer"
                  >
                    + {t.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-bold text-slate-500 block mb-1">Font</label>
              <select
                value={primaryLayer.fontFamily || fonts[0].id}
                onChange={(e) => onUpdateLayer({ fontFamily: e.target.value })}
                className="w-full rounded-lg border border-[#ECE5D8] bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-900"
              >
                {fonts.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label.split(" (")[0]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 block mb-1">Size (px)</label>
              <input
                type="number"
                min={8}
                max={120}
                value={primaryLayer.fontSize || 16}
                onChange={(e) => onUpdateLayer({ fontSize: Number(e.target.value) || 16 })}
                className="w-full rounded-lg border border-[#ECE5D8] bg-white px-2 py-1.5 text-[11px] font-bold text-slate-900"
              />
            </div>
          </div>

          {/* Formatting Strip */}
          <div className="grid grid-cols-5 gap-1">
            <button
              type="button"
              onClick={() =>
                onUpdateLayer({ fontWeight: primaryLayer.fontWeight === "bold" || primaryLayer.fontWeight === "900" ? "normal" : "bold" })
              }
              className={`py-1.5 rounded-lg border font-black cursor-pointer ${
                primaryLayer.fontWeight === "bold" || primaryLayer.fontWeight === "900"
                  ? "bg-[#E23744] text-white border-[#E23744]"
                  : "bg-[#FCF7EF] text-slate-800 border-[#ECE5D8]"
              }`}
            >
              B
            </button>
            <button
              type="button"
              onClick={() => onUpdateLayer({ fontStyle: primaryLayer.fontStyle === "italic" ? "normal" : "italic" })}
              className={`py-1.5 rounded-lg border italic font-serif cursor-pointer ${
                primaryLayer.fontStyle === "italic"
                  ? "bg-[#E23744] text-white border-[#E23744]"
                  : "bg-[#FCF7EF] text-slate-800 border-[#ECE5D8]"
              }`}
            >
              I
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateLayer({ textDecoration: primaryLayer.textDecoration === "underline" ? "none" : "underline" })
              }
              className={`py-1.5 rounded-lg border underline font-bold cursor-pointer ${
                primaryLayer.textDecoration === "underline"
                  ? "bg-[#E23744] text-white border-[#E23744]"
                  : "bg-[#FCF7EF] text-slate-800 border-[#ECE5D8]"
              }`}
            >
              U
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateLayer({ textTransform: primaryLayer.textTransform === "uppercase" ? "none" : "uppercase" })
              }
              className={`py-1.5 rounded-lg border font-bold text-[10px] cursor-pointer ${
                primaryLayer.textTransform === "uppercase"
                  ? "bg-[#E23744] text-white border-[#E23744]"
                  : "bg-[#FCF7EF] text-slate-800 border-[#ECE5D8]"
              }`}
            >
              AA
            </button>
            <button
              type="button"
              onClick={() => {
                const order = ["left", "center", "right"] as const;
                const next = order[(order.indexOf(primaryLayer.textAlign || "center") + 1) % 3];
                onUpdateLayer({ textAlign: next });
              }}
              className="py-1.5 rounded-lg border border-[#ECE5D8] bg-[#FCF7EF] text-slate-800 font-bold text-[10px] uppercase cursor-pointer"
              title="Cycle text alignment"
            >
              {(primaryLayer.textAlign || "center").slice(0, 1)}
            </button>
          </div>

          {/* Text Color */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Text Color</span>
              <input
                type="color"
                value={primaryLayer.color || "#FFFFFF"}
                onChange={(e) => onUpdateLayer({ color: e.target.value })}
                className="w-6 h-5 rounded cursor-pointer border border-slate-300"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onUpdateLayer({ color: c })}
                  className="w-5 h-5 rounded-full border border-slate-300 cursor-pointer hover:scale-110 transition"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {/* Canva Text Effects */}
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Text Effect</span>
            <div className="grid grid-cols-4 gap-1">
              {(["none", "shadow", "lift", "neon", "hollow", "pill", "curved"] as const).map((eff) => (
                <button
                  key={eff}
                  type="button"
                  onClick={() => onUpdateLayer({ textEffect: eff, textShadow: eff === "shadow" })}
                  className={`py-1 rounded-lg border text-[10px] font-bold capitalize cursor-pointer ${
                    (primaryLayer.textEffect || (primaryLayer.textShadow ? "shadow" : "none")) === eff
                      ? "bg-[#FFF0F1] border-[#E23744] text-[#C81E2B]"
                      : "bg-[#FCF7EF] border-[#ECE5D8] text-slate-700"
                  }`}
                >
                  {eff}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* IMAGE PROPERTIES & MASKS */}
      {primaryLayer.type === "image" && (
        <div className="space-y-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Frame Cutout Mask</span>
            <div className="grid grid-cols-3 gap-1">
              {(["none", "rounded", "circle", "arch", "hexagon", "star"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onUpdateLayer({ imageMask: m })}
                  className={`py-1.5 rounded-lg border text-[10px] font-bold capitalize cursor-pointer ${
                    (primaryLayer.imageMask || "none") === m
                      ? "bg-[#FFF0F1] border-[#E23744] text-[#C81E2B]"
                      : "bg-[#FCF7EF] border-[#ECE5D8] text-slate-700"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Photo Filter Preset</span>
            <div className="grid grid-cols-3 gap-1">
              {(["none", "warm", "contrast", "grayscale", "sepia"] as const).map((flt) => (
                <button
                  key={flt}
                  type="button"
                  onClick={() => onUpdateLayer({ filter: flt })}
                  className={`py-1 rounded-lg border text-[10px] font-bold capitalize cursor-pointer ${
                    (primaryLayer.filter || "none") === flt
                      ? "bg-[#FFF0F1] border-[#E23744] text-[#C81E2B]"
                      : "bg-[#FCF7EF] border-[#ECE5D8] text-slate-700"
                  }`}
                >
                  {flt}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateLayer({ flipH: !primaryLayer.flipH })}
              className={`py-1.5 rounded-lg border font-bold text-[11px] cursor-pointer ${
                primaryLayer.flipH ? "bg-[#FFF0F1] border-[#E23744] text-[#C81E2B]" : "bg-[#FCF7EF] border-[#ECE5D8] text-slate-700"
              }`}
            >
              Flip Horizontal ↔
            </button>
            <button
              type="button"
              onClick={() => onUpdateLayer({ flipV: !primaryLayer.flipV })}
              className={`py-1.5 rounded-lg border font-bold text-[11px] cursor-pointer ${
                primaryLayer.flipV ? "bg-[#FFF0F1] border-[#E23744] text-[#C81E2B]" : "bg-[#FCF7EF] border-[#ECE5D8] text-slate-700"
              }`}
            >
              Flip Vertical ↕
            </button>
          </div>

          <div>
            <div className="flex justify-between text-[11px] font-semibold text-slate-700">
              <span>Brightness</span>
              <span>{primaryLayer.brightness ?? 100}%</span>
            </div>
            <input
              type="range"
              min={60}
              max={140}
              value={primaryLayer.brightness ?? 100}
              onChange={(e) => onUpdateLayer({ brightness: Number(e.target.value) })}
              className="w-full accent-[#E23744]"
            />
          </div>
          <div>
            <div className="flex justify-between text-[11px] font-semibold text-slate-700">
              <span>Corner Radius</span>
              <span>{primaryLayer.borderRadius ?? 12}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={48}
              value={primaryLayer.borderRadius ?? 12}
              onChange={(e) => onUpdateLayer({ borderRadius: Number(e.target.value) })}
              className="w-full accent-[#E23744]"
            />
          </div>
        </div>
      )}

      {/* SHAPE & BADGE FILL */}
      {(primaryLayer.type === "shape" || primaryLayer.type === "badge") && (
        <div className="space-y-3">
          {primaryLayer.type === "badge" && (
            <div>
              <label className="text-[10px] font-bold text-slate-500 block mb-1">Badge Label</label>
              <input
                type="text"
                value={primaryLayer.badgeLabel || ""}
                onChange={(e) => onUpdateLayer({ badgeLabel: e.target.value })}
                className="w-full rounded-lg border border-[#ECE5D8] bg-[#FCF7EF] px-2.5 py-1.5 text-xs font-semibold"
              />
            </div>
          )}
          <div>
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Fill &amp; Gradients</span>
              <input
                type="color"
                value={primaryLayer.fillColor || "#E23744"}
                onChange={(e) => onUpdateLayer({ fillColor: e.target.value, gradientFill: undefined })}
                className="w-6 h-5 rounded cursor-pointer border border-slate-300"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {QUICK_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onUpdateLayer({ fillColor: c, gradientFill: undefined })}
                  className="w-5 h-5 rounded-full border border-slate-300 cursor-pointer"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GRADIENT_SWATCHES.map((g, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onUpdateLayer({ gradientFill: g })}
                  className="w-6 h-6 rounded-lg border border-slate-300 cursor-pointer"
                  style={{ background: g }}
                  title="Apply gradient fill"
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BUTTON CTA */}
      {primaryLayer.type === "button" && (
        <div className="space-y-2.5">
          <div>
            <label className="text-[10px] font-bold text-slate-500 block mb-1">Button Text</label>
            <input
              type="text"
              value={primaryLayer.buttonLabel || ""}
              onChange={(e) => onUpdateLayer({ buttonLabel: e.target.value })}
              className="w-full rounded-lg border border-[#ECE5D8] bg-[#FCF7EF] px-2.5 py-1.5 text-xs font-bold"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {GRADIENT_SWATCHES.map((g, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onUpdateLayer({ gradientFill: g })}
                className="w-6 h-6 rounded-lg border border-slate-300 cursor-pointer"
                style={{ background: g }}
                title="Apply button gradient"
              />
            ))}
          </div>
          {primaryLayer.buttonAction && (
            <>
              <select
                value={primaryLayer.buttonAction.type}
                onChange={(e) =>
                  onUpdateLayer({
                    buttonAction: { ...primaryLayer.buttonAction!, type: e.target.value as ButtonActionConfig["type"] },
                  })
                }
                className="w-full rounded-lg border border-[#ECE5D8] bg-white px-2 py-1.5 text-xs font-semibold"
              >
                <option value="whatsapp">WhatsApp Order Chat</option>
                <option value="url">Open Web URL</option>
                <option value="call">Click to Call</option>
                <option value="store">Gate Storefront</option>
                <option value="catalogue">Digital Catalogue</option>
              </select>
              <button
                type="button"
                onClick={() => onTestButton(primaryLayer)}
                className="w-full py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold hover:bg-emerald-100 cursor-pointer"
              >
                Test Link Action ↗
              </button>
            </>
          )}
        </div>
      )}

      {/* QR TARGET */}
      {primaryLayer.type === "qr" && (
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">QR Destination URL</label>
          <input
            type="text"
            value={primaryLayer.qrData || ""}
            onChange={(e) => onUpdateLayer({ qrData: e.target.value })}
            placeholder="https://gate.market/..."
            className="w-full rounded-lg border border-[#ECE5D8] bg-[#FCF7EF] px-2.5 py-1.5 text-xs font-mono"
          />
        </div>
      )}

      {/* COMMON POSITION, ROTATION, OPACITY & ARRANGE */}
      <div className="pt-3 border-t border-[#ECE5D8] space-y-2.5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Position &amp; Transform</p>
        <div className="grid grid-cols-4 gap-1.5 text-[11px]">
          {[
            { label: "X%", val: primaryLayer.x, key: "x" as const },
            { label: "Y%", val: primaryLayer.y, key: "y" as const },
            { label: "W%", val: primaryLayer.width ?? 40, key: "width" as const },
            { label: "H%", val: primaryLayer.height ?? 16, key: "height" as const },
          ].map((box) => (
            <div key={box.key} className="bg-[#FCF7EF] border border-[#ECE5D8] rounded-lg p-1 text-center">
              <span className="text-[9px] font-bold text-slate-500 block">{box.label}</span>
              <input
                type="number"
                value={Math.round(box.val)}
                onChange={(e) => onUpdateLayer({ [box.key]: Number(e.target.value) })}
                className="w-full bg-transparent text-center font-mono font-bold text-slate-900 outline-none"
              />
            </div>
          ))}
        </div>

        <div>
          <div className="flex justify-between text-[11px] font-semibold text-slate-700">
            <span>Rotation</span>
            <button type="button" onClick={() => onUpdateLayer({ rotation: 0 })} className="font-mono text-[#E23744] hover:underline cursor-pointer">
              {Math.round(primaryLayer.rotation || 0)}° (Reset)
            </button>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            value={primaryLayer.rotation || 0}
            onChange={(e) => onUpdateLayer({ rotation: Number(e.target.value) })}
            className="w-full accent-[#E23744]"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] font-semibold text-slate-700">
            <span>Opacity</span>
            <span>{Math.round((primaryLayer.opacity ?? 1) * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={primaryLayer.opacity ?? 1}
            onChange={(e) => onUpdateLayer({ opacity: Number(e.target.value) })}
            className="w-full accent-[#E23744]"
          />
        </div>

        <div className="grid grid-cols-3 gap-1 pt-1">
          {(["left", "center", "right", "top", "middle", "bottom"] as const).map((al) => (
            <button
              key={al}
              type="button"
              onClick={() => onAlignLayers(al)}
              className="py-1 rounded bg-[#FCF7EF] hover:bg-[#FFF0F1] border border-[#ECE5D8] text-[10px] font-bold text-slate-700 capitalize cursor-pointer"
            >
              {al}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-1">
          {(["front", "forward", "backward", "back"] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              onClick={() => onMoveZ(dir)}
              className="py-1 rounded bg-[#FCF7EF] hover:bg-slate-100 border border-[#ECE5D8] text-[10px] font-semibold text-slate-700 capitalize cursor-pointer"
            >
              {dir}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={onDuplicate}
            className="py-1.5 rounded-xl bg-[#FCF7EF] border border-[#ECE5D8] font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            Duplicate
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="py-1.5 rounded-xl bg-rose-50 border border-rose-200 font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>
    </aside>
  );
}
