"use client";

import React, { useState, useRef } from "react";
import { getSnapshot, refreshBoot } from "../market-store";

interface ImageUploadPickerProps {
  value?: string;
  onChange: (url: string) => void;
  label?: string;
  helperText?: string;
  className?: string;
  showPresets?: boolean;
  orgSlug?: string;
  source?: "website_studio" | "design_studio" | "product" | "event";
}

export const STORE_GALLERY_IMAGES = [
  { name: "Woven Leather Bag", category: "Apparel", url: "/media/accessories.jpg" },
  { name: "Fine 925 Silver Jewellery", category: "Jewellery", url: "/media/jewellery.jpg" },
  { name: "Boutique Silk Clothing", category: "Fashion", url: "/media/clothing.jpg" },
  { name: "Artisanal Delicacies & Bakery", category: "Food", url: "/media/food.jpg" },
  { name: "Handcrafted Studio Ceramics", category: "Crafts", url: "/media/handmade.jpg" },
  { name: "Artisanal Single-Origin Chocolates", category: "Food", url: "/media/chocolates.jpg" },
  { name: "Flea Night Market Carnival", category: "Events", url: "/media/flea-night-market.jpg" },
  { name: "Festival Lights & Stalls", category: "Events", url: "/media/flea-festival-lights.jpg" },
  { name: "Sunday Artisan Shawls & Textiles", category: "Fashion", url: "/media/flea-sunday-shawls.jpg" },
  { name: "Saturday Live Pottery Booth", category: "Crafts", url: "/media/flea-saturday-pottery.jpg" },
  { name: "Botanical Succulents & Planters", category: "Decor", url: "/media/plants.jpg" },
  { name: "Open Lawn Flea Pop-Up", category: "Events", url: "/media/flea-lawn-dj.jpg" },
  { name: "Artisan Workshop & Bench", category: "Crafts", url: "/media/hero-artisan.jpg" },
  { name: "Township Society Weekend Mela", category: "Events", url: "/media/society.jpg" },
  { name: "Handwoven Festival Scarf", category: "Fashion", url: "/media/product-woven-scarf.jpg" },
  { name: "Handmade Terracotta Herb Pot", category: "Decor", url: "/media/product-herb-pot.jpg" },
];

export const PRESET_STOCK_IMAGES = [
  {
    name: "Gourmet Provisions",
    url: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Artisan Bakery & Desserts",
    url: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Luxury Handcrafted Jewelry",
    url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Festive Flea & Night Market",
    url: "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Boutique Fashion & Studio",
    url: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80",
  },
  {
    name: "Specialty Coffee Roasters",
    url: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=80",
  },
];

type SourceMode = "local" | "store_gallery" | "stock" | "url";

export function ImageUploadPicker({
  value = "",
  onChange,
  label = "Image / Media Asset",
  helperText = "Upload from your computer, pick from store gallery, or paste a URL.",
  className = "",
  showPresets = true,
  orgSlug,
  source = "website_studio",
}: ImageUploadPickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeSource, setActiveSource] = useState<SourceMode>("local");
  const [galleryCategory, setGalleryCategory] = useState<string>("All");
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState(value || "");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileProcess = async (file: File) => {
    setErrorMsg(null);
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please select a valid image file (PNG, JPG, WebP, SVG).");
      return;
    }

    // Limit to 5MB for storage uploads
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("File is too large. Maximum single upload size is 5MB.");
      return;
    }

    const effectiveOrgSlug = orgSlug || getSnapshot().activeOrganization?.slug;
    if (effectiveOrgSlug) {
      setUploading(true);
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("source", source);
        const res = await fetch(`/api/v1/orgs/${encodeURIComponent(effectiveOrgSlug)}/media`, {
          method: "POST",
          body: formData,
        });
        const data = (await res.json()) as {
          ok?: boolean;
          message?: string;
          asset?: { publicUrl: string };
        };
        if (res.ok && data.ok && data.asset?.publicUrl) {
          onChange(data.asset.publicUrl);
          void refreshBoot();
          setUploading(false);
          return;
        }
        setErrorMsg(data.message || "Media upload failed.");
        setUploading(false);
        return;
      } catch {
        setUploading(false);
      }
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (dataUrl) {
        onChange(dataUrl);
      }
    };
    reader.onerror = () => {
      setErrorMsg("Failed to read image file. Please try again.");
    };
    reader.readAsDataURL(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileProcess(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileProcess(file);
    }
  };

  const categories = ["All", "Events", "Crafts", "Fashion", "Jewellery", "Food", "Decor"];
  const filteredGallery = galleryCategory === "All"
    ? STORE_GALLERY_IMAGES
    : STORE_GALLERY_IMAGES.filter((img) => img.category.toLowerCase() === galleryCategory.toLowerCase());

  return (
    <div className={`space-y-2.5 ${className}`}>
      {/* Top Header Label & Clear/Remove Button */}
      {label ? (
        <div className="flex items-center justify-between">
          <label className="block text-xs font-bold text-slate-700">{label}</label>
          {value ? (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setCustomUrlInput("");
              }}
              className="text-[10px] font-bold text-red-600 hover:text-red-700 hover:underline cursor-pointer flex items-center gap-1"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              <span>Remove Image</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Hidden Native File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
        onChange={handleInputChange}
        className="hidden"
      />

      {/* Active Selected Image Preview Card (when value is present) */}
      {value ? (
        <div className="relative rounded-2xl border border-emerald-200 bg-emerald-50/40 p-2.5 flex items-center gap-3 shadow-2xs group">
          <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-slate-200 border border-slate-300 shrink-0 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Preview" className="w-full h-full object-cover" />
            <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[9px] font-bold shadow-xs">
              ✓
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                Active Image
              </span>
              <p className="text-xs font-bold text-slate-800 truncate">
                {value.startsWith("data:")
                  ? "Local Upload (Device)"
                  : STORE_GALLERY_IMAGES.find((s) => s.url === value)?.name || value.split("/").pop() || "Custom Image"}
              </p>
            </div>
            <p className="text-[10px] text-slate-500 font-mono truncate mt-0.5">
              {value.startsWith("data:") ? "Local Data URL (Embedded)" : value}
            </p>

            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition shadow-2xs cursor-pointer"
              >
                <svg className="w-3 h-3 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                <span>Upload From Local</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSource("store_gallery")}
                className="text-[11px] font-bold text-[#E23744] hover:underline cursor-pointer"
              >
                Pick from Gallery
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Source Selector Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-xl text-center border border-zinc-200">
        <button
          type="button"
          onClick={() => setActiveSource("local")}
          className={`py-1 px-1.5 text-[10px] font-bold rounded-lg transition cursor-pointer ${
            activeSource === "local"
              ? "bg-white text-zinc-900 shadow-xs"
              : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          📁 Local File
        </button>
        <button
          type="button"
          onClick={() => setActiveSource("store_gallery")}
          className={`py-1 px-1.5 text-[10px] font-bold rounded-lg transition cursor-pointer ${
            activeSource === "store_gallery"
              ? "bg-white text-zinc-900 shadow-xs"
              : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          🏬 Gallery
        </button>
        <button
          type="button"
          onClick={() => setActiveSource("stock")}
          className={`py-1 px-1.5 text-[10px] font-bold rounded-lg transition cursor-pointer ${
            activeSource === "stock"
              ? "bg-white text-zinc-900 shadow-xs"
              : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          ✨ Stock
        </button>
        <button
          type="button"
          onClick={() => setActiveSource("url")}
          className={`py-1 px-1.5 text-[10px] font-bold rounded-lg transition cursor-pointer ${
            activeSource === "url"
              ? "bg-white text-zinc-900 shadow-xs"
              : "text-zinc-500 hover:text-zinc-900"
          }`}
        >
          🔗 URL
        </button>
      </div>

      {/* MODE 1: LOCAL MACHINE FILE UPLOAD (DRAG & DROP / BROWSE) */}
      {activeSource === "local" && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative rounded-2xl border-2 border-dashed p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 ${
            isDragging
              ? "border-[#E23744] bg-red-50/60"
              : "border-zinc-300 bg-zinc-50/80 hover:border-zinc-400 hover:bg-zinc-100/70"
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-white shadow-2xs border border-zinc-200 flex items-center justify-center text-zinc-600 transition">
            <svg className="w-5 h-5 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>

          <div>
            <p className="text-xs font-bold text-zinc-800">
              <span className="text-[#E23744] underline underline-offset-2">Select from your computer</span> or drag & drop
            </p>
            <p className="text-[10px] text-zinc-500 mt-0.5">PNG, JPG, WebP, SVG up to 10MB</p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="mt-1 px-3 py-1 rounded-lg bg-zinc-900 hover:bg-black text-white text-[11px] font-bold transition shadow-xs cursor-pointer"
          >
            Browse Local Machine 💻
          </button>
        </div>
      )}

      {/* MODE 2: STORE GALLERY MEDIA ASSETS */}
      {activeSource === "store_gallery" && (
        <div className="space-y-2 rounded-2xl border border-zinc-200 bg-white p-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Store & Festival Media ({filteredGallery.length})
            </span>
          </div>

          {/* Category Chips */}
          <div className="flex flex-wrap gap-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setGalleryCategory(cat)}
                className={`text-[9px] font-bold px-2 py-0.5 rounded-md transition cursor-pointer ${
                  galleryCategory === cat
                    ? "bg-[#E23744] text-white"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Gallery Grid */}
          <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto p-0.5">
            {filteredGallery.map((item) => {
              const isSelected = value === item.url;
              return (
                <div
                  key={item.url}
                  onClick={() => onChange(item.url)}
                  className={`group relative rounded-xl border p-1 overflow-hidden transition cursor-pointer ${
                    isSelected
                      ? "border-[#E23744] bg-red-50/40 ring-2 ring-[#E23744]"
                      : "border-zinc-200 bg-zinc-50 hover:border-zinc-400 hover:bg-zinc-100/60"
                  }`}
                >
                  <div className="h-16 w-full rounded-lg bg-zinc-200 overflow-hidden relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url}
                      alt={item.name}
                      className="h-full w-full object-cover group-hover:scale-105 transition"
                    />
                    {isSelected && (
                      <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#E23744] text-white flex items-center justify-center text-[9px] font-bold shadow-xs">
                        ✓
                      </div>
                    )}
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <p className="text-[10px] font-bold text-zinc-800 truncate flex-1">{item.name}</p>
                    <span className="text-[8px] font-bold uppercase text-zinc-400 shrink-0 ml-1">
                      {item.category}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE 3: STOCK CURATED UNSPLASH */}
      {activeSource === "stock" && showPresets && (
        <div className="space-y-2 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
            Curated Stock Presets:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_STOCK_IMAGES.map((preset) => {
              const isSelected = value === preset.url;
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => onChange(preset.url)}
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition cursor-pointer flex items-center gap-1 ${
                    isSelected
                      ? "bg-[#E23744] text-white border-[#E23744] shadow-xs"
                      : "bg-white text-zinc-700 border-zinc-200 hover:border-zinc-300 hover:bg-zinc-100"
                  }`}
                >
                  {isSelected && <span>✓</span>}
                  <span>{preset.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE 4: DIRECT URL INPUT */}
      {activeSource === "url" && (
        <div className="space-y-2 rounded-2xl border border-zinc-200 bg-white p-3">
          <label className="text-[10px] font-bold text-zinc-600 block">
            Direct Web or Static Image URL
          </label>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              placeholder="https://... or /media/image.jpg"
              value={customUrlInput}
              onChange={(e) => setCustomUrlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  onChange(customUrlInput.trim());
                }
              }}
              className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#E23744]"
            />
            <button
              type="button"
              onClick={() => onChange(customUrlInput.trim())}
              className="rounded-xl bg-[#E23744] hover:bg-[#c92a36] text-white px-3 py-1.5 text-xs font-bold transition shadow-xs cursor-pointer"
            >
              Apply
            </button>
          </div>
        </div>
      )}

      {errorMsg ? (
        <p className="text-[11px] font-bold text-red-600 bg-red-50 border border-red-200 px-2.5 py-1 rounded-lg">
          {errorMsg}
        </p>
      ) : null}

      {helperText && !value ? (
        <p className="text-[10px] text-zinc-400 leading-tight">{helperText}</p>
      ) : null}
    </div>
  );
}
