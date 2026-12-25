"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMarket } from "@/components/market-provider";
import { ArrowLeftIcon, StorefrontIcon, TruckIcon, btnBackPill } from "@/components/ui";
import { Note } from "@/components/ui";
import { kolkataToday } from "@/lib/dates";
import { inr } from "@/lib/format";
import { productImage } from "@/lib/media";
import { allShops, productsFor } from "@/lib/shops";
import { type Product, type Shop } from "@/lib/types";
import {
  IconAllItems,
  IconElectronics,
  IconFashion,
  IconClothing,
  IconJewellery,
  IconBeauty,
  IconHome,
  IconGrocery,
  IconFood,
  IconSports,
  IconAutomotive,
  IconChocolates,
  IconPlants,
  IconLightning,
  IconShieldCheck,
  IconTruckFast,
  IconCheckCircle,
  IconStarRating,
  IconMobile,
  IconFootwear,
  IconBooks,
  IconAppliances,
  IconStore,
  IconBadgeCheck,
  IconReceipt,
  IconMapPin,
} from "@/components/standard-icons";

export const TOWNSHIPS = [
  { name: "All Townships", pin: "411000", gate: "All Pune Zones" },
  { name: "Hadapsar, Pune", pin: "411028", gate: "South Gate 1" },
  { name: "Magarpatta City", pin: "411013", gate: "Main Plaza Gate" },
  { name: "Amanora Park Town", pin: "411028", gate: "Tower 4 & 5 Gate" },
  { name: "Viman Nagar", pin: "411014", gate: "Symbiosis Gate" },
  { name: "Kharadi", pin: "411014", gate: "EON IT Park Gate" },
  { name: "Kothrud", pin: "411038", gate: "Paud Road Gate" },
  { name: "Baner", pin: "411045", gate: "High Street Gate" },
  { name: "Kalyani Nagar", pin: "411006", gate: "Joggers Park Gate" },
];

export const SIDEBAR_CATEGORIES = [
  { id: "All", label: "All Items", icon: <IconAllItems className="w-5 h-5" /> },
  { id: "Mobiles", label: "Mobiles & Gadgets", icon: <IconMobile className="w-5 h-5" /> },
  { id: "Appliances", label: "Refrigerators & Kitchen", icon: <IconAppliances className="w-5 h-5" /> },
  { id: "Fashion", label: "Ethnic Wear & Cottons", icon: <IconFashion className="w-5 h-5" /> },
  { id: "Footwear", label: "Shoes & Sneakers", icon: <IconFootwear className="w-5 h-5" /> },
  { id: "Books", label: "Books & Fine Pens", icon: <IconBooks className="w-5 h-5" /> },
  { id: "Grocery", label: "Organic Pantry", icon: <IconGrocery className="w-5 h-5" /> },
  { id: "Jewellery", label: "925 Pure Silver", icon: <IconJewellery className="w-5 h-5" /> },
  { id: "Sports and Fitness", label: "Fitness Gear", icon: <IconSports className="w-5 h-5" /> },
  { id: "Beauty and Personal Care", label: "Clean Beauty", icon: <IconBeauty className="w-5 h-5" /> },
  { id: "Chocolates", label: "Artisanal Sweets", icon: <IconChocolates className="w-5 h-5" /> },
  { id: "Home food", label: "Meals & Tiffins", icon: <IconFood className="w-5 h-5" /> },
  { id: "Plants", label: "Botanicals & Pots", icon: <IconPlants className="w-5 h-5" /> },
];

export function matchesCategory(p: Product & { shop: Shop }, catId: string): boolean {
  if (catId === "All") return true;
  const pName = p.name.toLowerCase();
  const pDetail = p.detail.toLowerCase();
  const sCat = p.shop.category.toLowerCase();

  if (catId === "Mobiles") {
    return p.shopId === "shop_mobiles" || pName.includes("smartphone") || pName.includes("phone") || pName.includes("tablet") || pName.includes("buds") || pName.includes("charger");
  }
  if (catId === "Footwear") {
    return p.shopId === "shop_shoes" || sCat.includes("footwear") || pName.includes("shoe") || pName.includes("sneaker") || pName.includes("derby") || pName.includes("loafer");
  }
  if (catId === "Appliances") {
    return p.shopId === "shop_appliances" || pName.includes("refrigerator") || pName.includes("freez") || pName.includes("fryer") || pName.includes("mixer") || pName.includes("vacuum") || pName.includes("cooktop");
  }
  if (catId === "Books") {
    return p.shopId === "shop_books" || sCat.includes("book") || pName.includes("habits") || pName.includes("psychology") || pName.includes("journal") || pName.includes("pen");
  }
  if (catId === "Fashion") {
    return p.shopId === "shop_thread" || sCat.includes("clothing") || sCat.includes("fashion") || pName.includes("kurta") || pName.includes("dress") || pName.includes("scarf");
  }
  return (
    (p.category && p.category.toLowerCase().includes(catId.toLowerCase())) ||
    sCat.includes(catId.toLowerCase()) ||
    pName.includes(catId.toLowerCase()) ||
    pDetail.includes(catId.toLowerCase())
  );
}

interface CustomizationSpec {
  colors: { id: string; name: string; hex: string; imgUrl?: string }[];
  starRatings: string[];
  variants: { id: string; name: string; priceMultiplier: number; mrpMultiplier: number; note: string; discountLabel?: string }[];
  specs: { label: string; value: string }[];
  hsnCode: string;
  gstRate: string;
  emiStartsAt?: number;
}

function getProductCustomization(item: Product & { shop: Shop }): CustomizationSpec {
  const name = item.name.toLowerCase();
  const category = (item.category || item.shop.category).toLowerCase();

  if (name.includes("refrigerator") || name.includes("freez")) {
    return {
      colors: [
        { id: "black_doi", name: "Black DOI", hex: "#1f2937", imgUrl: "https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=600&auto=format&fit=crop&q=80" },
        { id: "bespoke_blue", name: "Bespoke AI Blue", hex: "#1e3a8a", imgUrl: "https://images.unsplash.com/photo-1584992236310-6edddc08acff?w=600&auto=format&fit=crop&q=80" },
        { id: "rose_glass", name: "Pink Glass", hex: "#f472b6", imgUrl: "https://images.unsplash.com/photo-1536353284924-9240ccfc426e?w=600&auto=format&fit=crop&q=80" },
        { id: "matte_grey", name: "Matte Grey", hex: "#4b5563", imgUrl: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=600&auto=format&fit=crop&q=80" },
      ],
      starRatings: ["3", "5", "NA"],
      variants: [
        { id: "v1", name: "2024 year, 653 L", priceMultiplier: 1.0, mrpMultiplier: 1.458, note: "↓31% ₹1,21,000", discountLabel: "↓31%" },
        { id: "v2", name: "2023 year, 653 L", priceMultiplier: 0.927, mrpMultiplier: 1.35, note: "Available in other colours", discountLabel: "↓28%" },
        { id: "v3", name: "2024 year, 550 L", priceMultiplier: 0.843, mrpMultiplier: 1.35, note: "Available in other colours", discountLabel: "↓25%" },
      ],
      specs: [
        { label: "Cooling Technology", value: "Twin Cooling Plus & Multi Air Flow" },
        { label: "Compressor Warranty", value: "20 Years Digital Inverter Warranty" },
        { label: "Annual Energy Consumption", value: "240 Kilowatt Hours" },
        { label: "Door Open Alarm", value: "Yes (Smart WiFi Notification)" },
      ],
      hsnCode: "84182100",
      gstRate: "18%",
      emiStartsAt: 6916,
    };
  }

  if (category.includes("appliances") || name.includes("fryer") || name.includes("mixer") || name.includes("vacuum") || name.includes("cooktop")) {
    return {
      colors: [
        { id: "black_matte", name: "Matte Obsidian Black", hex: "#1f2937" },
        { id: "steel_silver", name: "Brushed Steel Silver", hex: "#94a3b8" },
        { id: "crimson_red", name: "Cherry Gloss Crimson", hex: "#e11d48" },
      ],
      starRatings: ["4.8 Star", "5 Star Energy", "Smart Inverter"],
      variants: [
        { id: "v1", name: "Standard Capacity Unit", priceMultiplier: 1.0, mrpMultiplier: 1.35, note: "Ready for immediate delivery", discountLabel: "↓26%" },
        { id: "v2", name: "Pro Plus Extended Capacity", priceMultiplier: 1.25, mrpMultiplier: 1.4, note: "Includes accessory bundle", discountLabel: "↓30%" },
      ],
      specs: [
        { label: "Power Rating", value: "2000W High-Efficiency Copper Coil" },
        { label: "Safety Cutoff", value: "Auto Thermal Overload Protection" },
        { label: "Warranty", value: "2 Years Comprehensive On-Site Warranty" },
        { label: "Certifications", value: "ISI Mark & BEE Energy Compliant" },
      ],
      hsnCode: "85166000",
      gstRate: "18%",
      emiStartsAt: 580,
    };
  }

  if (category.includes("electronics") || name.includes("smartphone") || name.includes("phone") || name.includes("tablet") || name.includes("buds")) {
    return {
      colors: [
        { id: "titanium_black", name: "Titanium Phantom Black", hex: "#0f172a" },
        { id: "ice_silver", name: "Ice Silver Glaze", hex: "#cbd5e1" },
        { id: "deep_navy", name: "Deep Cobalt Navy", hex: "#1e40af" },
        { id: "emerald_green", name: "Forest Emerald", hex: "#065f46" },
      ],
      starRatings: ["Flagship 5G", "AMOLED 120Hz", "Dolby Atmos"],
      variants: [
        { id: "v1", name: "12GB RAM + 256GB Storage", priceMultiplier: 1.0, mrpMultiplier: 1.25, note: "UFS 4.0 Super Speed" },
        { id: "v2", name: "16GB RAM + 512GB Storage", priceMultiplier: 1.18, mrpMultiplier: 1.3, note: "Ultimate Creator Edition" },
        { id: "v3", name: "8GB RAM + 128GB Storage", priceMultiplier: 0.88, mrpMultiplier: 1.2, note: "Daily Productivity" },
      ],
      specs: [
        { label: "Processor", value: "Octa-Core Snapdragon 8 Gen 3 Flagship" },
        { label: "Battery & Charging", value: "5000 mAh · 65W GaN Fast Charging" },
        { label: "Display", value: "6.78-inch Dynamic AMOLED 2X 120Hz" },
        { label: "Camera Setup", value: "200MP OIS Main + 50MP Periscope Telephoto" },
      ],
      hsnCode: "85171300",
      gstRate: "18%",
    };
  }

  if (category.includes("clothing") || category.includes("fashion") || category.includes("footwear")) {
    return {
      colors: [
        { id: "indigo", name: "Handloom Indigo", hex: "#312e81" },
        { id: "crimson", name: "Royal Crimson", hex: "#991b1b" },
        { id: "ivory", name: "Natural Raw Ivory", hex: "#fef3c7" },
        { id: "sage", name: "Earthy Sage", hex: "#065f46" },
      ],
      starRatings: ["100% Organic", "Handcrafted", "Azo-Free Dye"],
      variants: [
        { id: "v1", name: "Size M (Chest 38-40 in)", priceMultiplier: 1.0, mrpMultiplier: 1.3, note: "Regular Comfort Fit" },
        { id: "v2", name: "Size L (Chest 42-44 in)", priceMultiplier: 1.0, mrpMultiplier: 1.3, note: "Regular Comfort Fit" },
        { id: "v3", name: "Size XL (Chest 46-48 in)", priceMultiplier: 1.05, mrpMultiplier: 1.3, note: "Relaxed Fit" },
      ],
      specs: [
        { label: "Fabric Material", value: "100% Certified Organic Handspun Cotton" },
        { label: "Weave Style", value: "Chanderi Handloom with Zari Borders" },
        { label: "Care Instructions", value: "Hand Wash Cold or Gentle Machine Wash" },
        { label: "Origin", value: "Artisan Loom Collective, Pune Cluster" },
      ],
      hsnCode: "62041200",
      gstRate: "5%",
    };
  }

  return {
    colors: [
      { id: "standard", name: "Artisanal Original", hex: "#0f172a" },
      { id: "gold_edition", name: "Festive Gold Box", hex: "#d97706" },
      { id: "silver_pack", name: "Heritage Silver Pack", hex: "#64748b" },
    ],
    starRatings: ["FSSAI Certified", "100% Pure", "Same-Day Handover"],
    variants: [
      { id: "v1", name: "Standard Pack (500g)", priceMultiplier: 1.0, mrpMultiplier: 1.25, note: "Fresh Batch Packed Today" },
      { id: "v2", name: "Festive Family Pack (1.0 kg)", priceMultiplier: 1.85, mrpMultiplier: 2.2, note: "Includes Premium Gift Tin" },
      { id: "v3", name: "Tasting Sampler (250g)", priceMultiplier: 0.55, mrpMultiplier: 0.7, note: "Quick Sample Pack" },
    ],
    specs: [
      { label: "Purity Guarantee", value: "Zero Artificial Preservatives · 100% Pure Ingredients" },
      { label: "Shelf Life", value: "21 Days from Date of Packaging" },
      { label: "Seller", value: item.shop.name || "Verified Gate Merchant" },
      { label: "Delivery Mode", value: "Direct from Maker to Township Gate in 35 mins" },
    ],
    hsnCode: "21069099",
    gstRate: "5%",
  };
}

interface CartItem {
  product: Product;
  shop: Shop;
  qty: number;
  selectedColor?: string;
  selectedVariant?: string;
  configuredPrice?: number;
}

function MarketplaceInner() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("cat") || "All";
  const initialEventSlug = searchParams.get("event") || "All";
  const { state, events, placeOrder } = useMarket();
  const allLiveEvents = useMemo(
    () =>
      Array.from(
        new Map([...events, ...(state.customEvents || [])].map((ev) => [ev.id, ev])).values()
      ),
    [events, state.customEvents]
  );
  const featuredMarketEvent = allLiveEvents.find((e) => e.slug === initialEventSlug) || allLiveEvents.find((e) => e.slug.includes("amanora")) || allLiveEvents[0];
  const shops = allShops(state);

  const [selectedLocation, setSelectedLocation] = useState(TOWNSHIPS[0].name);
  const [selectedCat, setSelectedCat] = useState<string>(initialCat);
  const [selectedEventSlug, setSelectedEventSlug] = useState<string>(initialEventSlug);
  const [selectedShopId, setSelectedShopId] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc">("featured");

  // Cart State
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orderName, setOrderName] = useState(state.customer.name || state.account?.name || "");
  const [orderPhone, setOrderPhone] = useState(state.customer.phone || state.account?.phone || "");
  const [orderAddress, setOrderAddress] = useState(state.account?.address || "");
  const [orderNote, setOrderNote] = useState("");
  const [orderPlacing, setOrderPlacing] = useState(false);
  const [orderSuccessCard, setOrderSuccessCard] = useState<{ id: string; total: number; count: number; isFlea: boolean } | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<"home" | "flea">("home");

  // Product Configurator Modal State
  const [configProduct, setConfigProduct] = useState<(Product & { shop: Shop }) | null>(null);
  const [selectedColorId, setSelectedColorId] = useState<string>("");
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [selectedStarRating, setSelectedStarRating] = useState<string>("");

  // Aggregate all products
  const allProducts = useMemo(() => {
    return shops.flatMap((shop) =>
      productsFor(state, shop.id).map((p) => ({
        ...p,
        shop,
      }))
    );
  }, [shops, state]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    const activeEvent = selectedEventSlug === "All"
      ? null
      : allLiveEvents.find((e) => e.slug === selectedEventSlug) || null;
    const eventSellerNames = activeEvent
      ? new Set(activeEvent.roster.filter((r) => r.status === "confirmed").map((r) => r.businessName.toLowerCase()))
      : null;

    let list = allProducts.filter((p) => {
      const matchCat = matchesCategory(p, selectedCat);
      const matchShop = selectedShopId === "All" || p.shopId === selectedShopId;
      const matchEvent =
        !activeEvent ||
        (eventSellerNames && eventSellerNames.has(p.shop.name.toLowerCase())) ||
        p.shop.area.toLowerCase().includes(activeEvent.venue.area.toLowerCase());
      const matchLocation =
        selectedLocation === "All Townships" ||
        p.shop.area.toLowerCase().includes(selectedLocation.split(",")[0].trim().toLowerCase());
      const matchSearch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.detail.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.shop.name.toLowerCase().includes(searchQuery.toLowerCase());

      return matchCat && matchShop && matchEvent && matchLocation && matchSearch;
    });

    if (sortBy === "price_asc") list.sort((a, b) => a.price - b.price);
    if (sortBy === "price_desc") list.sort((a, b) => b.price - a.price);
    return list;
  }, [allProducts, allLiveEvents, selectedCat, selectedShopId, selectedEventSlug, selectedLocation, searchQuery, sortBy]);

  // Active configuration metrics
  const activeCustomization = configProduct ? getProductCustomization(configProduct) : null;
  const activeSelectedVariant = activeCustomization?.variants.find((v) => v.id === selectedVariantId) || activeCustomization?.variants[0];
  const activeSelectedColor = activeCustomization?.colors.find((c) => c.id === selectedColorId) || activeCustomization?.colors[0];

  const dynamicallyCalculatedPrice = useMemo(() => {
    if (!configProduct) return 0;
    const base = configProduct.price;
    const mult = activeSelectedVariant?.priceMultiplier || 1.0;
    return Math.round(base * mult);
  }, [configProduct, activeSelectedVariant]);

  const dynamicallyCalculatedMRP = useMemo(() => {
    if (!configProduct) return 0;
    const base = configProduct.price;
    const mult = (activeSelectedVariant?.priceMultiplier || 1.0) * (activeSelectedVariant?.mrpMultiplier || 1.3);
    return Math.round(base * mult);
  }, [configProduct, activeSelectedVariant]);

  function handleOpenConfigurator(product: Product & { shop: Shop }) {
    const spec = getProductCustomization(product);
    setConfigProduct(product);
    setSelectedColorId(spec.colors[0]?.id || "");
    setSelectedVariantId(spec.variants[0]?.id || "");
    setSelectedStarRating(spec.starRatings[0] || "");
  }

  function addConfiguredProductToCart() {
    if (!configProduct) return;
    const cartKey = `${configProduct.id}_${selectedColorId}_${selectedVariantId}`;
    setCart((prev) => {
      const current = prev[cartKey];
      const newQty = (current?.qty || 0) + 1;
      return {
        ...prev,
        [cartKey]: {
          product: configProduct,
          shop: configProduct.shop,
          qty: newQty,
          selectedColor: activeSelectedColor?.name,
          selectedVariant: activeSelectedVariant?.name,
          configuredPrice: dynamicallyCalculatedPrice,
        },
      };
    });
    setConfigProduct(null);
    setIsCartOpen(true);
  }

  const cartItemsList = useMemo(() => Object.values(cart), [cart]);
  const cartCount = useMemo(() => cartItemsList.reduce((sum, item) => sum + item.qty, 0), [cartItemsList]);
  const cartSubtotal = useMemo(() => cartItemsList.reduce((sum, item) => sum + (item.configuredPrice || item.product.price) * item.qty, 0), [cartItemsList]);

  // Checkout Handler
  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cartItemsList.length === 0) return;
    if (!orderPhone.trim()) {
      setCheckoutError("Please enter your 10-digit mobile number for order updates.");
      return;
    }
    setOrderPlacing(true);
    setCheckoutError(null);

    const shopGroups = new Map<string, CartItem[]>();
    for (const item of cartItemsList) {
      const sid = item.shop.id;
      if (!shopGroups.has(sid)) shopGroups.set(sid, []);
      shopGroups.get(sid)!.push(item);
    }

    const createdOrderIds: string[] = [];
    let firstError: string | null = null;
    for (const [shopId, items] of shopGroups.entries()) {
      const effectiveAddress =
        deliveryMode === "flea"
          ? `Pick up at Flea Stall (${items[0].shop.area || "Pune"})`
          : orderAddress;
      const effectiveNote =
        deliveryMode === "flea"
          ? `[Flea Pickup] ${orderNote || "Customer will collect from stall"}`.trim()
          : orderNote;
      const res = await placeOrder({
        shopId,
        lines: items.map((i) => ({
          productId: i.product.id,
          qty: i.qty,
          name: `${i.product.name} (${i.selectedColor || "Default"}, ${i.selectedVariant || "Std"})`,
          price: i.configuredPrice || i.product.price,
        })),
        address: effectiveAddress,
        area: items[0].shop.area,
        note: effectiveNote,
        name: orderName || "Customer",
        phone: orderPhone.trim(),
      });
      if (!res.ok) {
        firstError = res.message || "Could not place order.";
      } else if (typeof res.bookingId === "string" && res.bookingId) {
        createdOrderIds.push(res.bookingId);
      }
    }

    setOrderPlacing(false);
    if (firstError) {
      setCheckoutError(firstError);
      return;
    }
    if (createdOrderIds.length > 0) {
      setOrderSuccessCard({
        id: createdOrderIds[0],
        total: cartSubtotal,
        count: cartCount,
        isFlea: deliveryMode === "flea",
      });
      setCart({});
      setIsCartOpen(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans">

      {/* Top Blinkit-Style Sub-Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-4">

          <div className="flex items-center gap-3">
            <Link href="/" className={btnBackPill}>
              <ArrowLeftIcon />
              <span>Back to Home</span>
            </Link>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-1.5 text-xs text-slate-700">
              <IconMapPin className="w-3.5 h-3.5 text-[#E23744]" />
              <span className="font-bold">Delivering in 35 mins:</span>
              <span className="font-semibold text-slate-500">{selectedLocation}</span>
            </div>
          </div>

          {/* Search bar inside marketplace */}
          <div className="flex-1 max-w-md relative hidden sm:block">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products in this aisle..."
              className="w-full h-8.5 pl-8 pr-8 rounded-lg bg-slate-100 text-xs border border-slate-200 outline-none focus:bg-white focus:border-[#E23744]"
            />
            <svg className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <span>Bag</span>
              <span className="px-1.5 py-0.2 rounded-full bg-white text-[#E23744] text-[10px] font-black">{cartCount}</span>
            </button>
          </div>

        </div>
      </div>

      {/* Main Blinkit Layout: Sticky Left Sidebar + Right Products Grid */}
      <div className="max-w-7xl mx-auto px-4 py-4 flex gap-4 items-start">

        {/* Left Sidebar (Sticky Categories like Blinkit Image 2) */}
        <aside className="w-56 shrink-0 bg-white rounded-2xl border border-slate-200 p-2 shadow-2xs sticky top-14 max-h-[85vh] overflow-y-auto scrollbar-none hidden md:block">
          <div className="p-2 border-b border-slate-100 mb-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">MARKETPLACE AISLES</span>
          </div>

          <div className="space-y-1">
            {SIDEBAR_CATEGORIES.map((cat) => {
              const active = selectedCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCat(cat.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition cursor-pointer ${active
                    ? "bg-red-50 text-[#E23744] font-black border-l-4 border-[#E23744] shadow-2xs"
                    : "text-slate-700 hover:bg-slate-50 font-semibold"
                    }`}
                >
                  <span className={active ? "text-[#E23744]" : "text-slate-400"}>{cat.icon}</span>
                  <span className="truncate">{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Filter by Event / Expo / Flea Market */}
          <div className="p-2 border-t border-slate-100 mt-3 pt-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1.5">SHOP BY EVENT / EXPO</span>
            <select
              value={selectedEventSlug}
              onChange={(e) => setSelectedEventSlug(e.target.value)}
              className="w-full text-[11px] font-bold p-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none cursor-pointer"
            >
              <option value="All">All Storefront Products</option>
              {allLiveEvents.map((ev) => (
                <option key={ev.id} value={ev.slug}>{ev.title} ({ev.venue.area})</option>
              ))}
            </select>
          </div>

          {/* Filter by Stall / Merchant */}
          <div className="p-2 border-t border-slate-100 mt-3 pt-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1.5">VERIFIED LOCAL STALLS</span>
            <select
              value={selectedShopId}
              onChange={(e) => setSelectedShopId(e.target.value)}
              className="w-full text-[11px] font-bold p-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none cursor-pointer"
            >
              <option value="All">All Stalls &amp; Boutiques</option>
              {shops.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.area})</option>
              ))}
            </select>
          </div>
        </aside>

        {/* Right Main Grid Area */}
        <main className="flex-1 bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-4">

          {/* Aisle Top Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black text-slate-900">
                  {selectedCat === "All" ? "All Marketplace Products" : `${selectedCat} Aisle`}
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black border border-emerald-200">
                  ⚡ 35 MINS GATE HANDOVER
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Showing {filteredProducts.length} items from direct neighborhood stallers and local boutiques
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="font-bold text-xs p-1.5 rounded-lg border border-slate-200 bg-slate-50 outline-none cursor-pointer"
              >
                <option value="featured">Featured &amp; Bestselling</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Products Grid (Like Blinkit Image 2: Clean, compact 5-column grid) */}
          {filteredProducts.length === 0 ? (
            <div className="text-center py-16 space-y-2">
              <p className="text-slate-600 font-semibold text-sm">No items found in this category.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCat("All");
                  setSelectedShopId("All");
                  setSearchQuery("");
                }}
                className="px-4 py-2 rounded-xl bg-[#E23744] text-white font-bold text-xs"
              >
                View All Items
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {filteredProducts.map((item, idx) => {
                const imgUrl = productImage(item.category || item.shop.category, item.id, item.image);
                const originalPrice = Math.round(item.price * 1.25);
                const discountPercent = Math.round(((originalPrice - item.price) / originalPrice) * 100);

                return (
                  <div
                    key={item.id}
                    onClick={() => handleOpenConfigurator(item)}
                    className="group rounded-xl border border-slate-200/90 bg-white p-2.5 shadow-2xs hover:shadow-md hover:border-[#E23744]/40 transition-all flex flex-col justify-between cursor-pointer"
                  >
                    <div>
                      {/* Product Image */}
                      <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-slate-50 border border-slate-100">
                        <img
                          src={imgUrl}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute top-1 left-1 rounded bg-[#E23744] text-white px-1.5 py-0.2 text-[8px] font-black">
                          {discountPercent}% OFF
                        </span>
                        <span className="absolute top-1 right-1 rounded bg-white/95 text-slate-800 px-1 py-0.2 text-[8px] font-black border border-slate-200 flex items-center gap-0.5">
                          <IconLightning className="w-2.5 h-2.5 text-[#E23744]" />
                          <span>35m</span>
                        </span>
                      </div>

                      {/* Info */}
                      <div className="mt-2 space-y-0.5">
                        {/* Store Link with direct website indicator */}
                        <div className="flex items-center justify-between text-[10px]">
                          <Link
                            href={`/shops/${item.shop.slug}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-slate-500 hover:text-[#E23744] font-semibold truncate max-w-[80%] flex items-center gap-0.5"
                            title={`Visit ${item.shop.name}'s Website`}
                          >
                            <span>{item.shop.name}</span>
                            <IconBadgeCheck className="w-2.5 h-2.5 text-blue-500 shrink-0" />
                          </Link>
                          <span className="text-slate-400 text-[9px]">{item.shop.area}</span>
                        </div>

                        <h4 className="font-extrabold text-xs text-slate-900 line-clamp-1 leading-snug group-hover:text-[#E23744] transition">
                          {item.name}
                        </h4>

                        {/* SEEN AT THE FLEA BADGE & PHYSICAL BOOTH LOCATOR */}
                        {featuredMarketEvent ? (
                          <div className="flex items-center justify-between gap-1 bg-amber-50/90 border border-amber-200/80 rounded-md px-1.5 py-0.5 text-[9px] text-amber-950 font-bold">
                            <span className="flex items-center gap-1 truncate">
                              <span>🎪</span>
                              <span className="truncate">{featuredMarketEvent.venue.area} Flea · Booth A-0{((idx % 8) + 1)}</span>
                            </span>
                            <Link
                              href={`/events/${featuredMarketEvent.slug}/map?search=${encodeURIComponent(item.name)}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-[#E23744] hover:underline font-black shrink-0"
                              title="Locate booth on CAD map"
                            >
                              Map 📍
                            </Link>
                          </div>
                        ) : null}

                        <div className="flex items-center gap-1 text-[9px] text-slate-400">
                          <span className="text-amber-600 font-bold">★ 4.8</span>
                          <span>· Open-box check</span>
                        </div>
                      </div>
                    </div>

                    {/* Pricing & Add */}
                    <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                      <div>
                        <span className="font-black text-xs sm:text-sm text-slate-900 block">{inr(item.price)}</span>
                        <span className="text-[9px] text-slate-400 line-through">{inr(originalPrice)}</span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenConfigurator(item);
                        }}
                        className="py-1 px-2.5 rounded-lg bg-slate-900 hover:bg-[#E23744] text-white text-[10px] font-bold shadow-2xs transition active:scale-95 cursor-pointer"
                      >
                        + ADD
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </main>
      </div>

      {/* Product Configurator Modal */}
      {configProduct && activeCustomization && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-7 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3 gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-[#E23744] uppercase tracking-wider">{configProduct.shop.category}</span>
                  <span className="text-slate-300">•</span>
                  <Link href={`/shops/${configProduct.shop.slug}`} className="text-slate-500 hover:text-[#E23744] font-semibold flex items-center gap-1">
                    <span>Visit {configProduct.shop.name} Website</span>
                    <IconBadgeCheck className="w-3.5 h-3.5 text-blue-500" />
                  </Link>
                </div>
                <h3 className="text-lg font-black text-slate-900 mt-0.5">{configProduct.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setConfigProduct(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Split Modal Body */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
              {/* Product Image */}
              <div className="sm:col-span-5">
                <div className="relative aspect-square rounded-2xl overflow-hidden bg-slate-50 border border-slate-200">
                  <img
                    src={activeSelectedColor?.imgUrl || productImage(configProduct.category || configProduct.shop.category, configProduct.id, configProduct.image)}
                    alt={configProduct.name}
                    className="w-full h-full object-cover transition-all duration-300"
                  />
                  <span className="absolute bottom-2 left-2 right-2 p-1.5 rounded-lg bg-white/95 text-[10px] font-bold text-slate-800 flex items-center justify-between border border-slate-200">
                    <span>{activeSelectedColor?.name}</span>
                    <span className="w-3 h-3 rounded-full border border-slate-300" style={{ backgroundColor: activeSelectedColor?.hex }} />
                  </span>
                </div>
              </div>

              {/* Controls */}
              <div className="sm:col-span-7 space-y-3">
                {/* Colors with thumbnail support */}
                <div className="space-y-1">
                  <span className="font-bold text-xs text-slate-700 block">Selected Color: <strong>{activeSelectedColor?.name}</strong></span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {activeCustomization.colors.map((c) => {
                      const isSelected = selectedColorId === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedColorId(c.id)}
                          className={`flex flex-col items-center p-1 rounded-xl border text-center transition cursor-pointer ${isSelected ? "border-slate-900 ring-2 ring-slate-900 bg-slate-50" : "border-slate-200 bg-white hover:border-slate-300"
                            }`}
                        >
                          {c.imgUrl ? (
                            <div className="w-full aspect-square rounded-lg overflow-hidden bg-slate-100 border border-slate-200 mb-0.5">
                              <img src={c.imgUrl} alt={c.name} className="w-full h-full object-cover" />
                            </div>
                          ) : (
                            <span className="w-6 h-6 rounded-md border border-slate-300 shadow-2xs mb-0.5" style={{ backgroundColor: c.hex }} />
                          )}
                          <span className="text-[9px] font-bold text-slate-800 truncate w-full">{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Star Rating */}
                <div className="space-y-1">
                  <span className="font-bold text-xs text-slate-700 block">Star Rating / Grade:</span>
                  <div className="flex items-center gap-1.5">
                    {activeCustomization.starRatings.map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => setSelectedStarRating(rating)}
                        className={`px-3 py-1 rounded-lg border text-xs font-bold transition cursor-pointer ${selectedStarRating === rating ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700"
                          }`}
                      >
                        {rating}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Variants */}
                <div className="space-y-1">
                  <span className="font-bold text-xs text-slate-700 block">Select Variant / Model:</span>
                  <div className="space-y-1.5">
                    {activeCustomization.variants.map((v) => {
                      const isSelected = selectedVariantId === v.id;
                      const varPrice = Math.round(configProduct.price * v.priceMultiplier);
                      return (
                        <div
                          key={v.id}
                          onClick={() => setSelectedVariantId(v.id)}
                          className={`p-2 rounded-xl border transition cursor-pointer flex items-center justify-between ${isSelected ? "border-slate-900 ring-1 ring-slate-900 bg-slate-50" : "border-slate-200 bg-white"
                            }`}
                        >
                          <div>
                            <span className="font-black text-xs text-slate-900 block">{v.name}</span>
                            <span className="text-[10px] text-slate-500">{v.note}</span>
                          </div>
                          <span className="font-black text-xs text-slate-900">{inr(varPrice)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xl font-black text-slate-900">{inr(dynamicallyCalculatedPrice)}</span>
                <span className="text-xs text-slate-400 line-through ml-2">{inr(dynamicallyCalculatedMRP)}</span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`https://wa.me/919820011223?text=Hi!%20I%20am%20looking%20at%20${encodeURIComponent(configProduct.name)}%20(${encodeURIComponent(activeSelectedColor?.name || "")})%20from%20${encodeURIComponent(configProduct.shop.name)}.%20Can%20I%20order%20directly%20or%20pick%20it%20up%20at%20your%20flea%20stall?`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition flex items-center gap-1.5 shadow-md"
                  title="Order or inquire on WhatsApp directly with maker"
                >
                  <span>💬</span>
                  <span>WhatsApp Maker</span>
                </a>
                <button
                  type="button"
                  onClick={addConfiguredProductToCart}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-bold text-xs transition cursor-pointer"
                >
                  Buy with EMI
                </button>
                <button
                  type="button"
                  onClick={addConfiguredProductToCart}
                  className="px-6 py-2.5 rounded-xl bg-[#FBBF24] hover:bg-[#F59E0B] text-slate-950 font-black text-xs shadow-md transition cursor-pointer"
                >
                  Buy now at {inr(dynamicallyCalculatedPrice)}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs transition">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-white text-slate-900 flex items-center justify-between">
              <h3 className="font-bold text-base">Your Bag ({cartCount} items)</h3>
              <button type="button" onClick={() => setIsCartOpen(false)} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center cursor-pointer">✕</button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cartItemsList.length === 0 ? (
                <p className="text-center text-slate-500 text-xs py-10">Your bag is empty.</p>
              ) : (
                cartItemsList.map((item, idx) => (
                  <div key={idx} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[#E23744] font-bold block">{item.shop.name}</span>
                      <strong className="text-slate-900">{item.product.name}</strong>
                      <span className="text-[10px] text-slate-500 block">{item.selectedColor} · {item.selectedVariant}</span>
                      <span className="font-bold text-slate-900">{inr((item.configuredPrice || item.product.price) * item.qty)}</span>
                    </div>
                    <span className="px-2 py-1 bg-slate-100 rounded font-bold">{item.qty}</span>
                  </div>
                ))
              )}
            </div>

            {cartItemsList.length > 0 && (
              <div className="p-4 border-t border-slate-200 space-y-3">
                {/* Delivery Mode Selector */}
                <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                  <span className="font-bold text-slate-700 block text-[10px] uppercase tracking-wider">Fulfillment Method</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDeliveryMode("home")}
                      className={`inline-flex items-center gap-1.5 p-2 rounded-xl text-left border font-bold text-[11px] transition cursor-pointer ${deliveryMode === "home" ? "bg-white border-[#E23744] text-[#E23744] ring-1 ring-[#E23744] shadow-2xs" : "border-slate-200 text-slate-600 hover:bg-white"
                        }`}
                    >
                      <TruckIcon className="h-4 w-4" />
                      <span>35m Home Gate</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryMode("flea")}
                      className={`inline-flex items-center gap-1.5 p-2 rounded-xl text-left border font-bold text-[11px] transition cursor-pointer ${deliveryMode === "flea" ? "bg-white border-[#E23744] text-[#E23744] ring-1 ring-[#E23744] shadow-2xs" : "border-slate-200 text-slate-600 hover:bg-white"
                        }`}
                    >
                      <StorefrontIcon className="h-4 w-4" />
                      <span>Pick up at Flea (Free)</span>
                    </button>
                  </div>
                </div>

                {checkoutError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-[#C81E2B] flex items-center justify-between gap-2">
                    <span>{checkoutError}</span>
                    {checkoutError.toLowerCase().includes("log in") && (
                      <Link href="/login?next=/marketplace" className="underline font-bold shrink-0">
                        Log in →
                      </Link>
                    )}
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm">
                  <span>Total Amount</span>
                  <span>{inr(cartSubtotal)}</span>
                </div>
                <button
                  type="button"
                  disabled={orderPlacing}
                  onClick={handleCheckout}
                  className="w-full py-2.5 rounded-xl bg-[#E23744] text-white font-bold text-xs shadow-md"
                >
                  {orderPlacing
                    ? "Placing..."
                    : deliveryMode === "flea"
                      ? `Reserve for Flea Pickup (${inr(cartSubtotal)})`
                      : `Place 35m Gate Order (${inr(cartSubtotal)})`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Order Confirmed Modal */}
      {orderSuccessCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-3 border border-[#ECE5D8] shadow-xl">
            <h3 className="text-lg font-black text-slate-900">Order Placed!</h3>
            <p className="text-xs text-slate-600">
              {orderSuccessCard.isFlea
                ? "Reserved for Flea Stall Pickup (Free). Show your Order ID or E-Receipt at the stall."
                : "Dispatched from neighborhood stalls. Arriving in 35 mins at your gate."}
            </p>
            <div className="p-2.5 bg-[#FCF7EF] border border-[#ECE5D8] rounded-xl text-xs font-mono font-bold text-[#0F172A]">
              Order ID: {orderSuccessCard.id}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href={`/receipts/${orderSuccessCard.id}`}
                className="py-2.5 px-3 bg-[#E23744] hover:bg-[#C81E2B] text-white rounded-xl text-xs font-bold"
              >
                View Receipt &amp; QR
              </Link>
              <Link
                href="/orders"
                className="py-2.5 px-3 border border-[#ECE5D8] bg-[#FCF7EF] text-[#0F172A] rounded-xl text-xs font-bold"
              >
                All Orders
              </Link>
            </div>
            <button type="button" onClick={() => setOrderSuccessCard(null)} className="w-full py-2 bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer">
              Done
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-xs text-slate-500">Loading Marketplace Aisles...</div>}>
      <MarketplaceInner />
    </Suspense>
  );
}
