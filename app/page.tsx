"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useMarket } from "@/components/market-provider";
import { BrandLogo } from "@/components/brand-logo";
import { ProfileMenu } from "@/components/profile-menu";
import { SvgQrCode } from "@/components/gate-access-scanner";
import { EnterpriseSuiteExplorer } from "@/components/enterprise-suite-explorer";
import { ArrowRightIcon, Note, btnForwardLink, btnSecondary, btnOlive } from "@/components/ui";
import { kolkataToday } from "@/lib/dates";
import { inr, whenLabel } from "@/lib/format";
import { productImage } from "@/lib/media";
import { allShops, productsFor, reviewScore } from "@/lib/shops";
import { seatsLeft } from "@/lib/inventory";
import { type MarketEvent, type Product, type Shop } from "@/lib/types";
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
  IconTicketPass,
  IconCheckCircle,
  IconStarRating,
  IconMobile,
  IconFootwear,
  IconBooks,
  IconAppliances,
  IconStore,
  IconBadgeCheck,
  IconReceipt,
  IconChartBar,
  IconUsers,
  IconCube,
  IconPalette,
  IconBuilding,
  IconCalendar,
  IconMapPin,
} from "@/components/standard-icons";

export const TOWNSHIPS = [
  { name: "Hadapsar, Pune", pin: "411028", gate: "South Gate 1" },
  { name: "Magarpatta City", pin: "411013", gate: "Main Plaza Gate" },
  { name: "Amanora Park Town", pin: "411028", gate: "Tower 4 & 5 Gate" },
  { name: "Viman Nagar", pin: "411014", gate: "Symbiosis Gate" },
  { name: "Kharadi", pin: "411014", gate: "EON IT Park Gate" },
  { name: "Kothrud", pin: "411038", gate: "Paud Road Gate" },
  { name: "Baner", pin: "411045", gate: "High Street Gate" },
  { name: "Kalyani Nagar", pin: "411006", gate: "Joggers Park Gate" },
];

export const CATEGORY_ITEMS = [
  { id: "All", label: "All Items", icon: <IconAllItems className="w-4 h-4" /> },
  { id: "Mobiles", label: "Mobiles & Tech", icon: <IconMobile className="w-4 h-4" /> },
  { id: "Fashion", label: "Ethnic Wear", icon: <IconFashion className="w-4 h-4" /> },
  { id: "Footwear", label: "Shoes & Kicks", icon: <IconFootwear className="w-4 h-4" /> },
  { id: "Electronics", label: "Electronics", icon: <IconElectronics className="w-4 h-4" /> },
  { id: "Appliances", label: "Appliances", icon: <IconAppliances className="w-4 h-4" /> },
  { id: "Books", label: "Books & Pens", icon: <IconBooks className="w-4 h-4" /> },
  { id: "Home and Furniture", label: "Home Decor", icon: <IconHome className="w-4 h-4" /> },
  { id: "Grocery", label: "Organic Pantry", icon: <IconGrocery className="w-4 h-4" /> },
  { id: "Jewellery", label: "925 Pure Silver", icon: <IconJewellery className="w-4 h-4" /> },
  { id: "Sports and Fitness", label: "Fitness & Gym", icon: <IconSports className="w-4 h-4" /> },
  { id: "Beauty and Personal Care", label: "Clean Beauty", icon: <IconBeauty className="w-4 h-4" /> },
  { id: "Chocolates", label: "Artisan Sweets", icon: <IconChocolates className="w-4 h-4" /> },
  { id: "Plants", label: "Botanicals", icon: <IconPlants className="w-4 h-4" /> },
];

export const STORE_SECTIONS = [
  {
    id: "Mobiles",
    title: "Mobiles, Tablets & Audio Tech",
    subtitle: "5G Flagships, AMOLED Tablets, ANC Earbuds & GaN Chargers",
    icon: <IconMobile className="w-4 h-4 text-[#E23744]" />,
    badge: "Official Tech Hub",
  },
  {
    id: "Appliances",
    title: "Refrigerators, Living & Kitchen Appliances",
    subtitle: "Frost-Free Inverter Refrigerators, Digital Air Fryers & Mixer Grinders",
    icon: <IconAppliances className="w-4 h-4 text-[#E23744]" />,
    badge: "Up to 40% Off",
  },
  {
    id: "Fashion",
    title: "Handcrafted Fashion & Ethnic Wear",
    subtitle: "Pure Cotton Kurtas, Handloom Dress Sets & Handwoven Silks",
    icon: <IconFashion className="w-4 h-4 text-[#E23744]" />,
    badge: "Artisan Makers",
  },
  {
    id: "Footwear",
    title: "Footwear, Kicks & Formals",
    subtitle: "Ultralight Running Shoes, Italian Leather Derbys & Streetwear Sneakers",
    icon: <IconFootwear className="w-4 h-4 text-[#E23744]" />,
    badge: "Trending Kicks",
  },
  {
    id: "Books",
    title: "Bestselling Books & Fine Stationery",
    subtitle: "Hardcover Bestsellers, Leatherette Planners & Archival Fountain Pens",
    icon: <IconBooks className="w-4 h-4 text-[#E23744]" />,
    badge: "Reader's Choice",
  },
  {
    id: "Grocery",
    title: "Organic Staples & Daily Pantry",
    subtitle: "Aged Basmati, Cold-Pressed Mustard Oil, Jumbo Almonds & Forest Honey",
    icon: <IconGrocery className="w-4 h-4 text-[#E23744]" />,
    badge: "100% Certified Pure",
  },
  {
    id: "Jewellery",
    title: "BIS Hallmarked 925 Pure Silver",
    subtitle: "Sparkle Tennis Bracelets, Solitaire Pendants & Kundan Jhumkas",
    icon: <IconJewellery className="w-4 h-4 text-[#E23744]" />,
    badge: "Certified Authenticity",
  },
  {
    id: "Sports and Fitness",
    title: "Sporting Gear & Performance Fitness",
    subtitle: "Anti-Tear Yoga Mats, Hex Dumbbells & Willow Cricket Bats",
    icon: <IconSports className="w-4 h-4 text-[#E23744]" />,
    badge: "Tournament Grade",
  },
  {
    id: "Beauty and Personal Care",
    title: "Clean Skincare & Dermat Care",
    subtitle: "15% Vitamin C Glow Serums, Broad Spectrum SPF 50 & Hair Blends",
    icon: <IconBeauty className="w-4 h-4 text-[#E23744]" />,
    badge: "Dermat Approved",
  },
  {
    id: "Chocolates",
    title: "Artisanal Confections & Fresh Boxes",
    subtitle: "Fresh Kaju Katli Boxes, Dark Cocoa Almond Bark & Hampers",
    icon: <IconChocolates className="w-4 h-4 text-[#E23744]" />,
    badge: "Fresh Batch Today",
  },
  {
    id: "Home food",
    title: "Authentic Regional Meals & Tiffins",
    subtitle: "Homestyle Maharashtrian Veg Thalis, Hot Puran Poli & Evening Deliveries",
    icon: <IconFood className="w-4 h-4 text-[#E23744]" />,
    badge: "FSSAI Registered",
  },
  {
    id: "Plants",
    title: "Rare Botanicals, Pots & Terrariums",
    subtitle: "Air-Purifying Money Plants, Succulent Trio Sets & Ceramic Pots",
    icon: <IconPlants className="w-4 h-4 text-[#E23744]" />,
    badge: "Greenery Direct",
  },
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

// Rich Product Customization & Configuration Metadata (Refrigerator / Electronics / Fashion / Goods)
interface ProductCustomizationSpec {
  colors: { id: string; name: string; hex: string; bgClass: string; imgUrl?: string }[];
  starRatings: string[];
  variants: { id: string; name: string; capacity?: string; priceMultiplier: number; mrpMultiplier: number; note: string; discountLabel?: string }[];
  specs: { label: string; value: string }[];
  hsnCode: string;
  gstRate: string;
  emiStartsAt?: number;
}

function getProductCustomization(item: Product & { shop: Shop }): ProductCustomizationSpec {
  const name = item.name.toLowerCase();
  const category = (item.category || item.shop.category).toLowerCase();

  if (name.includes("refrigerator") || name.includes("freez")) {
    return {
      colors: [
        { id: "black_doi", name: "Black DOI", hex: "#1f2937", bgClass: "bg-slate-800", imgUrl: "https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=600&auto=format&fit=crop&q=80" },
        { id: "bespoke_blue", name: "Bespoke AI Blue", hex: "#1e3a8a", bgClass: "bg-blue-900", imgUrl: "https://images.unsplash.com/photo-1584992236310-6edddc08acff?w=600&auto=format&fit=crop&q=80" },
        { id: "rose_glass", name: "Pink Glass", hex: "#f472b6", bgClass: "bg-pink-400", imgUrl: "https://images.unsplash.com/photo-1536353284924-9240ccfc426e?w=600&auto=format&fit=crop&q=80" },
        { id: "matte_grey", name: "Matte Grey", hex: "#4b5563", bgClass: "bg-slate-600", imgUrl: "https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=600&auto=format&fit=crop&q=80" },
      ],
      starRatings: ["3", "5", "NA"],
      variants: [
        { id: "v1", name: "2024 year, 653 L", capacity: "653 Liters", priceMultiplier: 1.0, mrpMultiplier: 1.458, note: "↓31% ₹1,21,000", discountLabel: "↓31%" },
        { id: "v2", name: "2023 year, 653 L", capacity: "653 Liters", priceMultiplier: 0.927, mrpMultiplier: 1.35, note: "Available in other colours", discountLabel: "↓28%" },
        { id: "v3", name: "2024 year, 550 L", capacity: "550 Liters", priceMultiplier: 0.843, mrpMultiplier: 1.35, note: "Available in other colours", discountLabel: "↓25%" },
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
        { id: "black_matte", name: "Matte Obsidian Black", hex: "#1f2937", bgClass: "bg-slate-800" },
        { id: "steel_silver", name: "Brushed Steel Silver", hex: "#94a3b8", bgClass: "bg-slate-400" },
        { id: "crimson_red", name: "Cherry Gloss Crimson", hex: "#e11d48", bgClass: "bg-rose-600" },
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
        { id: "titanium_black", name: "Titanium Phantom Black", hex: "#0f172a", bgClass: "bg-slate-900" },
        { id: "ice_silver", name: "Ice Silver Glaze", hex: "#cbd5e1", bgClass: "bg-slate-300" },
        { id: "deep_navy", name: "Deep Cobalt Navy", hex: "#1e40af", bgClass: "bg-blue-800" },
        { id: "emerald_green", name: "Forest Emerald", hex: "#065f46", bgClass: "bg-emerald-800" },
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
        { id: "indigo", name: "Handloom Indigo", hex: "#312e81", bgClass: "bg-indigo-900" },
        { id: "crimson", name: "Royal Crimson", hex: "#991b1b", bgClass: "bg-red-800" },
        { id: "ivory", name: "Natural Raw Ivory", hex: "#fef3c7", bgClass: "bg-amber-100" },
        { id: "sage", name: "Earthy Sage", hex: "#065f46", bgClass: "bg-emerald-900" },
      ],
      starRatings: ["100% Organic", "Handcrafted", "Azo-Free Dye"],
      variants: [
        { id: "v1", name: "Size M (Chest 38-40 in)", priceMultiplier: 1.0, mrpMultiplier: 1.3, note: "Regular Comfort Fit" },
        { id: "v2", name: "Size L (Chest 42-44 in)", priceMultiplier: 1.0, mrpMultiplier: 1.3, note: "Regular Comfort Fit" },
        { id: "v3", name: "Size XL (Chest 46-48 in)", priceMultiplier: 1.05, mrpMultiplier: 1.3, note: "Relaxed Fit" },
        { id: "v4", name: "Custom Tailored Set", priceMultiplier: 1.25, mrpMultiplier: 1.4, note: "Bespoke Society Fitting" },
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

  // Default Standard Goods Customization
  return {
    colors: [
      { id: "standard", name: "Artisanal Original", hex: "#0f172a", bgClass: "bg-slate-900" },
      { id: "gold_edition", name: "Festive Gold Box", hex: "#d97706", bgClass: "bg-amber-600" },
      { id: "silver_pack", name: "Heritage Silver Pack", hex: "#64748b", bgClass: "bg-slate-500" },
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
      { label: "Certification", value: item.shop.name || "Verified Gate Merchant" },
      { label: "Delivery Mode", value: "Direct from Maker to Township Gate in 35 mins" },
    ],
    hsnCode: "21069099",
    gstRate: "5%",
  };
}

// Space-Efficient, High-Density Product Card
function CompactProductCard({
  item,
  qtyInCart,
  ratingLabel,
  reviewCount,
  onOpenConfigurator,
}: {
  item: Product & { shop: Shop };
  qtyInCart: number;
  ratingLabel?: string;
  reviewCount?: number;
  onOpenConfigurator: () => void;
}) {
  const imgUrl = productImage(item.shop.category, item.id);
  const originalPrice = Math.round(item.price * 1.25);
  const discountPercent = Math.round(((originalPrice - item.price) / originalPrice) * 100);
  const savingsAmount = originalPrice - item.price;

  return (
    <div
      onClick={onOpenConfigurator}
      className="group rounded-xl border border-slate-200/90 bg-white p-2.5 sm:p-3 shadow-2xs hover:shadow-lg hover:border-[#E23744]/40 transition-all duration-200 flex flex-col justify-between cursor-pointer"
    >
      <div>
        {/* Compact Product Image */}
        <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden bg-slate-50 border border-slate-100">
          <img
            src={imgUrl}
            alt={item.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />

          {/* Discount badge */}
          <span className="absolute top-1.5 left-1.5 rounded bg-[#E23744] text-white px-1.5 py-0.5 text-[9px] font-black tracking-wide shadow-xs">
            {discountPercent}% OFF
          </span>

          {/* Express delivery tag */}
          <span className="absolute top-1.5 right-1.5 rounded bg-white/95 text-slate-800 border border-slate-200 px-1 py-0.5 text-[8px] font-black shadow-xs flex items-center gap-0.5 backdrop-blur-xs">
            <IconLightning className="w-2.5 h-2.5 text-[#E23744]" />
            <span>35m Gate</span>
          </span>
        </div>

        {/* Product Meta */}
        <div className="mt-2 space-y-1">
          {/* Shop Name & Area */}
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-slate-500 font-semibold truncate max-w-[70%] flex items-center gap-0.5">
              <span>{item.shop.name}</span>
              <IconBadgeCheck className="w-2.5 h-2.5 text-blue-500 shrink-0" />
            </span>
            <span className="text-slate-400 font-medium text-[9px] truncate">
              {item.shop.area}
            </span>
          </div>

          {/* Title */}
          <h4 className="font-extrabold text-xs text-slate-900 line-clamp-1 leading-snug group-hover:text-[#E23744] transition">
            {item.name}
          </h4>

          {/* Rating */}
          <div className="flex items-center gap-1">
            <div className="inline-flex items-center gap-0.5 font-bold text-[9px] text-amber-800 bg-amber-50 px-1 py-0.2 rounded border border-amber-200/80">
              <IconStarRating className="w-2.5 h-2.5 text-amber-500" />
              <span>{ratingLabel || "New"}</span>
            </div>
            <span className="text-[9px] text-slate-400 font-medium truncate">
              {reviewCount ? `(${reviewCount} verified)` : "(Verified seller)"}
            </span>
          </div>
        </div>
      </div>

      {/* Pricing & Configure Action Row */}
      <div className="mt-2.5 pt-2 border-t border-slate-100">
        <div className="flex items-baseline justify-between gap-1 mb-1.5">
          <div className="flex items-baseline gap-1">
            <span className="font-black text-xs sm:text-sm text-slate-900">{inr(item.price)}</span>
            <span className="text-[10px] text-slate-400 line-through">{inr(originalPrice)}</span>
          </div>
          <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1 py-0.2 rounded border border-emerald-100">
            Save {inr(savingsAmount)}
          </span>
        </div>

        {/* View Options / Configure Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenConfigurator();
          }}
          className="w-full py-1.5 rounded-lg bg-slate-900 hover:bg-[#E23744] text-white text-[11px] font-bold shadow-2xs transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-1"
        >
          <span>Configure &amp; Buy</span>
          <span className="text-[10px]">→</span>
        </button>
      </div>
    </div>
  );
}

interface CartItem {
  product: Product;
  shop: Shop;
  qty: number;
  selectedColor?: string;
  selectedVariant?: string;
  configuredPrice?: number;
}

export default function HomePage() {
  const { events, state, placeOrder, savePayoutConfig } = useMarket();
  const shops = allShops(state);
  const today = kolkataToday();

  // Search & Township filters
  const [selectedLocation, setSelectedLocation] = useState(TOWNSHIPS[2].name);
  const [selectedCat, setSelectedCat] = useState<string>("All");
  const [eventVenueFilter, setEventVenueFilter] = useState<"all" | "mall_society" | "lawn_live" | "corporate">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc">("featured");
  const [feedback, setFeedback] = useState<string | null>(null);

  // E-Commerce Cart & Slide-Over Drawer State
  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orderName, setOrderName] = useState(state.customer.name || state.account?.name || "");
  const [orderPhone, setOrderPhone] = useState(state.customer.phone || state.account?.phone || "");
  const [orderAddress, setOrderAddress] = useState(state.account?.address || "");
  const [orderNote, setOrderNote] = useState("");
  const [orderPlacing, setOrderPlacing] = useState(false);
  const [orderSuccessCard, setOrderSuccessCard] = useState<{
    id: string;
    total: number;
    count: number;
    customerName: string;
  } | null>(null);

  // Rich Interactive Product Configurator Modal State (Refrigerator / Mobiles / Fashion / Groceries)
  const [configProduct, setConfigProduct] = useState<(Product & { shop: Shop }) | null>(null);
  const [selectedColorId, setSelectedColorId] = useState<string>("");
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [selectedStarRating, setSelectedStarRating] = useState<string>("");

  // Business Payment, GST Invoicing & Financial Settlement Hub State
  const [isPaymentHubOpen, setIsPaymentHubOpen] = useState(false);
  const [merchantUpi, setMerchantUpi] = useState("nexus.mobiles@okhdfcbank");
  const [merchantGstin, setMerchantGstin] = useState("27AAACG0124M1Z5");
  const [merchantBankAcc, setMerchantBankAcc] = useState("50200084920192");
  const [merchantIfsc, setMerchantIfsc] = useState("HDFC0001824");
  const [merchantLegalName, setMerchantLegalName] = useState("Nexus Mobiles & Retail Tech LLP");
  const [settlementSuccess, setSettlementSuccess] = useState(false);
  const [settlementError, setSettlementError] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  useEffect(() => {
    const saved = state.shop?.payoutConfig || state.account?.payoutConfig;
    if (!saved) return;
    if (saved.legalName) setMerchantLegalName(saved.legalName);
    if (saved.upiId) setMerchantUpi(saved.upiId);
    if (saved.bankAccount) setMerchantBankAcc(saved.bankAccount);
    if (saved.ifsc) setMerchantIfsc(saved.ifsc);
    if (saved.gstin) setMerchantGstin(saved.gstin);
  }, [state.shop?.payoutConfig, state.account?.payoutConfig]);

  const handleCopyMerchantUpi = () => {
    try {
      void navigator.clipboard?.writeText(merchantUpi);
    } catch {
      /* ignore clipboard fallback */
    }
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 1800);
  };

  const handleDownloadSampleGstr = () => {
    const csv = [
      "GSTIN,Legal Name,Invoice No,HSN/SAC,Taxable Value (INR),CGST 9% (INR),SGST 9% (INR),Total (INR),Settlement",
      `${merchantGstin},"${merchantLegalName}",INV-GATE-2026-8819,8517,4200.00,378.00,378.00,4956.00,T+0 Reconciled`,
      `${merchantGstin},"${merchantLegalName}",INV-GATE-2026-8820,9985,3500.00,315.00,315.00,4130.00,T+0 Reconciled`,
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Gate_GSTR1_Summary_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  const [sampleInvoiceModal, setSampleInvoiceModal] = useState<boolean>(false);

  // BookMyShow Style Event Pass Booking Modal
  const [bookingEvent, setBookingEvent] = useState<MarketEvent | null>(null);
  const [visitorName, setVisitorName] = useState(state.account?.name || "");
  const [visitorPhone, setVisitorPhone] = useState(state.account?.phone || "");
  const [passCount, setPassCount] = useState(2);
  const [passType, setPassType] = useState<"free_entry" | "vip_fast_pass">("free_entry");
  const [passBookingBusy, setPassBookingBusy] = useState(false);
  const [passBookingError, setPassBookingError] = useState<string | null>(null);
  const [ticketConfirmed, setTicketConfirmed] = useState<{
    id: string;
    eventTitle: string;
    eventSlug: string;
    venue: string;
    date: string;
    seats: number;
    name: string;
    type: string;
  } | null>(null);

  // Selected stall preview in floor plan
  const [activeStall, setActiveStall] = useState<{
    id: string;
    name: string;
    size: string;
    status: "Booked" | "Available";
    seller?: string;
    price: string;
    category: string;
  }>({
    id: "A-04",
    name: "Stall A-04 (Corner Luxury)",
    size: "4m × 4m (160 sq.ft)",
    status: "Booked",
    seller: "Aura Fine Jewellery & 925 Silver",
    price: "₹4,200 / day",
    category: "Fine Jewellery & Gems",
  });

  // Countdown timer for realistic urgency
  const [timeLeft, setTimeLeft] = useState({ hours: 4, minutes: 28, seconds: 45 });
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: 59, seconds: 59 };
        if (prev.hours > 0) return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return { hours: 5, minutes: 59, seconds: 59 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Aggregate all products for the marketplace
  const allProducts = useMemo(() => {
    return shops.flatMap((shop) =>
      productsFor(state, shop.id).map((p) => ({
        ...p,
        shop,
      }))
    );
  }, [shops, state]);

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    let list = allProducts.filter((p) => {
      const matchCat = matchesCategory(p, selectedCat);
      const matchSearch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.detail.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.shop.name.toLowerCase().includes(searchQuery.toLowerCase());

      return matchCat && matchSearch;
    });

    if (sortBy === "price_asc") list.sort((a, b) => a.price - b.price);
    if (sortBy === "price_desc") list.sort((a, b) => b.price - a.price);
    return list;
  }, [allProducts, selectedCat, searchQuery, sortBy]);

  // Cart Metrics
  const cartItemsList = useMemo(() => Object.values(cart), [cart]);
  const cartCount = useMemo(() => cartItemsList.reduce((sum, item) => sum + item.qty, 0), [cartItemsList]);
  const cartSubtotal = useMemo(() => cartItemsList.reduce((sum, item) => sum + (item.configuredPrice || item.product.price) * item.qty, 0), [cartItemsList]);

  // Open Product Configurator Handler
  function handleOpenConfigurator(product: Product & { shop: Shop }) {
    const spec = getProductCustomization(product);
    setConfigProduct(product);
    setSelectedColorId(spec.colors[0]?.id || "");
    setSelectedVariantId(spec.variants[0]?.id || "");
    setSelectedStarRating(spec.starRatings[0] || "");
  }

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

  // Cart Actions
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

  function removeFromCart(cartKey: string) {
    setCart((prev) => {
      const current = prev[cartKey];
      if (!current) return prev;
      if (current.qty <= 1) {
        const copy = { ...prev };
        delete copy[cartKey];
        return copy;
      }
      return {
        ...prev,
        [cartKey]: {
          ...current,
          qty: current.qty - 1,
        },
      };
    });
  }

  function deleteItem(cartKey: string) {
    setCart((prev) => {
      const copy = { ...prev };
      delete copy[cartKey];
      return copy;
    });
  }

  // Handle Multi-Stall Checkout
  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cartItemsList.length === 0) return;
    if (!orderPhone.trim()) {
      setFeedback("Please enter your 10-digit mobile number to place an order.");
      return;
    }
    setOrderPlacing(true);
    setFeedback(null);

    const shopGroups = new Map<string, CartItem[]>();
    for (const item of cartItemsList) {
      const sid = item.shop.id;
      if (!shopGroups.has(sid)) shopGroups.set(sid, []);
      shopGroups.get(sid)!.push(item);
    }

    let allSucceeded = true;
    for (const [shopId, items] of shopGroups.entries()) {
      const res = await placeOrder({
        shopId,
        lines: items.map((i) => ({
          productId: i.product.id,
          qty: i.qty,
          name: `${i.product.name} (${i.selectedColor || "Default"}, ${i.selectedVariant || "Std"})`,
          price: i.configuredPrice || i.product.price,
        })),
        address: orderAddress,
        area: items[0].shop.area,
        note: orderNote,
        name: orderName || "Customer",
        phone: orderPhone.trim(),
      });
      if (!res.ok) allSucceeded = false;
    }

    setOrderPlacing(false);
    if (allSucceeded) {
      setOrderSuccessCard({
        id: `GATE-ORD-${Date.now().toString().slice(-6)}`,
        total: cartSubtotal,
        count: cartCount,
        customerName: orderName || "Valued Customer",
      });
      setCart({});
    } else {
      setFeedback("Some order items could not be placed. Please check your contact details.");
    }
  }

  // Book Ticket Handler (persisted to real db.eventBookings for turnstile QR scanning)
  async function handleBookTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!bookingEvent || passBookingBusy) return;

    setPassBookingBusy(true);
    setPassBookingError(null);
    try {
      const planRes = await fetch(`/api/event-planner?slug=${encodeURIComponent(bookingEvent.slug)}`);
      const planData = await planRes.json();
      const planId: string | undefined = planData?.plan?.id;
      const planPasses: Array<{ id: string; name: string; price: number }> = Array.isArray(planData?.passes)
        ? planData.passes
        : [];
      const chosenPass =
        passType === "free_entry"
          ? planPasses.find((p) => p.price === 0) || planPasses[0]
          : planPasses.find((p) => p.price > 0) || planPasses[0];

      if (!planId || !chosenPass) {
        throw new Error("Digital pass desk unavailable for this event.");
      }

      const bookRes = await fetch("/api/event-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "createTicketBooking",
          slug: bookingEvent.slug,
          planId,
          passId: chosenPass.id,
          quantity: passCount,
          buyerName: visitorName.trim() || "Guest",
          phone: visitorPhone.trim() || "9820000000",
          isFreeRegistration: chosenPass.price === 0,
          paymentMode: chosenPass.price === 0 ? "Cash" : "UPI",
        }),
      });
      const bookJson = await bookRes.json();
      const ticketId: string | undefined = bookJson?.ticketNo || bookJson?.data?.ticketNo;

      if (!bookRes.ok || !bookJson?.ok || !ticketId) {
        throw new Error(bookJson?.message || "Failed to confirm pass reservation.");
      }

      setTicketConfirmed({
        id: ticketId,
        eventTitle: bookingEvent.title,
        eventSlug: bookingEvent.slug,
        venue: `${bookingEvent.venue.name}, ${bookingEvent.venue.area}`,
        date: `${bookingEvent.date} (${bookingEvent.start} - ${bookingEvent.end})`,
        seats: passCount,
        name: visitorName.trim() || "Guest",
        type: chosenPass.name || (passType === "free_entry" ? "General Entry Pass (Free)" : "VIP Fast Pass"),
      });
      setBookingEvent(null);
    } catch (err) {
      setPassBookingError(err instanceof Error ? err.message : "Could not book pass. Please try again.");
    } finally {
      setPassBookingBusy(false);
    }
  }

  const upcomingEvents = useMemo(() => {
    const list = [...events]
      .filter((ev) => {
        if (eventVenueFilter === "all") return true;
        if (eventVenueFilter === "mall_society") return ev.venue.kind === "mall" || ev.venue.kind === "society";
        if (eventVenueFilter === "lawn_live") return ev.venue.kind === "lawn" || ev.shows.length > 0;
        return ev.venue.kind === "corporate";
      })
      .sort((a, b) => a.date.localeCompare(b.date));
    return list.slice(0, 6);
  }, [events, eventVenueFilter]);

  const currentLocObj = TOWNSHIPS.find((t) => t.name === selectedLocation) || TOWNSHIPS[2];

  return (
    <div className="min-h-screen bg-[#FCF7EF] text-slate-900 selection:bg-[#E23744]/20 antialiased font-sans">

      {/* =========================================================================
          SECTION 1 — SINGLE UNIFIED COMPACT MASTER NAVIGATION (ONE NAVBAR ONLY)
         ========================================================================= */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#ECE5D8] shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 sm:gap-6">

          {/* Brand Logo & Township Location Selector */}
          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <Link href="/" className="flex items-center gap-2.5 group transition hover:opacity-95 shrink-0">
              <BrandLogo variant="mark" size="md" className="h-9 w-9 shadow-xs group-hover:scale-105 transition-transform" />
              <div className="flex flex-col leading-tight whitespace-nowrap">
                <BrandLogo variant="wordmark" size="lg" className="leading-none" />
                <span className="text-[9px] font-black tracking-widest uppercase text-slate-500 mt-0.5">
                  OPEN ALL YEAR
                </span>
              </div>
            </Link>

            {/* Township Quick Selector Pill */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200/70 border border-slate-200 transition text-xs cursor-pointer">
              <IconMapPin className="w-3.5 h-3.5 text-[#E23744] shrink-0" />
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="bg-transparent font-bold text-slate-800 text-xs outline-none cursor-pointer pr-1"
              >
                {TOWNSHIPS.map((t) => (
                  <option key={t.name} value={t.name}>
                    {t.name} ({t.pin})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Universal Search Bar */}
          <div className="flex-1 max-w-lg relative">
            <div className="relative flex items-center">
              <svg
                className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search refrigerators, mobiles, kurtas, appliances, 925 silver..."
                className="w-full h-9.5 pl-10 pr-9 rounded-xl bg-slate-100/90 hover:bg-slate-100 focus:bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-xs sm:text-sm font-medium focus:outline-none focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/15 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 text-xs text-slate-400 hover:text-[#E23744] cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Direct Navigation Links & Actions */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <nav className="hidden xl:flex items-center gap-4 text-xs font-bold text-slate-600">
              <a href="#marketplace" className="hover:text-[#E23744] transition">Marketplace</a>
              <a href="#events" className="hover:text-[#E23744] transition">Flea Markets</a>
              <a href="#business-platform" className="hover:text-[#E23744] transition">SaaS Suite</a>
              <button
                type="button"
                onClick={() => setIsPaymentHubOpen(true)}
                className="hover:text-[#E23744] transition flex items-center gap-1 cursor-pointer"
              >
                <span>GST &amp; Payouts</span>
                <span className="px-1.5 py-0.2 rounded-full bg-red-100 text-[#E23744] text-[9px]">Hub</span>
              </button>
            </nav>

            <Link
              href="/sell"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:text-[#E23744] hover:border-[#E23744]/40 hover:bg-red-50/50 transition"
            >
              <IconStore className="w-3.5 h-3.5 text-slate-500" />
              <span>Seller Hub</span>
            </Link>

            <Link
              href="/orders"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition"
            >
              <IconReceipt className="w-3.5 h-3.5 text-slate-500" />
              <span>Orders</span>
            </Link>

            {/* Shopping Bag Button */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-xs transition-all active:scale-95 cursor-pointer"
            >
              <svg className="h-4 w-4 shrink-0 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              <span className="font-extrabold hidden xs:inline">Bag</span>
              {cartCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[10px] font-black text-[#E23744] shadow-xs">
                  {cartCount}
                </span>
              )}
            </button>

            {/* User Account / Unified Auth & Role-Aware Profile Menu */}
            <div className="pl-2 border-l border-[#ECE5D8]">
              {mounted ? <ProfileMenu /> : null}
            </div>
          </div>

        </div>
      </header>

      {/* Personalized Role-Aware Quick Bar (Signed-in Users) */}
      {state.account && (
        <div className="border-b border-[#ECE5D8] bg-white/90 px-4 sm:px-6 py-2">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-bold text-[#0F172A]">
                Welcome back, {state.account.name}
              </span>
              {state.activeOrganization && (
                <span className="hidden sm:inline rounded-full bg-[#FCF7EF] border border-[#ECE5D8] px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                  {state.activeOrganization.name}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {state.activeOrganization ? (
                <>
                  <Link href={`/workspace/${state.activeOrganization.slug}`} className={btnForwardLink}>
                    <span>Open Workspace</span>
                    <ArrowRightIcon />
                  </Link>
                  <Link href={`/${state.activeOrganization.slug}/website`} className="font-semibold text-slate-700 hover:text-[#E23744]">
                    Live Website
                  </Link>
                  <Link href={`/workspace/${state.activeOrganization.slug}/reports`} className="font-semibold text-slate-700 hover:text-[#E23744]">
                    Reports
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/orders" className={btnForwardLink}>
                    <span>Your Orders ({state.orders.length})</span>
                    <ArrowRightIcon />
                  </Link>
                  <Link href="/receipts" className="font-semibold text-slate-700 hover:text-[#E23744]">
                    Receipts &amp; Spend
                  </Link>
                  <Link href="/account" className="font-semibold text-slate-700 hover:text-[#E23744]">
                    Account
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Container — Full-Bleed Alternating Warm Light Bands */}
      <div>
        <Note>{feedback}</Note>

        {/* =========================================================================
            SECTION 2 — COMPACT, HIGH-CONVERSION HERO STAGE
           ========================================================================= */}
        <section className="relative overflow-hidden bg-gradient-to-br from-white via-[#FFFDF9] to-[#FFF4E6] pt-6 sm:pt-10 pb-8 sm:pb-12 border-b border-[#ECE5D8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">

              {/* Left Column: Direct Marketplace & SaaS Value Proposition */}
              <div className="lg:col-span-7 space-y-4 text-left">

                {/* Live Event Tag */}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-red-200 bg-red-50 text-[#E23744] text-xs font-extrabold tracking-wide">
                  <span className="w-2 h-2 rounded-full bg-[#E23744] animate-ping" />
                  <span>{events[0] ? `NEXT LIVE MARKET · ${events[0].title.toUpperCase()}` : "LIVE TOWNSHIP MARKETPLACE"}</span>
                  {events[0] ? (
                    <span className="font-mono bg-white px-2 py-0.5 rounded text-slate-900 font-black text-xs border border-red-200">
                      {whenLabel(events[0].date, events[0].start, events[0].end)}
                    </span>
                  ) : null}
                </div>

                {/* Main Headline */}
                <h1 className="text-2xl sm:text-4xl lg:text-[44px] font-black leading-[1.15] tracking-tight text-slate-900 font-serif">
                  Your Local World. <br className="hidden sm:inline" />
                  <span className="text-[#E23744]">One Connected Marketplace.</span>
                </h1>

                {/* Subtitle */}
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl font-normal">
                  Shop directly from <strong className="text-slate-900 font-bold">{shops.length} verified township boutiques</strong> and discover <strong className="text-slate-900 font-bold">{events.length} weekend flea events</strong>. Enjoy <strong className="text-slate-900 font-bold">35-minute gate handover</strong> with open-box verification and zero buyer markup.
                </p>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#marketplace"
                    className="px-5 py-2.5 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-extrabold text-xs sm:text-sm shadow-md shadow-red-500/20 transition-all flex items-center gap-2 active:scale-98 cursor-pointer"
                  >
                    <span>Shop Marketplace Deals</span>
                    <span>↓</span>
                  </a>
                  <Link
                    href="/sell"
                    className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 font-extrabold text-xs sm:text-sm border border-slate-300 shadow-xs transition-all flex items-center gap-2 active:scale-98"
                  >
                    <span>Start Your Business Free</span>
                    <span>→</span>
                  </Link>
                </div>

                {/* 3-Role Quick Intent Bar */}
                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-bold">
                  <Link href="/marketplace" className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 hover:border-[#E23744]/50 transition">
                    🛍️ Shop Local ({allProducts.length} items)
                  </Link>
                  <Link href="/sell" className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 hover:border-[#E23744]/50 transition">
                    🏪 Open a Store ({shops.length} live)
                  </Link>
                  <Link href="/host" className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 hover:border-[#E23744]/50 transition">
                    🎪 Host an Event ({events.length} active)
                  </Link>
                </div>

                {/* Trust Pillars */}
                <div className="pt-3 border-t border-slate-200/80 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                    <IconShieldCheck className="w-4 h-4 text-[#E23744] shrink-0" />
                    <div>
                      <strong className="block text-slate-900 font-bold text-xs">Open-Box Check</strong>
                      <span className="text-[10px] text-slate-500">Inspect at gate</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                    <IconTruckFast className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div>
                      <strong className="block text-slate-900 font-bold text-xs">35m Gate Runner</strong>
                      <span className="text-[10px] text-slate-500">Society handover</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                    <IconCheckCircle className="w-4 h-4 text-blue-600 shrink-0" />
                    <div>
                      <strong className="block text-slate-900 font-bold text-xs">Direct Pricing</strong>
                      <span className="text-[10px] text-slate-500">0% buyer markup</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs">
                    <IconBadgeCheck className="w-4 h-4 text-amber-600 shrink-0" />
                    <div>
                      <strong className="block text-slate-900 font-bold text-xs">GST Compliant</strong>
                      <span className="text-[10px] text-slate-500">Official tax invoice</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Right Column: Hero Visual Card */}
              <div className="lg:col-span-5 relative">
                <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-md space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="font-extrabold text-xs text-slate-900">
                        Live Township Dispatch · {currentLocObj.name}
                      </span>
                    </div>
                    <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      ACTIVE NOW
                    </span>
                  </div>

                  <div className="relative h-48 sm:h-56 w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-100">
                    <img
                      src="/media/hero-banner-main.jpg"
                      alt="Gate Marketplace & Stalls"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />

                    <div className="absolute bottom-2.5 left-2.5 right-2.5 p-2.5 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-lg flex items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="text-[9px] text-emerald-700 font-extrabold uppercase flex items-center gap-1">
                          <IconCheckCircle className="w-3 h-3 text-emerald-600" />
                          <span>{events[0] ? `Upcoming · ${events[0].venue.area}` : "Handover in 35 Mins at Gate"}</span>
                        </span>
                        <h5 className="font-extrabold text-slate-900 text-xs mt-0.5 truncate max-w-[200px] sm:max-w-[260px]">
                          {events[0]?.title || allProducts[0]?.name || "Township Flea & Market"}
                        </h5>
                        <p className="text-[10px] text-slate-500">
                          {events[0] ? `${events[0].venue.name} · ${whenLabel(events[0].date, events[0].start, events[0].end)}` : `${currentLocObj.name} · Direct UPI / Pay at Gate`}
                        </p>
                      </div>
                      <Link
                        href={events[0] ? `/events/${events[0].slug}` : "/marketplace"}
                        className="px-2.5 py-1.5 rounded-lg bg-[#E23744] hover:bg-[#CB202D] text-white font-bold text-[10px] shrink-0 shadow-xs"
                      >
                        Explore
                      </Link>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-[10px] text-slate-500 pt-0.5">
                    <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-200/70">
                      <strong className="block text-slate-900 text-xs font-black">{allProducts.length}</strong>
                      <span>Live SKUs</span>
                    </div>
                    <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-200/70">
                      <strong className="block text-slate-900 text-xs font-black">{shops.length}</strong>
                      <span>Verified Stalls</span>
                    </div>
                    <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-200/70">
                      <strong className="block text-emerald-600 text-xs font-black">{events.length}</strong>
                      <span>Live Events</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* =========================================================================
            SECTION 3 — BLINKIT-INSPIRED COMPACT MARKETPLACE SPOTLIGHT & PROMO TILES
           ========================================================================= */}
        <section id="marketplace" suppressHydrationWarning className="bg-[#FCF7EF] border-b border-[#ECE5D8] py-10 sm:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">

          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200/90 pb-3 gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#E23744]" />
                <h2 suppressHydrationWarning className="text-xl sm:text-2xl font-black text-slate-900 font-serif">
                  Order Direct from Local Stalls &amp; Stores
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black border border-emerald-200">
                  <svg className="w-3 h-3 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                  </svg>
                  <span>35 MINS AT GATE</span>
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Neighborhood boutiques and stall owners deliver directly to your township gate with open-box verification.
              </p>
            </div>

            <Link
              href="/marketplace"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white text-xs font-extrabold shadow-xs transition active:scale-98 cursor-pointer shrink-0"
            >
              <span>Open Dedicated Marketplace Browser</span>
              <span>→</span>
            </Link>
          </div>

          {/* 4 Premium Local Merchant Store Spotlight Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

            {/* Card 1: Mobiles & Gadgets */}
            <div className="group rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-300 flex flex-col justify-between">
              {/* Product Photography Container */}
              <div className="relative h-44 w-full overflow-hidden bg-slate-900">
                <img
                  src="https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=600&auto=format&fit=crop&q=80"
                  alt="5G Smartphones & Audio"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 brightness-95"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/30 pointer-events-none" />

                {/* Top Badges */}
                <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between z-10">
                  <span className="px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-slate-800 text-[10px] font-semibold shadow-xs flex items-center gap-1.5">
                    <IconMobile className="w-3 h-3 text-slate-600" />
                    <span>Mobiles &amp; Tech</span>
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-medium border border-white/10 shadow-xs flex items-center gap-1">
                    <IconLightning className="w-3 h-3 text-amber-400" />
                    <span>35 mins</span>
                  </span>
                </div>

                {/* Bottom Image Overlay Info */}
                <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-white text-xs z-10">
                  <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/10">
                    <IconStarRating className="w-3 h-3 text-amber-400" />
                    <span className="font-semibold text-[11px]">4.8</span>
                    <span className="text-[10px] text-white/70">(1.2k)</span>
                  </div>
                  <span className="text-[10px] font-medium bg-black/60 backdrop-blur-md text-white/90 px-2 py-0.5 rounded-md border border-white/10">
                    Open-Box Verify
                  </span>
                </div>
              </div>

              {/* Card Body Details */}
              <div className="p-4 flex flex-col justify-between flex-1 space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <span className="text-slate-900 font-semibold">Nexus Mobiles</span>
                    <span>·</span>
                    <span className="flex items-center gap-0.5 text-slate-500">
                      <IconMapPin className="w-3 h-3 text-slate-400" />
                      <span>Amanora Mall</span>
                    </span>
                    <IconBadgeCheck className="w-3.5 h-3.5 text-slate-400 ml-auto shrink-0" />
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 group-hover:text-slate-700 transition-colors line-clamp-1">
                    5G Smartphones, Tablets &amp; Audio
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-1 font-normal">
                    Same-day gate delivery with open-box verification
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60">
                    Up to 40% Off
                  </span>
                  <Link
                    href="/marketplace?cat=Mobiles"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs shadow-2xs transition active:scale-95"
                  >
                    <span>Order Now</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Card 2: Appliances & Refrigerators */}
            <div className="group rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-300 flex flex-col justify-between">
              {/* Product Photography Container */}
              <div className="relative h-44 w-full overflow-hidden bg-slate-900">
                <img
                  src="https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=600&auto=format&fit=crop&q=80"
                  alt="Refrigerators & Kitchen"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 brightness-95"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/30 pointer-events-none" />

                {/* Top Badges */}
                <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between z-10">
                  <span className="px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-slate-800 text-[10px] font-semibold shadow-xs flex items-center gap-1.5">
                    <IconAppliances className="w-3 h-3 text-slate-600" />
                    <span>Appliances</span>
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-medium border border-white/10 shadow-xs flex items-center gap-1">
                    <IconLightning className="w-3 h-3 text-amber-400" />
                    <span>35 mins</span>
                  </span>
                </div>

                {/* Bottom Image Overlay Info */}
                <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-white text-xs z-10">
                  <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/10">
                    <IconStarRating className="w-3 h-3 text-amber-400" />
                    <span className="font-semibold text-[11px]">4.7</span>
                    <span className="text-[10px] text-white/70">(920)</span>
                  </div>
                  <span className="text-[10px] font-medium bg-black/60 backdrop-blur-md text-white/90 px-2 py-0.5 rounded-md border border-white/10">
                    10-Yr Warranty
                  </span>
                </div>
              </div>

              {/* Card Body Details */}
              <div className="p-4 flex flex-col justify-between flex-1 space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <span className="text-slate-900 font-semibold">Voltcraft</span>
                    <span>·</span>
                    <span className="flex items-center gap-0.5 text-slate-500">
                      <IconMapPin className="w-3 h-3 text-slate-400" />
                      <span>Kharadi</span>
                    </span>
                    <IconBadgeCheck className="w-3.5 h-3.5 text-slate-400 ml-auto shrink-0" />
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 group-hover:text-slate-700 transition-colors line-clamp-1">
                    Refrigerators, Freezers &amp; Kitchen
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-1 font-normal">
                    Bespoke AI &amp; Inverter models with demo
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60">
                    Free Installation
                  </span>
                  <Link
                    href="/marketplace?cat=Appliances"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs shadow-2xs transition active:scale-95"
                  >
                    <span>Order Now</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Card 3: Artisanal Fashion & Ethnic Wear */}
            <div className="group rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-300 flex flex-col justify-between">
              {/* Product Photography Container */}
              <div className="relative h-44 w-full overflow-hidden bg-slate-900">
                <img
                  src="https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&auto=format&fit=crop&q=80"
                  alt="Handloom Kurtas & Sets"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 brightness-95"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/30 pointer-events-none" />

                {/* Top Badges */}
                <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between z-10">
                  <span className="px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-slate-800 text-[10px] font-semibold shadow-xs flex items-center gap-1.5">
                    <IconFashion className="w-3 h-3 text-slate-600" />
                    <span>Ethnic Wear</span>
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-medium border border-white/10 shadow-xs flex items-center gap-1">
                    <IconLightning className="w-3 h-3 text-amber-400" />
                    <span>35 mins</span>
                  </span>
                </div>

                {/* Bottom Image Overlay Info */}
                <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-white text-xs z-10">
                  <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/10">
                    <IconStarRating className="w-3 h-3 text-amber-400" />
                    <span className="font-semibold text-[11px]">4.9</span>
                    <span className="text-[10px] text-white/70">(640)</span>
                  </div>
                  <span className="text-[10px] font-medium bg-black/60 backdrop-blur-md text-white/90 px-2 py-0.5 rounded-md border border-white/10">
                    Pure Handloom
                  </span>
                </div>
              </div>

              {/* Card Body Details */}
              <div className="p-4 flex flex-col justify-between flex-1 space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <span className="text-slate-900 font-semibold">Thread &amp; Loom</span>
                    <span>·</span>
                    <span className="flex items-center gap-0.5 text-slate-500">
                      <IconMapPin className="w-3 h-3 text-slate-400" />
                      <span>Viman Nagar</span>
                    </span>
                    <IconBadgeCheck className="w-3.5 h-3.5 text-slate-400 ml-auto shrink-0" />
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 group-hover:text-slate-700 transition-colors line-clamp-1">
                    Handloom Kurtas &amp; Dress Sets
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-1 font-normal">
                    Direct from artisan looms with organic cotton
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60">
                    Festive Drops
                  </span>
                  <Link
                    href="/shops/thread-and-loom"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs shadow-2xs transition active:scale-95"
                  >
                    <span>Order Now</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Card 4: Organic Pantry & Fresh Sweets */}
            <div className="group rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-300 flex flex-col justify-between">
              {/* Product Photography Container */}
              <div className="relative h-44 w-full overflow-hidden bg-slate-900">
                <img
                  src="https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=600&auto=format&fit=crop&q=80"
                  alt="Fresh Confections & Sweets"
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 brightness-95"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/30 pointer-events-none" />

                {/* Top Badges */}
                <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between z-10">
                  <span className="px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-slate-800 text-[10px] font-semibold shadow-xs flex items-center gap-1.5">
                    <IconChocolates className="w-3 h-3 text-slate-600" />
                    <span>Confections</span>
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-medium border border-white/10 shadow-xs flex items-center gap-1">
                    <IconLightning className="w-3 h-3 text-amber-400" />
                    <span>35 mins</span>
                  </span>
                </div>

                {/* Bottom Image Overlay Info */}
                <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-white text-xs z-10">
                  <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/10">
                    <IconStarRating className="w-3 h-3 text-amber-400" />
                    <span className="font-semibold text-[11px]">4.9</span>
                    <span className="text-[10px] text-white/70">(1.8k)</span>
                  </div>
                  <span className="text-[10px] font-medium bg-black/60 backdrop-blur-md text-white/90 px-2 py-0.5 rounded-md border border-white/10">
                    FSSAI Certified
                  </span>
                </div>
              </div>

              {/* Card Body Details */}
              <div className="p-4 flex flex-col justify-between flex-1 space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <span className="text-slate-900 font-semibold">Kaju Katli Co.</span>
                    <span>·</span>
                    <span className="flex items-center gap-0.5 text-slate-500">
                      <IconMapPin className="w-3 h-3 text-slate-400" />
                      <span>Hadapsar</span>
                    </span>
                    <IconBadgeCheck className="w-3.5 h-3.5 text-slate-400 ml-auto shrink-0" />
                  </div>

                  <h3 className="font-bold text-sm text-slate-900 group-hover:text-slate-700 transition-colors line-clamp-1">
                    Fresh Confections &amp; Daily Tiffins
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-1 font-normal">
                    Packed fresh today with 100% pure cashew &amp; ghee
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60">
                    Fresh Today
                  </span>
                  <Link
                    href="/shops/kaju-katli-co"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs shadow-2xs transition active:scale-95"
                  >
                    <span>Order Now</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>
            </div>

          </div>

          {/* Blinkit-Style Horizontal Category Icon Strip (Like Image 1) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3 shadow-2xs overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-2 sm:gap-3 min-w-max">
              {CATEGORY_ITEMS.map((cat) => {
                const active = selectedCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCat(cat.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition duration-150 border cursor-pointer ${active
                      ? "bg-[#E23744] text-white border-[#E23744] shadow-xs"
                      : "bg-slate-50 text-slate-700 border-slate-200/80 hover:border-[#E23744]/40 hover:bg-red-50/20"
                      }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Spotlight Shelf (Single Row of High-Density Products - NOT 12 Vertical Sections!) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {selectedCat === "All" ? "Trending from Local Stalls & Boutiques" : `${selectedCat} Spotlight`}
                </h3>
                <p className="text-xs text-slate-500">Inspect specs, change colors &amp; variants before buying</p>
              </div>

              <Link
                href={`/marketplace${selectedCat !== "All" ? `?cat=${encodeURIComponent(selectedCat)}` : ""}`}
                className="text-xs font-bold text-[#E23744] hover:underline flex items-center gap-1"
              >
                <span>View All {filteredProducts.length} Items</span>
                <span>→</span>
              </Link>
            </div>

            {/* Compact 6-Column Grid (Limited to 6 top items so it doesn't take over the entire page) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {filteredProducts.slice(0, 6).map((item) => {
                const sc = reviewScore(state.reviews, item.shopId);
                return (
                  <CompactProductCard
                    key={item.id}
                    item={item}
                    qtyInCart={cart[item.id]?.qty || 0}
                    ratingLabel={sc?.label}
                    reviewCount={sc?.count}
                    onOpenConfigurator={() => handleOpenConfigurator(item)}
                  />
                );
              })}
            </div>

            {/* Bottom Marketplace Link Strip */}
            <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
              <span className="font-medium">
                Looking for more products? Browse all {allProducts.length} items across {shops.length} stalls in our full marketplace browser.
              </span>
              <Link
                href="/marketplace"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-[#E23744] text-white font-bold text-xs shadow-2xs transition self-start sm:self-auto shrink-0"
              >
                Explore Full Marketplace →
              </Link>
            </div>
          </div>

          {/* =========================================================================
              NEW HIGHLIGHT: LOCAL STALL BOUTIQUE WEBSITES & DIRECT CUSTOMER ORDERING
             ========================================================================= */}
          <div className="rounded-2xl border border-red-200/80 bg-gradient-to-r from-red-50/70 via-white to-amber-50/40 p-5 sm:p-6 shadow-2xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">

              <div className="lg:col-span-7 space-y-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E23744] text-white text-[10px] font-black uppercase tracking-wider">
                  <IconStore className="w-3.5 h-3.5" />
                  <span>DIRECT STORE WEBSITES &amp; CUSTOMER RETENTION</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 font-serif">
                  Every Stall &amp; Store Gets Their Own Branded Website
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Local shopkeepers, stall owners, and boutique brands market their own customized website. Regular customers can place orders directly from the seller&apos;s website with customized catalogs, direct discounts, and live delivery tracking.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-bold">
                  <span className="text-slate-700 flex items-center gap-1">
                    <IconCheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Direct Customer Orders</span>
                  </span>
                  <span className="text-slate-700 flex items-center gap-1">
                    <IconCheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Live Order Tracking (/orders)</span>
                  </span>
                  <span className="text-slate-700 flex items-center gap-1">
                    <IconCheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>0% Intermediary Markup</span>
                  </span>
                </div>
              </div>

              {/* Sample Live Seller Boutique Websites */}
              <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs space-y-2.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  EXPLORE LIVE SELLER WEBSITES:
                </span>
                <div className="space-y-1.5 text-xs">
                  {shops.slice(0, 3).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-red-50/50 hover:border-[#E23744]/40 border border-slate-200/80 transition group"
                    >
                      <Link href={`/${s.slug}/website`} className="min-w-0 flex-1">
                        <strong className="text-slate-900 group-hover:text-[#E23744] transition block font-bold truncate">{s.name}</strong>
                        <span className="text-[10px] text-slate-500 font-mono">gate.com/{s.slug}/website</span>
                      </Link>
                      <div className="flex items-center gap-2 shrink-0">
                        <Link href={`/${s.slug}/store`} className={btnForwardLink}>
                          <span>Store</span>
                          <ArrowRightIcon />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>

          </div>
        </section>

        {/* =========================================================================
            SECTION 4 — FLEA MARKETS & WEEKEND EXHIBITIONS
           ========================================================================= */}
        <section id="events" className="bg-white border-b border-[#ECE5D8] py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between border-b border-[#ECE5D8] pb-3.5 gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] border border-[#FDBA74]/70 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9A3412]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] animate-pulse" />
                <span>Confirmed Township Bazaars &amp; Expos</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-[#0F172A] mt-1.5 font-serif">
                Explore Events &amp; Weekend Flea Markets
              </h2>
              <p className="text-xs text-[#57534E]">
                Book free visitor passes or reserve a stall directly on live interactive 2D CAD floor plans.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2">
              <div className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-2xl border border-[#ECE5D8] text-[11px] font-bold shadow-2xs">
                {(
                  [
                    { id: "all", label: "All Markets" },
                    { id: "mall_society", label: "Mall & Society" },
                    { id: "lawn_live", label: "Lawn & Live Music" },
                    { id: "corporate", label: "Corporate Melas" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setEventVenueFilter(f.id)}
                    className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${
                      eventVenueFilter === f.id
                        ? "bg-gradient-to-r from-[#C81E2B] via-[#E23744] to-[#F43F5E] text-white shadow-2xs"
                        : "text-slate-600 hover:text-[#0F172A] hover:bg-[#FCF7EF]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <Link
                href="/events"
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/85 border border-[#FDBA74]/60 text-[11px] font-bold text-[#9A3412] hover:border-[#EA580C] transition flex items-center gap-1 shrink-0"
              >
                <span>All Markets</span>
                <span>→</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {upcomingEvents.map((ev, idx) => {
              const fleaImg =
                ev.title === "Friday employee mela"
                  ? "/media/flea-corporate-mela.jpg"
                  : ev.title === "Lawn DJ night"
                    ? "/media/flea-festival-lights.jpg"
                    : ev.title === "Saturday Bazaar"
                      ? idx > 2
                        ? "/media/flea-artisan-evening.jpg"
                        : "/media/flea-mall-courtyard.jpg"
                      : ev.title === "Sunday Bazaar"
                        ? idx > 2
                          ? "/media/flea-decor-lanterns.jpg"
                          : "/media/flea-handloom-market.jpg"
                        : "/media/flea-mall-courtyard.jpg";

              const totalCapacity = ev.stallTypes.reduce((sum, st) => sum + st.quantity, 0);
              const openSeats = ev.stallTypes.reduce((sum, st) => sum + seatsLeft(ev, st, state), 0);
              const bookedSeats = Math.max(0, totalCapacity - openSeats);
              const occupancyPct = totalCapacity > 0 ? Math.min(100, Math.round((bookedSeats / totalCapacity) * 100)) : 0;
              const minStallPrice = ev.stallTypes.length ? Math.min(...ev.stallTypes.map((st) => st.price)) : 0;
              const hasShow = ev.shows.length > 0;
              const barColor =
                occupancyPct >= 85
                  ? "bg-gradient-to-r from-[#E23744] to-[#EA580C]"
                  : occupancyPct >= 50
                  ? "bg-amber-500"
                  : "bg-emerald-500";

              return (
                <div
                  key={ev.id}
                  className="rounded-2xl border border-[#ECE5D8] bg-white overflow-hidden shadow-2xs hover:border-[#FDBA74] hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div>
                    <Link href={`/events/${ev.slug}`} className="relative h-40 w-full bg-[#FCF7EF] overflow-hidden block">
                      <img
                        src={fleaImg}
                        alt={ev.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {/* Clean Frosted Light Glass Badges (No Dark Black Pill) */}
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-xl bg-white/95 text-[#0F172A] border border-[#ECE5D8] text-[10px] font-bold backdrop-blur-md shadow-xs flex items-center gap-1.5">
                        <IconCalendar className="w-3 h-3 text-[#EA580C]" />
                        <span>{whenLabel(ev.date, ev.start, ev.end)}</span>
                      </span>
                      {hasShow ? (
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-xl bg-amber-50/95 text-amber-800 border border-amber-200 text-[10px] font-extrabold uppercase backdrop-blur-md shadow-xs">
                          Live Show
                        </span>
                      ) : (
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-xl bg-emerald-50/95 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold uppercase backdrop-blur-md shadow-xs">
                          Confirmed
                        </span>
                      )}
                    </Link>

                    <div className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1 text-[#57534E] min-w-0">
                          <IconMapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                          <span className="font-semibold text-[#0F172A] truncate">
                            {ev.venue.name}, {ev.venue.area}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#FCF7EF] border border-[#ECE5D8] text-[10px] font-bold text-[#9A3412] shrink-0">
                          {minStallPrice > 0 ? `From ${inr(minStallPrice)}` : "Open Entry"}
                        </span>
                      </div>

                      <Link href={`/events/${ev.slug}`} className="block">
                        <h4 className="font-extrabold text-[15px] text-[#0F172A] leading-snug line-clamp-1 group-hover:text-[#C81E2B] transition">
                          {ev.title}
                        </h4>
                      </Link>

                      <p className="text-xs text-[#57534E] line-clamp-2 leading-relaxed">
                        {ev.summary}
                      </p>

                      {/* Live Dynamic Stall Occupancy */}
                      <div className="pt-1.5 p-2.5 rounded-xl bg-[#FCF7EF]/80 border border-[#ECE5D8]">
                        <div className="flex justify-between items-center text-[10px] mb-1.5">
                          <span className="font-semibold text-[#57534E]">
                            {openSeats > 0 ? `${openSeats} stalls open` : "Waitlist Open"}
                          </span>
                          <span className="font-mono font-bold text-[#0F172A]">
                            {bookedSeats}/{totalCapacity} Booked ({occupancyPct}%)
                          </span>
                        </div>
                        <div className="w-full bg-[#F5EFE4] h-1.5 rounded-full overflow-hidden">
                          <div className={`${barColor} h-full rounded-full transition-all`} style={{ width: `${occupancyPct}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBookingEvent(ev);
                        setPassCount(2);
                        setPassType("free_entry");
                      }}
                      className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-[#C81E2B] via-[#E23744] to-[#F43F5E] hover:from-[#B81D2A] hover:via-[#CB202D] hover:to-[#E11D48] text-white text-xs font-bold shadow-xs shadow-rose-500/15 text-center transition cursor-pointer"
                    >
                      Book Free Pass
                    </button>

                    <Link
                      href={`/events/${ev.slug}/stalls`}
                      className="py-2 px-3 rounded-xl border border-[#FDBA74]/60 bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/85 hover:border-[#EA580C] text-[#9A3412] text-xs font-bold transition text-center shrink-0"
                    >
                      Register Stall
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        </section>

        {/* =========================================================================
            SECTION 5 — GATE ENTERPRISE COMMERCE SUITE (OPTION A: INTERACTIVE WORKBENCH)
           ========================================================================= */}
        <EnterpriseSuiteExplorer />

        {/* =========================================================================
            SECTION 6 — COMPLETE BUSINESS PAYMENT, GST INVOICING & AUDIT SUITE
           ========================================================================= */}
        <section id="payments" className="bg-gradient-to-b from-[#FFF5F5] via-[#FFF9F2] to-white border-b border-[#ECE5D8] py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="rounded-3xl border border-[#ECE5D8] bg-white p-6 sm:p-10 shadow-sm space-y-7">

              {/* Header */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#ECE5D8] pb-5">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7] border border-[#FDBA74]/70 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9A3412]">
                    <IconBadgeCheck className="w-3.5 h-3.5 text-[#EA580C]" />
                    <span>Merchant Payouts, GST Compliance &amp; Financial Audit</span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black text-[#0F172A] font-serif">
                    Business Payment &amp; Automated Invoicing Solution
                  </h3>
                  <p className="text-xs sm:text-sm text-[#57534E] max-w-3xl">
                    Configure your business payment accounts, settle funds T+0 to bank or UPI, generate GST-compliant invoices, and export ready GSTR sheets for your CA.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsPaymentHubOpen(true)}
                    className={`${btnOlive} py-2.5 px-4 text-xs`}
                  >
                    <IconReceipt className="w-4 h-4" />
                    <span>Configure Business Payouts</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSampleInvoiceModal(true)}
                    className={`${btnSecondary} py-2.5 px-4 text-xs`}
                  >
                    <svg className="w-4 h-4 text-[#9A3412]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <span>Sample GST Tax Invoice</span>
                  </button>
                </div>
              </div>

              {/* Settlement Lifecycle Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-2xl bg-[#FCF7EF] border border-[#ECE5D8] p-2.5 text-[11px] font-bold text-[#0F172A]">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#ECE5D8]">
                  <span className="w-5 h-5 rounded-full bg-gradient-to-br from-[#E23744] to-[#EA580C] text-white text-[10px] font-black flex items-center justify-center shrink-0">1</span>
                  <span>Buyer Pays via UPI / Card / Cash</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#ECE5D8]">
                  <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-black flex items-center justify-center shrink-0">2</span>
                  <span>Auto-Split 9% CGST + 9% SGST</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#ECE5D8]">
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">3</span>
                  <span>T+0 Credit &amp; CA GSTR Export</span>
                </div>
              </div>

              {/* 3 Interactive Business Pillars */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

                {/* Pillar 1: Direct Payouts & T+0 Settlement */}
                <div className="p-5 rounded-2xl bg-[#FCF7EF] border border-[#ECE5D8] flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-sm text-[#0F172A]">1. Instant T+0 Payouts</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold uppercase">
                        Connected
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      Funds from gate deliveries and stall bookings settle directly to your verified bank account or UPI VPA without intermediary delays.
                    </p>
                    <div className="p-3 rounded-xl bg-white border border-[#ECE5D8] text-xs font-mono space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-slate-500">
                        <span>UPI ID:</span>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-[#0F172A] font-bold truncate">{merchantUpi}</span>
                          <button
                            type="button"
                            onClick={handleCopyMerchantUpi}
                            className="px-1.5 py-0.5 rounded bg-[#F5EFE4] hover:bg-[#FFEDD5] text-[#9A3412] border border-[#ECE5D8] text-[9px] font-sans font-bold cursor-pointer shrink-0"
                          >
                            {copiedUpi ? "Copied" : "Copy"}
                          </button>
                        </div>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>Bank A/C:</span>
                        <span className="text-[#0F172A] font-bold">••••{merchantBankAcc.slice(-4)} ({merchantIfsc})</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPaymentHubOpen(true)}
                    className="text-left text-xs font-bold text-[#9A3412] hover:text-[#C81E2B] hover:underline cursor-pointer"
                  >
                    Update Bank / UPI VPA →
                  </button>
                </div>

                {/* Pillar 2: Automated GST Tax Invoicing */}
                <div className="p-5 rounded-2xl bg-[#FCF7EF] border border-[#ECE5D8] flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-sm text-[#0F172A]">2. Automated GST Invoices</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#FFF1F2] to-[#FEF3C7] border border-[#FDBA74]/70 text-[#9A3412] text-[10px] font-extrabold uppercase">
                        HSN / SAC Coded
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      Every sale and 30/70 stall allotment generates an itemized GST invoice with CGST + SGST (9%+9%), HSN codes, and ITC eligibility.
                    </p>
                    <div className="p-3 rounded-xl bg-white border border-[#ECE5D8] text-xs font-mono space-y-1.5">
                      <div className="flex justify-between text-slate-500">
                        <span>GSTIN:</span>
                        <span className="text-[#0F172A] font-bold">{merchantGstin}</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>Tax Split:</span>
                        <span className="text-emerald-700 font-bold">9% CGST + 9% SGST (ITC Ready)</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSampleInvoiceModal(true)}
                    className="text-left text-xs font-bold text-[#9A3412] hover:text-[#C81E2B] hover:underline cursor-pointer"
                  >
                    Preview Sample Tax Invoice →
                  </button>
                </div>

                {/* Pillar 3: CA Audit & Financial Ledger */}
                <div className="p-5 rounded-2xl bg-[#FCF7EF] border border-[#ECE5D8] flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-sm text-[#0F172A]">3. Monthly Audit Reports</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-extrabold uppercase">
                        1-Click Export
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      Export ready-to-file GSTR-1, GSTR-3B summaries, and complete transaction ledgers formatted for chartered accountants and tax filings.
                    </p>
                    <div className="p-3 rounded-xl bg-white border border-[#ECE5D8] text-xs font-mono space-y-1.5">
                      <div className="flex justify-between text-slate-500">
                        <span>Formats:</span>
                        <span className="text-[#0F172A] font-bold">CSV, Excel &amp; PDF</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>Audit Status:</span>
                        <span className="text-emerald-700 font-bold">Reconciled T+0</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                    <button
                      type="button"
                      onClick={handleDownloadSampleGstr}
                      className="text-[#9A3412] hover:text-[#C81E2B] hover:underline cursor-pointer"
                    >
                      Download Sample GSTR CSV ↓
                    </button>
                    <Link href="/finance" className="text-[#0F172A] hover:text-[#C81E2B] hover:underline">
                      Open Ledger →
                    </Link>
                  </div>
                </div>

              </div>

              {/* Certified Payment Standards Strip */}
              <div className="rounded-2xl border border-[#ECE5D8] bg-[#FCF7EF]/75 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-xl bg-white border border-[#ECE5D8] text-emerald-700 flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </span>
                  <div>
                    <h4 className="font-extrabold text-sm text-[#0F172A]">Certified Payment &amp; Security Standards</h4>
                    <p className="text-xs text-[#57534E] mt-0.5">256-bit SSL encrypted · Verified NPCI UPI gateway · Instant T+0 merchant payouts</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono font-bold text-[10px] text-slate-700">
                  <span className="px-3 py-1.5 rounded-lg bg-[#F5EFE4] border border-[#ECE5D8]">UPI / BHIM</span>
                  <span className="px-3 py-1.5 rounded-lg bg-[#F5EFE4] border border-[#ECE5D8]">RuPay</span>
                  <span className="px-3 py-1.5 rounded-lg bg-[#F5EFE4] border border-[#ECE5D8]">Visa / Mastercard</span>
                  <span className="px-3 py-1.5 rounded-lg bg-[#F5EFE4] border border-[#ECE5D8]">Cash on Handover</span>
                  <span className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-sans">FSSAI Certified</span>
                  <span className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-sans">BIS Hallmark 925</span>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* =========================================================================
            SECTION 7 — AUTOCAD FLOOR PLAN STUDIO
           ========================================================================= */}
        <section id="organizers" className="bg-[#F3EFE8] border-b border-[#ECE5D8] py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="rounded-3xl border border-[#ECE5D8] bg-white p-6 sm:p-10 shadow-sm space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">

              <div className="lg:col-span-6 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-[#E23744] text-xs font-black uppercase tracking-wider border border-red-200">
                  <IconCalendar className="w-3.5 h-3.5 text-[#E23744]" />
                  <span>FOR CURATORS &amp; EVENT ORGANIZERS</span>
                </div>

                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight font-serif">
                  Host. Manage. Grow.
                </h2>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                  The complete operating system for flea market curators, society committees, mall managers, and exhibition organizers. Design ground maps, publish events, accept stall applications, and manage revenue.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700 pt-1">
                  <div className="flex items-start gap-1.5">
                    <IconCheckCircle className="w-4 h-4 text-[#E23744] shrink-0 mt-0.5" />
                    <span><strong>AutoCAD-style visual floor plans</strong> with stall dimensions</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <IconCheckCircle className="w-4 h-4 text-[#E23744] shrink-0 mt-0.5" />
                    <span><strong>Configure stall pricing</strong> (Premium, Corner, Food, Standard)</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <IconCheckCircle className="w-4 h-4 text-[#E23744] shrink-0 mt-0.5" />
                    <span><strong>Accept stall applications</strong> &amp; review seller portfolios</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <IconCheckCircle className="w-4 h-4 text-[#E23744] shrink-0 mt-0.5" />
                    <span><strong>Gate QR check-ins</strong> for vendors and visitor passes</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/host/new"
                    className="px-5 py-2.5 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-bold text-xs sm:text-sm shadow-md transition"
                  >
                    Publish a Market / Event →
                  </Link>
                  <Link
                    href="/host"
                    className="px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-xs sm:text-sm transition"
                  >
                    Explore Organizer Studio
                  </Link>
                </div>
              </div>

              {/* Right Side: Interactive Architectural CAD Floor Plan Mockup */}
              <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white text-slate-900 p-4 sm:p-5 shadow-md space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="font-mono text-xs font-semibold text-slate-700">AutoCAD Studio · Atrium Exhibition (40 Stalls)</span>
                  </div>
                  <span className="text-[10px] font-bold text-[#E23744] bg-red-50 border border-red-200 px-2 py-0.5 rounded">
                    Click Any Stall
                  </span>
                </div>

                {/* Simulated visual floor plan grid */}
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 relative space-y-2">
                  <div className="text-[10px] text-slate-500 flex justify-between font-mono font-semibold">
                    <span>NORTH ENTRANCE GATE</span>
                    <span>SCALE: 1:100 (50m × 30m)</span>
                  </div>

                  {/* Stalls Row A */}
                  <div className="grid grid-cols-4 gap-2 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setActiveStall({
                        id: "A-01",
                        name: "Stall A-01 (Standard)",
                        size: "3m × 3m",
                        status: "Booked",
                        seller: "Thread & Loom Ethnic Wear",
                        price: "₹3,500 / day",
                        category: "Apparel & Kurtas",
                      })}
                      className="p-2 rounded bg-rose-50 border border-rose-300 text-rose-800 text-center font-mono font-semibold hover:bg-rose-100 transition cursor-pointer"
                    >
                      A-01<br />Booked
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveStall({
                        id: "A-02",
                        name: "Stall A-02 (Standard)",
                        size: "3m × 3m",
                        status: "Available",
                        price: "₹3,200 / day",
                        category: "Crafts & Decor",
                      })}
                      className="p-2 rounded bg-emerald-50 border border-emerald-400 text-emerald-800 text-center font-mono font-semibold hover:bg-emerald-100 transition cursor-pointer"
                    >
                      A-02<br />Available
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveStall({
                        id: "A-03",
                        name: "Stall A-03 (Standard)",
                        size: "3m × 3m",
                        status: "Booked",
                        seller: "Nexus Mobiles & Tech",
                        price: "₹3,500 / day",
                        category: "Gadgets & Audio",
                      })}
                      className="p-2 rounded bg-rose-50 border border-rose-300 text-rose-800 text-center font-mono font-semibold hover:bg-rose-100 transition cursor-pointer"
                    >
                      A-03<br />Booked
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveStall({
                        id: "A-04",
                        name: "Stall A-04 (Corner Luxury)",
                        size: "4m × 4m",
                        status: "Booked",
                        seller: "Aura Fine Jewellery & 925 Silver",
                        price: "₹4,200 / day",
                        category: "Fine Jewellery & Gems",
                      })}
                      className="p-2 rounded bg-amber-50 border border-amber-400 text-amber-900 text-center font-mono font-semibold hover:bg-amber-100 transition cursor-pointer ring-1 ring-amber-400"
                    >
                      A-04<br />Corner
                    </button>
                  </div>

                  {/* Central Walkway */}
                  <div className="border border-dashed border-slate-300 py-1.5 rounded text-center text-[10px] text-slate-600 bg-white font-bold uppercase tracking-wider">
                    Central Walkway &amp; Live Acoustic Stage
                  </div>

                  {/* Stalls Row B */}
                  <div className="grid grid-cols-4 gap-2 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setActiveStall({
                        id: "B-01",
                        name: "Stall B-01 (Standard)",
                        size: "3m × 3m",
                        status: "Available",
                        price: "₹3,200 / day",
                        category: "Open Category",
                      })}
                      className="p-2 rounded bg-emerald-50 border border-emerald-400 text-emerald-800 text-center font-mono font-semibold hover:bg-emerald-100 transition cursor-pointer"
                    >
                      B-01<br />Available
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveStall({
                        id: "B-02",
                        name: "Stall B-02 (Standard)",
                        size: "3m × 3m",
                        status: "Booked",
                        seller: "Kaju Katli Confections",
                        price: "₹3,500 / day",
                        category: "Artisanal Sweets",
                      })}
                      className="p-2 rounded bg-rose-50 border border-rose-300 text-rose-800 text-center font-mono font-semibold hover:bg-rose-100 transition cursor-pointer"
                    >
                      B-02<br />Booked
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveStall({
                        id: "B-03",
                        name: "Stall B-03 (Standard)",
                        size: "3m × 3m",
                        status: "Available",
                        price: "₹3,200 / day",
                        category: "Botanicals & Pots",
                      })}
                      className="p-2 rounded bg-emerald-50 border border-emerald-400 text-emerald-800 text-center font-mono font-semibold hover:bg-emerald-100 transition cursor-pointer"
                    >
                      B-03<br />Available
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveStall({
                        id: "B-04",
                        name: "Stall B-04 (Food & Beverage)",
                        size: "4m × 4m",
                        status: "Booked",
                        seller: "Aai's Kitchen & Tiffins",
                        price: "₹4,500 / day",
                        category: "Hot Meals & Beverages",
                      })}
                      className="p-2 rounded bg-amber-50 border border-amber-400 text-amber-900 text-center font-mono font-semibold hover:bg-amber-100 transition cursor-pointer"
                    >
                      B-04<br />Food Zone
                    </button>
                  </div>
                </div>

                {/* Selected Stall Inspector Box */}
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-extrabold text-slate-900">{activeStall.name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${activeStall.status === "Booked" ? "bg-rose-50 text-rose-700 border border-rose-200" : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}>
                      {activeStall.status}
                    </span>
                  </div>
                  <div className="text-slate-600 text-[11px] flex justify-between">
                    <span>{activeStall.size} · Rate: {activeStall.price}</span>
                    <span className="text-slate-700 font-medium truncate max-w-[180px]">{activeStall.seller || "Open for Vendor Booking"}</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
          </div>
        </section>

        {/* =========================================================================
            SECTION 8 — HOW GATE WORKS (ARCHITECTURAL GATE ARCH & DOME CARDS)
           ========================================================================= */}
        <section id="how-it-works" className="bg-white pt-12 sm:pt-16 pb-40 sm:pb-48">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="relative rounded-t-[160px] sm:rounded-t-[240px] rounded-b-3xl border border-[#ECE5D8] bg-gradient-to-b from-[#FCF7EF] via-[#FFFDF9] to-white pt-14 sm:pt-20 pb-10 px-5 sm:px-10 shadow-2xs space-y-8 overflow-hidden">
            {/* Subtle Inner Concentric Semicircle Arch Accent */}
            <div className="pointer-events-none absolute inset-x-6 sm:inset-x-14 top-4 h-52 sm:h-72 rounded-t-[220px] border-t border-l border-r border-dashed border-[#FDBA74]/50" />

            <div className="relative z-10 text-center max-w-xl mx-auto space-y-2 pt-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#FDBA74]/70 px-3 py-1 text-[10px] font-bold text-[#9A3412] uppercase tracking-wider shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
                Simple 3-Step Workflow
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] font-serif">
                How Gate Works
              </h2>
              <p className="text-xs text-[#57534E]">
                Connecting shoppers, neighbourhood stalls, and event hosts inside one architectural doorway.
              </p>
            </div>

            <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {[
                {
                  step: "01",
                  title: "Discover",
                  tag: "For Shoppers",
                  desc: "Find local boutiques, catalog products, verified artisan stalls, and upcoming weekend exhibitions in your township.",
                  iconPath: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
                  badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
                },
                {
                  step: "02",
                  title: "Connect",
                  tag: "Direct Checkout",
                  desc: "Configure variants, change colors, choose sizes, inspect warranty and order directly with 35m gate handover.",
                  iconPath: "M13 10V3L4 14h7v7l9-11h-7z",
                  badgeClass: "bg-gradient-to-r from-[#FFF1F2] to-[#FEF3C7] text-[#9A3412] border-[#FDBA74]/70",
                },
                {
                  step: "03",
                  title: "Grow",
                  tag: "For Merchants",
                  desc: "Manage counter sales with retail POS, automate GST tax invoices, and reconcile payouts seamlessly.",
                  iconPath: "M13 7h8m0 0v8m0-8l-8 8-4-4-6 6",
                  badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
                },
              ].map((card) => (
                <div
                  key={card.step}
                  className="group relative rounded-t-[999px] rounded-b-3xl border border-[#ECE5D8] bg-white pt-10 pb-7 px-6 shadow-2xs hover:border-[#FDBA74] hover:shadow-md transition-all text-center flex flex-col items-center overflow-hidden"
                >
                  {/* Warm Semicircle Crown Wash inside each Step Arch */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#FFF1F2]/75 via-[#FFF7ED]/50 to-transparent" />

                  <div className="relative z-10 flex flex-col items-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#E23744] via-[#EA580C] to-[#D97706] text-white font-black text-xs flex items-center justify-center shadow-sm shadow-orange-500/20 group-hover:scale-105 transition-transform">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d={card.iconPath} />
                      </svg>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${card.badgeClass}`}>
                      Step {card.step} · {card.tag}
                    </span>
                    <h3 className="text-lg font-black text-[#0F172A]">{card.title}</h3>
                    <p className="text-xs text-[#57534E] leading-relaxed">{card.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          </div>
        </section>

        {/* =========================================================================
            SECTION 9 — COMPREHENSIVE FOOTER (RECTANGLE + SEMICIRCLE GATE PORTAL)
           ========================================================================= */}
        <footer className="relative bg-[#FCF7EF] text-slate-900 border-t border-[#ECE5D8] pt-16 sm:pt-20 pb-10">
          {/* Protruding Top Semicircle Gate Crown */}
          <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-[132px] sm:-top-[160px] w-[264px] sm:w-[320px] h-[132px] sm:h-[160px] rounded-t-full bg-[#FCF7EF] border-t border-l border-r border-[#ECE5D8] flex flex-col items-center justify-end pb-4 px-6 z-10">
            {/* Inner Concentric Dashed Arch Accent */}
            <div className="pointer-events-none absolute inset-x-3 top-3 bottom-0 rounded-t-full border-t border-l border-r border-dashed border-[#FDBA74]/60" />
            <div className="pointer-events-auto relative z-10 flex flex-col items-center text-center gap-1.5">
              <Link href="/" className="inline-flex items-center">
                <BrandLogo variant="lockup" size="md" />
              </Link>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#9A3412]">
                Every market, open all year.
              </span>
            </div>
            {/* Seamless Bottom Seam Mask merging Semicircle into Footer Rectangle */}
            <div className="absolute -bottom-[2px] inset-x-0 h-[3px] bg-[#FCF7EF]" />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10 relative z-10">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-6 sm:gap-8">

              <div className="col-span-2 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#9A3412]">
                  Local Events &amp; Neighbourhood Commerce
                </p>
                <p className="text-xs text-slate-600 leading-relaxed max-w-sm">
                  Gate is India&apos;s integrated local commerce and business growth platform. We connect shoppers, local merchants, stall owners, and event organizers into one thriving digital ecosystem.
                </p>
                <div className="text-xs text-slate-500 font-medium">
                  <span>Pune · Mumbai · Bengaluru · Hyderabad</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">Marketplace</h4>
                <ul className="text-xs text-slate-600 space-y-1.5">
                  <li><a href="#marketplace" className="hover:text-[#E23744] transition">Refrigerators &amp; Freezers</a></li>
                  <li><a href="#marketplace" className="hover:text-[#E23744] transition">5G Mobiles &amp; Tech</a></li>
                  <li><a href="#marketplace" className="hover:text-[#E23744] transition">Ethnic Wear &amp; Kurtas</a></li>
                  <li><a href="#marketplace" className="hover:text-[#E23744] transition">Shoes &amp; Footwear</a></li>
                  <li><a href="#marketplace" className="hover:text-[#E23744] transition">925 Pure Silver</a></li>
                  <li><a href="#marketplace" className="hover:text-[#E23744] transition">Organic Grocery</a></li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">Business Platform</h4>
                <ul className="text-xs text-slate-600 space-y-1.5">
                  <li><Link href="/websites" className="hover:text-[#E23744] transition">Digital Storefronts</Link></li>
                  <li><Link href="/products" className="hover:text-[#E23744] transition">Catalogue &amp; Variants</Link></li>
                  <li><Link href="/pos" className="hover:text-[#E23744] transition">Retail POS Billing</Link></li>
                  <li><button type="button" onClick={() => setIsPaymentHubOpen(true)} className="hover:text-[#E23744] transition text-left cursor-pointer">GST Invoicing &amp; Payouts</button></li>
                  <li><Link href="/finance" className="hover:text-[#E23744] transition">Financial Audit Reports</Link></li>
                  <li><Link href="/studio" className="hover:text-[#E23744] transition">Marketing Studio</Link></li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">Organizers &amp; Trust</h4>
                <ul className="text-xs text-slate-600 space-y-1.5">
                  <li><Link href="/host/new" className="hover:text-[#E23744] transition">Publish Event</Link></li>
                  <li><Link href="/host" className="hover:text-[#E23744] transition">AutoCAD Floor Planner</Link></li>
                  <li><Link href="/events" className="hover:text-[#E23744] transition">Flea Market Calendar</Link></li>
                  <li><Link href="/how-it-works" className="hover:text-[#E23744] transition">How Gate Works</Link></li>
                  <li><Link href="/support" className="hover:text-[#E23744] transition">Help Centre</Link></li>
                  <li><Link href="/support" className="hover:text-[#E23744] transition">Privacy &amp; Terms</Link></li>
                </ul>
              </div>

            </div>

            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
              <p>© {new Date().getFullYear()} Gate Platform Technologies Pvt. Ltd. All rights reserved.</p>
              <div className="flex items-center gap-3">
                <span>Verified Direct Pricing</span>
                <span>•</span>
                <span>Open-Box Gate Inspection</span>
                <span>•</span>
                <span>GST Registered</span>
              </div>
            </div>
          </div>
        </footer>

      </div>

      {/* =========================================================================
          INTERACTIVE PRODUCT CONFIGURATION MODAL (THE EXACT REFRIGERATOR / CATALOG EXPERIENCE)
         ========================================================================= */}
      {configProduct && activeCustomization && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-5 sm:p-7 shadow-2xl space-y-5 my-auto max-h-[92vh] overflow-y-auto">

            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-3 gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-[#E23744] uppercase tracking-wider">{configProduct.shop.category}</span>
                  <span className="text-slate-300">•</span>
                  <Link href={`/shops/${configProduct.shop.slug}`} className="text-slate-500 hover:text-[#E23744] font-semibold flex items-center gap-1">
                    <span>Visit {configProduct.shop.name} Store</span>
                    <IconBadgeCheck className="w-3.5 h-3.5 text-blue-500" />
                  </Link>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 leading-snug">
                  {configProduct.name}
                </h3>
                <div className="flex items-center gap-2 pt-0.5 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                    <IconStarRating className="w-3 h-3 text-amber-500" />
                    <span>4.8</span>
                  </span>
                  <span>| 5,337 Ratings &amp; 180+ Township Verified Orders</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setConfigProduct(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm shrink-0 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Split Grid: Preview & Customization Selectors */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">

              {/* Left Column: Image Preview with Selected Color Swatch Badge */}
              <div className="md:col-span-5 space-y-3">
                <div className="relative aspect-square rounded-2xl overflow-hidden bg-slate-50 border border-slate-200">
                  <img
                    src={activeSelectedColor?.imgUrl || productImage(configProduct.shop.category, configProduct.id)}
                    alt={configProduct.name}
                    className="w-full h-full object-cover transition-all duration-300"
                  />
                  <span className="absolute top-3 left-3 px-2 py-1 rounded bg-[#E23744] text-white text-xs font-black shadow-xs">
                    SAVE {Math.round(((dynamicallyCalculatedMRP - dynamicallyCalculatedPrice) / dynamicallyCalculatedMRP) * 100)}%
                  </span>
                  <span className="absolute bottom-3 left-3 right-3 p-2 rounded-xl bg-white/95 backdrop-blur-xs border border-slate-200 text-[11px] font-bold text-slate-800 flex items-center justify-between">
                    <span>Color: {activeSelectedColor?.name}</span>
                    <span className="w-3.5 h-3.5 rounded-full border border-slate-300 shadow-2xs" style={{ backgroundColor: activeSelectedColor?.hex }} />
                  </span>
                </div>

                {/* Seller & Offer Value Highlights */}
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-xs space-y-1.5 text-emerald-900">
                  <div className="flex items-center gap-1.5 font-bold">
                    <IconShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>100% Open-Box Inspection at Gate</span>
                  </div>
                  <p className="text-[11px] text-emerald-800 leading-relaxed">
                    Delivered in 35 mins at {currentLocObj.name}. Pay Cash or UPI after verifying goods.
                  </p>
                </div>
              </div>

              {/* Right Column: Customization Controls (Colors, Variants, Specs) */}
              <div className="md:col-span-7 space-y-4">

                {/* 1. Color Selector with Image Swatches (Matching User Screenshot 2) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">Selected Color: <strong className="text-slate-900">{activeSelectedColor?.name}</strong></span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {activeCustomization.colors.map((c) => {
                      const isSelected = selectedColorId === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedColorId(c.id)}
                          className={`flex flex-col items-center p-1.5 rounded-xl border text-center transition cursor-pointer ${
                            isSelected
                              ? "border-slate-900 ring-2 ring-slate-900 bg-slate-50 shadow-xs"
                              : "border-slate-200 hover:border-slate-300 bg-white"
                          }`}
                        >
                          {c.imgUrl ? (
                            <div className="w-full aspect-square rounded-lg overflow-hidden bg-slate-100 border border-slate-200 mb-1">
                              <img src={c.imgUrl} alt={c.name} className="w-full h-full object-cover" />
                            </div>
                          ) : (
                            <span
                              className="w-8 h-8 rounded-lg border border-slate-300 shadow-2xs mb-1"
                              style={{ backgroundColor: c.hex }}
                            />
                          )}
                          <span className="text-[10px] font-bold text-slate-800 truncate w-full">{c.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Star Rating Selector (Matching User Screenshot 2: [ 3 ] [ 5 ] [ NA ]) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700">Star Rating: <strong className="text-slate-900">{selectedStarRating}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeCustomization.starRatings.map((rating) => {
                      const isSelected = selectedStarRating === rating;
                      return (
                        <button
                          key={rating}
                          type="button"
                          onClick={() => setSelectedStarRating(rating)}
                          className={`w-14 py-2 rounded-xl border text-xs font-bold transition text-center cursor-pointer ${
                            isSelected
                              ? "border-slate-900 ring-2 ring-slate-900 bg-slate-900 text-white shadow-xs"
                              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {rating}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Variant & Capacity Selector (Matching User Screenshot 2) */}
                <div className="space-y-2">
                  <span className="font-bold text-xs text-slate-700 block">
                    Variant: <strong className="text-slate-900">{activeSelectedVariant?.name}</strong>
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {activeCustomization.variants.map((v) => {
                      const isSelected = selectedVariantId === v.id;
                      const varPrice = Math.round(configProduct.price * v.priceMultiplier);
                      const varMRP = Math.round(varPrice * v.mrpMultiplier);

                      return (
                        <div
                          key={v.id}
                          onClick={() => setSelectedVariantId(v.id)}
                          className={`p-2.5 rounded-xl border transition cursor-pointer flex flex-col justify-between ${
                            isSelected
                              ? "border-slate-900 ring-2 ring-slate-900 bg-slate-50"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div>
                            <span className="font-black text-xs text-slate-900 block leading-tight">{v.name}</span>
                            <span className="text-[10px] text-slate-500 mt-0.5 block">{v.note}</span>
                          </div>

                          <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-baseline justify-between">
                            <span className="font-black text-sm text-slate-900">{inr(varPrice)}</span>
                            {v.discountLabel && (
                              <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1 py-0.2 rounded">
                                {v.discountLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Technical Specifications Highlights */}
                <div className="pt-2 border-t border-slate-100">
                  <span className="font-bold text-xs text-slate-700 block mb-1.5">
                    Product Specifications:
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {activeCustomization.specs.map((s, idx) => (
                      <div key={idx} className="p-2 rounded-lg bg-slate-50 border border-slate-200/80">
                        <span className="text-[10px] text-slate-400 block font-semibold">{s.label}</span>
                        <span className="text-xs font-bold text-slate-800">{s.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>

            {/* Bottom Modal Action & Pricing Footer (Matching User Screenshot 2) */}
            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-slate-900">{inr(dynamicallyCalculatedPrice)}</span>
                  <span className="text-xs text-slate-400 line-through">{inr(dynamicallyCalculatedMRP)}</span>
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                    Save {inr(dynamicallyCalculatedMRP - dynamicallyCalculatedPrice)}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 font-medium">
                  HSN: {activeCustomization.hsnCode} · GST {activeCustomization.gstRate} Included · EMI starts at ₹{activeCustomization.emiStartsAt || Math.round(dynamicallyCalculatedPrice / 12)}/mo
                </span>
              </div>

              <div className="flex items-center gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={addConfiguredProductToCart}
                  className="p-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs transition cursor-pointer flex items-center justify-center shrink-0"
                  title="Add to Bag"
                >
                  <svg className="w-5 h-5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={addConfiguredProductToCart}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-bold text-xs transition cursor-pointer text-left shrink-0"
                >
                  <span className="block text-[10px] text-slate-500 uppercase font-semibold leading-none">Buy with EMI</span>
                  <span className="font-extrabold text-xs">From ₹{activeCustomization.emiStartsAt || Math.round(dynamicallyCalculatedPrice / 12)}/m</span>
                </button>
                <button
                  type="button"
                  onClick={addConfiguredProductToCart}
                  className="px-6 py-2.5 rounded-xl bg-[#FBBF24] hover:bg-[#F59E0B] text-slate-950 font-black text-xs sm:text-sm shadow-md transition-all active:scale-98 cursor-pointer text-left shrink-0"
                >
                  <span className="block text-[10px] text-slate-800 uppercase font-semibold leading-none">Buy now</span>
                  <span className="font-black text-xs sm:text-sm">at {inr(dynamicallyCalculatedPrice)}</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* =========================================================================
          BUSINESS PAYMENT, GST INVOICE & AUDIT CONFIGURATION MODAL
         ========================================================================= */}
      {isPaymentHubOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-6 my-auto">

            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E23744] uppercase tracking-wider">
                  <IconBadgeCheck className="w-4 h-4 text-[#E23744]" />
                  <span>SELLER &amp; HOST SETTLEMENT ENGINE</span>
                </div>
                <h3 className="text-xl font-black text-slate-900 mt-0.5">
                  Configure Business Payment &amp; GST Details
                </h3>
                <p className="text-xs text-slate-500">
                  Manage direct bank payouts, GSTIN invoicing, and chartered accountant audit settings.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsPaymentHubOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {settlementSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <IconCheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Business payment and GST credentials saved successfully. T+0 payouts active.</span>
              </div>
            )}

            {settlementError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
                {settlementError}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSettlementError(null);
                const res = await savePayoutConfig({
                  legalName: merchantLegalName,
                  upiId: merchantUpi,
                  bankAccount: merchantBankAcc,
                  ifsc: merchantIfsc,
                  gstin: merchantGstin,
                });
                if (res.ok) {
                  setSettlementSuccess(true);
                  setTimeout(() => setSettlementSuccess(false), 4000);
                } else {
                  setSettlementError(res.message);
                }
              }}
              className="space-y-4"
            >
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Registered Business / Trade Legal Name</label>
                <input
                  type="text"
                  value={merchantLegalName}
                  onChange={(e) => setMerchantLegalName(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">UPI VPA for Instant Payouts</label>
                  <input
                    type="text"
                    value={merchantUpi}
                    onChange={(e) => setMerchantUpi(e.target.value)}
                    placeholder="name@upi"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">GSTIN Identification Number</label>
                  <input
                    type="text"
                    value={merchantGstin}
                    onChange={(e) => setMerchantGstin(e.target.value)}
                    placeholder="27AAACG0124M1Z5"
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white font-mono uppercase"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Bank Account Number</label>
                  <input
                    type="text"
                    value={merchantBankAcc}
                    onChange={(e) => setMerchantBankAcc(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white font-mono"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Bank IFSC Code</label>
                  <input
                    type="text"
                    value={merchantIfsc}
                    onChange={(e) => setMerchantIfsc(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white font-mono uppercase"
                    required
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                <span className="font-bold text-slate-900 block">Automated Financial Audit Features:</span>
                <p>• Automated GSTR-1 &amp; GSTR-3B tax report generation on every transaction</p>
                <p>• Daily ledger exports in Excel/PDF for chartered accountant tax filing</p>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsPaymentHubOpen(false);
                    setSampleInvoiceModal(true);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  Preview Tax Invoice
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-bold text-xs shadow-md transition cursor-pointer"
                >
                  Save Business Payout Settings
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* =========================================================================
          OFFICIAL GST TAX INVOICE PREVIEW MODAL
         ========================================================================= */}
      {sampleInvoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-5 my-auto text-slate-800">

            {/* Invoice Top Bar */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <span className="font-display font-black text-xl text-slate-900">
                  gate<span className="text-[#E23744]">.</span>
                </span>
                <span className="text-xs font-black uppercase text-slate-400">TAX INVOICE</span>
              </div>
              <button
                type="button"
                onClick={() => setSampleInvoiceModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Official Tax Invoice Content */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 text-xs font-sans">
              <div className="flex justify-between border-b border-slate-200 pb-3">
                <div>
                  <h4 className="font-black text-sm text-slate-900">{merchantLegalName}</h4>
                  <p className="text-slate-500">Shop #104, Amanora Town Centre, Pune, MH 411028</p>
                  <p className="font-mono text-slate-700">GSTIN: <strong>{merchantGstin}</strong></p>
                  <p className="text-slate-500">FSSAI / BIS Certified Registered Vendor</p>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-slate-900 block">INV-GATE-2026-8819</span>
                  <span className="text-slate-500 text-[11px]">{today}</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold mt-1 inline-block">
                    PAID VIA UPI
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Customer Billing &amp; Gate Dispatch:</span>
                <p className="font-bold text-slate-800">Rahul Kulkarni (Tower 4, Gate 2, Amanora Park Town)</p>
                <p className="text-slate-500">Phone: +91 98220 01100 · State Code: 27 (Maharashtra)</p>
              </div>

              {/* Items Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-100 text-slate-700 font-bold">
                    <tr>
                      <th className="p-2.5">Item Description</th>
                      <th className="p-2.5">HSN</th>
                      <th className="p-2.5 text-center">Qty</th>
                      <th className="p-2.5 text-right">Taxable</th>
                      <th className="p-2.5 text-right">CGST (9%)</th>
                      <th className="p-2.5 text-right">SGST (9%)</th>
                      <th className="p-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 font-mono">
                    <tr>
                      <td className="p-2.5 font-sans font-medium text-slate-900">Samsung 653 L Convertible Inverter Refrigerator (Black DOI)</td>
                      <td className="p-2.5">84182100</td>
                      <td className="p-2.5 text-center">1</td>
                      <td className="p-2.5 text-right">₹70,330.50</td>
                      <td className="p-2.5 text-right">₹6,329.75</td>
                      <td className="p-2.5 text-right">₹6,329.75</td>
                      <td className="p-2.5 text-right font-bold text-slate-900">₹82,990.00</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="flex justify-between items-end pt-2">
                <div className="text-[10px] text-slate-400 space-y-0.5">
                  <p>• Generated automatically by Gate Commerce Platform</p>
                  <p>• Input Tax Credit (ITC) Eligible for GST Registered Entities</p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500 block">Total Invoice Value (Incl. Taxes)</span>
                  <span className="text-xl font-black text-slate-900">₹82,990.00</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSampleInvoiceModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs cursor-pointer"
              >
                Close Preview
              </button>
            </div>

          </div>
        </div>
      )}

      {/* =========================================================================
          INTERACTIVE DRAWERS (SLIDE-OUT SHOPPING BAG)
         ========================================================================= */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs transition">
          <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden">

            {/* Drawer Header */}
            <div className="p-4 border-b border-slate-200 bg-white text-slate-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <IconAllItems className="w-5 h-5 text-[#E23744]" />
                <h3 className="font-bold text-base">Your Shopping Bag ({cartCount} items)</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {cartItemsList.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <div className="w-16 h-16 rounded-full bg-slate-100 mx-auto flex items-center justify-center text-slate-400">
                    <IconAllItems className="w-8 h-8 text-slate-400" />
                  </div>
                  <h4 className="font-bold text-base text-slate-900">Your Bag is Empty</h4>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Explore our local catalog across Mobiles, Refrigerators, Books, and Fashion to add items.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsCartOpen(false)}
                    className="px-5 py-2.5 rounded-xl bg-[#E23744] text-white text-xs font-bold cursor-pointer"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {cartItemsList.map((item, idx) => {
                    const cartKey = Object.keys(cart)[idx] || item.product.id;
                    const itemUnitPrice = item.configuredPrice || item.product.price;
                    return (
                      <div key={cartKey} className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-3 shadow-2xs">
                        <div className="space-y-0.5">
                          <span className="text-[10px] text-[#E23744] font-bold block">{item.shop.name}</span>
                          <h5 className="font-bold text-xs text-slate-900 line-clamp-1">{item.product.name}</h5>
                          {(item.selectedColor || item.selectedVariant) && (
                            <span className="text-[10px] text-slate-500 block">
                              {item.selectedColor} · {item.selectedVariant}
                            </span>
                          )}
                          <span className="text-xs font-black text-slate-900 block">{inr(itemUnitPrice * item.qty)}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                            <button
                              type="button"
                              onClick={() => removeFromCart(cartKey)}
                              className="w-6 h-6 rounded bg-white hover:bg-slate-200 font-bold flex items-center justify-center text-xs cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-6 text-center font-bold text-xs">{item.qty}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setCart((prev) => ({
                                  ...prev,
                                  [cartKey]: { ...item, qty: item.qty + 1 },
                                }));
                              }}
                              className="w-6 h-6 rounded bg-white hover:bg-slate-200 font-bold flex items-center justify-center text-xs cursor-pointer"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => deleteItem(cartKey)}
                            className="text-slate-400 hover:text-red-500 p-1 cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Delivery details form */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                    <h5 className="font-bold text-xs text-slate-900">Doorstep Gate Handover Address</h5>
                    <input
                      type="text"
                      value={orderName}
                      onChange={(e) => setOrderName(e.target.value)}
                      placeholder="Your Full Name"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white"
                      required
                    />
                    <input
                      type="tel"
                      value={orderPhone}
                      onChange={(e) => setOrderPhone(e.target.value)}
                      placeholder="Phone Number (for gate delivery call)"
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white"
                      required
                    />
                    <textarea
                      value={orderAddress}
                      onChange={(e) => setOrderAddress(e.target.value)}
                      placeholder="Tower / Flat / Gate details"
                      rows={2}
                      className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white"
                      required
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Footer with Checkout */}
            {cartItemsList.length > 0 && (
              <div className="p-4 border-t border-slate-200 bg-white space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500 font-semibold">Total Amount</span>
                  <span className="font-black text-xl text-slate-900">{inr(cartSubtotal)}</span>
                </div>
                <button
                  type="button"
                  disabled={orderPlacing}
                  onClick={handleCheckout}
                  className="w-full py-3 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-bold text-sm shadow-md transition disabled:opacity-50 cursor-pointer"
                >
                  {orderPlacing ? "Placing Order..." : `Place Order (${inr(cartSubtotal)})`}
                </button>
                <p className="text-[10px] text-center text-slate-500">
                  <svg className="w-3.5 h-3.5 inline mr-1 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg> Inspect goods on arrival. Pay Cash or UPI at your township gate.
                </p>
              </div>
            )}

          </div>
        </div>
      )}

      {/* =========================================================================
          ORDER SUCCESS CONFIRMATION MODAL
         ========================================================================= */}
      {orderSuccessCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
              <IconCheckCircle className="w-8 h-8 text-emerald-600" />
            </div>
            <h3 className="text-xl font-black text-slate-900">Order Placed Successfully!</h3>
            <p className="text-xs text-slate-600">
              Thank you, <strong>{orderSuccessCard.customerName}</strong>. Your customized order of {orderSuccessCard.count} item(s) totaling <strong>{inr(orderSuccessCard.total)}</strong> has been dispatched with an official GST invoice.
            </p>
            <div className="p-3 bg-slate-50 rounded-xl text-xs font-mono text-slate-600 border border-slate-200">
              Order ID: {orderSuccessCard.id} · ETA: 35 Mins Gate Handover
            </div>
            <button
              type="button"
              onClick={() => setOrderSuccessCard(null)}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-[#E23744] text-white font-bold text-xs transition cursor-pointer"
            >
              Continue Exploring Gate
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          EVENT PASS BOOKING MODAL
         ========================================================================= */}
      {bookingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-base text-slate-900">Book Event Visitor Pass</h3>
              <button
                type="button"
                onClick={() => setBookingEvent(null)}
                className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1">
              <h4 className="font-black text-sm text-[#E23744]">{bookingEvent.title}</h4>
              <p className="text-xs text-slate-500">{bookingEvent.venue.name}, {bookingEvent.venue.area}</p>
              <p className="text-xs font-bold text-slate-700">{bookingEvent.date} ({bookingEvent.start} - {bookingEvent.end})</p>
            </div>

            <form onSubmit={handleBookTicket} className="space-y-3 pt-2">
              <input
                type="text"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                placeholder="Visitor Full Name"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                required
              />
              <input
                type="tel"
                value={visitorPhone}
                onChange={(e) => setVisitorPhone(e.target.value)}
                placeholder="Mobile Number (for digital pass QR SMS)"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                required
              />

              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setPassType("free_entry")}
                  className={`p-2.5 rounded-xl border font-bold text-center cursor-pointer ${passType === "free_entry"
                    ? "border-[#E23744] bg-red-50 text-[#E23744]"
                    : "border-slate-200 text-slate-600"
                    }`}
                >
                  General Entry Pass (Free)
                </button>
                <button
                  type="button"
                  onClick={() => setPassType("vip_fast_pass")}
                  className={`p-2.5 rounded-xl border font-bold text-center cursor-pointer ${passType === "vip_fast_pass"
                    ? "border-[#E23744] bg-red-50 text-[#E23744]"
                    : "border-slate-200 text-slate-600"
                    }`}
                >
                  VIP Fast Pass (₹199)
                </button>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="font-semibold text-slate-600">Passes Count:</span>
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPassCount((p) => Math.max(1, p - 1))}
                    className="w-6 h-6 rounded bg-slate-100 font-bold cursor-pointer"
                  >
                    −
                  </button>
                  <span className="font-bold">{passCount}</span>
                  <button
                    type="button"
                    onClick={() => setPassCount((p) => p + 1)}
                    className="w-6 h-6 rounded bg-slate-100 font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {passBookingError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {passBookingError}
                </div>
              )}

              <button
                type="submit"
                disabled={passBookingBusy}
                className="w-full py-2.5 rounded-xl bg-[#E23744] hover:bg-[#CB202D] disabled:opacity-60 text-white font-bold text-xs shadow-md transition cursor-pointer"
              >
                {passBookingBusy ? "Issuing Pass..." : "Confirm Pass Reservation"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          PASS CONFIRMATION CARD
         ========================================================================= */}
      {ticketConfirmed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-red-100 text-[#E23744] mx-auto flex items-center justify-center">
              <IconTicketPass className="w-8 h-8 text-[#E23744]" />
            </div>
            <h3 className="text-xl font-black text-slate-900">Pass Confirmed!</h3>
            <div className="flex justify-center">
              <div className="p-2.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <SvgQrCode value={ticketConfirmed.id} size={108} />
              </div>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs text-left">
              <p><strong>Event:</strong> {ticketConfirmed.eventTitle}</p>
              <p><strong>Venue:</strong> {ticketConfirmed.venue}</p>
              <p><strong>Schedule:</strong> {ticketConfirmed.date}</p>
              <p><strong>Pass Holder:</strong> {ticketConfirmed.name} ({ticketConfirmed.seats} Passes)</p>
              <p><strong>Tier:</strong> {ticketConfirmed.type}</p>
              <p className="font-mono text-[#E23744] font-bold">Pass Code: {ticketConfirmed.id}</p>
            </div>
            <p className="text-[10px] text-slate-500">Present this pass QR at the gate checkpoint for fast-track entry.</p>
            <div className="flex gap-2">
              <Link
                href={`/events/${ticketConfirmed.eventSlug}/checkin`}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 font-bold text-xs transition"
              >
                Open Gate Portal
              </Link>
              <button
                type="button"
                onClick={() => setTicketConfirmed(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
