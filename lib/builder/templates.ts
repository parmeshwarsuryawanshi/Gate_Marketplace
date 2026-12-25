import type { CommerceIndustry, WebsiteConfig } from "./types";
import {
  createFashionPreset,
  createGeneralCommercePreset,
  createHostPreset,
  createJewelleryPreset,
  createRetailPreset,
} from "./presets";

export interface WebsiteTemplate {
  id: string;
  name: string;
  category: "Jewellery" | "Fashion" | "Food & Grocery" | "Electronics" | "Events" | "Services";
  industry: CommerceIndustry;
  styleTag: string;
  description: string;
  accentColor: string;
  previewImage: string;
  createConfig: (businessName: string, existing?: WebsiteConfig) => WebsiteConfig;
}

export function mergeExistingBrandIntoTemplate(
  templateConfig: WebsiteConfig,
  existing?: WebsiteConfig
): WebsiteConfig {
  if (!existing) return templateConfig;
  return {
    ...templateConfig,
    businessName: existing.businessName || templateConfig.businessName,
    socialLinks: {
      ...templateConfig.socialLinks,
      ...existing.socialLinks,
    },
    versioning: existing.versioning,
  };
}

function applyThemeOverride(
  base: WebsiteConfig,
  themePatch: Partial<WebsiteConfig["theme"]>,
  heroPatch?: { heading?: string; subheading?: string; badge?: string; mediaUrl?: string; bg?: string; fg?: string }
): WebsiteConfig {
  const nextPages = base.pages.map((p, idx) => {
    if (idx !== 0 || !heroPatch) return p;
    return {
      ...p,
      sections: p.sections.map((s) => {
        if (s.typeKey !== "hero_banner") return s;
        return {
          ...s,
          styles: {
            ...s.styles,
            ...(heroPatch.bg ? { backgroundType: "color" as const, backgroundColor: heroPatch.bg } : {}),
            ...(heroPatch.fg ? { textColor: heroPatch.fg } : {}),
          },
          content: {
            ...s.content,
            ...(heroPatch.heading ? { heading: heroPatch.heading } : {}),
            ...(heroPatch.subheading ? { subheading: heroPatch.subheading } : {}),
            ...(heroPatch.badge ? { badge: heroPatch.badge } : {}),
            ...(heroPatch.mediaUrl ? { mediaUrl: heroPatch.mediaUrl } : {}),
          },
        };
      }),
    };
  });

  return {
    ...base,
    theme: {
      ...base.theme,
      ...themePatch,
    },
    pages: nextPages,
  };
}

export const WEBSITE_TEMPLATES: WebsiteTemplate[] = [
  {
    id: "royal-heritage-jewellery",
    name: "Royal Heritage Jewellery",
    category: "Jewellery",
    industry: "jewellery",
    styleTag: "Luxury Serif",
    description: "Deep emerald & antique gold aesthetic with hallmark trust badges, bridal showcase, and WhatsApp concierge.",
    accentColor: "#0D3B26",
    previewImage: "/media/jewellery.jpg",
    createConfig: (businessName, existing) =>
      mergeExistingBrandIntoTemplate(createJewelleryPreset(businessName), existing),
  },
  {
    id: "minimalist-fashion-editorial",
    name: "Minimalist Fashion Editorial",
    category: "Fashion",
    industry: "fashion",
    styleTag: "Editorial Clean",
    description: "Warm ivory canvas, refined serif headings, lookbook grid, and size/fabric storytelling for boutique labels.",
    accentColor: "#1E293B",
    previewImage: "/media/fashion.jpg",
    createConfig: (businessName, existing) =>
      mergeExistingBrandIntoTemplate(createFashionPreset(businessName), existing),
  },
  {
    id: "bold-streetwear-sneakers",
    name: "Bold Streetwear & Sneakers",
    category: "Fashion",
    industry: "fashion",
    styleTag: "High-Contrast Drop",
    description: "Obsidian dark-mode hero with electric crimson CTAs tailored for limited-edition drops, kicks, and youth apparel.",
    accentColor: "#E23744",
    previewImage: "/media/accessories.jpg",
    createConfig: (businessName, existing) =>
      mergeExistingBrandIntoTemplate(
        applyThemeOverride(
          createFashionPreset(businessName),
          {
            primaryColor: "#E23744",
            accentColor: "#09090B",
            fontHeading: "sans",
            radius: "none",
          },
          {
            heading: `${businessName} · Limited Season Drop`,
            subheading: "Heavyweight 280 GSM cotton tees, limited streetwear, and verified sneakers with same-day gate handover.",
            badge: "NEW DROP LIVE",
            bg: "#09090B",
            fg: "#FAFAFA",
            mediaUrl: "/media/accessories.jpg",
          }
        ),
        existing
      ),
  },
  {
    id: "organic-pantry-provisions",
    name: "Organic Pantry & Provisions",
    category: "Food & Grocery",
    industry: "retail",
    styleTag: "Fresh & Earthy",
    description: "Forest-green and cream layout built for daily essentials, dry fruits, cold-pressed oils, and neighborhood delivery.",
    accentColor: "#15803D",
    previewImage: "/media/food.jpg",
    createConfig: (businessName, existing) =>
      mergeExistingBrandIntoTemplate(createRetailPreset(businessName), existing),
  },
  {
    id: "artisan-bakery-cafe",
    name: "Artisan Bakery & Café",
    category: "Food & Grocery",
    industry: "retail",
    styleTag: "Warm Patisserie",
    description: "Espresso & warm amber tones for sourdough bakeries, mithai boxes, festive hampers, and weekend pop-up menus.",
    accentColor: "#B45309",
    previewImage: "/media/chocolates.jpg",
    createConfig: (businessName, existing) =>
      mergeExistingBrandIntoTemplate(
        applyThemeOverride(
          createRetailPreset(businessName),
          {
            primaryColor: "#B45309",
            accentColor: "#451A03",
            fontHeading: "serif",
            radius: "xl",
          },
          {
            heading: `Freshly Baked Daily at ${businessName}`,
            subheading: "Small-batch confections, artisanal chocolates, and festive gift boxes delivered warm to your gate.",
            badge: "FRESH BATCH TODAY",
            bg: "#451A03",
            fg: "#FFFBEB",
            mediaUrl: "/media/chocolates.jpg",
          }
        ),
        existing
      ),
  },
  {
    id: "tech-gadgets-flagship",
    name: "Tech & Gadgets Flagship",
    category: "Electronics",
    industry: "general_commerce",
    styleTag: "Sleek Modern",
    description: "Crisp slate & electric-blue storefront highlighting specs, warranty badges, and open-box gate verification.",
    accentColor: "#2563EB",
    previewImage: "/media/electronics.jpg",
    createConfig: (businessName, existing) =>
      mergeExistingBrandIntoTemplate(
        applyThemeOverride(
          createGeneralCommercePreset(businessName),
          {
            primaryColor: "#2563EB",
            accentColor: "#0F172A",
            fontHeading: "sans",
            radius: "md",
          },
          {
            heading: `${businessName} · Official Tech & Audio`,
            subheading: "5G smartphones, ANC audio, and smart home appliances with GST tax invoices and open-box verification.",
            badge: "AUTHORIZED RETAILER",
            bg: "#0F172A",
            fg: "#F8FAFC",
            mediaUrl: "/media/electronics.jpg",
          }
        ),
        existing
      ),
  },
  {
    id: "weekend-flea-event-hub",
    name: "Weekend Flea & Event Hub",
    category: "Events",
    industry: "market_host",
    styleTag: "Festival & Tickets",
    description: "Complete event microsite with schedule, exhibitor callout, venue map anchor, and instant QR pass booking.",
    accentColor: "#E23744",
    previewImage: "/media/flea-festival-lights.jpg",
    createConfig: (businessName, existing) =>
      mergeExistingBrandIntoTemplate(createHostPreset(businessName), existing),
  },
  {
    id: "modern-service-studio",
    name: "Modern Service & Studio",
    category: "Services",
    industry: "general_commerce",
    styleTag: "Minimal Studio",
    description: "Clean monochrome & indigo layout for bespoke studios, workshops, custom tailoring, and appointment bookings.",
    accentColor: "#4F46E5",
    previewImage: "/media/flea-saturday-pottery.jpg",
    createConfig: (businessName, existing) =>
      mergeExistingBrandIntoTemplate(
        applyThemeOverride(
          createGeneralCommercePreset(businessName),
          {
            primaryColor: "#4F46E5",
            accentColor: "#1E1B4B",
            fontHeading: "sans",
            radius: "3xl",
          },
          {
            heading: `${businessName} · Bespoke Craft & Studio`,
            subheading: "Book private studio sessions, custom commissions, and curated workshops directly online.",
            badge: "BOOKINGS OPEN",
            bg: "#1E1B4B",
            fg: "#EEF2FF",
            mediaUrl: "/media/flea-saturday-pottery.jpg",
          }
        ),
        existing
      ),
  },
];
