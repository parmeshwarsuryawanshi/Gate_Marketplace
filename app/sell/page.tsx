"use client";

import {
  OrdersTrackerCRM,
  InvestmentProfitLedger,
  OffersCouponsManager,
} from "@/components/staller-dashboard";
import { SiteBuilder } from "@/components/site-builder";
import { useMarket } from "@/components/market-provider";
import { BulkProductImporter } from "@/components/bulk-product-importer";
import { BrandKitModal } from "@/components/brand-kit-modal";
import { DashboardLayout } from "@/components/layouts/dashboard-layout";
import { btnAccent, btnGhost, field } from "@/components/ui";
import { inr } from "@/lib/format";
import {
  BLOCK_LABEL,
  SIGN_COLOR,
  STALL_SIGNS,
  blockOrderOf,
  gatePath,
  hiddenBlocksOf,
  stallSignOf,
  type AddressMode,
  type StallBlock,
  type StallSign,
} from "@/lib/stall-page";
import { defaultPlan, normalizePlan, type SitePlan } from "@/lib/site-plan";
import { CATEGORIES, type Category } from "@/lib/types";
import { productImage, shopImage } from "@/lib/media";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type EditorTab = "orders" | "menu" | "ledger" | "offers" | "pages" | "profile" | "preview";

export default function SellPage() {
  const {
    state,
    booted,
    saveShop,
    addProduct,
    editProduct,
    removeProduct,
    addShelf,
    editShelf,
    removeShelf,
    syncStallToWebsite,
    moveOrder,
    updateOrderTracking,
    resolveOrderReturn,
    addExpense,
    removeExpense,
    addCounterSale,
    removeCounterSale,
    addCoupon,
    toggleCoupon,
    removeCoupon,
  } = useMarket();
  const shop = state.shop;
  const [tab, setTab] = useState<EditorTab>(shop ? "orders" : "profile");
  const [name, setName] = useState(shop?.name ?? "");
  const [category, setCategory] = useState<Category>(shop?.category ?? state.profile.category);
  const [area, setArea] = useState(shop?.area ?? "Hadapsar");
  const [phone, setPhone] = useState(shop?.phone ?? "");
  const [about, setAbout] = useState(shop?.about ?? "");
  const [sign, setSign] = useState<StallSign>(shop ? stallSignOf(shop) : "tomato");
  const [addressMode, setAddressMode] = useState<AddressMode>(shop?.addressMode ?? "gate");
  const [customDomain, setCustomDomain] = useState(shop?.customDomain ?? "");
  const [websiteMode, setWebsiteMode] = useState<"builder" | "external">(shop?.websiteMode ?? "builder");
  const [externalWebsiteUrl, setExternalWebsiteUrl] = useState<string>(shop?.externalWebsiteUrl ?? "");
  const [externalEmbedMode, setExternalEmbedMode] = useState<"frame" | "redirect">(shop?.externalEmbedMode ?? "frame");
  const [copiedLink, setCopiedLink] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [blockOrder, setBlockOrder] = useState<StallBlock[]>(shop ? blockOrderOf(shop) : ["story", "menu", "markets", "contact"]);
  const [hiddenBlocks, setHiddenBlocks] = useState<StallBlock[]>(shop ? hiddenBlocksOf(shop) : []);
  const [sitePlan, setSitePlan] = useState<SitePlan>(shop?.sitePlan ? normalizePlan(shop.sitePlan) : defaultPlan());
  const [productName, setProductName] = useState("");
  const [price, setPrice] = useState("");
  const [detail, setDetail] = useState("");
  const [shelfName, setShelfName] = useState("");
  const [shelfId, setShelfId] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editingProduct, setEditingProduct] = useState<import("@/lib/types").Product | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDetail, setEditDetail] = useState("");
  const [editShelfId, setEditShelfId] = useState("");
  const [editingShelfId, setEditingShelfId] = useState<string | null>(null);
  const [editingShelfName, setEditingShelfName] = useState("");
  const [syncingWebsite, setSyncingWebsite] = useState(false);
  const [showBulkImporter, setShowBulkImporter] = useState(false);
  const [showBrandKitModal, setShowBrandKitModal] = useState(false);
  const filled = useRef("");

  useEffect(() => {
    const syncFromUrl = () => {
      if (typeof window === "undefined") return;
      const valid: EditorTab[] = ["orders", "menu", "ledger", "offers", "pages", "profile", "preview"];
      const q = new URLSearchParams(window.location.search).get("tab");
      const hash = window.location.hash.replace(/^#/, "");
      const candidate = q || (hash === "page" ? "pages" : hash);
      if (candidate && valid.includes(candidate as EditorTab)) {
        setTab(candidate as EditorTab);
      }
    };
    syncFromUrl();
    window.addEventListener("hashchange", syncFromUrl);
    return () => window.removeEventListener("hashchange", syncFromUrl);
  }, []);

  useEffect(() => {
    if (!shop || filled.current === shop.id) return;
    filled.current = shop.id;
    setName(shop.name);
    setCategory(shop.category);
    setArea(shop.area);
    setPhone(shop.phone);
    setAbout(shop.about);
    setSign(stallSignOf(shop));
    setAddressMode(shop.addressMode ?? "gate");
    setCustomDomain(shop.customDomain ?? "");
    setWebsiteMode(shop.websiteMode ?? "builder");
    setExternalWebsiteUrl(shop.externalWebsiteUrl ?? "");
    setExternalEmbedMode(shop.externalEmbedMode ?? "frame");
    setBlockOrder(blockOrderOf(shop));
    setHiddenBlocks(hiddenBlocksOf(shop));
    setSitePlan(shop.sitePlan ? normalizePlan(shop.sitePlan) : defaultPlan());
  }, [shop]);

  async function save() {
    if (!name.trim()) {
      setNote("Add the shop name customers will see.");
      setTab("profile");
      return;
    }
    if (phone.replace(/\D/g, "").length !== 10) {
      setNote("Add a 10-digit phone so customers can call or WhatsApp you.");
      setTab("profile");
      return;
    }
    setSaving(true);
    const result = await saveShop({
      name: name.trim(),
      category,
      area: area.trim() || "Pune",
      city: "Pune",
      phone,
      about: about.trim(),
      sign,
      addressMode,
      customDomain,
      blockOrder,
      hiddenBlocks,
      sitePlan,
      websiteMode,
      externalWebsiteUrl: externalWebsiteUrl.trim(),
      externalEmbedMode,
    });
    setSaving(false);
    setNote(result.message);
  }

  async function add() {
    const shelves = shop?.shelves ?? [];
    if (shelves.length > 0 && !shelfId) {
      setNote("Pick a category for this item.");
      return;
    }
    const result = await addProduct({ name: productName, price: Number(price), detail, shelfId: shelfId || undefined });
    setNote(result.message);
    if (result.ok) {
      setProductName("");
      setPrice("");
      setDetail("");
    }
  }

  function startEditProduct(p: import("@/lib/types").Product) {
    setEditingProduct(p);
    setEditName(p.name);
    setEditPrice(String(p.price));
    setEditDetail(p.detail || "");
    setEditShelfId(p.shelfId || "");
  }

  async function handleSaveEditProduct() {
    if (!editingProduct) return;
    if (!editName.trim()) {
      setNote("Enter a product name.");
      return;
    }
    const numPrice = Number(editPrice);
    if (!numPrice || numPrice <= 0) {
      setNote("Enter a valid price.");
      return;
    }
    const res = await editProduct({
      productId: editingProduct.id,
      name: editName.trim(),
      price: numPrice,
      detail: editDetail.trim(),
      shelfId: editShelfId || undefined,
    });
    setNote(res.message);
    if (res.ok) setEditingProduct(null);
  }

  async function handleRenameShelf(shelfId: string) {
    if (!editingShelfName.trim()) return;
    const res = await editShelf({ shelfId, name: editingShelfName.trim() });
    setNote(res.message);
    if (res.ok) {
      setEditingShelfId(null);
      setEditingShelfName("");
    }
  }

  async function handleSyncToWebsite() {
    setSyncingWebsite(true);
    try {
      const res = await syncStallToWebsite();
      setNote(res.message);
    } catch {
      setNote("Failed to sync to website.");
    } finally {
      setSyncingWebsite(false);
    }
  }

  if (booted && state.role !== "seller" && state.role !== "admin") {
    return (
      <div className="mx-auto w-full max-w-lg px-5 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-3xl">🏪</div>
        <h1 className="mt-4 text-2xl font-bold text-[#0F172A]">This studio is for stall owners</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
          Create a staller account to open a stall website, manage your catalog, and accept orders.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/signup?role=seller" className="rounded-xl bg-[#E23744] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#CB202D]">
            Open a stall
          </Link>
          <Link href="/login" className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-xs font-bold text-[#0F172A] hover:bg-slate-50">
            Log in
          </Link>
        </div>
      </div>
    );
  }

  const stallProducts = state.products.filter((p) => p.shopId === shop?.id);
  const shelves = shop?.shelves ?? [];
  const orderCount = state.orders.filter((o) => o.shopId === shop?.id).length;

  return (
    <DashboardLayout
      title="Stall Hub & Operations"
      subtitle="Manage incoming orders, profit & loss ledger, promotional offers, and digital storefront"
    >
      <div className="space-y-6">
        {/* Executive Merchant Header */}
        <header className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xs">
          <div className="p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 border-b border-[#E2E8F0]">
            <div className="flex items-start sm:items-center gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl font-display text-2xl font-black text-white shadow-xs"
                style={{ backgroundColor: SIGN_COLOR[sign] || "#E23744" }}
              >
                {name ? name.slice(0, 2).toUpperCase() : "GT"}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-black text-[#0F172A]">
                    {name || "Your Stall Website"}
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                    Verified Merchant ✓
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-[#64748B]">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    Live &amp; Accepting Orders
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                  <span>Category: <strong className="text-[#0F172A] capitalize">{category}</strong></span>
                  <span>·</span>
                  <span>Township: <strong className="text-[#0F172A]">{area}, Pune</strong></span>
                  {shop?.slug ? (
                    <>
                      <span>·</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-slate-500">gate.com/{shop.slug}/website</span>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(`${window.location.origin}/${shop.slug}/website`);
                            setCopiedLink(true);
                            setTimeout(() => setCopiedLink(false), 2000);
                          }}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#0F172A] hover:bg-slate-200 transition"
                        >
                          {copiedLink ? "Copied!" : "Copy URL"}
                        </button>
                      </div>
                    </>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Fast Action Shortcuts */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBrandKitModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] shadow-2xs hover:bg-slate-50 transition"
              >
                <svg className="h-4 w-4 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
                <span>Brand Kit</span>
              </button>

              {shop?.slug ? (
                <Link
                  href={`/store/${shop.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-bold text-[#0F172A] shadow-2xs hover:bg-slate-50 transition"
                >
                  <span>Storefront ↗</span>
                </Link>
              ) : null}

              <Link
                href="/marketing?scope=stall"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-2xs hover:bg-slate-50 transition"
              >
                <svg className="w-3.5 h-3.5 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>Digital Studio</span>
              </Link>

              <Link
                href="/studio?type=seller"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-black transition"
              >
                <span>Website Studio</span>
              </Link>

              <button
                type="button"
                onClick={save}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#E23744] px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#CB202D] disabled:opacity-50 transition"
              >
                <span>{saving ? "Publishing…" : shop ? "Publish Stall ✓" : "Create Stall ✓"}</span>
              </button>
            </div>
          </div>

          {/* Clean Segmented Tab Navigation - No Numbers & No Thick Scrollbars */}
          <div className="bg-[#F8FAFC] px-5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <nav className="flex space-x-1">
              {[
                {
                  id: "orders",
                  label: "Orders & Dispatch",
                  count: orderCount,
                  icon: (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                  ),
                },
                {
                  id: "menu",
                  label: "Products & Menu",
                  count: stallProducts.length,
                  icon: (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                  ),
                },
                {
                  id: "ledger",
                  label: "Profit & Ledger",
                  icon: (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
                    </svg>
                  ),
                },
                {
                  id: "offers",
                  label: "Coupons & Offers",
                  count: shop?.coupons?.length || 0,
                  icon: (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                    </svg>
                  ),
                },
                {
                  id: "pages",
                  label: "Storefront & Studio",
                  icon: (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                    </svg>
                  ),
                },
                {
                  id: "profile",
                  label: "Stall Profile & Delivery",
                  icon: (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  ),
                },
                {
                  id: "preview",
                  label: "Live Storefront Preview",
                  icon: (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  ),
                },
              ].map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id as EditorTab)}
                    className={`shrink-0 flex items-center gap-2 border-b-2 px-4 py-3.5 text-xs font-bold transition ${
                      active
                        ? "border-[#E23744] text-[#E23744]"
                        : "border-transparent text-[#64748B] hover:text-[#0F172A]"
                    }`}
                  >
                    <span>{t.icon}</span>
                    <span>{t.label}</span>
                    {t.count !== undefined && (
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                          active ? "bg-[#E23744] text-white" : "bg-slate-200 text-[#64748B]"
                        }`}
                      >
                        {t.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </header>

        {/* Global Feedback Banner */}
        {note ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 shadow-2xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white text-xs">✓</span>
              <span>{note}</span>
            </div>
            <button type="button" onClick={() => setNote(null)} className="text-emerald-700 hover:text-emerald-900 font-bold">
              ✕
            </button>
          </div>
        ) : null}

        {/* ==================================================== */}
        {/* TAB 1: ORDERS & DISPATCH CRM                          */}
        {/* ==================================================== */}
        {tab === "orders" ? (
          <OrdersTrackerCRM
            orders={state.orders}
            shop={shop}
            onMoveOrder={async (orderId, to) => {
              const res = await moveOrder(orderId, to);
              setNote(res.message);
            }}
            onUpdateTracking={async (input) => {
              const res = await updateOrderTracking(input);
              setNote(res.message);
              return res;
            }}
            onResolveReturn={async (input) => {
              const res = await resolveOrderReturn(input);
              setNote(res.message);
              return res;
            }}
          />
        ) : null}

        {/* ==================================================== */}
        {/* TAB 2: PRODUCTS & MENU (RE-ORDERED TO 2ND POSITION)  */}
        {/* ==================================================== */}
        {tab === "menu" ? (
          <div className="space-y-6">
            {/* Sync to Custom Website Banner */}
            {shop ? (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <h3 className="font-display font-bold text-base text-[#0F172A]">
                      Sync Menu with 75-Section Boutique Showcase
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Instantly push your latest categories ({shelves.length}) and items ({stallProducts.length}) to your public digital storefront.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSyncToWebsite}
                  disabled={syncingWebsite}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#E23744] transition disabled:opacity-50 shrink-0"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span>{syncingWebsite ? "Syncing to Store…" : "⚡ Sync to Storefront"}</span>
                </button>
              </div>
            ) : null}

            {/* Categories (Shelves) Manager */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xs">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">Categories &amp; Shelves</h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Organize items into shelves (e.g. Handmade Jewellery, Sourdough Breads, Handlooms).
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-[#0F172A] border border-slate-200">
                  {shelves.length} {shelves.length === 1 ? "Shelf" : "Shelves"}
                </span>
              </div>

              {shelves.length === 0 ? (
                <div className="mt-4 rounded-xl bg-slate-50 p-4 text-xs text-[#64748B]">
                  No custom categories yet. Add your first shelf below to categorize products for shoppers.
                </div>
              ) : (
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {shelves.map((shelf) => {
                    const count = stallProducts.filter((p) => p.shelfId === shelf.id).length;
                    const isRenaming = editingShelfId === shelf.id;

                    if (isRenaming) {
                      return (
                        <div
                          key={shelf.id}
                          className="flex items-center gap-1.5 rounded-xl border-2 border-[#E23744] bg-white p-2 shadow-xs"
                        >
                          <input
                            className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#0F172A] focus:outline-none"
                            value={editingShelfName}
                            onChange={(e) => setEditingShelfName(e.target.value)}
                            placeholder="Category name"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleRenameShelf(shelf.id)}
                            className="rounded-lg bg-[#E23744] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#CB202D]"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingShelfId(null)}
                            className="text-slate-400 hover:text-slate-700 px-1 text-xs font-bold"
                          >
                            ✕
                          </button>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={shelf.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 shadow-2xs hover:border-slate-300 transition"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-xs text-[#0F172A] truncate">{shelf.name}</p>
                          <p className="text-[10px] text-[#64748B]">{count} {count === 1 ? "product" : "products"}</p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title="Rename Category"
                            onClick={() => {
                              setEditingShelfId(shelf.id);
                              setEditingShelfName(shelf.name);
                            }}
                            className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-[#0F172A] transition"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                          </button>

                          <button
                            type="button"
                            title="Remove Category"
                            onClick={() => void removeShelf(shelf.id).then((r) => setNote(r.message))}
                            className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-rose-600 transition"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {shop ? (
                <div className="mt-4 flex max-w-md gap-2">
                  <input
                    className={`${field} text-xs`}
                    placeholder="New category name (e.g. Sourdough, Ceramic Mugs)"
                    value={shelfName}
                    onChange={(e) => setShelfName(e.target.value)}
                  />
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#E23744] transition shrink-0"
                    onClick={() =>
                      void addShelf(shelfName).then((r) => {
                        setNote(r.message);
                        if (r.ok) setShelfName("");
                      })
                    }
                  >
                    <span>+</span> Add Shelf
                  </button>
                </div>
              ) : null}
            </div>

            {/* Add Product Form */}
            {shop ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0F172A]">Add New Product</h2>
                    <p className="mt-0.5 text-xs text-[#64748B]">Add a single item or bulk import from CSV/Excel spreadsheet.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowBulkImporter(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-emerald-700 transition"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    <span>Bulk Import (CSV / Excel)</span>
                  </button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input
                    className={field}
                    placeholder="Product name (e.g. Saffron Kaju Katli)"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                  />
                  <input
                    className={field}
                    placeholder="Price in ₹ (e.g. 450)"
                    inputMode="numeric"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                  <input
                    className={`${field} sm:col-span-2`}
                    placeholder="Specification / Ingredients (e.g. Handcrafted with Goan Cashews & Kashmiri Saffron · 250g)"
                    value={detail}
                    onChange={(e) => setDetail(e.target.value)}
                  />

                  {shelves.length > 0 ? (
                    <select
                      className={`${field} sm:col-span-2`}
                      value={shelfId}
                      onChange={(e) => setShelfId(e.target.value)}
                    >
                      <option value="">Select Category / Shelf (Optional)</option>
                      {shelves.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  ) : null}

                  <button
                    type="button"
                    onClick={add}
                    className="sm:col-span-2 rounded-xl bg-[#E23744] py-3 text-xs font-bold text-white shadow-xs hover:bg-[#CB202D] transition"
                  >
                    + Add Product to Menu &amp; Showcase
                  </button>
                </div>
              </div>
            ) : null}

            {/* Current Products Catalog */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xs">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <h2 className="font-display text-lg font-bold text-[#0F172A]">
                  Stall Products ({stallProducts.length} items)
                </h2>
                <span className="text-xs text-[#64748B]">Click Edit to update pricing or details</span>
              </div>

              {stallProducts.length === 0 ? (
                <div className="py-8 text-center text-sm text-[#64748B]">
                  No products added yet. Use the form above to add your first product.
                </div>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {stallProducts.map((p) => {
                    const shelf = shelves.find((s) => s.id === p.shelfId);
                    return (
                      <div
                        key={p.id}
                        className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-2xs hover:border-slate-300 transition"
                      >
                        <div className="flex items-start gap-3">
                          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-black/5">
                            <img src={productImage(category)} alt="" className="h-full w-full object-cover" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-xs text-[#0F172A] truncate">{p.name}</p>
                            <p className="text-xs font-extrabold text-[#E23744] mt-0.5">{inr(p.price)}</p>
                            {shelf ? (
                              <span className="mt-1 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                {shelf.name}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        {p.detail ? (
                          <p className="mt-2 text-[11px] text-[#64748B] line-clamp-2">{p.detail}</p>
                        ) : null}

                        <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                          <button
                            type="button"
                            onClick={() => startEditProduct(p)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-bold text-[#0F172A] hover:bg-slate-50 transition"
                          >
                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeProduct(p.id)}
                            className="rounded-lg px-2.5 py-1 text-xs font-bold text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Product Edit Modal */}
            {editingProduct ? (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
                <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <div>
                      <h3 className="font-display font-bold text-lg text-[#0F172A]">Edit Product</h3>
                      <p className="text-xs text-[#64748B]">Update title, pricing or shelf category</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="rounded-lg p-1 text-slate-400 hover:text-slate-700"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold text-[#64748B]">Product Name</label>
                      <input
                        className={`${field} mt-1`}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Product Name"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-[#64748B]">Price (₹)</label>
                        <input
                          className={`${field} mt-1`}
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          placeholder="Price"
                          inputMode="numeric"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#64748B]">Shelf Category</label>
                        <select
                          className={`${field} mt-1`}
                          value={editShelfId}
                          onChange={(e) => setEditShelfId(e.target.value)}
                        >
                          <option value="">No Category</option>
                          {shelves.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[#64748B]">Description</label>
                      <textarea
                        rows={3}
                        className={`${field} mt-1`}
                        value={editDetail}
                        onChange={(e) => setEditDetail(e.target.value)}
                        placeholder="Ingredients, materials, packaging notes…"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-bold text-[#64748B] hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveEditProduct}
                      className="rounded-xl bg-[#E23744] px-5 py-2 text-xs font-bold text-white hover:bg-[#CB202D] shadow-sm"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* ==================================================== */}
        {/* TAB 3: FINANCIAL PROFIT & LOSS LEDGER               */}
        {/* ==================================================== */}
        {tab === "ledger" ? (
          <InvestmentProfitLedger
            shop={shop}
            deliveredRevenue={state.orders
              .filter((o) => o.shopId === shop?.id && o.status === "delivered")
              .reduce((s, o) => s + o.total, 0)}
            onAddExpense={async (data) => {
              const res = await addExpense(data);
              setNote(res.message);
            }}
            onRemoveExpense={async (id) => {
              const res = await removeExpense(id);
              setNote(res.message);
            }}
            onAddSale={async (data) => {
              const res = await addCounterSale(data);
              setNote(res.message);
            }}
            onRemoveSale={async (id) => {
              const res = await removeCounterSale(id);
              setNote(res.message);
            }}
          />
        ) : null}

        {/* ==================================================== */}
        {/* TAB 4: OFFERS & DISCOUNTS COUPONS                   */}
        {/* ==================================================== */}
        {tab === "offers" ? (
          <OffersCouponsManager
            shop={shop}
            onAddCoupon={async (data) => {
              const res = await addCoupon(data);
              setNote(res.message);
            }}
            onToggleCoupon={async (id, active) => {
              const res = await toggleCoupon(id, active);
              setNote(res.message);
            }}
            onRemoveCoupon={async (id) => {
              const res = await removeCoupon(id);
              setNote(res.message);
            }}
          />
        ) : null}

        {/* ==================================================== */}
        {/* TAB 5: STOREFRONT & 75-SECTION STUDIO               */}
        {/* ==================================================== */}
        {tab === "pages" ? (
          <div className="space-y-6">
            {websiteMode === "external" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 shadow-2xs">
                <div className="flex items-center gap-2">
                  <svg className="h-4 w-4 text-amber-700 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>
                    Your stall is currently in <strong>External Website Mode</strong> ({externalWebsiteUrl || "No URL specified"}). Visitors see your external store inside Gate&apos;s frame.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setWebsiteMode("builder")}
                  className="rounded-lg bg-amber-800 px-3 py-1.5 font-bold text-white hover:bg-amber-900 transition shrink-0"
                >
                  Switch to Gate Studio Mode
                </button>
              </div>
            ) : null}

            <SiteBuilder plan={sitePlan} onChange={setSitePlan} />

            {/* Layout Block Order */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xs">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">Page Layout Section Flow</h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Reorder how content sections flow on your single-page mobile &amp; desktop view.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {blockOrder.map((block, idx) => (
                  <div
                    key={block}
                    className="flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-bold text-[#0F172A]"
                  >
                    <span className="rounded-md bg-[#0F172A] px-1.5 py-0.5 text-[10px] text-white">{idx + 1}</span>
                    <span>{BLOCK_LABEL[block]}</span>
                    {idx > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...blockOrder];
                          const temp = next[idx - 1];
                          next[idx - 1] = next[idx];
                          next[idx] = temp;
                          setBlockOrder(next);
                        }}
                        className="text-[#64748B] hover:text-[#0F172A]"
                      >
                        ←
                      </button>
                    ) : null}
                    {idx < blockOrder.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...blockOrder];
                          const temp = next[idx + 1];
                          next[idx + 1] = next[idx];
                          next[idx] = temp;
                          setBlockOrder(next);
                        }}
                        className="text-[#64748B] hover:text-[#0F172A]"
                      >
                        →
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* ==================================================== */}
        {/* TAB 6: STALL PROFILE & DELIVERY RADIUS              */}
        {/* ==================================================== */}
        {tab === "profile" ? (
          <div className="space-y-6">
            {/* Identity Card */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xs">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">Stall Identity &amp; Contact</h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                This information appears on your public stall header, invoice receipts, and WhatsApp communications.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-[#64748B]">Stall Name</label>
                  <input
                    className={`${field} mt-1`}
                    placeholder="e.g. Kaju Katli Co"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#64748B]">Category</label>
                  <select
                    className={`${field} mt-1`}
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#64748B]">Township &amp; Delivery Area</label>
                  <input
                    className={`${field} mt-1`}
                    placeholder="e.g. Hadapsar, Magarpatta, Pune"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#64748B]">Phone (Calls &amp; WhatsApp CRM)</label>
                  <input
                    className={`${field} mt-1`}
                    inputMode="numeric"
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-[#64748B]">Maker Story &amp; About</label>
                  <textarea
                    className={`${field} mt-1 min-h-24`}
                    placeholder="Tell your story. Who crafts these items? What authentic ingredients or craftsmanship do you use?"
                    value={about}
                    onChange={(e) => setAbout(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Signature Color Badge */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xs">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">Stall Sign &amp; Signature Theme Color</h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Choose your signature brand color. This accents your badges, cards, and storefront details.
              </p>

              <div className="mt-4 flex flex-wrap gap-3">
                {STALL_SIGNS.map((item) => {
                  const hex = SIGN_COLOR[item];
                  const selected = sign === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setSign(item)}
                      className={`flex items-center gap-2 rounded-xl border p-2.5 transition ${
                        selected
                          ? "border-[#0F172A] bg-slate-50 ring-2 ring-[#0F172A]"
                          : "border-[#E2E8F0] bg-white hover:bg-slate-50"
                      }`}
                    >
                      <span className="h-5 w-5 rounded-full shadow-2xs" style={{ backgroundColor: hex }} />
                      <span className="text-xs font-bold capitalize text-[#0F172A]">{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dual Website Mode */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xs">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">Digital Presence Mode</h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Choose how shoppers experience your stall on Gate.
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setWebsiteMode("builder")}
                  className={`flex flex-col rounded-2xl border p-4 text-left transition ${
                    websiteMode === "builder"
                      ? "border-[#E23744] bg-rose-50/20 ring-2 ring-[#E23744]/20 shadow-xs"
                      : "border-[#E2E8F0] bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F172A] text-white">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                      </svg>
                    </div>
                    {websiteMode === "builder" ? (
                      <span className="rounded-full bg-[#E23744] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        ACTIVE
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-3 font-bold text-sm text-[#0F172A]">Option 1: Gate 75-Section Studio</h3>
                  <p className="mt-1 text-xs text-[#64748B] leading-relaxed">
                    Build a complete boutique storefront using Gate&apos;s 75-section library with categories, hero sliders, reviews, and interactive layout controls.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setWebsiteMode("external")}
                  className={`flex flex-col rounded-2xl border p-4 text-left transition ${
                    websiteMode === "external"
                      ? "border-[#E23744] bg-rose-50/20 ring-2 ring-[#E23744]/20 shadow-xs"
                      : "border-[#E2E8F0] bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E23744] text-white">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                      </svg>
                    </div>
                    {websiteMode === "external" ? (
                      <span className="rounded-full bg-[#E23744] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        ACTIVE
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-3 font-bold text-sm text-[#0F172A]">Option 2: Connect Existing Website</h3>
                  <p className="mt-1 text-xs text-[#64748B] leading-relaxed">
                    Connect an existing Shopify, WooCommerce, Wix, Instagram store, or custom portfolio to render directly inside Gate.
                  </p>
                </button>
              </div>

              {websiteMode === "external" ? (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <div>
                    <label className="text-xs font-bold text-[#64748B]">External Store URL</label>
                    <input
                      className={`${field} mt-1 bg-white`}
                      placeholder="https://mybrand.com"
                      value={externalWebsiteUrl}
                      onChange={(e) => setExternalWebsiteUrl(e.target.value)}
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* ==================================================== */}
        {/* TAB 7: LIVE PREVIEW WITH DEVICE FRAME                */}
        {/* ==================================================== */}
        {tab === "preview" ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xs">
              <div>
                <span className="font-bold text-sm text-[#0F172A]">Interactive Draft Preview</span>
                <p className="text-xs text-[#64748B]">Test how shoppers will see your storefront on phone or desktop.</p>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center rounded-xl border border-[#E2E8F0] bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("desktop")}
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                      previewDevice === "desktop" ? "bg-white text-[#0F172A] shadow-xs" : "text-[#64748B]"
                    }`}
                  >
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("mobile")}
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                      previewDevice === "mobile" ? "bg-white text-[#0F172A] shadow-xs" : "text-[#64748B]"
                    }`}
                  >
                    Mobile Phone
                  </button>
                </div>

                <button
                  type="button"
                  onClick={save}
                  className="rounded-xl bg-[#E23744] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#CB202D]"
                >
                  Publish Stall
                </button>
              </div>
            </div>

            {/* Mocked Storefront Frame */}
            <div className={`mx-auto transition-all duration-300 ${previewDevice === "mobile" ? "max-w-sm" : "w-full"}`}>
              <div className="overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-md">
                <div className="relative h-48 bg-[#0F172A]">
                  <img
                    src={shopImage(shop?.id ?? "preview", category)}
                    alt=""
                    className="h-full w-full object-cover opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-6">
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: SIGN_COLOR[sign] }} />
                      <span className="rounded-md bg-white/20 px-2 py-0.5 text-xs font-bold text-white uppercase">
                        {category}
                      </span>
                      <span className="text-xs text-white/80">· {area}, Pune</span>
                    </div>
                    <h3 className="mt-1 font-display text-2xl font-bold text-white">{name || "Your Stall Name"}</h3>
                  </div>
                </div>

                {/* Subpages Preview Nav */}
                <div className="flex gap-2 border-b border-slate-200 px-6 py-2.5 text-xs font-bold bg-slate-50">
                  {sitePlan.pages.filter((p) => p.on).map((p) => (
                    <span key={p.id} className="rounded-lg bg-white px-3 py-1 text-[#0F172A] border border-slate-200">
                      {p.id.toUpperCase()}
                    </span>
                  ))}
                </div>

                {/* Content preview */}
                <div className="p-6">
                  <h4 className="font-display text-base font-bold text-[#0F172A]">
                    Menu Preview ({stallProducts.length} items)
                  </h4>
                  {stallProducts.length === 0 ? (
                    <p className="mt-2 text-xs text-[#64748B]">Add items in the Products &amp; Menu tab to see them here.</p>
                  ) : (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {stallProducts.slice(0, 4).map((p) => (
                        <div key={p.id} className="flex items-center justify-between rounded-xl border border-[#E2E8F0] p-3 text-xs bg-white">
                          <span className="font-bold text-[#0F172A]">{p.name}</span>
                          <span className="font-bold text-[#E23744]">{inr(p.price)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-xs">
                    <p className="font-bold text-[#0F172A]">Maker Story</p>
                    <p className="mt-1 text-[#64748B]">{about || "No story written yet."}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Floating Bottom Bar for Publishing */}
        <div className="fixed bottom-0 inset-x-0 z-30 border-t border-[#E2E8F0] bg-white/95 px-5 py-3 backdrop-blur-sm shadow-lg">
          <div className="mx-auto flex max-w-5xl items-center justify-between">
            <p className="text-xs text-[#64748B]">
              {name ? `Editing "${name}"` : "New stall"} · Changes publish instantly to your public store
            </p>
            <div className="flex items-center gap-3">
              {shop?.slug ? (
                <Link
                  href={`/store/${shop.slug}`}
                  target="_blank"
                  className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-[#0F172A] hover:bg-slate-50 transition"
                >
                  View Storefront ↗
                </Link>
              ) : null}
              <button
                type="button"
                onClick={save}
                disabled={saving}
                className="rounded-xl bg-[#E23744] px-6 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#CB202D] disabled:opacity-50 transition"
              >
                {saving ? "Publishing…" : "Publish Stall"}
              </button>
            </div>
          </div>
        </div>

        <BrandKitModal
          isOpen={showBrandKitModal}
          onClose={() => setShowBrandKitModal(false)}
        />

        <BulkProductImporter
          isOpen={showBulkImporter}
          onClose={() => setShowBulkImporter(false)}
        />
      </div>
    </DashboardLayout>
  );
}
