"use client";

import { useMarket } from "@/components/market-provider";
import { ReviewForm } from "@/components/review-form";
import { ArrowLeftIcon, Note, btnAccent, btnBackPill, btnGhost, field } from "@/components/ui";
import { inr } from "@/lib/format";
import { productImage, shopImage } from "@/lib/media";
import { findShop, productsFor, reviewScore } from "@/lib/shops";
import type { Review } from "@/lib/types";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import React, { useMemo, useState } from "react";

export function DedicatedStoreClient({ slugOverride }: { slugOverride?: string } = {}) {
  const params = useParams<{ slug?: string; orgSlug?: string }>();
  const pathname = usePathname();
  const resolvedSlug = slugOverride || params.slug || params.orgSlug || "";
  const market = useMarket();
  const shop = findShop(market.state, resolvedSlug);
  const products = useMemo(() => (shop ? productsFor(market.state, shop.id) : []), [market.state, shop]);

  const [activeShelf, setActiveShelf] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list" | "minimal">("grid");
  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Bag Drawer State
  const [cart, setCart] = useState<
    Array<{ id: string; name: string; price: number; qty: number; detail?: string; image?: string }>
  >([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orderName, setOrderName] = useState(market.state.customer.name || market.state.account?.name || "");
  const [orderPhone, setOrderPhone] = useState(market.state.customer.phone || market.state.account?.phone || "");
  const [orderAddress, setOrderAddress] = useState(market.state.account?.address || "");
  const [orderNote, setOrderNote] = useState("");
  const [orderStatus, setOrderStatus] = useState<string | null>(null);
  const [orderPlacing, setOrderPlacing] = useState(false);

  if (!shop) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-16 text-center">
        <h1 className="font-display text-4xl text-[#1C1C1C]">Store Not Found</h1>
        <p className="mt-2 text-sm text-[#71717A]">The digital store you are looking for does not exist or has moved.</p>
        <Link href="/" className={`${btnAccent} mt-4 inline-block`}>
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const brandKit = shop.brandKit;
  const storePath = `/${shop.slug}/store`;
  const storeUrl =
    typeof window !== "undefined" ? `${window.location.origin}${storePath}` : `https://gate.com${storePath}`;
  const score = reviewScore(market.state.reviews, shop.id);
  const reviews = market.state.reviews.filter((r) => r.shopId === shop.id);

  // Filter products by shelf and search
  const filteredProducts = products.filter((prod) => {
    const matchesShelf = activeShelf === "all" || prod.shelfId === activeShelf;
    const matchesSearch =
      !searchQuery.trim() ||
      prod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.detail.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesShelf && matchesSearch;
  });

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const addToCart = (product: { name: string; price: number; detail?: string; image?: string }) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.name === product.name);
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: product.name,
          price: product.price,
          qty: 1,
          detail: product.detail,
          image: product.image,
        },
      ];
    });
    setIsCartOpen(true);
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.qty + delta;
            return newQty > 0 ? { ...item, qty: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as Array<{ id: string; name: string; price: number; qty: number; detail?: string; image?: string }>
    );
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!orderName.trim() || !orderPhone.trim() || !orderAddress.trim()) {
      setOrderStatus("Please enter your name, phone, and delivery address.");
      return;
    }
    setOrderPlacing(true);
    setOrderStatus(null);
    try {
      const lines = cart.map((item) => ({
        productId: item.id,
        name: item.name,
        price: item.price,
        qty: item.qty,
      }));
      const res = await market.placeOrder({
        shopId: shop.id,
        lines,
        address: orderAddress,
        area: shop.area || "Pune",
        note: orderNote || "Placed via Digital Storefront",
        name: orderName,
        phone: orderPhone,
      });
      if (res.ok) {
        setCart([]);
        setOrderStatus(`Order placed successfully! Total: ${inr(cartTotal)}. Pay with Cash or UPI upon arrival.`);
      } else {
        setOrderStatus(res.message);
      }
    } catch {
      setOrderStatus("Could not place order. Please try again.");
    } finally {
      setOrderPlacing(false);
    }
  };

  const copyStoreLink = async () => {
    try {
      await navigator.clipboard.writeText(storeUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8F8] pb-24">
      {/* STORE HERO BANNER */}
      <section
        className="border-b border-[#E4E4E7] px-5 py-8"
        style={{
          backgroundColor: brandKit?.secondaryColor || "#ffffff",
        }}
      >
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div
                className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 shadow-sm"
                style={{ borderColor: brandKit?.primaryColor || "#1C1C1C" }}
              >
                <img
                  src={brandKit?.logoUrl || shopImage(shop.id, shop.category)}
                  alt={shop.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1
                    className="font-display text-3xl font-bold tracking-tight text-[#1C1C1C]"
                    style={{ color: brandKit?.primaryColor || "#1C1C1C" }}
                  >
                    {shop.name}
                  </h1>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-300">
                    ✓ Verified Store
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#71717A]">
                  {brandKit?.tagline || shop.about || "Township Artisanal Merchant"}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#52525B]">
                  <span>📍 {shop.area}, {shop.city}</span>
                  <span>·</span>
                  <span>⭐ {score ? `${score.label} (${score.count} reviews)` : "New Merchant"}</span>
                  <span>·</span>
                  <span>📦 {products.length} Products</span>
                </div>
              </div>
            </div>

            {/* QUICK ACTIONS: WEBSITE, QR, SHARE, WHATSAPP */}
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/${shop.slug}/website`}
                className={btnBackPill}
              >
                <ArrowLeftIcon />
                <span>Business Website</span>
              </Link>
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-bold text-[#1C1C1C] hover:bg-stone-50 shadow-2xs"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                </svg>
                <span>Store QR</span>
              </button>

              <button
                type="button"
                onClick={copyStoreLink}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2 text-xs font-bold text-[#1C1C1C] hover:bg-stone-50 shadow-2xs"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
                <span>{copiedLink ? "Copied!" : "Share Store"}</span>
              </button>

              <a
                href={`https://wa.me/91${shop.phone.replace(/[^0-9]/g, "").slice(-10)}?text=${encodeURIComponent(`Hi ${shop.name}, I am viewing your online store on Gate and would like to enquire about your products.`)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 shadow-2xs"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.694.06-2.125-.536-1.832-.763-3.003-2.628-3.094-2.75-.091-.122-.745-.992-.745-1.892 0-.9.472-1.343.64-1.528.168-.185.367-.232.49-.232.122 0 .245.001.353.006.113.005.263-.043.411.314.153.367.52 1.27.566 1.363.046.092.077.2.015.323-.061.123-.092.2-.184.307-.092.108-.193.241-.276.324-.092.092-.188.192-.081.376.107.184.477.787 1.025 1.274.704.628 1.298.822 1.482.914.184.092.291.077.4-.046.108-.123.46-.537.583-.721.122-.185.245-.154.414-.092.169.061 1.072.506 1.256.598.184.092.307.138.353.215.046.077.046.446-.098.851z" />
                </svg>
                <span>WhatsApp Order</span>
              </a>

              {/* CART TRIGGER BUTTON */}
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="relative inline-flex items-center gap-1.5 rounded-xl bg-[#1C1C1C] px-4 py-2 text-xs font-bold text-white hover:bg-[#E23744] shadow-2xs"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                <span>Bag ({cartCount})</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* CATALOGUE CONTROLS: SHELF PILLS, SEARCH & PRESENTATION SWITCHER */}
      <div className="sticky top-16 z-20 border-b border-[#E4E4E7] bg-white px-5 py-3 shadow-2xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          {/* Shelf / Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveShelf("all")}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition shrink-0 ${
                activeShelf === "all"
                  ? "bg-[#1C1C1C] text-white shadow-2xs"
                  : "bg-[#F8F8F8] text-[#52525B] hover:bg-stone-200"
              }`}
            >
              All Items ({products.length})
            </button>
            {shop.shelves?.map((shelf) => {
              const shelfCount = products.filter((p) => p.shelfId === shelf.id).length;
              return (
                <button
                  key={shelf.id}
                  type="button"
                  onClick={() => setActiveShelf(shelf.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition shrink-0 ${
                    activeShelf === shelf.id
                      ? "bg-[#1C1C1C] text-white shadow-2xs"
                      : "bg-[#F8F8F8] text-[#52525B] hover:bg-stone-200"
                  }`}
                >
                  {shelf.name} ({shelfCount})
                </button>
              );
            })}
          </div>

          {/* Search + Layout View Switcher (Grid, List, Minimal) */}
          <div className="flex items-center gap-2.5">
            <input
              type="search"
              placeholder="Search products in store…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9 w-48 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] px-3 text-xs text-[#1C1C1C] outline-none focus:bg-white focus:border-[#1C1C1C]"
            />

            <div className="flex rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-0.5 text-xs font-bold text-[#52525B]">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`rounded-lg px-2.5 py-1 transition ${
                  viewMode === "grid" ? "bg-white text-[#1C1C1C] shadow-2xs" : "hover:text-black"
                }`}
                title="Grid Presentation"
              >
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`rounded-lg px-2.5 py-1 transition ${
                  viewMode === "list" ? "bg-white text-[#1C1C1C] shadow-2xs" : "hover:text-black"
                }`}
                title="List Presentation"
              >
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode("minimal")}
                className={`rounded-lg px-2.5 py-1 transition ${
                  viewMode === "minimal" ? "bg-white text-[#1C1C1C] shadow-2xs" : "hover:text-black"
                }`}
                title="Minimal Presentation"
              >
                Minimal
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* PRODUCTS DISPLAY SECTION */}
      <main className="mx-auto max-w-6xl px-5 py-8">
        {filteredProducts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#E4E4E7] bg-white p-12 text-center">
            <p className="font-bold text-base text-[#1C1C1C]">No products found</p>
            <p className="mt-1 text-xs text-[#71717A]">Try clearing your search query or choosing another shelf.</p>
            <button
              type="button"
              onClick={() => {
                setActiveShelf("all");
                setSearchQuery("");
              }}
              className="mt-3 text-xs font-bold text-[#E23744] hover:underline"
            >
              Reset Filters
            </button>
          </div>
        ) : null}

        {/* 1. GRID VIEW */}
        {viewMode === "grid" ? (
          <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((prod) => (
              <div
                key={prod.id}
                className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E4E4E7] bg-white shadow-2xs transition hover:border-[#1C1C1C] hover:shadow-md"
              >
                <div className="aspect-square w-full overflow-hidden bg-stone-100 relative">
                  <img
                    src={productImage(prod.category || shop.category, prod.id, prod.image)}
                    alt={prod.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 rounded-md bg-[#1C1C1C]/80 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                    {inr(prod.price)}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-[#1C1C1C]">{prod.name}</h3>
                    <p className="mt-1 text-xs text-[#71717A] line-clamp-2">{prod.detail}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between pt-3 border-t border-stone-100">
                    <span className="font-display text-base font-bold text-[#E23744]">{inr(prod.price)}</span>
                    <button
                      type="button"
                      onClick={() => addToCart({ name: prod.name, price: prod.price, detail: prod.detail })}
                      className="rounded-xl bg-[#1C1C1C] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#E23744] transition"
                    >
                      + Add to Bag
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {/* 2. LIST VIEW */}
        {viewMode === "list" ? (
          <div className="space-y-3">
            {filteredProducts.map((prod) => (
              <div
                key={prod.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#E4E4E7] bg-white p-4 shadow-2xs hover:border-[#1C1C1C] transition"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                    <img
                      src={productImage(prod.category || shop.category, prod.id, prod.image)}
                      alt={prod.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-[#1C1C1C] truncate">{prod.name}</h3>
                    <p className="text-xs text-[#71717A] line-clamp-1">{prod.detail}</p>
                    <span className="mt-1 inline-block text-[11px] font-bold text-emerald-700">✓ In Stock</span>
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-display text-lg font-bold text-[#E23744]">{inr(prod.price)}</span>
                  <button
                    type="button"
                    onClick={() => addToCart({ name: prod.name, price: prod.price, detail: prod.detail })}
                    className="rounded-xl bg-[#1C1C1C] px-4 py-2 text-xs font-bold text-white hover:bg-[#E23744] transition"
                  >
                    Add to Bag
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {/* 3. MINIMAL VIEW */}
        {viewMode === "minimal" ? (
          <div className="overflow-hidden rounded-3xl border border-[#E4E4E7] bg-white shadow-2xs divide-y divide-stone-100">
            {filteredProducts.map((prod) => (
              <div key={prod.id} className="flex items-center justify-between px-5 py-3 hover:bg-[#F8F8F8] transition">
                <div className="flex items-center gap-3">
                  <span className="h-2 w-2 rounded-full bg-[#E23744]" />
                  <div>
                    <span className="font-bold text-xs text-[#1C1C1C]">{prod.name}</span>
                    <span className="ml-2 text-[11px] text-[#71717A]">· {prod.detail}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-[#1C1C1C]">{inr(prod.price)}</span>
                  <button
                    type="button"
                    onClick={() => addToCart({ name: prod.name, price: prod.price, detail: prod.detail })}
                    className="text-xs font-bold text-[#E23744] hover:underline"
                  >
                    + Add
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {/* CUSTOMER REVIEWS & FEEDBACK */}
        <div className="mt-12 rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-4">
            <div>
              <h3 className="font-display text-xl font-bold text-[#1C1C1C]">Customer Reviews</h3>
              <p className="text-xs text-[#71717A]">
                {reviews.length} verified feedback entries {score ? `· ${score.label} / 5 stars` : ""}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {reviews.slice(0, 4).map((r) => (
              <div key={r.id} className="rounded-2xl border border-stone-200 bg-[#F8F8F8] p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#1C1C1C]">{r.userName || "Verified Shopper"}</span>
                  <span className="text-amber-500 text-xs">{"★".repeat(r.rating)}</span>
                </div>
                <p className="text-xs text-[#52525B]">{r.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 border-t border-stone-100 pt-5">
            <h4 className="font-bold text-xs uppercase tracking-wider text-[#52525B]">Write a Review</h4>
            <div className="mt-2">
              <ReviewForm
                title={`Review ${shop.name}`}
                onSubmit={async (rating, text) => {
                  const res = await market.addReview({
                    shopId: shop.id,
                    kind: "stall",
                    rating,
                    text,
                  });
                  return res.message;
                }}
              />
            </div>
          </div>
        </div>
      </main>

      {/* SLIDE-OVER BAG DRAWER (CHECKOUT) */}
      {isCartOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
          <div className="relative h-full w-full max-w-md bg-white p-6 shadow-2xl flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-4">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-[#E23744]" />
                  <h3 className="font-display text-xl font-bold text-[#1C1C1C]">Your Shopping Bag</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F8F8F8] text-sm font-bold text-[#71717A] hover:text-black"
                >
                  ✕
                </button>
              </div>

              {/* Items List */}
              <div className="mt-4 space-y-3">
                {cart.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#71717A]">Your bag is currently empty.</div>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between rounded-2xl border border-stone-200 p-3">
                      <div>
                        <h4 className="font-bold text-xs text-[#1C1C1C]">{item.name}</h4>
                        <p className="text-[11px] text-[#71717A]">{inr(item.price)} each</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, -1)}
                          className="h-6 w-6 rounded-md bg-stone-100 font-bold text-xs"
                        >
                          -
                        </button>
                        <span className="font-mono text-xs font-bold">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, 1)}
                          className="h-6 w-6 rounded-md bg-stone-100 font-bold text-xs"
                        >
                          +
                        </button>
                        <span className="ml-2 font-bold text-xs text-[#E23744]">{inr(item.price * item.qty)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Checkout Form */}
              {cart.length > 0 ? (
                <form onSubmit={handlePlaceOrder} className="mt-6 space-y-3 text-xs font-bold text-[#52525B]">
                  <p className="uppercase tracking-wider text-[11px] border-b pb-1">Delivery &amp; Contact Details</p>
                  <div>
                    <label>Your Full Name</label>
                    <input
                      className={`${field} mt-1`}
                      value={orderName}
                      onChange={(e) => setOrderName(e.target.value)}
                      placeholder="e.g. Priya Sharma"
                      required
                    />
                  </div>
                  <div>
                    <label>Phone Number (for Delivery Updates)</label>
                    <input
                      className={`${field} mt-1`}
                      value={orderPhone}
                      onChange={(e) => setOrderPhone(e.target.value)}
                      placeholder="10-digit number"
                      required
                    />
                  </div>
                  <div>
                    <label>Township Address / Apartment</label>
                    <input
                      className={`${field} mt-1`}
                      value={orderAddress}
                      onChange={(e) => setOrderAddress(e.target.value)}
                      placeholder="Tower 4, Apt 802, Amanora Park Town"
                      required
                    />
                  </div>
                  <div>
                    <label>Order Note (Optional)</label>
                    <input
                      className={`${field} mt-1`}
                      value={orderNote}
                      onChange={(e) => setOrderNote(e.target.value)}
                      placeholder="e.g. Gift pack / deliver after 5 PM"
                    />
                  </div>

                  <div className="rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-900 border border-amber-200">
                    🛡️ <strong>Inspect on Arrival:</strong> Pay with Cash or UPI directly to the delivery person once you inspect your items.
                  </div>

                  {orderStatus ? (
                    <div className="rounded-xl bg-emerald-50 p-2.5 text-center text-xs text-emerald-800 font-bold border border-emerald-300">
                      {orderStatus}
                    </div>
                  ) : null}

                  {market.state.account ? (
                    <button
                      type="submit"
                      disabled={orderPlacing}
                      className={`${btnAccent} w-full py-3 text-xs font-bold shadow-md`}
                    >
                      {orderPlacing ? "Placing Order…" : `Place Order · ${inr(cartTotal)} ✓`}
                    </button>
                  ) : (
                    <Link
                      href={`/login?next=${encodeURIComponent(pathname || `/${shop.slug}/store`)}`}
                      className={`${btnAccent} block w-full py-3 text-center text-xs font-bold shadow-md`}
                    >
                      Log in to place order · {inr(cartTotal)}
                    </Link>
                  )}
                </form>
              ) : null}
            </div>

            <div className="border-t border-[#E4E4E7] pt-3 text-center text-[11px] text-[#71717A]">
              Instant township dispatch from {shop.name}
            </div>
          </div>
        </div>
      ) : null}

      {/* PRINTABLE QR CODE MODAL */}
      {showQrModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="relative max-h-[85vh] w-full max-w-sm rounded-3xl border border-[#E4E4E7] bg-white p-6 text-center shadow-2xl">
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#F8F8F8] text-sm font-bold text-[#71717A]"
            >
              ✕
            </button>

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1C1C1C] text-white">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
              </svg>
            </div>

            <h3 className="mt-3 font-display text-xl font-bold text-[#1C1C1C]">{shop.name}</h3>
            <p className="text-xs text-[#71717A]">Scan with any phone camera to open store &amp; order</p>

            {/* Simulated Vector QR Card */}
            <div className="mx-auto mt-4 flex h-52 w-52 flex-col items-center justify-center rounded-2xl border-2 border-[#1C1C1C] bg-white p-3 shadow-inner">
              <div className="grid grid-cols-5 gap-1.5 p-2 bg-stone-50 rounded-xl">
                {Array.from({ length: 25 }).map((_, i) => (
                  <div
                    key={i}
                    className={`h-6 w-6 rounded ${
                      i % 2 === 0 || i % 5 === 0 || i === 12 ? "bg-[#1C1C1C]" : "bg-stone-200"
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2 font-mono text-[10px] font-bold text-[#E23744] truncate max-w-[180px]">
                gate.market/store/{shop.slug}
              </p>
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className={`${btnAccent} flex-1 text-xs py-2`}
              >
                Print QR Standee
              </button>
              <button
                type="button"
                onClick={copyStoreLink}
                className="rounded-xl border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-bold text-[#1C1C1C] hover:bg-stone-50"
              >
                {copiedLink ? "Copied!" : "Copy URL"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

