"use client";

import { SectionRenderer } from "@/components/builder/section-registry";
import { useMarket } from "@/components/market-provider";
import { ReviewForm } from "@/components/review-form";
import { ArrowLeftIcon, ArrowRightIcon, Note, StorefrontIcon, TruckIcon, btnAccent, btnBackPill, btnForwardPill, btnGhost, field } from "@/components/ui";
import { inr } from "@/lib/format";
import { computeOrderCouponDiscount } from "@/lib/orders";
import { productImage, shopImage } from "@/lib/media";
import { findShop, productsFor, reviewScore } from "@/lib/shops";
import { STALL_CATALOG, enabledPages, isOn, normalizePlan, pagePath } from "@/lib/site-plan";
import { SIGN_COLOR, stallSignOf } from "@/lib/stall-page";
import type { Review } from "@/lib/types";
import Link from "next/link";
import { useParams, usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { resolveWebsiteForEnvironment } from "@/lib/builder/versioning";
import type { WebsiteEnvironment } from "@/lib/builder/types";

function ShopEnvReader({ onEnvChange }: { onEnvChange: (env: WebsiteEnvironment) => void }) {
  const sp = useSearchParams();
  const envParam = sp.get("env");
  useEffect(() => {
    const nextEnv: WebsiteEnvironment =
      envParam === "dev" || envParam === "uat" ? envParam : "prod";
    onEnvChange(nextEnv);
  }, [envParam, onEnvChange]);
  return null;
}

export function ShopWebsiteClient({
  slugOverride,
  pageOverride,
}: {
  slugOverride?: string;
  pageOverride?: string;
} = {}) {
  const params = useParams<{ slug?: string; orgSlug?: string }>();
  const resolvedSlug = slugOverride || params.slug || params.orgSlug || "";
  const pathname = usePathname();
  const market = useMarket();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);
  const shop = findShop(market.state, resolvedSlug);
  const featuredFleaEvent = market.events.find((e) => e.slug.includes("amanora")) || market.events[0];
  const products = useMemo(() => (shop ? productsFor(market.state, shop.id) : []), [market.state, shop]);
  const [qty, setQty] = useState<Record<string, number>>({});
  const account = market.state.account;
  const [name, setName] = useState(market.state.customer.name || account?.name || "");
  const [phone, setPhone] = useState(market.state.customer.phone || account?.phone || "");
  const [area, setArea] = useState(market.state.customer.area || account?.area || shop?.area || "");
  const [address, setAddress] = useState(account?.address || "");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [customPageId, setCustomPageId] = useState<string>("");
  const [showCustomWebsite, setShowCustomWebsite] = useState(true);
  const [activeEnv, setActiveEnv] = useState<WebsiteEnvironment>("prod");
  const [browserViewport, setBrowserViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [iframeKey, setIframeKey] = useState(0);

  // Custom Boutique Website Cart & Ordering State
  const [customCart, setCustomCart] = useState<
    Array<{ id: string; name: string; price: number; qty: number; detail?: string; image?: string }>
  >([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<{ id: string; total: number; name: string } | null>(null);
  const [customOrderPlacing, setCustomOrderPlacing] = useState(false);
  const [customOrderStatus, setCustomOrderStatus] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState("");

  const customCartCount = customCart.reduce((sum, item) => sum + item.qty, 0);
  const customCartTotal = customCart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const customCouponEval = computeOrderCouponDiscount(shop?.coupons, couponCode, customCartTotal);
  const customDiscountAmount = customCouponEval.valid ? customCouponEval.discountAmount : 0;
  const customFinalTotal = Math.max(0, customCartTotal - customDiscountAmount);

  const handleAddToCart = (item: { name: string; price: number; detail?: string; image?: string }) => {
    setCustomCart((prev) => {
      const idx = prev.findIndex((i) => i.name === item.name);
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...item,
          qty: 1,
        },
      ];
    });
    setIsCartOpen(true);
  };

  const updateCartQty = (id: string, delta: number) => {
    setCustomCart((prev) =>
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

  const removeCartItem = (id: string) => {
    setCustomCart((prev) => prev.filter((item) => item.id !== id));
  };

  async function handlePlaceCustomOrder() {
    if (customCart.length === 0) return;
    if (!name.trim()) {
      setCustomOrderStatus("Please enter your name.");
      return;
    }
    const cleanPhone = phone.replace(/\D/g, "").slice(0, 10);
    if (cleanPhone.length !== 10) {
      setCustomOrderStatus("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!address.trim()) {
      setCustomOrderStatus("Please enter your delivery address / apartment details.");
      return;
    }

    setCustomOrderPlacing(true);
    setCustomOrderStatus(null);

    try {
      const result = await market.placeOrder({
        shopId: shop!.id,
        lines: customCart.map((c) => ({
          productId: c.id,
          name: c.name,
          price: c.price,
          qty: c.qty,
        })),
        address,
        area: area || shop!.area,
        note,
        name,
        phone: cleanPhone,
        couponCode: couponCode.trim() || undefined,
      });

      if (result.ok) {
        const orderId = result.bookingId || `ORD-${Date.now().toString().slice(-6)}`;
        setOrderSuccess({ id: orderId, total: customFinalTotal, name });
        setCustomCart([]);
        setCouponCode("");
        setIsCartOpen(false);
      } else {
        setCustomOrderStatus(result.message || "Failed to place order.");
      }
    } catch {
      setCustomOrderStatus("Failed to place order. Please try again or order via WhatsApp.");
    } finally {
      setCustomOrderPlacing(false);
    }
  }

  const customOrderWhatsAppUrl = useMemo(() => {
    if (!shop || customCart.length === 0) return "";
    const itemsList = customCart.map((i) => `• ${i.name} (Qty: ${i.qty}) — ₹${i.price * i.qty}`).join("\n");
    const msg = `Hi ${shop.name}! I would like to place an order from your boutique showcase:

${itemsList}

💰 Total: ₹${customCartTotal}
👤 Customer: ${name || "Customer"} (${phone || "Phone not provided"})
📍 Address: ${address || "Address not provided"}, ${area || shop.area}
📝 Note: ${note || "None"}

Please confirm my order and estimated delivery time!`;
    return `https://wa.me/91${shop.phone}?text=${encodeURIComponent(msg)}`;
  }, [shop, customCart, customCartTotal, name, phone, address, area, note]);

  const [prevAccount, setPrevAccount] = useState(account);
  if (account && account !== prevAccount) {
    setPrevAccount(account);
    if (!name && account.name) setName(account.name);
    if (!phone && account.phone) setPhone(account.phone);
    if (!area && account.area) setArea(account.area);
    if (!address && account.address) setAddress(account.address);
  }

  const canPreviewStaging = Boolean(
    market.state.role === "admin" ||
      (shop &&
        (shop.ownerId === market.state.actorId ||
          (shop.organizationId &&
            market.state.myOrganizations?.some((o) => o.id === shop.organizationId))))
  );
  const effectiveEnv: WebsiteEnvironment = canPreviewStaging ? activeEnv : "prod";

  const resolvedWebsiteState = useMemo(
    () => resolveWebsiteForEnvironment(shop?.websiteConfig, effectiveEnv),
    [shop?.websiteConfig, effectiveEnv]
  );
  const effectiveWebsiteConfig = resolvedWebsiteState.config;

  if (!hydrated || !market.booted) {
    return (
      <div className="min-h-screen bg-[#F8F8F8] flex flex-col items-center justify-center p-12 text-center">
        <div className="h-8 w-8 rounded-full border-2 border-[#E23744] border-t-transparent animate-spin" />
        <p className="mt-3 text-xs font-semibold text-zinc-500">Loading storefront…</p>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="mx-auto w-full max-w-3xl px-5 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F4F4F5] text-3xl">🏪</div>
        <h1 className="mt-4 text-2xl font-bold text-[#1C1C1C]">This stall is not listed</h1>
        <p className="mt-2 text-sm text-[#52525B]">The stall may have been renamed or moved.</p>
        <Link href="/shops" className={`${btnAccent} mt-6 inline-block`}>
          Browse all stalls
        </Link>
      </div>
    );
  }

  const lines = products
    .map((product) => ({ productId: product.id, qty: qty[product.id] ?? 0, price: product.price, name: product.name }))
    .filter((line) => line.qty > 0);
  const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const defaultCouponEval = computeOrderCouponDiscount(shop.coupons, couponCode, total);
  const defaultDiscountAmount = defaultCouponEval.valid ? defaultCouponEval.discountAmount : 0;
  const finalTotal = Math.max(0, total - defaultDiscountAmount);
  const wa = shop.phone.length === 10 ? `https://wa.me/91${shop.phone}` : null;
  const signColor = shop ? SIGN_COLOR[stallSignOf(shop)] : "#E23744";
  const score = shop ? reviewScore(market.state.reviews, shop.id) : null;
  const rawSegments = pathname.split("/").filter(Boolean);
  const derivedSegment =
    rawSegments[0] === "shops"
      ? rawSegments[2] ?? "home"
      : rawSegments[1] === "website"
        ? rawSegments[2] ?? "home"
        : rawSegments[1] ?? "home";
  const segment = pageOverride || derivedSegment;
  const pageId = STALL_CATALOG.some((page) => page.id === segment) ? segment : "";
  const plan = normalizePlan(shop.sitePlan);
  const show = (section?: string, component?: string) => (pageId ? isOn(plan, pageId, section, component) : false);
  const pages = enabledPages(plan);
  const nearby = market.events.filter((event) => event.venue.area === shop.area).slice(0, 3);
  const shelves = shop.shelves ?? [];
  const menuGroups =
    shelves.length > 1
      ? [
          ...shelves.map((shelf) => ({
            id: shelf.id,
            name: shelf.name,
            items: products.filter((product) => product.shelfId === shelf.id),
          })),
          {
            id: "other",
            name: "Other items",
            items: products.filter((product) => !shelves.some((shelf) => shelf.id === product.shelfId)),
          },
        ].filter((group) => group.items.length > 0)
      : [{ id: "all", name: "Menu & Products", items: products }];
  const stallReviews = market.state.reviews.filter((review) => review.shopId === shop.id && review.kind !== "host" && review.kind !== "app");
  const showCart = pageId === "home" || pageId === "menu";
  const isOwner = market.state.shop?.id === shop.id || market.state.actorId === shop.ownerId;

  async function place() {
    const result = await market.placeOrder({
      shopId: shop!.id,
      lines: lines.map((line) => ({ productId: line.productId, qty: line.qty })),
      address,
      area,
      note,
      name,
      phone,
      couponCode: couponCode.trim() || undefined,
    });
    setStatus(result.message);
    if (result.ok) {
      setQty({});
      setCouponCode("");
    }
  }

  // RENDER IN-PLATFORM EMBEDDED BROWSER IF EXTERNAL WEBSITE IS CONNECTED
  if (shop.websiteMode === "external" && shop.externalWebsiteUrl && showCustomWebsite) {
    const formattedUrl =
      shop.externalWebsiteUrl.startsWith("http://") || shop.externalWebsiteUrl.startsWith("https://")
        ? shop.externalWebsiteUrl
        : `https://${shop.externalWebsiteUrl}`;

    return (
      <div className="min-h-screen bg-[#1c1917] flex flex-col">
        {/* Top Management Ribbon */}
        <div className="border-b border-stone-800 bg-[#1C1C1C] px-4 py-2 text-xs text-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-bold text-white/95">Connected External Storefront</span>
              <span className="hidden sm:inline text-white/50">· {shop.name} ({shop.category})</span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href={`/${shop.slug}/store`}
                className={btnForwardPill}
              >
                <span>Shop Digital Store</span>
                <ArrowRightIcon />
              </Link>
              {isOwner ? (
                <Link
                  href="/sell"
                  className="rounded-lg bg-[#E23744] px-3 py-1 font-bold text-white hover:brightness-110"
                >
                  Configure Website
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => setShowCustomWebsite(false)}
                className="text-stone-300 hover:text-white underline text-[11px]"
              >
                View Gate Stall Menu
              </button>
            </div>
          </div>
        </div>

        {/* In-Platform Browser Window Header */}
        <div className="border-b border-stone-800 bg-stone-900 px-4 py-3 shadow-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            {/* Window Dots & Navigation Controls */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[#ff5f56] inline-block shadow-xs" />
                <span className="h-3 w-3 rounded-full bg-[#ffbd2e] inline-block shadow-xs" />
                <span className="h-3 w-3 rounded-full bg-[#27c93f] inline-block shadow-xs" />
              </div>

              <div className="hidden sm:flex items-center gap-1 text-stone-400 border-l border-stone-800 pl-3">
                <button
                  type="button"
                  title="Reload webpage"
                  onClick={() => setIframeKey((k) => k + 1)}
                  className="rounded-md p-1.5 hover:bg-stone-800 hover:text-white transition"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Address Bar */}
            <div className="flex flex-1 min-w-[260px] max-w-xl items-center gap-2 rounded-xl border border-stone-700 bg-stone-950/80 px-3.5 py-1.5 text-xs text-stone-300">
              <svg className="h-3.5 w-3.5 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <span className="font-mono text-stone-400 select-all truncate text-[11px] sm:text-xs">
                https://gate.com/{shop.slug}/website
              </span>
              <span className="ml-auto shrink-0 rounded-md bg-stone-800 px-1.5 py-0.5 text-[10px] font-bold text-stone-300">
                SSL Secured
              </span>
            </div>

            {/* Viewport Width Controls & Direct Link */}
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center rounded-xl border border-stone-800 bg-stone-950 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setBrowserViewport("desktop")}
                  title="Desktop View"
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                    browserViewport === "desktop" ? "bg-stone-800 text-white font-bold" : "text-stone-400 hover:text-stone-200"
                  }`}
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <span className="hidden md:inline">Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBrowserViewport("tablet")}
                  title="Tablet View"
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                    browserViewport === "tablet" ? "bg-stone-800 text-white font-bold" : "text-stone-400 hover:text-stone-200"
                  }`}
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  <span className="hidden md:inline">Tablet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBrowserViewport("mobile")}
                  title="Mobile View"
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                    browserViewport === "mobile" ? "bg-stone-800 text-white font-bold" : "text-stone-400 hover:text-stone-200"
                  }`}
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  <span className="hidden md:inline">Mobile</span>
                </button>
              </div>

              <a
                href={formattedUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-3 py-1.5 text-xs font-bold text-stone-200 hover:bg-stone-700 hover:text-white transition"
              >
                <span>Open External</span>
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Browser Viewport Canvas */}
        <div className="flex-1 bg-[#141210] p-2 sm:p-4 overflow-y-auto flex flex-col items-center justify-start min-h-[720px]">
          <div
            className={`w-full transition-all duration-300 flex-1 flex flex-col ${
              browserViewport === "desktop"
                ? "max-w-full h-full min-h-[720px]"
                : browserViewport === "tablet"
                ? "max-w-[768px] h-[820px] rounded-2xl border-4 border-stone-700 shadow-2xl overflow-hidden my-4"
                : "max-w-[390px] h-[780px] rounded-3xl border-8 border-stone-800 shadow-2xl overflow-hidden my-4"
            }`}
          >
            <iframe
              key={iframeKey}
              src={formattedUrl}
              title={`${shop.name} External Website`}
              className="w-full flex-1 border-0 bg-white"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads"
            />
          </div>

          {/* Embedded Frame Security Notice */}
          <div className="mx-auto mt-3 max-w-xl text-center text-[11px] text-stone-400 pb-20">
            <span>External website powered by {new URL(formattedUrl).hostname}. </span>
            <span className="text-stone-500">If the page appears blank due to third-party X-Frame policies, </span>
            <a
              href={formattedUrl}
              target="_blank"
              rel="noreferrer"
              className="text-stone-300 underline hover:text-white"
            >
              click here to open directly in a new window
            </a>
            .
          </div>
        </div>

        {/* Floating Concierge Action Bar */}
        <aside aria-label="Gate concierge" className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-3xl rounded-2xl border border-stone-700 bg-stone-900/95 p-3.5 text-white shadow-2xl backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E23744] font-display text-base font-bold text-white shadow-xs">
                {shop.name.charAt(0)}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="font-display font-bold text-sm text-white">{shop.name}</p>
                  <span className="rounded-full bg-emerald-950 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-800/60">
                    Verified Stall
                  </span>
                </div>
                <p className="text-[11px] text-stone-400">
                  {shop.area}, Pune · Delivering &amp; Flea Markets
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {wa ? (
                <a
                  href={`${wa}?text=${encodeURIComponent(`Hi ${shop.name}, I am viewing your stall on Gate and would like to inquire about your products!`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:brightness-105 transition"
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.698c.974.551 1.968.847 2.796.847 3.179 0 5.767-2.587 5.767-5.766.001-3.18-2.585-5.766-5.767-5.766zm3.394 8.204c-.146.411-.741.764-1.026.812-.275.046-.628.077-1.785-.402-1.373-.568-2.276-1.954-2.344-2.046-.068-.092-.56-1.488-.56-2.115 0-.627.327-.935.443-1.054.116-.118.253-.148.338-.148.085 0 .17.001.243.005.078.005.183-.03.285.217.108.261.368.899.401.965.033.066.055.143.011.23-.044.086-.066.14-.131.217-.066.077-.139.172-.198.23-.066.066-.135.138-.058.27.077.133.342.564.733.912.504.448.929.587 1.062.653.133.066.211.055.289-.033.078-.088.334-.388.423-.52.089-.133.177-.111.299-.066.122.044.773.364.906.431.133.066.222.1.255.155.033.055.033.32-.113.731z" />
                  </svg>
                  <span>WhatsApp Inquiry</span>
                </a>
              ) : null}

              {shop.phone ? (
                <a
                  href={`tel:${shop.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-stone-700 transition"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  <span>Call</span>
                </a>
              ) : null}

              <button
                type="button"
                onClick={() => setShowCustomWebsite(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-700 bg-stone-800 px-3.5 py-2 text-xs font-bold text-stone-300 hover:text-white hover:bg-stone-700 transition"
              >
                <span>Gate Stall Menu</span>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </div>
          </div>
        </aside>
      </div>
    );
  }

  // RENDER CUSTOM 75-SECTION WEBSITE IF CONFIGURED
  if (effectiveWebsiteConfig && showCustomWebsite) {
    const activeCustomPage =
      effectiveWebsiteConfig.pages.find((p) => p.id === customPageId) || effectiveWebsiteConfig.pages[0];

    const announcementSec = effectiveWebsiteConfig.pages
      .flatMap((p) => p.sections)
      .find((s) => s.typeKey === "announcement_bar" && s.enabled);

    return (
      <div className="min-h-screen bg-[#F8F8F8] pb-16">
        <Suspense fallback={null}>
          <ShopEnvReader onEnvChange={setActiveEnv} />
        </Suspense>

        {/* Environment Staging Ribbon when viewing DEV or UAT */}
        {activeEnv !== "prod" && (
          <div
            className={`px-4 py-1.5 text-xs font-bold text-white flex flex-wrap items-center justify-between gap-2 ${
              activeEnv === "dev" ? "bg-sky-700" : "bg-violet-700"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="rounded bg-black/25 px-2 py-0.5 font-mono text-[10px] uppercase">
                ENV: {activeEnv.toUpperCase()}
              </span>
              <span>
                Previewing unpublished {activeEnv.toUpperCase()} build (
                {resolvedWebsiteState.deployment?.shortHash || "draft"} ·{" "}
                {resolvedWebsiteState.deployment?.message || "Checkpoint"}). Live public customers still see PROD.
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {(["dev", "uat", "prod"] as const).map((envKey) => (
                <button
                  key={envKey}
                  type="button"
                  onClick={() => setActiveEnv(envKey)}
                  className={`rounded px-2 py-0.5 text-[10px] uppercase cursor-pointer ${
                    activeEnv === envKey ? "bg-white text-zinc-900" : "bg-black/20 text-white hover:bg-black/35"
                  }`}
                >
                  {envKey}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Top Control Bar for Owner / Visitor */}
        <div className="border-b border-[#e8dfd3] bg-[#1C1C1C] px-4 py-2 text-xs text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Link
                href="/marketplace"
                className={btnBackPill}
              >
                <ArrowLeftIcon />
                <span>Gate Marketplace</span>
              </Link>
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-bold text-white/90">Custom Boutique Showcase</span>
              <span className="hidden sm:inline text-white/50">· {effectiveWebsiteConfig.industry.toUpperCase()} PRESET</span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href={`/${shop.slug}/store`}
                className={btnForwardPill}
              >
                <span>Shop Digital Store</span>
                <ArrowRightIcon />
              </Link>
              {isOwner ? (
                <Link
                  href="/studio"
                  className="rounded-lg bg-[#E23744] px-3 py-1 font-bold text-white hover:brightness-110"
                >
                  ✎ Edit in Website Studio
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        {/* Global Announcement Bar if enabled */}
        {announcementSec ? (
          <div className="bg-[#1C1C1C] text-[#F8F8F8] border-b border-white/10">
            <SectionRenderer section={announcementSec} socials={effectiveWebsiteConfig.socialLinks} liveProducts={products} />
          </div>
        ) : null}

        {/* PHYSICAL FLEA PRESENCE & BOOTH LOCATOR BAR (ONLY WHEN REAL CONFIRMED BOOKING EXISTS) */}
        {(() => {
          const confirmedBooth = market.state.bookings.find(
            (b) =>
              b.status === "confirmed" &&
              (b.sellerId === shop.ownerId || (shop.organizationId && b.vendorOrgId === shop.organizationId))
          );
          if (!confirmedBooth) return null;
          return (
            <div className="bg-linear-to-r from-amber-50 via-orange-50 to-amber-100 border-b border-amber-200/80 px-4 py-2 text-xs text-amber-950">
              <div className="mx-auto flex max-w-6xl flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-base">🎪</span>
                  <span className="font-extrabold text-amber-950">Confirmed Market Exhibitor:</span>
                  <span className="font-bold text-amber-900">
                    {confirmedBooth.eventTitle} · {confirmedBooth.stallNumber || confirmedBooth.stallName}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <Link
                    href={`/events/${confirmedBooth.eventSlug}/map?search=${encodeURIComponent(shop.name)}`}
                    className="px-2.5 py-1 rounded-lg bg-amber-900 text-white hover:bg-black transition shadow-2xs"
                  >
                    📍 Locate on Live CAD Map
                  </Link>
                  <Link
                    href={`/events/${confirmedBooth.eventSlug}/tickets`}
                    className="px-2.5 py-1 rounded-lg bg-[#E23744] text-white hover:bg-red-700 transition shadow-2xs"
                  >
                    🎟️ Get Passes
                  </Link>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Storefront Navigation Bar - Uses page header, or global header from another page, or default fallback */}
        {(() => {
          const hasPageHeader = activeCustomPage?.sections.some(
            (s) => (s.typeKey === "main_header" || s.typeKey === "desktop_nav" || s.typeKey === "mobile_nav") && s.enabled
          );
          if (hasPageHeader) return null;

          const globalHeaderSec = effectiveWebsiteConfig?.pages
            .flatMap((p) => p.sections)
            .find((s) => (s.typeKey === "main_header" || s.typeKey === "desktop_nav" || s.typeKey === "mobile_nav") && s.enabled);

          const headerSection = globalHeaderSec || {
            id: "fallback-storefront-header",
            typeId: 2,
            typeKey: "main_header",
            variant: "standard",
            enabled: true,
            content: {
              brandName: shop.name,
              subtitle: `${shop.area}, Pune · ${shop.category}`,
              showCart: true,
              showWhatsApp: Boolean(wa),
              showCall: Boolean(shop.phone),
              showSearch: false,
            },
            styles: {
              backgroundType: "color" as const,
              backgroundColor: "#ffffff",
              textColor: "#1C1C1C",
              paddingY: "compact" as const,
              sticky: true,
            },
          };

          return (
            <SectionRenderer
              section={headerSection}
              socials={effectiveWebsiteConfig?.socialLinks}
              onOpenCart={() => setIsCartOpen(true)}
              pages={effectiveWebsiteConfig?.pages}
              activePageId={activeCustomPage?.id}
              onSelectPage={(pageId: string) => setCustomPageId(pageId)}
              cartCount={customCartCount}
              shopName={shop.name}
              phone={shop.phone}
            />
          );
        })()}

        {/* Rendered Sections of Active Page with Add to Bag & Cart Callbacks */}
        <div className="divide-y divide-[#e8dfd3]">
          {activeCustomPage?.sections.map((section) => (
            <SectionRenderer
              key={section.id}
              section={section}
              socials={effectiveWebsiteConfig?.socialLinks}
              onAddToCart={handleAddToCart}
              onOpenCart={() => setIsCartOpen(true)}
              pages={effectiveWebsiteConfig?.pages}
              activePageId={activeCustomPage?.id}
              onSelectPage={(pageId) => setCustomPageId(pageId)}
              cartCount={customCartCount}
              shopName={shop.name}
              phone={shop.phone}
              liveProducts={products}
            />
          ))}
        </div>

        {/* Global Footer */}
        {!activeCustomPage?.sections.some((s) => s.typeKey === "main_footer") ? (
          <footer className="mt-16 border-t border-[#e8dfd3] bg-white py-10 px-5">
            <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#71717A]">
              <div>
                <p className="font-bold text-sm text-[#1C1C1C]">{shop.name}</p>
                <p className="mt-1">Delivering across Pune · Pay on arrival</p>
              </div>
              <p>© {new Date().getFullYear()} {shop.name}. Powered by Gate Commerce.</p>
            </div>
          </footer>
        ) : null}

        {/* Floating Quick Bag Pill when items are added */}
        {customCartCount > 0 ? (
          <div className="fixed bottom-5 right-5 z-40">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="flex items-center gap-3 rounded-2xl bg-[#E23744] px-5 py-3.5 text-sm font-bold text-white shadow-2xl hover:brightness-110 active:scale-95 transition"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              <span>{customCartCount} {customCartCount === 1 ? "Item" : "Items"} · {inr(customCartTotal)}</span>
              <span className="rounded-lg bg-black/25 px-2 py-0.5 text-xs font-semibold">View Bag →</span>
            </button>
          </div>
        ) : null}

        {/* Slide-Out Boutique Checkout Drawer */}
        {isCartOpen ? (
          <div className="fixed inset-0 z-50 overflow-hidden">
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
              onClick={() => setIsCartOpen(false)}
            />

            {/* Slide Drawer */}
            <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
              <aside aria-label="Boutique bag" className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#E4E4E7] px-6 py-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1C1C1C] text-white">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                      </svg>
                    </div>
                    <div>
                      <h2 className="font-display font-bold text-base text-[#1C1C1C]">Your Boutique Bag</h2>
                      <p className="text-xs text-[#71717A]">{shop.name} · {customCartCount} {customCartCount === 1 ? "item" : "items"}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsCartOpen(false)}
                    className="rounded-xl p-2 text-stone-400 hover:bg-[#F8F8F8] hover:text-[#1C1C1C] transition"
                  >
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                {/* Items & Form List (Scrollable) */}
                <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
                  {customCart.length === 0 ? (
                    <div className="py-12 text-center">
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F8F8F8] text-2xl text-[#71717A]">
                        🛍️
                      </div>
                      <p className="mt-3 font-bold text-sm text-[#1C1C1C]">Your bag is empty</p>
                      <p className="mt-1 text-xs text-[#71717A]">
                        Browse the catalogue and click &ldquo;+ Add to Bag&rdquo; to begin.
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsCartOpen(false)}
                        className="mt-4 rounded-xl bg-[#1C1C1C] px-4 py-2 text-xs font-bold text-white hover:bg-[#E23744]"
                      >
                        Explore Storefront
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Cart Items */}
                      <div className="space-y-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#71717A]">Selected Items</p>
                        {customCart.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-[#E4E4E7] bg-[#fffaf4] p-3 shadow-2xs"
                          >
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-sm text-[#1C1C1C] truncate">{item.name}</p>
                              {item.detail ? (
                                <p className="text-[11px] text-[#71717A] truncate">{item.detail}</p>
                              ) : null}
                              <p className="text-xs font-bold text-[#E23744] mt-0.5">{inr(item.price)} each</p>
                            </div>

                            {/* Qty Stepper */}
                            <div className="flex items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-white px-2 py-1">
                              <button
                                type="button"
                                onClick={() => updateCartQty(item.id, -1)}
                                className="h-6 w-6 rounded-lg text-sm font-bold text-[#52525B] hover:bg-[#F8F8F8] flex items-center justify-center"
                              >
                                −
                              </button>
                              <span className="w-5 text-center text-xs font-bold text-[#1C1C1C]">{item.qty}</span>
                              <button
                                type="button"
                                onClick={() => updateCartQty(item.id, 1)}
                                className="h-6 w-6 rounded-lg text-sm font-bold text-[#52525B] hover:bg-[#F8F8F8] flex items-center justify-center"
                              >
                                +
                              </button>
                            </div>

                            {/* Line total & remove */}
                            <div className="text-right">
                              <p className="text-xs font-bold text-[#1C1C1C]">{inr(item.price * item.qty)}</p>
                              <button
                                type="button"
                                onClick={() => removeCartItem(item.id)}
                                className="text-[11px] text-red-500 hover:underline mt-0.5"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Fulfillment Method Selector */}
                      <div className="space-y-2 border-t border-[#E4E4E7] pt-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#71717A]">
                          Fulfillment Method
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setArea(area || "Doorstep Courier")}
                            className="p-3 rounded-2xl border border-[#E23744] bg-[#FEF2F2] text-left transition cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5 font-bold text-xs text-[#E23744]">
                              <TruckIcon className="h-3.5 w-3.5" />
                              <span>Doorstep Courier</span>
                            </span>
                            <span className="mt-0.5 text-[10px] text-stone-600 block">Delivered to your address</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setArea("Pick up at Flea Stall");
                              setAddress("Pick up at Flea Stall");
                            }}
                            className="p-3 rounded-2xl border border-amber-300 bg-amber-50 text-left transition cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5 font-bold text-xs text-amber-950">
                              <StorefrontIcon className="h-3.5 w-3.5" />
                              <span>Flea Pickup (Free)</span>
                            </span>
                            <span className="mt-0.5 text-[10px] text-amber-800 block">Pick up at event stall</span>
                          </button>
                        </div>
                      </div>

                      {/* Delivery & Customer Info */}
                      <div className="space-y-3 border-t border-[#E4E4E7] pt-4">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#71717A]">
                          Customer &amp; Delivery Information
                        </p>

                        <div className="space-y-2">
                          <div>
                            <label className="text-[11px] font-bold text-[#52525B]">Your Full Name *</label>
                            <input
                              className="mt-1 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 py-2 text-xs focus:border-[#E23744] focus:outline-none"
                              placeholder="e.g. Aditi Sharma"
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-[#52525B]">10-Digit Mobile Number *</label>
                            <input
                              className="mt-1 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 py-2 text-xs focus:border-[#E23744] focus:outline-none"
                              placeholder="e.g. 9822001100"
                              value={phone}
                              maxLength={10}
                              onChange={(e) => setPhone(e.target.value)}
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-[#52525B]">Area / Society / Township *</label>
                            <input
                              className="mt-1 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 py-2 text-xs focus:border-[#E23744] focus:outline-none"
                              placeholder="e.g. Amanora Park Town, Hadapsar"
                              value={area}
                              onChange={(e) => setArea(e.target.value)}
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-[#52525B]">Apartment / Flat / Street Address *</label>
                            <textarea
                              rows={2}
                              className="mt-1 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 py-2 text-xs focus:border-[#E23744] focus:outline-none"
                              placeholder="e.g. Tower 3, Flat 904, Sector R2"
                              value={address}
                              onChange={(e) => setAddress(e.target.value)}
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-[#52525B]">Order Note (Optional)</label>
                            <input
                              className="mt-1 w-full rounded-xl border border-[#E4E4E7] bg-white px-3 py-2 text-xs focus:border-[#E23744] focus:outline-none"
                              placeholder="e.g. Ring bell twice, gift packaging"
                              value={note}
                              onChange={(e) => setNote(e.target.value)}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Promo / Coupon Input */}
                      <div className="rounded-2xl border border-[#E4E4E7] bg-white p-3.5 space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-bold text-[#52525B]">Promo / Coupon Code</label>
                          {shop.coupons && shop.coupons.filter((c) => c.active).length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {shop.coupons
                                .filter((c) => c.active)
                                .slice(0, 3)
                                .map((c) => (
                                  <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => setCouponCode(c.code)}
                                    className="rounded border border-dashed border-[#E23744]/40 bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#E23744] hover:bg-rose-100 cursor-pointer"
                                  >
                                    {c.code}
                                  </button>
                                ))}
                            </div>
                          )}
                        </div>
                        <input
                          className="w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs font-mono uppercase focus:border-[#E23744] focus:bg-white focus:outline-none"
                          placeholder="Enter stall coupon code"
                          value={couponCode}
                          onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        />
                        {couponCode.trim() && !customCouponEval.valid && (
                          <p className="text-[11px] font-semibold text-rose-600">{customCouponEval.error}</p>
                        )}
                        {customDiscountAmount > 0 && (
                          <p className="text-[11px] font-bold text-emerald-700">
                            Applied {customCouponEval.coupon?.code}: You save {inr(customDiscountAmount)}!
                          </p>
                        )}
                      </div>

                      {/* Pricing Breakdown */}
                      <div className="rounded-2xl bg-[#F8F8F8] p-4 text-xs space-y-1.5 border border-[#E4E4E7]">
                        <div className="flex justify-between text-[#52525B]">
                          <span>Items Subtotal</span>
                          <span>{inr(customCartTotal)}</span>
                        </div>
                        {customDiscountAmount > 0 && (
                          <div className="flex justify-between text-emerald-700 font-semibold">
                            <span>Coupon Discount ({customCouponEval.coupon?.code})</span>
                            <span>−{inr(customDiscountAmount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-[#52525B]">
                          <span>Doorstep Delivery / Staller Pickup</span>
                          <span className="font-bold text-emerald-600">FREE</span>
                        </div>
                        <div className="flex justify-between text-[#52525B]">
                          <span>Payment Method</span>
                          <span className="font-bold text-[#1C1C1C]">Pay on Arrival (Cash/UPI)</span>
                        </div>
                        <div className="border-t border-[#E4E4E7] pt-2 flex justify-between font-bold text-sm text-[#1C1C1C]">
                          <span>Total Amount</span>
                          <span className="text-[#E23744]">{inr(customFinalTotal)}</span>
                        </div>
                      </div>

                      {customOrderStatus ? (
                        <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs font-bold text-amber-800 text-center">
                          {customOrderStatus}
                        </div>
                      ) : null}
                    </>
                  )}
                </div>

                {/* Drawer Footer Actions */}
                {customCart.length > 0 ? (
                  <div className="border-t border-[#E4E4E7] p-5 bg-white space-y-2.5">
                    <button
                      type="button"
                      onClick={handlePlaceCustomOrder}
                      disabled={customOrderPlacing}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#E23744] py-3 text-sm font-bold text-white shadow-md hover:brightness-110 active:scale-98 transition disabled:opacity-50"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      <span>{customOrderPlacing ? "Placing Order…" : `Place Order (${inr(customFinalTotal)}) · Pay on Arrival`}</span>
                    </button>

                    {customOrderWhatsAppUrl ? (
                      <a
                        href={customOrderWhatsAppUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-xs font-bold text-white shadow-xs hover:brightness-105 transition"
                      >
                        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.698c.974.551 1.968.847 2.796.847 3.179 0 5.767-2.587 5.767-5.766.001-3.18-2.585-5.766-5.767-5.766zm3.394 8.204c-.146.411-.741.764-1.026.812-.275.046-.628.077-1.785-.402-1.373-.568-2.276-1.954-2.344-2.046-.068-.092-.56-1.488-.56-2.115 0-.627.327-.935.443-1.054.116-.118.253-.148.338-.148.085 0 .17.001.243.005.078.005.183-.03.285.217.108.261.368.899.401.965.033.066.055.143.011.23-.044.086-.066.14-.131.217-.066.077-.139.172-.198.23-.066.066-.135.138-.058.27.077.133.342.564.733.912.504.448.929.587 1.062.653.133.066.211.055.289-.033.078-.088.334-.388.423-.52.089-.133.177-.111.299-.066.122.044.773.364.906.431.133.066.222.1.255.155.033.055.033.32-.113.731z" />
                        </svg>
                        <span>Send Order on WhatsApp Directly</span>
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </aside>
            </div>
          </div>
        ) : null}

        {/* Order Success Modal */}
        {orderSuccess ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl text-center space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>

              <div>
                <h3 className="font-display text-xl font-bold text-[#1C1C1C]">Order Confirmed!</h3>
                <p className="mt-1 text-xs text-[#71717A]">
                  Thank you, <span className="font-bold text-[#1C1C1C]">{orderSuccess.name}</span>. Your order has been placed directly into {shop.name}&rsquo;s live orders ledger.
                </p>
              </div>

              <div className="rounded-2xl bg-[#F8F8F8] p-3 text-xs border border-[#E4E4E7] text-left space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#71717A]">Order ID:</span>
                  <span className="font-mono font-bold text-[#1C1C1C]">{orderSuccess.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#71717A]">Payable on Arrival:</span>
                  <span className="font-bold text-[#E23744]">{inr(orderSuccess.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#71717A]">Status:</span>
                  <span className="font-bold text-emerald-600">Placed · Awaiting Acceptance</span>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                {wa ? (
                  <a
                    href={`${wa}?text=${encodeURIComponent(`Hi ${shop.name}, I just placed order ${orderSuccess.id} on your boutique website. Total: ₹${orderSuccess.total}. Please confirm!`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-xs font-bold text-white shadow-xs hover:brightness-105"
                  >
                    <span>Notify Stall on WhatsApp ↗</span>
                  </a>
                ) : null}

                <button
                  type="button"
                  onClick={() => setOrderSuccess(null)}
                  className="w-full rounded-xl bg-[#1C1C1C] py-2.5 text-xs font-bold text-white hover:bg-black"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F8F8] pb-16">
      {/* Studio Banner */}
      <div className="border-b border-[#e8dfd3] bg-[#fffaf4] px-4 py-2 text-xs text-[#52525B]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link
              href="/marketplace"
              className={btnBackPill}
            >
              <ArrowLeftIcon />
              <span>Gate Marketplace</span>
            </Link>
            <span>
              {shop.websiteConfig
                ? "✨ Custom Boutique Website is active for this stall."
                : "🎨 Want a luxury website for this shop with 75 reusable sections?"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/studio" className="rounded-lg bg-[#1C1C1C] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#E23744]">
              Launch Studio ↗
            </Link>
          </div>
        </div>
      </div>

      {/* Stall Hero Banner */}
      <header className="border-b border-[#e8dfd3] bg-white">
        <div className="relative h-48 w-full overflow-hidden bg-[#1C1C1C] sm:h-64">
          <img src={shopImage(shop.id, shop.category)} alt={shop.name} className="h-full w-full object-cover opacity-85" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1b1510] via-[#1b1510]/50 to-transparent" />
          
          {/* Owner Quick Bar */}
          {isOwner ? (
            <div className="absolute top-4 right-4 z-10 flex gap-2">
              <Link href="/sell" className="rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#1C1C1C] shadow-sm backdrop-blur hover:bg-white">
                ✎ Edit this stall
              </Link>
            </div>
          ) : null}

          {/* Floating Stall Badge on Hero */}
          <div className="absolute bottom-4 left-5 right-5 mx-auto max-w-6xl">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="inline-flex h-3.5 w-3.5 rounded-full ring-2 ring-white"
                    style={{ backgroundColor: signColor }}
                  />
                  <span className="rounded-md bg-white/20 px-2.5 py-0.5 text-xs font-semibold tracking-wider text-white uppercase backdrop-blur-sm">
                    {shop.category}
                  </span>
                  <span className="text-xs text-white/80">· {shop.area}, {shop.city}</span>
                </div>
                <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  {shop.name}
                </h1>
              </div>

              {/* Quick Actions (Digital Store / Call / WhatsApp) */}
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/${shop.slug}/store`}
                  className={btnForwardPill}
                >
                  <span>Shop Digital Store</span>
                  <ArrowRightIcon />
                </Link>
                {wa ? (
                  <a
                    href={wa}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:brightness-105"
                  >
                    <span>💬</span> WhatsApp
                  </a>
                ) : null}
                {shop.phone ? (
                  <a
                    href={`tel:${shop.phone}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-3.5 py-2 text-xs font-bold text-[#1C1C1C] shadow-sm hover:bg-white"
                  >
                    <span>📞</span> Call stall
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="mx-auto max-w-6xl px-5">
          <div className="flex items-center justify-between overflow-x-auto py-2.5">
            <nav className="flex gap-1.5 sm:gap-2">
              {pages.map((page) => {
                const active = page.id === pageId;
                let badge = "";
                if (page.id === "menu" && products.length > 0) badge = String(products.length);
                if (page.id === "reviews" && stallReviews.length > 0) badge = String(stallReviews.length);
                if (page.id === "markets" && nearby.length > 0) badge = String(nearby.length);

                return (
                  <Link
                    key={page.id}
                    href={pagePath(shop.slug, page.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
                      active
                        ? "bg-[#1C1C1C] text-[#F4F4F5] shadow-sm"
                        : "text-[#52525B] hover:bg-[#f3ece2] hover:text-[#1C1C1C]"
                    }`}
                  >
                    {page.label}
                    {badge ? (
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[11px] ${
                          active ? "bg-white/25 text-white" : "bg-[#e8ded0] text-[#52525B]"
                        }`}
                      >
                        {badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </nav>

            <span className="hidden text-xs text-[#8a7b6e] md:inline">
              Delivery to {shop.area} · Pay on arrival
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <div className={`mx-auto grid w-full max-w-6xl items-start gap-8 px-5 py-8 ${showCart ? "lg:grid-cols-[minmax(0,1fr)_360px]" : ""}`}>
        <main className="min-w-0 space-y-8">
          {!pageId || !show() ? (
            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-8 text-center">
              <p className="text-sm text-[#52525B]">This page is currently turned off by the stall owner.</p>
              <Link href={pagePath(shop.slug, "home")} className={`${btnGhost} mt-4`}>
                Return to stall home
              </Link>
            </div>
          ) : null}

          {/* PAGE: HOME */}
          {pageId === "home" ? (
            <>
              {/* Home Hero Card */}
              {show("hero") ? (
                <section className="relative overflow-hidden rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-sm sm:p-8">
                  <div className="max-w-2xl">
                    <span
                      className="inline-block rounded-full px-3 py-1 text-xs font-bold tracking-wider text-white uppercase"
                      style={{ backgroundColor: signColor }}
                    >
                      {shop.category}
                    </span>
                    {show("hero", "name") ? (
                      <h2 className="mt-3 font-display text-3xl font-extrabold text-[#1C1C1C] sm:text-4xl">
                        Fresh from {shop.name}
                      </h2>
                    ) : null}
                    {show("hero", "line") ? (
                      <p className="mt-2 text-base leading-relaxed text-[#5c5148]">
                        Handcrafted {shop.category.toLowerCase()} ready for direct delivery in {shop.area}. Pay the stall in cash or UPI when your box arrives at your gate.
                      </p>
                    ) : null}
                    {show("hero", "button") && isOn(plan, "menu") ? (
                      <div className="mt-5 flex flex-wrap gap-3">
                        <Link href={pagePath(shop.slug, "menu")} className={btnAccent}>
                          Browse full menu ({products.length} items)
                        </Link>
                        {wa ? (
                          <a href={wa} target="_blank" rel="noreferrer" className={btnGhost}>
                            Ask the stall on WhatsApp
                          </a>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </section>
              ) : null}

              {/* Items Ready Today */}
              {show("featured") ? (
                <section>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-[#1C1C1C]">Items ready today</h3>
                      <p className="text-xs text-[#71717A]">Freshly prepared and ready to dispatch</p>
                    </div>
                    {isOn(plan, "menu") ? (
                      <Link href={pagePath(shop.slug, "menu")} className="text-xs font-bold text-[#E23744] hover:underline">
                        See all →
                      </Link>
                    ) : null}
                  </div>

                  {products.length === 0 ? (
                    <div className="mt-4 rounded-2xl border border-dashed border-[#E4E4E7] bg-white/60 p-6 text-center text-sm text-[#71717A]">
                      No items listed yet today.
                    </div>
                  ) : (
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3">
                      {products.slice(0, 6).map((product) => {
                        const count = qty[product.id] ?? 0;
                        return (
                          <div
                            key={product.id}
                            className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white p-3 shadow-xs transition hover:shadow-md"
                          >
                            <div>
                              {show("featured", "photo") ? (
                                <div className="h-32 w-full overflow-hidden rounded-xl bg-[#F4F4F5]">
                                  <img
                                    src={productImage(product.category || shop.category, product.id, product.image)}
                                    alt={product.name}
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                  />
                                </div>
                              ) : null}
                              <p className="mt-2.5 font-semibold text-[#1C1C1C] line-clamp-1">{product.name}</p>
                              {product.detail ? <p className="text-xs text-[#71717A] line-clamp-1">{product.detail}</p> : null}
                            </div>

                            <div className="mt-3 flex items-center justify-between border-t border-[#f4ece1] pt-2.5">
                              {show("featured", "price") ? (
                                <span className="font-bold text-[#1C1C1C]">{inr(product.price)}</span>
                              ) : <span />}

                              {count === 0 ? (
                                <button
                                  type="button"
                                  onClick={() => setQty({ ...qty, [product.id]: 1 })}
                                  className="rounded-lg px-3 py-1 text-xs font-bold text-white shadow-xs hover:brightness-110"
                                  style={{ backgroundColor: signColor }}
                                >
                                  + Add
                                </button>
                              ) : (
                                <div className="flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-xs font-bold text-white" style={{ backgroundColor: signColor }}>
                                  <button type="button" onClick={() => setQty({ ...qty, [product.id]: count - 1 })}>
                                    −
                                  </button>
                                  <span>{count}</span>
                                  <button type="button" onClick={() => setQty({ ...qty, [product.id]: Math.min(20, count + 1) })}>
                                    +
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              ) : null}

              {/* Order Steps */}
              {show("steps") ? <OrderStepsCard show={show} section="steps" /> : null}

              {/* Customer Reviews Section */}
              {show("reviews") ? (
                <section className="rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-[#1C1C1C]">Customer reviews</h3>
                      <p className="text-xs text-[#71717A]">From verified delivered orders</p>
                    </div>
                    {score ? (
                      <span className="rounded-xl bg-[#e7f3ec] px-3 py-1 text-sm font-bold text-[#1f7a4d]">
                        ★ {score.label} ({score.count})
                      </span>
                    ) : null}
                  </div>
                  <ReviewCards reviews={stallReviews} showScore={show("reviews", "score")} showWords={show("reviews", "words")} showWho={false} />
                </section>
              ) : null}
            </>
          ) : null}

          {/* PAGE: MENU */}
          {pageId === "menu" ? (
            <div className="space-y-8">
              {show("categories") ? (
                <div>
                  {menuGroups.map((group) => (
                    <section key={group.id} className="mb-8">
                      {show("categories", "heading") ? (
                        <div className="mb-4 flex items-center justify-between border-b border-[#E4E4E7] pb-2">
                          <h2 className="font-display text-xl font-bold text-[#1C1C1C]">{group.name}</h2>
                          <span className="text-xs text-[#71717A]">{group.items.length} items</span>
                        </div>
                      ) : null}

                      <div className="grid gap-3 sm:grid-cols-2">
                        {group.items.map((product) => {
                          const count = qty[product.id] ?? 0;
                          return (
                            <div
                              key={product.id}
                              className="flex items-start justify-between gap-3.5 rounded-2xl border border-[#E4E4E7] bg-white p-4 shadow-xs"
                            >
                              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F4F4F5]">
                                <img
                                  src={productImage(product.category || shop.category, product.id, product.image)}
                                  alt={product.name}
                                  className="h-full w-full object-cover"
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                {show("categories", "item") ? (
                                  <p className="font-bold text-[#1C1C1C]">{product.name}</p>
                                ) : null}
                                {show("categories", "price") ? (
                                  <p className="mt-0.5 text-sm font-semibold text-[#E23744]">{inr(product.price)}</p>
                                ) : null}
                                {show("categories", "detail") && product.detail ? (
                                  <p className="mt-1 text-xs text-[#52525B] line-clamp-2">{product.detail}</p>
                                ) : null}
                              </div>

                              <div className="shrink-0 text-center">
                                {count === 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => setQty({ ...qty, [product.id]: 1 })}
                                    className="rounded-lg border px-3 py-1.5 text-xs font-bold shadow-xs hover:brightness-105"
                                    style={{ borderColor: signColor, color: signColor }}
                                  >
                                    + ADD
                                  </button>
                                ) : (
                                  <div
                                    className="flex items-center gap-2 rounded-lg px-2.5 py-1 text-xs font-bold text-white shadow-xs"
                                    style={{ backgroundColor: signColor }}
                                  >
                                    <button type="button" onClick={() => setQty({ ...qty, [product.id]: count - 1 })}>
                                      −
                                    </button>
                                    <span>{count}</span>
                                    <button type="button" onClick={() => setQty({ ...qty, [product.id]: Math.min(20, count + 1) })}>
                                      +
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              ) : null}

              {show("pay") ? (
                <div className="flex items-center gap-3 rounded-2xl border border-[#e4d8c8] bg-[#fffaf4] p-4 text-sm text-[#4a4038]">
                  <span className="text-xl">🛵</span>
                  <div>
                    {show("pay", "area") ? <span className="font-semibold">Delivers to {shop.area}. </span> : null}
                    {show("pay", "till") ? <span>You pay the stall in cash or UPI when your order arrives.</span> : null}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* PAGE: THE STALL (STORY) */}
          {pageId === "story" ? (
            <div className="space-y-6">
              {show("about", "text") ? (
                <section className="rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-sm sm:p-8">
                  <span className="text-xs font-bold tracking-widest text-[#71717A] uppercase">The maker</span>
                  <h2 className="mt-2 font-display text-3xl font-bold text-[#1C1C1C]">About {shop.name}</h2>
                  <p className="mt-4 text-base leading-relaxed text-[#4a4038] whitespace-pre-line">
                    {shop.about || "This stall has not written its story yet. They prepare fresh items locally."}
                  </p>

                  <div className="mt-6 flex flex-wrap gap-4 border-t border-[#E4E4E7] pt-5 text-sm text-[#71717A]">
                    <div className="flex items-center gap-1.5">
                      <span>📍</span> Based in {shop.area}, {shop.city}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span>🏷️</span> Category: {shop.category}
                    </div>
                  </div>
                </section>
              ) : null}

              {show("sign") ? (
                <section className="flex items-center justify-between rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs">
                  <div className="flex items-center gap-3">
                    <span className="h-6 w-6 rounded-full ring-2 ring-[#e8dfd3]" style={{ backgroundColor: signColor }} />
                    <div>
                      {show("sign", "trade") ? <p className="font-bold text-[#1C1C1C]">{shop.category} stall</p> : null}
                      {show("sign", "color") ? <p className="text-xs text-[#71717A]">Stall sign colour registered on Gate</p> : null}
                    </div>
                  </div>
                  <span className="rounded-md bg-[#F4F4F5] px-2.5 py-1 text-xs font-semibold text-[#52525B]">Verified Stall</span>
                </section>
              ) : null}
            </div>
          ) : null}

          {/* PAGE: HOW TO ORDER */}
          {pageId === "order" ? (
            <div className="space-y-6">
              {show("steps") ? <OrderStepsCard show={show} section="steps" /> : null}

              {show("pay", "onDelivery") ? (
                <div className="flex items-center gap-3 rounded-2xl border border-[#e4d8c8] bg-[#fffaf4] p-5 shadow-xs">
                  <span className="text-2xl">💵</span>
                  <div>
                    <h4 className="font-bold text-[#1C1C1C]">Pay on Delivery</h4>
                    <p className="mt-0.5 text-sm text-[#5c5148]">
                      You only pay when the cook brings your order. Gate never holds your funds or takes a cut of your order.
                    </p>
                  </div>
                </div>
              ) : null}

              {show("missed", "support") ? (
                <div className="flex items-center justify-between rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs">
                  <div>
                    <h4 className="font-bold text-[#1C1C1C]">Need assistance?</h4>
                    <p className="mt-0.5 text-sm text-[#5c5148]">If a stall does not deliver or arrives late, our support team is available.</p>
                  </div>
                  <Link href="/support" className={`${btnGhost} shrink-0`}>
                    Write to support
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* PAGE: MARKETS */}
          {pageId === "markets" ? (
            <div className="space-y-6">
              {show("dates") ? (
                <section className="rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-sm">
                  <h2 className="font-display text-2xl font-bold text-[#1C1C1C]">Physical Markets in {shop.area}</h2>
                  <p className="mt-1 text-sm text-[#71717A]">
                    Where to find physical stalls hosted in this area.
                  </p>

                  {nearby.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-dashed border-[#E4E4E7] p-6 text-center text-sm text-[#71717A]">
                      No upcoming physical markets scheduled in {shop.area} at this time.
                    </div>
                  ) : (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {nearby.map((event) => (
                        <div key={event.id} className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-4">
                          {show("dates", "title") ? (
                            <Link href={`/events/${event.slug}`} className="font-bold text-[#1C1C1C] hover:text-[#E23744]">
                              {event.title}
                            </Link>
                          ) : null}
                          {show("dates", "when") ? (
                            <p className="mt-1 text-xs text-[#71717A]">📅 {event.date} · {event.start} - {event.end}</p>
                          ) : null}
                          <p className="mt-1 text-xs text-[#5c5148]">📍 {event.venue.name}, {event.venue.area}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              ) : null}

              {show("separate", "note") ? (
                <div className="flex items-center gap-3 rounded-2xl border border-[#e4d8c8] bg-[#fffaf4] p-4 text-sm text-[#5c5148]">
                  <span>ℹ️</span>
                  <span>Walking into a market courtyard is separate from ordering online delivery on this page.</span>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* PAGE: REVIEWS */}
          {pageId === "reviews" ? (
            <div className="space-y-6">
              {show("list") ? (
                <section className="rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-4">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#1C1C1C]">Delivered-Order Reviews</h2>
                      <p className="text-xs text-[#71717A]">Real reviews left by customers after receiving their order</p>
                    </div>
                    {score ? (
                      <div className="text-right">
                        <span className="font-display text-2xl font-bold text-[#1f7a4d]">★ {score.label}</span>
                        <p className="text-xs text-[#71717A]">{score.count} review{score.count === 1 ? "" : "s"}</p>
                      </div>
                    ) : null}
                  </div>
                  <ReviewCards reviews={stallReviews} showScore={show("list", "score")} showWords={show("list", "words")} showWho={show("list", "who")} />
                </section>
              ) : null}
              <StallReview shopId={shop.id} shopName={shop.name} />
            </div>
          ) : null}

          {/* PAGE: CONTACT */}
          {pageId === "contact" ? (
            <div className="space-y-6">
              {show("reach") ? (
                <section className="rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-sm sm:p-8">
                  <h2 className="font-display text-2xl font-bold text-[#1C1C1C]">Reach the Stall</h2>
                  <p className="mt-1 text-sm text-[#71717A]">Direct contact for orders, questions, or catering requests.</p>

                  <div className="mt-6 grid gap-4 sm:grid-cols-2">
                    {show("reach", "phone") && shop.phone ? (
                      <a
                        href={`tel:${shop.phone}`}
                        className="flex items-center gap-3.5 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-4 transition hover:bg-white hover:shadow-sm"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl shadow-xs">📞</span>
                        <div>
                          <p className="text-xs font-semibold text-[#71717A]">Call directly</p>
                          <p className="font-bold text-[#1C1C1C]">{shop.phone}</p>
                        </div>
                      </a>
                    ) : null}

                    {show("reach", "whatsapp") && wa ? (
                      <a
                        href={wa}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-3.5 rounded-2xl border border-[#b2e5c8] bg-[#f0fbf5] p-4 transition hover:shadow-sm"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#25D366] text-xl text-white shadow-xs">💬</span>
                        <div>
                          <p className="text-xs font-semibold text-[#1f7a4d]">Chat on WhatsApp</p>
                          <p className="font-bold text-[#1C1C1C]">Message {shop.name}</p>
                        </div>
                      </a>
                    ) : null}
                  </div>
                </section>
              ) : null}

              {show("place", "area") ? (
                <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs">
                  <h4 className="font-bold text-[#1C1C1C]">📍 Serving Area</h4>
                  <p className="mt-1 text-sm text-[#5c5148]">
                    Based in <span className="font-semibold text-[#1C1C1C]">{shop.area}, {shop.city}</span>. Delivering to residential gates, apartments, and nearby offices.
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </main>

        {/* Floating Cart & Checkout Panel */}
        {showCart ? (
          <aside className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-md lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
              <h3 className="font-display text-lg font-bold text-[#1C1C1C]">Your Cart</h3>
              <span className="rounded-full bg-[#F4F4F5] px-2.5 py-0.5 text-xs font-bold text-[#52525B]">
                {lines.reduce((sum, l) => sum + l.qty, 0)} items
              </span>
            </div>

            {lines.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#71717A]">
                <p className="text-2xl">🧺</p>
                <p className="mt-2 font-medium">Cart is currently empty</p>
                <p className="text-xs text-[#a09081]">Click + Add on any item to start an order.</p>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-[#f4ece1]">
                {lines.map((line) => (
                  <div key={line.productId} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-semibold text-[#1C1C1C]">{line.name}</p>
                      <p className="text-xs text-[#71717A]">
                        {inr(line.price)} × {line.qty}
                      </p>
                    </div>
                    <span className="font-bold text-[#1C1C1C]">{inr(line.price * line.qty)}</span>
                  </div>
                ))}

                <div className="pt-3 space-y-2">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-[#52525B]">Coupon Code (Optional)</label>
                      {shop.coupons && shop.coupons.filter((c) => c.active).length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {shop.coupons
                            .filter((c) => c.active)
                            .slice(0, 2)
                            .map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setCouponCode(c.code)}
                                className="rounded border border-dashed border-[#E23744]/40 bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#E23744] cursor-pointer"
                              >
                                {c.code}
                              </button>
                            ))}
                        </div>
                      )}
                    </div>
                    <input
                      className={`${field} font-mono uppercase`}
                      placeholder="Enter promo code"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    />
                    {couponCode.trim() && !defaultCouponEval.valid && (
                      <p className="mt-1 text-[11px] font-semibold text-rose-600">{defaultCouponEval.error}</p>
                    )}
                  </div>
                  <div className="flex justify-between font-bold text-[#1C1C1C] pt-1">
                    <span>Item Total</span>
                    <span>{inr(total)}</span>
                  </div>
                  {defaultDiscountAmount > 0 && (
                    <div className="flex justify-between text-xs font-semibold text-emerald-700">
                      <span>Coupon Discount ({defaultCouponEval.coupon?.code})</span>
                      <span>−{inr(defaultDiscountAmount)}</span>
                    </div>
                  )}
                  {defaultDiscountAmount > 0 && (
                    <div className="flex justify-between font-extrabold text-sm text-[#E23744]">
                      <span>Payable Total</span>
                      <span>{inr(finalTotal)}</span>
                    </div>
                  )}
                  <p className="mt-1 text-xs text-[#71717A]">Pay cash or UPI to the seller on delivery.</p>
                </div>

                {/* Checkout Inputs */}
                <div className="mt-4 space-y-2.5 pt-3">
                  <div>
                    <label className="text-xs font-semibold text-[#52525B]">Your Name</label>
                    <input className={`${field} mt-1`} placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#52525B]">Phone Number</label>
                    <input className={`${field} mt-1`} placeholder="10-digit phone" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#52525B]">Delivery Area</label>
                    <input className={`${field} mt-1`} placeholder="e.g. Hadapsar" value={area} onChange={(e) => setArea(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#52525B]">Gate / Flat Address</label>
                    <textarea className={`${field} mt-1 min-h-16`} placeholder="Society name, tower, flat or gate number" value={address} onChange={(e) => setAddress(e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#52525B]">Special cooking note (optional)</label>
                    <input className={`${field} mt-1`} placeholder="e.g. less spicy, call before delivery" value={note} onChange={(e) => setNote(e.target.value)} />
                  </div>

                  <Note>{status}</Note>

                  {market.state.account?.role === "customer" ? (
                    <button
                      type="button"
                      className={`${btnAccent} mt-2 w-full py-3 text-sm font-bold shadow-sm`}
                      disabled={lines.length === 0}
                      onClick={() => void place()}
                    >
                      Place Order ({inr(finalTotal)})
                    </button>
                  ) : (
                    <Link
                      href={
                        market.state.account
                          ? `/signup?role=customer&next=${encodeURIComponent(pathname || `/${shop.slug}/website`)}`
                          : `/login?next=${encodeURIComponent(pathname || `/${shop.slug}/website`)}`
                      }
                      className={`${btnAccent} mt-2 block w-full py-3 text-center text-sm font-bold`}
                    >
                      {market.state.account ? "Log in with Customer account" : "Log in to place order"}
                    </Link>
                  )}
                </div>
              </div>
            )}
          </aside>
        ) : null}
      </div>
    </div>
  );
}

function OrderStepsCard({ show, section }: { show: (section?: string, component?: string) => boolean; section: string }) {
  const steps = [
    { id: "pick", num: "1", title: "Pick items", desc: "Choose your favorite dishes or crafts directly from the stall." },
    { id: "place", num: "2", title: "Order directly", desc: "Add any cooking or packaging notes for the stall maker." },
    { id: "deliver", num: "3", title: "Pay on arrival", desc: "The stall delivers to your gate. Pay cash or UPI on delivery." },
  ];
  const visible = steps.filter((s) => show(section, s.id));
  if (visible.length === 0) return null;

  return (
    <section className="rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-sm">
      <h3 className="font-display text-xl font-bold text-[#1C1C1C]">How Ordering Works</h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {visible.map((step) => (
          <div key={step.id} className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1C1C1C] text-xs font-bold text-white">
              {step.num}
            </span>
            <p className="mt-3 font-bold text-[#1C1C1C]">{step.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-[#52525B]">{step.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function ReviewCards({
  reviews,
  showScore,
  showWords,
  showWho,
}: {
  reviews: Review[];
  showScore: boolean;
  showWords: boolean;
  showWho: boolean;
}) {
  if (reviews.length === 0) {
    return <p className="mt-4 text-sm text-[#71717A]">No customer reviews for this stall yet.</p>;
  }
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {reviews.slice(0, 8).map((review) => (
        <div key={review.id} className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-4 text-sm">
          <div className="flex items-center justify-between">
            {showScore ? (
              <span className="font-bold text-[#1f7a4d]">★ {review.rating}.0</span>
            ) : <span />}
            {showWho ? <span className="text-xs text-[#71717A]">{review.userName}</span> : null}
          </div>
          {showWords ? (
            <p className="mt-2 text-sm text-[#4a4038]">{review.text || "Rated verified order after delivery."}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function StallReview({ shopId, shopName }: { shopId: string; shopName: string }) {
  const { state, addReview } = useMarket();
  const delivered = state.orders.some((order) => order.shopId === shopId && order.status === "delivered");
  const existing = state.reviews.find((review) => review.kind === "stall" && review.shopId === shopId && review.userId === state.actorId);
  if (state.role !== "customer" || !delivered) return null;
  return (
    <section className="mt-6 rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-sm">
      <h3 className="font-display text-lg font-bold text-[#1C1C1C]">Rate your experience with {shopName}</h3>
      {existing ? (
        <p className="mt-2 text-sm text-[#1f7a4d]">You rated this stall {existing.rating} ★</p>
      ) : (
        <ReviewForm title="How was the stall?" onSubmit={async (rating, text) => (await addReview({ kind: "stall", shopId, rating, text })).message} />
      )}
    </section>
  );
}
