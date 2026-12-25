"use client";

import type { CommerceIndustry, GlobalTheme, WebsiteConfig } from "@/lib/builder/types";
import { getPresetForIndustry } from "@/lib/builder/presets";
import { useMarket } from "@/components/market-provider";
import { btnAccent, field } from "@/components/ui";
import React, { useState } from "react";

const PALETTE_OPTIONS: Array<{
  name: string;
  primary: string;
  accent: string;
  bg: string;
  text: string;
}> = [
  { name: "Zomato Crimson", primary: "#E23744", accent: "#CB202D", bg: "#FFFFFF", text: "#1C1C1C" },
  { name: "Royal Emerald", primary: "#0f3322", accent: "#d4af37", bg: "#ffffff", text: "#1a2e22" },
  { name: "Midnight Gold", primary: "#18181b", accent: "#eab308", bg: "#fafaf9", text: "#09090b" },
  { name: "Heritage Indigo", primary: "#1e293b", accent: "#38bdf8", bg: "#f8fafc", text: "#0f172a" },
  { name: "Rose Quartz", primary: "#831843", accent: "#f43f5e", bg: "#fdf2f8", text: "#4c0519" },
  { name: "Nordic Slate", primary: "#334155", accent: "#64748b", bg: "#f8fafc", text: "#1e293b" },
];

const INDUSTRIES: Array<{
  id: CommerceIndustry;
  title: string;
  tagline: string;
  icon: React.ReactNode;
  defaultHeadline: string;
}> = [
  {
    id: "jewellery",
    title: "Jewellery & Luxury Ornaments",
    tagline: "BIS 916 Gold, Certified Solitaires & Polki Sets",
    icon: (
      <svg className="w-6 h-6 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
    ),
    defaultHeadline: "Handcrafted Gold & Diamond Masterpieces",
  },
  {
    id: "fashion",
    title: "Fashion, Apparel & Designer Studio",
    tagline: "Handloom Sarees, Kurtis, Indo-Western & Festive Silks",
    icon: (
      <svg className="w-6 h-6 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
      </svg>
    ),
    defaultHeadline: "Couture Tailored for Celebrations",
  },
  {
    id: "retail",
    title: "Supermarket, Grocery & Food Delights",
    tagline: "Farm Fresh Produce, Organic Spices & Gourmet Treats",
    icon: (
      <svg className="w-6 h-6 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    ),
    defaultHeadline: "Pure, Natural & Daily Essentials",
  },
  {
    id: "general_commerce",
    title: "General Multi-Category Commerce",
    tagline: "Home Decor, Accessories, Crafts & Lifestyle Goods",
    icon: (
      <svg className="w-6 h-6 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
      </svg>
    ),
    defaultHeadline: "Everyday Lifestyle & Artisan Finds",
  },
  {
    id: "market_host",
    title: "Market Host & Event Organizer",
    tagline: "Township Fleas, Society Bazaars & Pop-up Festivals",
    icon: (
      <svg className="w-6 h-6 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
    defaultHeadline: "Discover Premier Weekend Flea Markets",
  },
];

export function StudioWizardModal({
  isOpen,
  onClose,
  onComplete,
  initialName,
}: {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (config: WebsiteConfig) => void;
  initialName?: string;
}) {
  const { state } = useMarket();
  const shop = state.shop || state.shops.find((s) => s.ownerId === state.actorId) || state.shops[0];
  const stallProducts = state.products.filter((p) => p.shopId === shop?.id);

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7>(1);

  // Form State
  const [industry, setIndustry] = useState<CommerceIndustry>("jewellery");
  const [storeName, setStoreName] = useState(initialName || shop?.name || "Kalyan Heritage Jewellers");
  const [tagline, setTagline] = useState(
    shop?.about || "Generations of Craftsmanship · Certified BIS Hallmarked Jewellery"
  );
  const [phone, setPhone] = useState(shop?.phone || "9822012345");
  const [email, setEmail] = useState("concierge@artisanstore.com");
  const [area, setArea] = useState(shop?.area || "Amanora Town Centre, Pune");

  // Visual Palette
  const [selectedPalette, setSelectedPalette] = useState(PALETTE_OPTIONS[0]);
  const [fontHeading, setFontHeading] = useState<GlobalTheme["fontHeading"]>("serif");
  const [borderRadius, setBorderRadius] = useState<GlobalTheme["radius"]>("xl");

  // Header & Navigation
  const [headerStyle, setHeaderStyle] = useState<"standard" | "centered" | "minimal">("standard");
  const [stickyHeader, setStickyHeader] = useState(true);
  const [announcementText, setAnnouncementText] = useState(
    "Complimentary insured delivery on all orders across Pune"
  );

  // Hero Section
  const [heroHeading, setHeroHeading] = useState("Handcrafted Gold & Diamond Masterpieces");
  const [heroSubheading, setHeroSubheading] = useState(
    "Every design is forged with certified natural gemstones and lifetime buyback guarantee."
  );

  // Products
  const [importStallProducts, setImportStallProducts] = useState(stallProducts.length > 0);

  if (!isOpen) return null;

  function handleIndustrySelect(ind: CommerceIndustry) {
    setIndustry(ind);
    const indData = INDUSTRIES.find((i) => i.id === ind);
    if (indData) {
      setHeroHeading(indData.defaultHeadline);
    }
  }

  function handleFinalize() {
    // Generate clean base preset
    const preset = getPresetForIndustry(industry, storeName);

    // Apply identity
    preset.businessName = storeName.trim() || preset.businessName;
    preset.socialLinks = {
      ...preset.socialLinks,
      phone: phone.trim(),
      email: email.trim(),
      whatsapp: phone.trim(),
    };

    // Apply theme
    preset.theme = {
      primaryColor: selectedPalette.primary,
      accentColor: selectedPalette.accent,
      backgroundColor: selectedPalette.bg,
      textColor: selectedPalette.text,
      fontHeading,
      fontBody: "outfit",
      radius: borderRadius,
    };

    // Apply Navigation & Footer
    preset.navigation.headerStyle = headerStyle;
    preset.navigation.sticky = stickyHeader;
    if (announcementText.trim()) {
      preset.navigation.announcementBar = {
        enabled: true,
        text: announcementText.trim(),
        backgroundColor: selectedPalette.primary,
        textColor: "#ffffff",
      };
    }
    preset.footer.copyrightText = `© ${new Date().getFullYear()} ${storeName}. Handcrafted in ${area}.`;

    // Apply Hero Section customization
    const homePage = preset.pages.find((p) => p.id === "home") || preset.pages[0];
    if (homePage) {
      const heroSection = homePage.sections.find(
        (s) => s.typeKey === "hero_banner" || s.typeKey === "hero_carousel"
      );
      if (heroSection) {
        heroSection.content.heading = heroHeading.trim() || heroSection.content.heading;
        heroSection.content.subheading = heroSubheading.trim() || heroSection.content.subheading;
        heroSection.styles.backgroundColor = selectedPalette.primary;
      }

      // If user chose to import stall products
      if (importStallProducts && stallProducts.length > 0) {
        const productGridSec = homePage.sections.find(
          (s) => s.typeKey === "product_grid" || s.typeKey === "featured_products"
        );
        if (productGridSec) {
          productGridSec.content.items = stallProducts.map((p) => ({
            name: p.name,
            title: p.name,
            price: `₹${p.price.toLocaleString("en-IN")}`,
            detail: p.detail || "Artisan creation",
            image: "/media/jewellery.jpg",
          }));
        }
      }
    }

    onComplete(preset);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-3xl overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl flex flex-col max-h-[92vh]">
        {/* Top Header with Progress Dots */}
        <div className="border-b border-zinc-200 bg-zinc-50 px-6 py-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#E23744]">
              Website Creation Wizard · Step {step} of 7
            </span>
            <h2 className="font-display text-lg font-bold text-zinc-900">
              {step === 1 && "1. Select Your Business Industry"}
              {step === 2 && "2. Set Your Business Identity"}
              {step === 3 && "3. Visual Brand Kit & Color Palette"}
              {step === 4 && "4. Navigation & Top Header Bar"}
              {step === 5 && "5. Hero Showcase & Value Proposition"}
              {step === 6 && "6. Products & Catalogue Ingestion"}
              {step === 7 && "7. Review & Instant Website Launch"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-200 hover:text-black transition"
          >
            ✕
          </button>
        </div>

        {/* Step Progress Indicator Bar */}
        <div className="flex h-1.5 w-full bg-zinc-100">
          <div
            className="bg-[#E23744] transition-all duration-300"
            style={{ width: `${(step / 7) * 100}%` }}
          />
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* STEP 1: INDUSTRY */}
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-xs text-zinc-600">
                Select the industry that best matches your offerings. Our engine will configure tailored sections, pages, trust badges, and conversion funnels for this category.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {INDUSTRIES.map((ind) => (
                  <button
                    key={ind.id}
                    type="button"
                    onClick={() => handleIndustrySelect(ind.id)}
                    className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                      industry === ind.id
                        ? "border-[#E23744] bg-red-50/50 ring-2 ring-[#E23744]/20"
                        : "border-zinc-200 bg-white hover:border-[#E23744]/40 hover:bg-zinc-50"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center shrink-0 border border-zinc-200">
                      {ind.icon}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-zinc-900">{ind.title}</h3>
                      <p className="mt-0.5 text-xs text-zinc-500">{ind.tagline}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: BUSINESS IDENTITY */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-xs text-[#71717A]">
                Enter contact and store information. These will automatically populate across headers, contact buttons, WhatsApp enquiry links, and footers.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-[#52525B]">Business / Store Name</label>
                  <input
                    className={`${field} mt-1`}
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="e.g. Royal Solitaire Boutiques"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-[#52525B]">Store Tagline / Slogan</label>
                  <input
                    className={`${field} mt-1`}
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="e.g. 100% Hallmarked Handcrafted Gold & Diamonds"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#52525B]">WhatsApp Contact Phone</label>
                  <input
                    className={`${field} mt-1`}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9822012345"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#52525B]">Customer Support Email</label>
                  <input
                    className={`${field} mt-1`}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contact@store.com"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-[#52525B]">Physical Location / Landmark</label>
                  <input
                    className={`${field} mt-1`}
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="e.g. Amanora Mall Stall A4, Pune"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: BRAND KIT & COLORS */}
          {step === 3 && (
            <div className="space-y-4">
              <p className="text-xs text-[#71717A]">
                Select your luxury color harmony and typography. These styles will harmonize every section automatically.
              </p>
              <div>
                <label className="text-xs font-bold text-[#52525B]">Preset Color Harmonies</label>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                  {PALETTE_OPTIONS.map((pal) => (
                    <button
                      key={pal.name}
                      type="button"
                      onClick={() => setSelectedPalette(pal)}
                      className={`flex flex-col gap-2 rounded-2xl border p-3 text-left transition ${
                        selectedPalette.name === pal.name
                          ? "border-[#E23744] bg-[#fffaf4] ring-2 ring-[#E23744]/20"
                          : "border-[#E4E4E7] bg-white hover:border-[#E23744]/40"
                      }`}
                    >
                      <div className="flex h-6 w-full overflow-hidden rounded-lg">
                        <span className="w-1/2" style={{ backgroundColor: pal.primary }} />
                        <span className="w-1/4" style={{ backgroundColor: pal.accent }} />
                        <span className="w-1/4" style={{ backgroundColor: pal.bg }} />
                      </div>
                      <span className="text-xs font-bold text-[#1C1C1C]">{pal.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 pt-2">
                <div>
                  <label className="text-xs font-bold text-[#52525B]">Primary Font Style</label>
                  <select
                    className={`${field} mt-1`}
                    value={fontHeading}
                    onChange={(e) => setFontHeading(e.target.value as GlobalTheme["fontHeading"])}
                  >
                    <option value="serif">Playfair Display / Serif (Luxury, Heritage)</option>
                    <option value="outfit">Outfit / Geometric (Modern, Premium)</option>
                    <option value="sans">Inter / Clean Sans (Technical, Crisp)</option>
                    <option value="mono">Space Mono (Artisan, Industrial)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#52525B]">Corner Border Radius</label>
                  <select
                    className={`${field} mt-1`}
                    value={borderRadius}
                    onChange={(e) => setBorderRadius(e.target.value as GlobalTheme["radius"])}
                  >
                    <option value="none">Sharp Corners (0px - Architectural Luxe)</option>
                    <option value="md">Soft Rounded (8px - Classic)</option>
                    <option value="xl">Smooth Pill (16px - Contemporary)</option>
                    <option value="3xl">Ultra Modern (24px - App Style)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: NAVIGATION & HEADER */}
          {step === 4 && (
            <div className="space-y-4">
              <p className="text-xs text-[#71717A]">
                Configure how visitors navigate your showcase and access direct WhatsApp purchase buttons.
              </p>
              <div>
                <label className="text-xs font-bold text-[#52525B]">Top Header Layout</label>
                <div className="mt-2 grid gap-3 sm:grid-cols-3">
                  {[
                    { id: "standard", title: "Standard Left Logo", desc: "Logo left, links center, CTA right" },
                    { id: "centered", title: "Centered Masterpiece", desc: "Logo centered with split navigation" },
                    { id: "minimal", title: "Minimal Luxe", desc: "Ultra clean with hamburger drawer" },
                  ].map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setHeaderStyle(h.id as "standard" | "centered" | "minimal")}
                      className={`rounded-2xl border p-3 text-left transition ${
                        headerStyle === h.id
                          ? "border-[#E23744] bg-[#fffaf4] ring-2 ring-[#E23744]/20"
                          : "border-[#E4E4E7] bg-white hover:border-[#E23744]/40"
                      }`}
                    >
                      <h4 className="font-bold text-xs text-[#1C1C1C]">{h.title}</h4>
                      <p className="mt-1 text-[11px] text-[#71717A]">{h.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  id="stickyHeaderCheck"
                  checked={stickyHeader}
                  onChange={(e) => setStickyHeader(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#E23744]"
                />
                <label htmlFor="stickyHeaderCheck" className="text-xs font-bold text-[#1C1C1C]">
                  Sticky Header (Keeps navigation visible as customer scrolls down)
                </label>
              </div>

              <div>
                <label className="text-xs font-bold text-[#52525B]">Top Announcement Bar Text</label>
                <input
                  className={`${field} mt-1`}
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  placeholder="e.g. Free insured delivery across Pune · Visit Stall A3"
                />
              </div>
            </div>
          )}

          {/* STEP 5: HERO SHOWCASE */}
          {step === 5 && (
            <div className="space-y-4">
              <p className="text-xs text-[#71717A]">
                Your hero banner is the first impression. Craft a high-converting headline that grabs customer attention.
              </p>
              <div>
                <label className="text-xs font-bold text-[#52525B]">Main Hero Headline</label>
                <input
                  className={`${field} mt-1`}
                  value={heroHeading}
                  onChange={(e) => setHeroHeading(e.target.value)}
                  placeholder="e.g. Handcrafted Gold & Diamond Masterpieces"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#52525B]">Supporting Hero Description</label>
                <textarea
                  className={`${field} mt-1 h-20 resize-none`}
                  value={heroSubheading}
                  onChange={(e) => setHeroSubheading(e.target.value)}
                  placeholder="Describe your uniqueness, certifications, warranty, or festive discounts."
                />
              </div>
            </div>
          )}

          {/* STEP 6: PRODUCTS & CATALOGUE */}
          {step === 6 && (
            <div className="space-y-4">
              <p className="text-xs text-[#71717A]">
                Choose how products will be loaded into your showcase website.
              </p>
              {stallProducts.length > 0 ? (
                <div className="rounded-2xl border border-emerald-300 bg-emerald-50/60 p-4">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-600 animate-pulse" />
                    <h4 className="font-bold text-xs text-emerald-900">
                      Found {stallProducts.length} items in your stall inventory!
                    </h4>
                  </div>
                  <p className="mt-1 text-xs text-emerald-800">
                    You can automatically import these products and categories into your website showcase.
                  </p>
                  <label className="mt-3 flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={importStallProducts}
                      onChange={(e) => setImportStallProducts(e.target.checked)}
                      className="h-4 w-4 rounded accent-emerald-600"
                    />
                    <span className="text-xs font-bold text-emerald-900">
                      Import all {stallProducts.length} stall items automatically
                    </span>
                  </label>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-4 text-xs text-[#71717A]">
                  No existing stall items detected. The wizard will initialize 6 curated industry sample products which you can customize anytime.
                </div>
              )}
            </div>
          )}

          {/* STEP 7: REVIEW & INSTANT LAUNCH */}
          {step === 7 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
                  <div>
                    <h3 className="font-display font-bold text-base text-[#1C1C1C]">{storeName}</h3>
                    <p className="text-xs text-[#71717A]">{tagline}</p>
                  </div>
                  <span className="rounded-full bg-[#1C1C1C] px-3 py-1 text-xs font-bold text-white capitalize">
                    {industry}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-stone-400">Palette:</span>{" "}
                    <span className="font-bold text-[#1C1C1C]">{selectedPalette.name}</span>
                  </div>
                  <div>
                    <span className="text-stone-400">Typography:</span>{" "}
                    <span className="font-bold text-[#1C1C1C] capitalize">{fontHeading}</span>
                  </div>
                  <div>
                    <span className="text-stone-400">Contact:</span>{" "}
                    <span className="font-bold text-[#1C1C1C]">{phone}</span>
                  </div>
                  <div>
                    <span className="text-stone-400">Inventory:</span>{" "}
                    <span className="font-bold text-[#1C1C1C]">
                      {importStallProducts ? `${stallProducts.length} stall items` : "Industry curated items"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-amber-50 p-4 border border-amber-200 text-xs text-amber-900">
                ✨ Ready to launch! Clicking Launch will generate a 75-section responsive architecture tailored for your store. You can edit any block anytime.
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="border-t border-[#E4E4E7] bg-[#fffaf4] px-6 py-3.5 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => (s > 1 ? ((s - 1) as typeof s) : s))}
            className="rounded-xl border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-bold text-[#1C1C1C] hover:bg-[#F8F8F8] disabled:opacity-30"
          >
            ← Previous
          </button>

          {step < 7 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s < 7 ? ((s + 1) as typeof s) : s))}
              className={`${btnAccent} px-6 py-2 text-xs font-bold shadow-xs`}
            >
              Continue Next →
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinalize}
              className="rounded-xl bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
            >
              🚀 Launch My Website Now
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

