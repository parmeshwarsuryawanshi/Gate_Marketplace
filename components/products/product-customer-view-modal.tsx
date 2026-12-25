"use client";

import React, { useState } from "react";
import { inr } from "@/lib/format";
import { productImage } from "@/lib/media";
import type { Product, Shop } from "@/lib/types";

interface ProductCustomerViewModalProps {
  product: Product;
  shop: Shop | null;
  onClose: () => void;
  onEdit: (product: Product) => void;
}

export function ProductCustomerViewModal({
  product,
  shop,
  onClose,
  onEdit,
}: ProductCustomerViewModalProps) {
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [qty, setQty] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState<string>("Standard");
  const [addedNotice, setAddedNotice] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activeTab, setActiveTab] = useState<"specs" | "story" | "reviews">("specs");

  const category = product.category || shop?.category || "Handmade";
  const imageSrc = productImage(category, product.id, product.image);
  const mrp = product.discountPrice || (product.price > 100 ? Math.round(product.price * 1.25) : product.price);
  const hasDiscount = mrp > product.price;
  const discountPercent = hasDiscount ? Math.round(((mrp - product.price) / mrp) * 100) : 0;
  const attrs = (product.attributes || {}) as Record<string, string | number | boolean>;

  // Determine variant options based on product type or attributes
  const variantOptions = React.useMemo(() => {
    if (attrs.sizes && typeof attrs.sizes === "string") {
      return attrs.sizes.split(",").map((s) => s.trim()).filter(Boolean);
    }
    if (attrs.packSize && typeof attrs.packSize === "string") {
      return [attrs.packSize, "500g", "1kg"];
    }
    if (category.toLowerCase().includes("food") || category.toLowerCase().includes("choc")) {
      return ["250g Box", "500g Family Pack", "1kg Gift Tin"];
    }
    if (category.toLowerCase().includes("cloth") || category.toLowerCase().includes("fashion")) {
      return ["S - 38", "M - 40", "L - 42", "XL - 44"];
    }
    return ["Standard Edition", "Premium Gift Pack"];
  }, [attrs, category]);

  const handleAddToCart = () => {
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2500);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.origin + `/shops/${shop?.slug || "store"}?product=${product.id}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Top Control Bar with Viewport Toggles & Actions */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Customer Storefront View
                </span>
                <span className="text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  Live Preview
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                This is how shoppers see <strong className="text-white">{product.name}</strong> when selected on your website.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Viewport Mode Switcher */}
            <div className="bg-slate-800 p-0.5 rounded-xl flex items-center border border-slate-700">
              <button
                type="button"
                onClick={() => setViewport("desktop")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                  viewport === "desktop"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span>Desktop View</span>
              </button>
              <button
                type="button"
                onClick={() => setViewport("mobile")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                  viewport === "mobile"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                <span>Mobile (375px)</span>
              </button>
            </div>

            {/* Quick Actions */}
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(product);
              }}
              className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 flex items-center gap-1 transition"
            >
              <svg className="w-3.5 h-3.5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              <span>Edit Details</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 flex items-center gap-1 transition"
              title="Copy Customer Share Link"
            >
              <svg className="w-3.5 h-3.5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <span>{copiedLink ? "Copied!" : "Share Link"}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
              title="Close Preview (Esc)"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Viewport Container */}
        <div className="flex-1 overflow-y-auto bg-slate-100/70 p-3 sm:p-6 flex justify-center items-start">
          <div
            className={`transition-all duration-300 w-full ${
              viewport === "mobile"
                ? "max-w-[395px] bg-slate-900 p-2.5 rounded-[44px] shadow-2xl border-[6px] border-slate-800"
                : "max-w-3xl"
            }`}
          >
            {/* Mobile Camera Notch Simulation */}
            {viewport === "mobile" && (
              <div className="w-24 h-4 bg-slate-800 mx-auto rounded-full mb-2 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-slate-700 mr-2" />
                <div className="w-1.5 h-1.5 rounded-full bg-slate-700" />
              </div>
            )}

            {/* Simulated Live Customer Storefront Page */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
              
              {/* Township Delivery Header Banner */}
              <div className="bg-slate-900 text-white px-4 py-2 flex items-center justify-between text-xs font-medium">
                <div className="flex items-center gap-1.5">
                  <span className="text-amber-400">⚡</span>
                  <span className="font-semibold text-white">35 Mins at Gate</span>
                  <span className="text-slate-400">·</span>
                  <span className="text-slate-300">Open-Box Verification</span>
                </div>
                <span className="text-[10px] text-slate-400 hidden sm:inline">
                  📍 {shop?.area || "Township Gate 1"}
                </span>
              </div>

              {/* Store Identity Strip */}
              <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-slate-900 text-white font-black text-xs flex items-center justify-center shrink-0">
                    {shop?.name?.slice(0, 2).toUpperCase() || "ST"}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-xs font-bold text-slate-900">{shop?.name || "Official Stall Store"}</h4>
                      <svg className="w-3.5 h-3.5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <p className="text-[10px] text-slate-500">
                      {category} · {shop?.area || "Hadapsar"} · ★ 4.9 (140+ reviews)
                    </p>
                  </div>
                </div>

                <span className="text-[11px] font-semibold text-[#E23744] hover:underline cursor-pointer">
                  Visit Stall →
                </span>
              </div>

              {/* Product Details Main Body */}
              <div className={`p-4 sm:p-6 grid gap-6 ${viewport === "desktop" ? "grid-cols-2" : "grid-cols-1"}`}>
                
                {/* Left: Product Imagery Showcase */}
                <div className="space-y-3">
                  <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/80 group">
                    <img
                      src={imageSrc}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

                    {/* Image Top Badges */}
                    <div className="absolute top-3 inset-x-3 flex items-center justify-between z-10">
                      <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-slate-800 text-[10px] font-bold shadow-xs">
                        {category}
                      </span>
                      {hasDiscount && (
                        <span className="px-2.5 py-1 rounded-full bg-[#E23744] text-white text-[10px] font-extrabold shadow-xs">
                          {discountPercent}% OFF
                        </span>
                      )}
                    </div>

                    {/* Image Bottom Badges */}
                    <div className="absolute bottom-3 inset-x-3 flex items-center justify-between z-10 text-white">
                      <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/10 text-[11px] font-semibold">
                        <span className="text-amber-400">★</span>
                        <span>4.9</span>
                        <span className="text-[10px] text-white/70">(48)</span>
                      </div>
                      <span className="text-[10px] font-medium bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/10">
                        {attrs.guarantee ? String(attrs.guarantee) : "Open-Box Verified"}
                      </span>
                    </div>
                  </div>

                  {/* Thumbnail Row */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    <div className="w-14 h-14 rounded-xl border-2 border-slate-900 overflow-hidden shrink-0 cursor-pointer">
                      <img src={imageSrc} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="w-14 h-14 rounded-xl border border-slate-200 overflow-hidden shrink-0 opacity-70 hover:opacity-100 cursor-pointer bg-slate-50 flex items-center justify-center text-[10px] font-medium text-slate-500">
                      Angle 2
                    </div>
                    <div className="w-14 h-14 rounded-xl border border-slate-200 overflow-hidden shrink-0 opacity-70 hover:opacity-100 cursor-pointer bg-slate-50 flex items-center justify-center text-[10px] font-medium text-slate-500">
                      Packaging
                    </div>
                  </div>
                </div>

                {/* Right: Pricing, Description, Variants & Actions */}
                <div className="flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                        SKU: {product.sku || `GATE-${product.id.slice(0, 6).toUpperCase()}`}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        In Stock ({product.stock ?? 10} units ready)
                      </span>
                    </div>

                    <h3 className="font-extrabold text-xl sm:text-2xl text-slate-900 leading-tight">
                      {product.name}
                    </h3>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {product.detail || "Freshly prepared and curated directly by the local staller with authentic ingredients and gate open-box verification."}
                    </p>

                    {/* Price Block */}
                    <div className="pt-2 flex items-baseline gap-2.5">
                      <span className="font-black text-2xl text-slate-900">
                        {inr(product.price)}
                      </span>
                      {hasDiscount && (
                        <>
                          <span className="text-sm font-medium text-slate-400 line-through">
                            {inr(mrp)}
                          </span>
                          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                            Save {inr(mrp - product.price)}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Inclusive of all township taxes. Free delivery above ₹299.
                    </p>

                    {/* Selectable Variants / Sizes / Packs */}
                    {variantOptions.length > 0 && (
                      <div className="pt-3 space-y-1.5">
                        <label className="block text-xs font-bold text-slate-700">
                          Select Option / Variant:
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {variantOptions.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setSelectedVariant(opt)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                                selectedVariant === opt
                                  ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                                  : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Quantity & Add to Cart simulation */}
                    <div className="pt-4 flex items-center gap-3">
                      <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 p-1">
                        <button
                          type="button"
                          onClick={() => setQty((q) => Math.max(1, q - 1))}
                          className="w-8 h-8 rounded-lg bg-white border border-slate-200 font-bold text-slate-700 hover:bg-slate-100 flex items-center justify-center transition"
                        >
                          −
                        </button>
                        <span className="w-10 text-center font-bold text-sm text-slate-900">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQty((q) => Math.min(20, q + 1))}
                          className="w-8 h-8 rounded-lg bg-white border border-slate-200 font-bold text-slate-700 hover:bg-slate-100 flex items-center justify-center transition"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddToCart}
                        className="flex-1 py-3 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition active:scale-98"
                      >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                        </svg>
                        <span>Add to Gate Cart · {inr(product.price * qty)}</span>
                      </button>
                    </div>

                    {addedNotice && (
                      <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                        <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span>Interactive Customer Simulation: Added to Cart!</span>
                      </div>
                    )}
                  </div>

                  {/* Gate Assurance Callout */}
                  <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-600">✓</span>
                      <span>Delivered to township security gate within <strong>35 minutes</strong></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-600">✓</span>
                      <span>Open-box check with delivery partner before digital payment</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Specifications / Story / Reviews Tabbed Section */}
              <div className="border-t border-slate-100 bg-slate-50/60 p-4 sm:p-6">
                <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3 mb-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab("specs")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      activeTab === "specs"
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 bg-white border border-slate-200"
                    }`}
                  >
                    Product Specifications &amp; Functionalities
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("story")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      activeTab === "story"
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 bg-white border border-slate-200"
                    }`}
                  >
                    Seller &amp; Artisan Story
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("reviews")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      activeTab === "reviews"
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 bg-white border border-slate-200"
                    }`}
                  >
                    Shopper Reviews (48)
                  </button>
                </div>

                {activeTab === "specs" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-white rounded-xl border border-slate-200/80 space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Product Category</span>
                      <p className="font-semibold text-slate-800">{category}</p>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-slate-200/80 space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Delivery Model</span>
                      <p className="font-semibold text-slate-800">Direct from Stall to Gate (35 Mins)</p>
                    </div>

                    {Object.entries(attrs).map(([key, val]) => (
                      <div key={key} className="p-3 bg-white rounded-xl border border-slate-200/80 space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider capitalize">
                          {key.replace(/([A-Z])/g, " $1")}
                        </span>
                        <p className="font-semibold text-slate-800">{String(val)}</p>
                      </div>
                    ))}

                    <div className="p-3 bg-white rounded-xl border border-slate-200/80 space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fulfillment Guarantee</span>
                      <p className="font-semibold text-slate-800">100% Verified Stall Partner</p>
                    </div>
                  </div>
                )}

                {activeTab === "story" && (
                  <div className="p-4 bg-white rounded-xl border border-slate-200/80 text-xs text-slate-600 leading-relaxed space-y-2">
                    <p className="font-bold text-slate-900">
                      Crafted with care by {shop?.name || "Local Stall Owner"}
                    </p>
                    <p>
                      Every item is handcrafted and prepared in small batches by neighborhood stall owners. We prioritize pure authentic ingredients, artisan weaves, and rigorous open-box quality checks before any order reaches your doorstep.
                    </p>
                  </div>
                )}

                {activeTab === "reviews" && (
                  <div className="space-y-2 text-xs">
                    <div className="p-3 bg-white rounded-xl border border-slate-200/80 flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                        PS
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">Pooja Sharma</span>
                          <span className="text-amber-400">★★★★★</span>
                          <span className="text-[10px] text-slate-400">· Amanora Resident</span>
                        </div>
                        <p className="text-slate-600">
                          &quot;Received at the gate in literally 25 minutes! Extremely fresh and top-notch packaging.&quot;
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>

        {/* Bottom Modal Actions Footer */}
        <div className="px-5 py-3 bg-white border-t border-slate-200 flex items-center justify-between shrink-0">
          <p className="text-xs text-slate-500">
            Previewing: <strong className="text-slate-800">{product.name}</strong> · Category: {category}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Close Preview
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(product);
              }}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
            >
              <span>Edit in Catalog Studio</span>
              <span>→</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
