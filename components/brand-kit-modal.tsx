"use client";

import type { BrandKit } from "@/lib/types";
import { useMarket } from "@/components/market-provider";
import { btnAccent, field } from "@/components/ui";
import { ImageUploadPicker } from "@/components/builder/image-upload-picker";
import React, { useState } from "react";

const PRESET_PALETTES = [
  { name: "Royal Emerald", primary: "#0f3322", secondary: "#f4f8f5", accent: "#d4af37" },
  { name: "Artisan Terracotta", primary: "#E23744", secondary: "#fffaf4", accent: "#e07a5f" },
  { name: "Midnight Gold", primary: "#1c1917", secondary: "#fafaf9", accent: "#eab308" },
  { name: "Heritage Indigo", primary: "#1e293b", secondary: "#f8fafc", accent: "#38bdf8" },
  { name: "Rose Quartz", primary: "#831843", secondary: "#fdf2f8", accent: "#f43f5e" },
];

export function BrandKitModal({
  isOpen,
  onClose,
  initialKit,
}: {
  isOpen: boolean;
  onClose: () => void;
  initialKit?: BrandKit;
}) {
  const { state, saveBrandKit } = useMarket();
  const shop = state.shop || state.shops.find((s) => s.ownerId === state.actorId) || state.shops[0];
  const existingKit = shop?.brandKit || state.account?.brandKit || initialKit;

  const [businessName, setBusinessName] = useState(
    existingKit?.businessName || shop?.name || state.account?.businessName || "My Artisan Brand"
  );
  const [tagline, setTagline] = useState(
    existingKit?.tagline || "Handcrafted Luxury · Township Flea Exclusives"
  );
  const [logoUrl, setLogoUrl] = useState(existingKit?.logoUrl || "/media/jewellery.jpg");
  const [primaryColor, setPrimaryColor] = useState(existingKit?.primaryColor || "#0f3322");
  const [secondaryColor, setSecondaryColor] = useState(existingKit?.secondaryColor || "#f4f8f5");
  const [accentColor, setAccentColor] = useState(existingKit?.accentColor || "#E23744");
  const [fontFamily, setFontFamily] = useState<BrandKit["fontFamily"]>(
    existingKit?.fontFamily || "Outfit"
  );
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSave() {
    setSaving(true);
    setStatusMsg(null);
    try {
      const kit: BrandKit = {
        businessName,
        tagline,
        logoUrl,
        primaryColor,
        secondaryColor,
        accentColor,
        fontFamily,
      };
      const res = await saveBrandKit(kit);
      if (res.ok) {
        setStatusMsg("Brand Kit updated! Automatically applied to your Studio & Marketing designs.");
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setStatusMsg(res.message);
      }
    } catch {
      setStatusMsg("Failed to save brand kit.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1C1C1C] text-white">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-[#1C1C1C]">Business Brand Kit</h3>
              <p className="text-xs text-[#71717A]">
                Configure once — automatically synced across your Website Studio, Digital Store &amp; Marketing Banners.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F8F8F8] text-sm font-bold text-[#71717A] hover:text-black"
          >
            ✕
          </button>
        </div>

        {/* LIVE BRAND ASSET PREVIEW CARD */}
        <div className="mt-5 rounded-2xl border p-4 shadow-sm transition" style={{ backgroundColor: secondaryColor, borderColor: primaryColor }}>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#71717A]">Live Brand Identity Preview</p>
          <div className="mt-2.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className="h-12 w-12 overflow-hidden rounded-xl border-2 shadow-xs"
                style={{ borderColor: accentColor }}
              >
                <img src={logoUrl} alt={businessName} className="h-full w-full object-cover" />
              </div>
              <div>
                <h4 className="font-bold text-base tracking-tight" style={{ color: primaryColor, fontFamily: fontFamily === "Cinzel" ? "Cinzel, serif" : fontFamily === "Playfair Display" ? "serif" : "inherit" }}>
                  {businessName}
                </h4>
                <p className="text-xs text-[#52525B]">{tagline}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-6 w-6 rounded-full border border-black/10 shadow-2xs" style={{ backgroundColor: primaryColor }} title="Primary" />
              <span className="h-6 w-6 rounded-full border border-black/10 shadow-2xs" style={{ backgroundColor: secondaryColor }} title="Secondary" />
              <span className="h-6 w-6 rounded-full border border-black/10 shadow-2xs" style={{ backgroundColor: accentColor }} title="Accent" />
            </div>
          </div>
        </div>

        {/* CONTROLS */}
        <div className="mt-5 space-y-4 text-xs font-bold text-[#52525B]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label>Business / Brand Name</label>
              <input
                className={`${field} mt-1`}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Royal Emerald Jewellery"
              />
            </div>
            <div>
              <label>Brand Tagline</label>
              <input
                className={`${field} mt-1`}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="e.g. Handcrafted Purity"
              />
            </div>
          </div>

          <div className="pt-1">
            <ImageUploadPicker
              label="Brand Logo Asset"
              helperText="Upload your official brand logo from device or paste link."
              value={logoUrl}
              onChange={setLogoUrl}
            />
          </div>

          {/* PALETTES */}
          <div>
            <div className="flex items-center justify-between">
              <label>Color Palette</label>
              <span className="text-[10px] text-[#71717A] font-normal">Pick preset or customize hex colors</span>
            </div>
            <div className="mt-1.5 grid grid-cols-2 sm:grid-cols-5 gap-2">
              {PRESET_PALETTES.map((pal) => (
                <button
                  key={pal.name}
                  type="button"
                  onClick={() => {
                    setPrimaryColor(pal.primary);
                    setSecondaryColor(pal.secondary);
                    setAccentColor(pal.accent);
                  }}
                  className={`rounded-xl border p-2 text-left transition ${
                    primaryColor === pal.primary ? "border-[#E23744] bg-[#fffaf4] ring-1 ring-[#E23744]" : "border-[#E4E4E7] bg-white hover:bg-[#F8F8F8]"
                  }`}
                >
                  <p className="text-[10px] truncate">{pal.name}</p>
                  <div className="mt-1 flex items-center gap-1">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: pal.primary }} />
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: pal.secondary }} />
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: pal.accent }} />
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-3 gap-3">
              <div>
                <label className="text-[11px]">Primary Color</label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-8 w-12 cursor-pointer rounded-lg border border-black/10"
                  />
                  <span className="font-mono text-[11px] text-[#1C1C1C]">{primaryColor}</span>
                </div>
              </div>
              <div>
                <label className="text-[11px]">Secondary Color</label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="h-8 w-12 cursor-pointer rounded-lg border border-black/10"
                  />
                  <span className="font-mono text-[11px] text-[#1C1C1C]">{secondaryColor}</span>
                </div>
              </div>
              <div>
                <label className="text-[11px]">Accent CTA Color</label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="h-8 w-12 cursor-pointer rounded-lg border border-black/10"
                  />
                  <span className="font-mono text-[11px] text-[#1C1C1C]">{accentColor}</span>
                </div>
              </div>
            </div>
          </div>

          {/* FONT FAMILY */}
          <div>
            <label>Brand Typography</label>
            <div className="mt-1.5 grid grid-cols-3 sm:grid-cols-5 gap-2">
              {(["Outfit", "Playfair Display", "Cinzel", "Inter", "Montserrat"] as const).map((font) => (
                <button
                  key={font}
                  type="button"
                  onClick={() => setFontFamily(font)}
                  className={`rounded-xl border p-2 text-center transition ${
                    fontFamily === font ? "border-[#1C1C1C] bg-[#1C1C1C] text-white" : "border-[#E4E4E7] bg-white text-[#1C1C1C] hover:bg-[#F8F8F8]"
                  }`}
                >
                  <span className="text-xs font-bold">{font}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {statusMsg ? (
          <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-300 p-2 text-center text-xs font-bold text-emerald-800">
            {statusMsg}
          </div>
        ) : null}

        {/* ACTION BUTTONS */}
        <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#E4E4E7] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-bold text-[#52525B] hover:text-[#1C1C1C]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className={`${btnAccent} px-6 py-2 text-xs font-bold shadow-xs`}
          >
            {saving ? "Saving…" : "Save Brand Kit ✓"}
          </button>
        </div>
      </div>
    </div>
  );
}

