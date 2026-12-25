"use client";

import { useMarket } from "@/components/market-provider";
import { btnAccent } from "@/components/ui";
import { inr } from "@/lib/format";
import { productImage, shopImage } from "@/lib/media";
import { findShop, productsFor } from "@/lib/shops";
import type { Product } from "@/lib/types";
import Link from "next/link";
import { useParams } from "next/navigation";
import React, { useMemo, useState, useEffect } from "react";

const ATTRIBUTE_LABELS: Record<string, string> = {
  productType: "Product Type",
  packSize: "Pack Size / Weight",
  shelfLife: "Shelf Life",
  storage: "Storage Instructions",
  ingredients: "Ingredients",
  dietary: "Dietary & Certifications",
  fabric: "Fabric / Material",
  sizes: "Available Sizes",
  fit: "Fit Type",
  washCare: "Wash & Care",
  warranty: "Warranty",
  techSpecs: "Technical Specifications",
  inBox: "In the Box",
  gateDemo: "Live Gate Demo",
  material: "Craft Material",
  dimensions: "Dimensions",
  origin: "Origin / Cluster",
  skinType: "Suitable Skin Type",
  botanicals: "Key Botanicals",
  cleanBadges: "Clean Beauty Badges",
  openBoxVerify: "Open-Box Verification",
  expressDelivery: "35-Min Gate Delivery",
  giftWrapping: "Gift Wrapping Available",
};

function formatAttrLabel(key: string): string {
  if (ATTRIBUTE_LABELS[key]) return ATTRIBUTE_LABELS[key];
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]+/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase())
    .trim();
}

function formatAttrValue(val: string | number | boolean): string {
  if (typeof val === "boolean") return val ? "Yes" : "No";
  return String(val);
}

export default function ShareableCataloguePage() {
  const params = useParams<{ slug: string }>();
  const market = useMarket();
  const shop = findShop(market.state, params.slug);
  const products = useMemo(() => (shop ? productsFor(market.state, shop.id) : []), [market.state, shop]);

  const [activeFilter, setActiveFilter] = useState<string>("All");
  const [viewMode, setViewMode] = useState<"grid" | "list" | "minimal">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [showQrModal, setShowQrModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [catalogueUrl, setCatalogueUrl] = useState(`https://gate.com/catalogue/${params.slug}`);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setCatalogueUrl(window.location.href);
    }
  }, []);

  if (!market.booted && !shop) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-16 text-center text-sm text-[#71717A]">
        Loading catalogue records…
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-16 text-center">
        <h1 className="font-display text-4xl text-[#1C1C1C]">Catalogue Not Found</h1>
        <p className="mt-2 text-sm text-[#71717A]">The product catalogue you are looking for does not exist or has moved.</p>
        <Link href="/shops" className={`${btnAccent} mt-4 inline-block`}>
          Browse All Shops
        </Link>
      </div>
    );
  }

  const brandKit = shop.brandKit;
  const shelves = shop.shelves || [];
  const shelfNameById = new Map(shelves.map((s) => [s.id, s.name]));
  const categories = Array.from(
    new Set(products.map((p) => p.category).filter((c): c is string => Boolean(c && c.trim())))
  );

  const filteredProducts = products.filter((p) => {
    const matchesFilter =
      activeFilter === "All" ||
      p.shelfId === activeFilter ||
      p.category === activeFilter;
    const attrBlob = p.attributes
      ? Object.values(p.attributes)
          .map((v) => String(v))
          .join(" ")
          .toLowerCase()
      : "";
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.detail.toLowerCase().includes(q) ||
      (p.sku && p.sku.toLowerCase().includes(q)) ||
      (p.category && p.category.toLowerCase().includes(q)) ||
      attrBlob.includes(q);
    return matchesFilter && matchesSearch;
  });

  const copyCatalogueLink = async () => {
    try {
      await navigator.clipboard.writeText(catalogueUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const renderStockBadge = (stock?: number) => {
    if (typeof stock !== "number") {
      return <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">Available</span>;
    }
    if (stock <= 0) {
      return <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200">Out of Stock</span>;
    }
    if (stock <= 5) {
      return <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">Low Stock ({stock})</span>;
    }
    return <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">In Stock ({stock})</span>;
  };

  const selectedAttributes = selectedProduct?.attributes
    ? Object.entries(selectedProduct.attributes).filter(
        ([, val]) => val !== undefined && val !== null && String(val).trim() !== ""
      )
    : [];

  return (
    <div className="min-h-screen bg-[#F8F8F8] pb-24">
      {/* CATALOGUE TOP HEADER */}
      <header className="border-b border-[#E4E4E7] bg-white px-5 py-6">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 overflow-hidden rounded-2xl border-2 border-stone-200 bg-stone-100 shrink-0">
              <img
                src={brandKit?.logoUrl || shopImage(shop.id, shop.category)}
                alt={shop.name}
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#71717A]">
                  Official Catalogue
                </span>
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                  {products.length} Products Listed
                </span>
                <span className="text-xs font-medium text-[#71717A]">
                  {shop.category} · {shop.area}
                </span>
              </div>
              <h1 className="mt-0.5 font-display text-2xl font-bold text-[#1C1C1C]">{shop.name}</h1>
              <p className="text-xs text-[#71717A]">{brandKit?.tagline || shop.about || "Township Artisanal Merchant"}</p>
            </div>
          </div>

          {/* SHARE & PRINT ACTIONS */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/shops/${shop.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-bold text-[#1C1C1C] hover:bg-stone-50 shadow-2xs"
            >
              <span>Visit Storefront ↗</span>
            </Link>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-bold text-[#1C1C1C] hover:bg-stone-50 shadow-2xs"
            >
              <span>Print / PDF</span>
            </button>

            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-bold text-[#1C1C1C] hover:bg-stone-50 shadow-2xs"
            >
              <span>QR Code</span>
            </button>

            <button
              type="button"
              onClick={copyCatalogueLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-bold text-[#1C1C1C] hover:bg-stone-50 shadow-2xs"
            >
              <span>{copiedLink ? "Link Copied!" : "Share Link"}</span>
            </button>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Explore ${shop.name}'s official product catalogue: ${catalogueUrl}`)}`}
              target="_blank"
              rel="noreferrer"
              suppressHydrationWarning
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2 text-xs font-bold text-white hover:brightness-105 shadow-2xs"
            >
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </header>

      {/* FILTER & PRESENTATION BAR */}
      <div className="sticky top-16 z-20 border-b border-[#E4E4E7] bg-white px-5 py-3 shadow-2xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          {/* Shelves & Categories */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveFilter("All")}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition shrink-0 ${
                activeFilter === "All"
                  ? "bg-[#1C1C1C] text-white shadow-2xs"
                  : "bg-[#F8F8F8] text-[#52525B] hover:bg-stone-200"
              }`}
            >
              All Products ({products.length})
            </button>
            {shelves.map((sh) => (
              <button
                key={sh.id}
                type="button"
                onClick={() => setActiveFilter(sh.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition shrink-0 ${
                  activeFilter === sh.id
                    ? "bg-[#1C1C1C] text-white shadow-2xs"
                    : "bg-[#F8F8F8] text-[#52525B] hover:bg-stone-200"
                }`}
              >
                Shelf: {sh.name}
              </button>
            ))}
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveFilter(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition shrink-0 ${
                  activeFilter === cat
                    ? "bg-[#E23744] text-white shadow-2xs"
                    : "bg-[#F8F8F8] text-[#52525B] hover:bg-stone-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search & View Mode */}
          <div className="flex items-center gap-2">
            <input
              type="search"
              placeholder="Search name, SKU, specs…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 w-48 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] px-3 text-xs text-[#1C1C1C] outline-none focus:bg-white focus:border-[#1C1C1C]"
            />
            <div className="flex rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-0.5 text-xs font-bold text-[#52525B]">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`rounded-lg px-2.5 py-1 ${viewMode === "grid" ? "bg-white text-[#1C1C1C] shadow-2xs" : ""}`}
              >
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`rounded-lg px-2.5 py-1 ${viewMode === "list" ? "bg-white text-[#1C1C1C] shadow-2xs" : ""}`}
              >
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode("minimal")}
                className={`rounded-lg px-2.5 py-1 ${viewMode === "minimal" ? "bg-white text-[#1C1C1C] shadow-2xs" : ""}`}
              >
                Table
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* PRODUCTS DISPLAY */}
      <main className="mx-auto max-w-6xl px-5 py-8">
        {filteredProducts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#E4E4E7] bg-white p-12 text-center text-xs text-[#71717A]">
            No products match this catalogue filter.
          </div>
        ) : null}

        {/* 1. GRID VIEW */}
        {viewMode === "grid" ? (
          <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((p) => {
              const shelfName = p.shelfId ? shelfNameById.get(p.shelfId) : undefined;
              const mrp = p.discountPrice && p.discountPrice > p.price ? p.discountPrice : null;
              const discountPct = mrp ? Math.round(((mrp - p.price) / mrp) * 100) : 0;
              const previewAttrs = p.attributes
                ? Object.entries(p.attributes)
                    .filter(([k, v]) => k !== "productType" && v !== "" && typeof v !== "boolean")
                    .slice(0, 2)
                : [];

              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedProduct(p)}
                  className="flex flex-col justify-between rounded-3xl border border-[#E4E4E7] bg-white p-3.5 shadow-2xs hover:border-[#E23744] hover:shadow-md transition cursor-pointer"
                >
                  <div>
                    <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-stone-100">
                      <img
                        src={productImage(p.category || shop.category, p.id, p.image)}
                        alt={p.name}
                        className="h-full w-full object-cover"
                      />
                      {discountPct > 0 && (
                        <span className="absolute top-2 left-2 rounded-md bg-[#E23744] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                          {discountPct}% OFF
                        </span>
                      )}
                      <div className="absolute top-2 right-2">{renderStockBadge(p.stock)}</div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-zinc-500">
                      {p.category && (
                        <span className="rounded bg-stone-100 px-1.5 py-0.5 text-zinc-700">{p.category}</span>
                      )}
                      {shelfName && (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-800">{shelfName}</span>
                      )}
                      {p.sku && <span className="font-mono text-zinc-400">SKU: {p.sku}</span>}
                    </div>

                    <h3 className="mt-1.5 font-bold text-sm text-[#1C1C1C]">{p.name}</h3>
                    <p className="mt-1 text-xs text-[#71717A] line-clamp-2">{p.detail}</p>

                    {previewAttrs.length > 0 && (
                      <div className="mt-2 space-y-0.5 rounded-xl bg-stone-50 px-2.5 py-1.5 text-[10px] text-zinc-600">
                        {previewAttrs.map(([k, v]) => (
                          <div key={k} className="flex justify-between gap-2 truncate">
                            <span className="font-semibold text-zinc-500">{formatAttrLabel(k)}:</span>
                            <span className="truncate font-medium text-zinc-800">{formatAttrValue(v)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display font-bold text-base text-[#E23744]">{inr(p.price)}</span>
                      {mrp && <span className="text-xs text-zinc-400 line-through">{inr(mrp)}</span>}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProduct(p);
                      }}
                      className="rounded-xl bg-[#1C1C1C] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#E23744] transition"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* 2. LIST VIEW */}
        {viewMode === "list" ? (
          <div className="space-y-3">
            {filteredProducts.map((p) => {
              const shelfName = p.shelfId ? shelfNameById.get(p.shelfId) : undefined;
              const mrp = p.discountPrice && p.discountPrice > p.price ? p.discountPrice : null;
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedProduct(p)}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#E4E4E7] bg-white p-4 shadow-2xs hover:border-[#E23744] transition cursor-pointer"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="h-16 w-16 rounded-xl overflow-hidden bg-stone-100 shrink-0">
                      <img
                        src={productImage(p.category || shop.category, p.id, p.image)}
                        alt={p.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-sm text-[#1C1C1C] truncate">{p.name}</h3>
                        {renderStockBadge(p.stock)}
                        {p.category && (
                          <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700">
                            {p.category}
                          </span>
                        )}
                        {shelfName && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            {shelfName}
                          </span>
                        )}
                        {p.sku && <span className="text-[10px] font-mono text-zinc-400">SKU: {p.sku}</span>}
                      </div>
                      <p className="text-xs text-[#71717A] line-clamp-1">{p.detail}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span className="font-bold text-sm text-[#E23744] block">{inr(p.price)}</span>
                      {mrp && <span className="text-[11px] text-zinc-400 line-through">{inr(mrp)}</span>}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProduct(p);
                      }}
                      className="rounded-xl bg-[#1C1C1C] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#E23744] transition"
                    >
                      View Record
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* 3. TABLE / MINIMAL VIEW */}
        {viewMode === "minimal" ? (
          <div className="rounded-3xl border border-[#E4E4E7] bg-white shadow-2xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-[11px] font-bold uppercase text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category / Shelf</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredProducts.map((p) => {
                  const shelfName = p.shelfId ? shelfNameById.get(p.shelfId) : undefined;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedProduct(p)}
                      className="hover:bg-stone-50 cursor-pointer transition"
                    >
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#1C1C1C]">{p.name}</p>
                        <p className="text-[11px] text-zinc-500 line-clamp-1">{p.detail}</p>
                      </td>
                      <td className="px-4 py-3 text-zinc-700">
                        {p.category || shop.category}
                        {shelfName ? ` · ${shelfName}` : ""}
                      </td>
                      <td className="px-4 py-3 font-mono text-zinc-500">{p.sku || "—"}</td>
                      <td className="px-4 py-3">{renderStockBadge(p.stock)}</td>
                      <td className="px-4 py-3 font-mono font-bold text-[#E23744]">{inr(p.price)}</td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-bold text-[#1C1C1C] hover:text-[#E23744]">Open →</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </main>

      {/* PRODUCT RECORD & ALL OWNER ATTRIBUTES MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#E4E4E7] bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-white px-6 py-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E23744]">
                  Complete Product Record
                </span>
                <h2 className="font-display text-lg font-bold text-[#1C1C1C]">{selectedProduct.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-sm font-bold text-zinc-600 hover:bg-stone-200"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid gap-5 sm:grid-cols-5">
                <div className="sm:col-span-2 aspect-square rounded-2xl overflow-hidden bg-stone-100 border border-stone-200">
                  <img
                    src={productImage(selectedProduct.category || shop.category, selectedProduct.id, selectedProduct.image)}
                    alt={selectedProduct.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="sm:col-span-3 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {renderStockBadge(selectedProduct.stock)}
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-700">
                      {selectedProduct.category || shop.category}
                    </span>
                    {selectedProduct.shelfId && shelfNameById.get(selectedProduct.shelfId) && (
                      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
                        Shelf: {shelfNameById.get(selectedProduct.shelfId)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-2.5">
                    <span className="font-display text-3xl font-extrabold text-[#E23744]">
                      {inr(selectedProduct.price)}
                    </span>
                    {selectedProduct.discountPrice && selectedProduct.discountPrice > selectedProduct.price && (
                      <span className="text-sm text-zinc-400 line-through">
                        {inr(selectedProduct.discountPrice)}
                      </span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-zinc-600">{selectedProduct.detail}</p>

                  <div className="grid grid-cols-2 gap-2 rounded-2xl border border-stone-200 bg-stone-50 p-3 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-zinc-400 block">SKU Code</span>
                      <span className="font-mono font-bold text-zinc-800">{selectedProduct.sku || "Not Assigned"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-zinc-400 block">Available Stock</span>
                      <span className="font-mono font-bold text-zinc-800">
                        {typeof selectedProduct.stock === "number" ? `${selectedProduct.stock} units` : "In Stock"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* All Owner-Entered Product Attributes & Specs */}
              <div className="rounded-2xl border border-stone-200 overflow-hidden">
                <div className="bg-stone-50 px-4 py-2.5 border-b border-stone-200 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                    Product Fields &amp; Owner Specifications
                  </h3>
                  <span className="text-[11px] text-zinc-500">{selectedAttributes.length} attributes</span>
                </div>
                {selectedAttributes.length === 0 ? (
                  <p className="p-4 text-xs text-zinc-500">No additional custom attributes added for this product.</p>
                ) : (
                  <div className="divide-y divide-stone-100 text-xs">
                    {selectedAttributes.map(([key, val]) => (
                      <div key={key} className="grid grid-cols-3 gap-3 px-4 py-2.5">
                        <span className="font-semibold text-zinc-500">{formatAttrLabel(key)}</span>
                        <span className="col-span-2 font-medium text-zinc-900 break-words">
                          {formatAttrValue(val)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <Link
                  href={`/shops/${shop.slug}`}
                  className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-xs font-bold text-[#1C1C1C] hover:bg-stone-50"
                >
                  Open in Storefront ↗
                </Link>
                <a
                  href={`https://wa.me/91${shop.phone.replace(/[^0-9]/g, "").slice(-10)}?text=${encodeURIComponent(`Hi ${shop.name}, I'm interested in ordering "${selectedProduct.name}" (${inr(selectedProduct.price)}) from your Gate Catalogue.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-[#25D366] px-4 py-2 text-xs font-bold text-white hover:brightness-105"
                >
                  Order / Enquire on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR MODAL */}
      {showQrModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-sm rounded-3xl border border-[#E4E4E7] bg-white p-6 text-center shadow-2xl">
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#F8F8F8] text-sm font-bold text-[#71717A]"
            >
              ✕
            </button>
            <h3 className="font-display text-xl font-bold text-[#1C1C1C]">{shop.name} Catalogue</h3>
            <p className="text-xs text-[#71717A] mt-1">Scan to open live interactive product catalogue</p>

            <div className="mx-auto mt-4 flex h-48 w-48 flex-col items-center justify-center rounded-2xl border-2 border-[#1C1C1C] bg-white p-3">
              <div className="grid grid-cols-5 gap-1.5 p-2 bg-stone-50 rounded-xl">
                {Array.from({ length: 25 }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-5 w-5 rounded ${i % 2 === 0 || i % 4 === 0 || i === 12 ? "bg-[#1C1C1C]" : "bg-stone-200"}`}
                  />
                ))}
              </div>
              <p className="mt-2 font-mono text-[9px] font-bold text-[#E23744] truncate max-w-[160px]">
                /catalogue/{shop.slug}
              </p>
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className={`${btnAccent} flex-1 text-xs py-2`}
              >
                Print Standee
              </button>
              <button
                type="button"
                onClick={copyCatalogueLink}
                className="rounded-xl border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-bold text-[#1C1C1C]"
              >
                Copy URL
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
