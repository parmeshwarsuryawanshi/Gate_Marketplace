import type { CommerceIndustry, SectionInstance, WebsiteConfig } from "./types";

function deterministicSectionId(
  typeKey: string,
  typeId: number,
  heading: string,
  subheading: string,
  badge: string,
  variant: string
): string {
  const seed = [typeKey, typeId, heading || "", subheading || "", badge || "", variant || ""].join(":");
  let hash = 5381;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) + hash) + seed.charCodeAt(i);
    hash = hash & hash;
  }
  const suffix = Math.abs(hash).toString(36).padEnd(5, "0").slice(0, 5);
  return `sec-${typeKey}-${suffix}`;
}

function createSection(
  typeId: number,
  typeKey: string,
  heading: string,
  subheading: string,
  badge: string,
  stylesPartial: Partial<SectionInstance["styles"]> = {},
  contentPartial: Partial<SectionInstance["content"]> = {},
  variant = "standard",
  customId?: string
): SectionInstance {
  return {
    id: customId || deterministicSectionId(typeKey, typeId, heading, subheading, badge, variant),
    typeId,
    typeKey,
    variant,
    enabled: true,
    styles: {
      backgroundType: "color",
      backgroundColor: "#ffffff",
      textColor: "#241c16",
      paddingY: "normal",
      borderRadius: "none",
      animation: "fade-up",
      fullWidth: false,
      ...stylesPartial,
    },
    content: {
      heading,
      subheading,
      badge,
      ...contentPartial,
    },
  };
}

// 1. JEWELLERY PRESET
export function createJewelleryPreset(businessName = "Kalyan Heritage Jewellers"): WebsiteConfig {
  const homeSections: SectionInstance[] = [
    createSection(1, "announcement_bar", "Complimentary Insured Delivery on orders over ₹10,000", "", "", {
      backgroundColor: "#0d3b26",
      textColor: "#f6f1e8",
      paddingY: "compact",
    }),
    createSection(
      13,
      "hero_banner",
      "Handcrafted Gold & Diamond Jewellery",
      "Every masterpiece is forged with generational devotion, 100% BIS 916 hallmarked gold, and natural certified gemstones.",
      "Heritage Collection 2026",
      {
        backgroundType: "gradient",
        gradient: { from: "#0f3322", to: "#1f543a", direction: "to-br" },
        textColor: "#fbf8f2",
        paddingY: "spacious",
      },
      {
        mediaUrl: "/media/jewellery.jpg",
        ctaButtons: [
          { id: "b1", label: "Explore Signature Jewels", href: "#catalog", variant: "primary" },
          { id: "b2", label: "Bespoke Bridal WhatsApp", href: "https://wa.me/919876543210", variant: "whatsapp" },
        ],
      },
      "split"
    ),
    createSection(
      52,
      "trust_badges",
      "Purity & Authentication Guarantee",
      "",
      "Certified Trust",
      { backgroundColor: "#faf7f2", textColor: "#241c16", paddingY: "compact" },
      {
        items: [
          { title: "BIS 916 Hallmark", desc: "100% verified karat purity" },
          { title: "Natural Diamonds", desc: "Certified conflict-free stones" },
          { title: "Insured Transit", desc: "Covered delivery to your gate" },
          { title: "Lifetime Exchange", desc: "Guaranteed gold weight value" },
        ],
      }
    ),
    createSection(
      15,
      "shop_by_category",
      "Curated by Adornment",
      "Select your signature design from our core jewellery categories.",
      "The Catalog",
      { backgroundColor: "#ffffff", textColor: "#241c16" },
      {
        items: [
          { title: "Solitaire & Gold Rings", count: "34 designs", image: "/media/jewellery.jpg" },
          { title: "Chokers & Necklaces", count: "22 designs", image: "/media/jewellery.jpg" },
          { title: "Traditional Bangles", count: "18 designs", image: "/media/accessories.jpg" },
          { title: "Earrings & Drops", count: "40 designs", image: "/media/jewellery.jpg" },
        ],
      }
    ),
    createSection(
      17,
      "best_sellers",
      "Masterpiece Best Sellers",
      "Our most admired bridal and daily-wear creations.",
      "Most Loved",
      { backgroundColor: "#faf7f2", textColor: "#241c16" }
    ),
    createSection(
      44,
      "our_craftsmanship",
      "Preserving 80 Years of Goldsmithing",
      "Our ateliers in Pune practice lost-wax casting and intricate filigree work. Nothing is stamped out in mass factories.",
      "Handmade Heritage",
      {
        backgroundColor: "#ffffff",
        textColor: "#241c16",
      },
      {
        mediaUrl: "/media/handmade.jpg",
        items: [
          { value: "100%", label: "BIS Hallmarked" },
          { value: "300+", label: "Master Craftsmen" },
          { value: "40,000+", label: "Families Adorned" },
          { value: "Lifetime", label: "Exchange Guarantee" },
        ],
        ctaButtons: [
          { id: "c1", label: "Read Our Story", href: "/story", variant: "outline" },
          { id: "c2", label: "Book Video Call", href: "https://wa.me/919876543210", variant: "whatsapp" },
        ],
      }
    ),
    createSection(
      57,
      "faq_accordion",
      "Common Enquiries",
      "Everything you need to know regarding purity, custom orders, and doorstep payment.",
      "FAQ",
      { backgroundColor: "#faf7f2", textColor: "#241c16" }
    ),
    createSection(
      59,
      "call_to_action",
      "Create Your Bespoke Bridal Jewellery",
      "Share your design vision with our principal gemologist on WhatsApp for exact weight estimations.",
      "Custom Orders",
      {
        backgroundType: "gradient",
        gradient: { from: "#0f3322", to: "#1f543a", direction: "to-r" },
        textColor: "#ffffff",
        paddingY: "spacious",
      },
      {
        ctaButtons: [
          { id: "cta1", label: "Message on WhatsApp", href: "https://wa.me/919876543210", variant: "whatsapp" },
          { id: "cta2", label: "Call Workshop", href: "tel:9876543210", variant: "phone" },
        ],
      }
    ),
  ];

  return {
    version: 2,
    ownerType: "seller",
    ownerId: "jeweller_1",
    businessName,
    industry: "jewellery",
    theme: {
      primaryColor: "#0f3322",
      accentColor: "#d4af37",
      backgroundColor: "#faf7f2",
      textColor: "#241c16",
      fontHeading: "serif",
      fontBody: "outfit",
      radius: "xl",
    },
    socialLinks: {
      instagram: "https://instagram.com/kalyanjewellers",
      whatsapp: "https://wa.me/919876543210",
      phone: "9876543210",
    },
    navigation: {
      announcementBar: {
        enabled: true,
        text: "✨ Free Insured Delivery Across Pune · Pay Cash / UPI on Delivery",
        backgroundColor: "#0d3b26",
        textColor: "#f6f1e8",
      },
      headerStyle: "standard",
      showSearch: true,
      sticky: true,
    },
    footer: {
      style: "multi_column",
      showSocials: true,
      showNewsletter: true,
      copyrightText: `© ${new Date().getFullYear()} ${businessName}. Hallmarked jewellery on Gate.`,
    },
    pages: [
      { id: "home", slug: "", title: "Home", priority: "Essential", enabled: true, sections: homeSections },
      {
        id: "products",
        slug: "products",
        title: "Catalogue",
        priority: "Essential",
        enabled: true,
        sections: [
          createSection(
            13,
            "hero_banner",
            "Artisanal Fine Jewellery Collection",
            "Browse certified 22K/18K gold, natural diamonds, and heritage handcrafted silver creations.",
            "Complete Collection",
            { backgroundType: "color", backgroundColor: "#0f3322", textColor: "#fbf8f2", paddingY: "compact" }
          ),
          createSection(
            15,
            "shop_by_category",
            "Shop by Category",
            "Find your perfect adornment by category.",
            "Categories",
            { backgroundColor: "#ffffff", textColor: "#241c16" }
          ),
          createSection(
            17,
            "product_grid",
            "Signature Catalogue",
            "Inspected, hallmarked, and available for doorstep delivery across Pune.",
            "Masterpieces",
            { backgroundColor: "#faf7f2", textColor: "#241c16" },
            {
              ctaButtons: [{ id: "c1", label: "Open Shopping Bag", href: "#cart", variant: "primary" }],
            }
          ),
          createSection(
            61,
            "shipping_information",
            "Insured Doorstep Delivery & Payment",
            "Inspect purity hallmark at your doorstep upon arrival before completing payment via Cash or UPI.",
            "Trust Guarantee"
          ),
        ],
      },
      {
        id: "story",
        slug: "story",
        title: "Our Craft",
        priority: "Recommended",
        enabled: true,
        sections: [
          createSection(
            40,
            "brand_story",
            "Generational Goldsmithing & Ethical Sourcing",
            "Founded four decades ago, our workshop blends traditional Kundan, Polki, and temple work with contemporary precision.",
            "Atelier Heritage",
            { paddingY: "spacious", backgroundColor: "#ffffff" }
          ),
          createSection(
            22,
            "why_choose_us",
            "The Standard of Purity",
            "Every ornament is certified with uncompromising precision.",
            "Certifications"
          ),
          createSection(
            59,
            "call_to_action",
            "Have a Custom Jewellery Design in Mind?",
            "Bring your vision to life. Speak with our master karigar directly on WhatsApp.",
            "Bespoke Consultation",
            { backgroundType: "gradient", gradient: { from: "#0f3322", to: "#1f543a", direction: "to-r" }, textColor: "#ffffff" },
            { ctaButtons: [{ id: "b1", label: "WhatsApp Master Jeweler", href: "https://wa.me/919876543210", variant: "whatsapp" }] }
          ),
        ],
      },
      {
        id: "faq",
        slug: "faq",
        title: "FAQ",
        priority: "Essential",
        enabled: true,
        sections: [
          createSection(
            55,
            "faq_accordion",
            "Frequently Asked Questions",
            "Everything you need to know regarding certifications, doorstep delivery, and custom resizing.",
            "Assistance"
          ),
          createSection(
            62,
            "return_exchange_policy",
            "Doorstep Inspection & Exchange Policy",
            "Check purity hallmark, weight certificate, and finish in hand before accepting delivery.",
            "Peace of Mind"
          ),
        ],
      },
      {
        id: "contact",
        slug: "contact",
        title: "Contact",
        priority: "Essential",
        enabled: true,
        sections: [
          createSection(
            70,
            "contact_information",
            "Visit Our Atelier or Stall",
            "Find our stall at Amanora Mall weekend markets or schedule a workshop appointment.",
            "Get in Touch",
            { backgroundColor: "#ffffff" }
          ),
          createSection(
            56,
            "contact_form",
            "Send an Inquiry",
            "Looking for custom bridal sets, corporate gifts, or hallmark verification? Message us.",
            "Direct Message"
          ),
        ],
      },
    ],
  };
}

// 2. FASHION & CLOTHING BRAND PRESET
export function createFashionPreset(businessName = "Atelier Indigo"): WebsiteConfig {
  const homeSections: SectionInstance[] = [
    createSection(
      13,
      "hero_banner",
      "Pure Handloom & Contemporary Silhouettes",
      "Organic cottons, breathable weaves, and timeless everyday comfort designed and tailored in Pune.",
      "Monsoon/Autumn Collection",
      {
        backgroundType: "gradient",
        gradient: { from: "#2a1c17", to: "#452d26", direction: "to-br" },
        textColor: "#ffffff",
        paddingY: "spacious",
      },
      {
        mediaUrl: "/media/clothing.jpg",
        ctaButtons: [
          { id: "b1", label: "Shop New Season", href: "#catalog", variant: "primary" },
          { id: "b2", label: "Enquire Sizing on WhatsApp", href: "https://wa.me/919876543210", variant: "whatsapp" },
        ],
      }
    ),
    createSection(
      15,
      "shop_by_category",
      "Explore the Wardrobe",
      "Hand-finished apparel for every occasion.",
      "Categories",
      { backgroundColor: "#ffffff", textColor: "#241c16" },
      {
        items: [
          { title: "Handwoven Kurtas", count: "28 pieces", image: "/media/clothing.jpg" },
          { title: "Co-ord Linen Sets", count: "16 pieces", image: "/media/clothing.jpg" },
          { title: "Pure Silk Dupattas", count: "19 pieces", image: "/media/accessories.jpg" },
          { title: "Relaxed Trousers", count: "12 pieces", image: "/media/clothing.jpg" },
        ],
      }
    ),
    createSection(
      18,
      "new_arrivals",
      "Fresh Off the Loom",
      "Handcrafted in limited batches of 50 to maintain exclusivity and zero-waste tailoring.",
      "New Arrivals",
      { backgroundColor: "#faf7f2", textColor: "#241c16" }
    ),
    createSection(
      22,
      "why_choose_us",
      "Conscious Tailoring",
      "Every garment is crafted with respect for natural fibers and master weavers.",
      "Our Promise",
      { backgroundColor: "#ffffff", textColor: "#241c16" },
      {
        items: [
          { icon: "🌿", title: "100% Breathable Cotton", desc: "Gentle on sensitive skin and climate-adaptive." },
          { icon: "✂️", title: "Tailored Custom Fits", desc: "Send your measurements for complimentary hem adjustments." },
          { icon: "📦", title: "Try at Gate & Pay", desc: "Check fabric quality before paying on delivery." },
          { icon: "♻️", title: "Zero Plastic Packaging", desc: "Shipped in reusable fabric tote bags." },
        ],
      }
    ),
    createSection(
      59,
      "call_to_action",
      "Need Custom Sizing or Bridal Party Enquiries?",
      "Message our head stylist directly on WhatsApp with your color theme and measurements.",
      "Bespoke Fits",
      {
        backgroundType: "color",
        backgroundColor: "#c23b22",
        textColor: "#ffffff",
        paddingY: "spacious",
      },
      {
        ctaButtons: [
          { id: "f1", label: "WhatsApp Stylist", href: "https://wa.me/919876543210", variant: "secondary" },
        ],
      }
    ),
  ];

  return {
    version: 2,
    ownerType: "seller",
    ownerId: "fashion_1",
    businessName,
    industry: "fashion",
    theme: {
      primaryColor: "#2a1c17",
      accentColor: "#c23b22",
      backgroundColor: "#faf7f2",
      textColor: "#241c16",
      fontHeading: "outfit",
      fontBody: "outfit",
      radius: "xl",
    },
    socialLinks: {
      instagram: "https://instagram.com/atelierindigo",
      whatsapp: "https://wa.me/919876543210",
      phone: "9876543210",
    },
    navigation: {
      announcementBar: {
        enabled: true,
        text: "⚡ Try at Delivery & Pay Cash/UPI · Same-day dispatch across Pune",
        backgroundColor: "#2a1c17",
        textColor: "#ffffff",
      },
      headerStyle: "standard",
      showSearch: true,
      sticky: true,
    },
    footer: {
      style: "multi_column",
      showSocials: true,
      showNewsletter: true,
      copyrightText: `© ${new Date().getFullYear()} ${businessName}. Modern sustainable fashion.`,
    },
    pages: [
      { id: "home", slug: "", title: "Home", priority: "Essential", enabled: true, sections: homeSections },
      {
        id: "products",
        slug: "products",
        title: "All Clothing",
        priority: "Essential",
        enabled: true,
        sections: [
          createSection(
            13,
            "hero_banner",
            "Handloom & Contemporary Silhouettes",
            "Browse sustainable natural fibers, artisanal block prints, and breathable fits.",
            "Collection 2026",
            { backgroundColor: "#1e1b18", textColor: "#ffffff", paddingY: "compact" }
          ),
          createSection(15, "shop_by_category", "Shop by Garment", "Dresses, Co-ords, Sarees, and Kurtas.", "Categories"),
          createSection(
            17,
            "product_grid",
            "Curated Wardrobe",
            "Try at delivery and pay on arrival across Pune.",
            "Ready to Wear",
            {},
            { ctaButtons: [{ id: "c1", label: "Open Shopping Bag", href: "#cart", variant: "primary" }] }
          ),
          createSection(61, "shipping_information", "Try-at-Doorstep & Easy Exchange", "Inspect fabric and try sizing at delivery before completing payment.", "Delivery Terms"),
        ],
      },
      {
        id: "lookbook",
        slug: "lookbook",
        title: "Lookbook",
        priority: "Recommended",
        enabled: true,
        sections: [
          createSection(26, "lookbook_gallery", "Editorial Lookbook & Styling", "Real styling inspirations shot on location in Pune.", "Visual Stories"),
          createSection(40, "brand_story", "The Indigo Story", "Hand-dyed with organic indigo and stitched by local master tailors.", "Atelier Roots"),
        ],
      },
      {
        id: "contact",
        slug: "contact",
        title: "Contact & Studio",
        priority: "Essential",
        enabled: true,
        sections: [
          createSection(70, "contact_information", "Studio & Market Stall Timings", "Find our rack at weekend flea markets or message for custom fitting.", "Connect"),
          createSection(56, "contact_form", "Custom Fitting / Sizing Inquiry", "Need a custom length or size customization? Message our tailor.", "Bespoke Fit"),
        ],
      },
    ],
  };
}

// 3. RETAIL STORE PRESET
export function createRetailPreset(businessName = "Pune Artisan Provisions"): WebsiteConfig {
  const homeSections: SectionInstance[] = [
    createSection(
      13,
      "hero_banner",
      "Local Gourmet Provisions & Fresh Confections",
      "Fresh dry fruits, pure chocolate boxes, roasted savouries, and farm honey. Order directly from local producers.",
      "Delivered Fresh Today",
      {
        backgroundType: "color",
        backgroundColor: "#241c16",
        textColor: "#ffffff",
        paddingY: "spacious",
      },
      {
        mediaUrl: "/media/food.jpg",
        ctaButtons: [
          { id: "r1", label: "Browse Full Pantry", href: "#catalog", variant: "primary" },
          { id: "r2", label: "Wholesale / Gift Boxes", href: "https://wa.me/919876543210", variant: "whatsapp" },
        ],
      }
    ),
    createSection(
      15,
      "shop_by_category",
      "Shop by Department",
      "Pantry staples, confections, and festive hampers.",
      "Pantry",
      { backgroundColor: "#ffffff", textColor: "#241c16" },
      {
        items: [
          { title: "Handcrafted Chocolates", count: "14 varieties", image: "/media/chocolates.jpg" },
          { title: "Roasted Nuts & Berries", count: "20 varieties", image: "/media/food.jpg" },
          { title: "Spices & Farm Honey", count: "12 varieties", image: "/media/plants.jpg" },
          { title: "Gift Hampers", count: "8 sets", image: "/media/food.jpg" },
        ],
      }
    ),
    createSection(
      17,
      "best_sellers",
      "Today's Most Ordered",
      "Ready for instant dispatch to your residential society gate.",
      "Top Sellers",
      { backgroundColor: "#faf7f2", textColor: "#241c16" }
    ),
    createSection(
      59,
      "call_to_action",
      "Planning Festive Hampers or Bulk Corporate Orders?",
      "We customize branding, packaging, and provide wholesale rates for society festivals and offices.",
      "Bulk Orders",
      {
        backgroundType: "gradient",
        gradient: { from: "#c23b22", to: "#9a2e1c", direction: "to-r" },
        textColor: "#ffffff",
        paddingY: "normal",
      },
      {
        ctaButtons: [
          { id: "b1", label: "Enquire for Corporate Bulk", href: "https://wa.me/919876543210", variant: "secondary" },
        ],
      }
    ),
  ];

  return {
    version: 2,
    ownerType: "seller",
    ownerId: "retail_1",
    businessName,
    industry: "retail",
    theme: {
      primaryColor: "#241c16",
      accentColor: "#c23b22",
      backgroundColor: "#faf7f2",
      textColor: "#241c16",
      fontHeading: "outfit",
      fontBody: "outfit",
      radius: "xl",
    },
    socialLinks: {
      whatsapp: "https://wa.me/919876543210",
      phone: "9876543210",
    },
    navigation: {
      announcementBar: {
        enabled: true,
        text: "📦 Orders placed before 4 PM delivered same evening · Pay on arrival",
        backgroundColor: "#241c16",
        textColor: "#ffffff",
      },
      headerStyle: "standard",
      showSearch: true,
      sticky: true,
    },
    footer: {
      style: "multi_column",
      showSocials: true,
      showNewsletter: false,
      copyrightText: `© ${new Date().getFullYear()} ${businessName}. Verified local provisions on Gate.`,
    },
    pages: [
      { id: "home", slug: "", title: "Home", priority: "Essential", enabled: true, sections: homeSections },
      {
        id: "products",
        slug: "products",
        title: "All Products",
        priority: "Essential",
        enabled: true,
        sections: [
          createSection(13, "hero_banner", "Fresh Gourmet Storefront", "Pantry staples, roasted bites, and festive treats.", "Catalogue", { paddingY: "compact" }),
          createSection(15, "shop_by_category", "Pantry Categories", "Explore sweet and savoury offerings.", "Categories"),
          createSection(17, "product_grid", "Fresh Provisions", "Add to bag with cash or UPI on delivery.", "Pantry", {}, { ctaButtons: [{ id: "c1", label: "Open Shopping Bag", href: "#cart", variant: "primary" }] }),
        ],
      },
      {
        id: "contact",
        slug: "contact",
        title: "Contact & Bulk",
        priority: "Essential",
        enabled: true,
        sections: [
          createSection(70, "contact_information", "Store & Pickup Location", "Visit our physical stall at local weekend markets or order online.", "Location"),
          createSection(56, "bulk_order_enquiry", "Corporate & Bulk Inquiry", "Custom boxes for festivals, weddings, and residential associations.", "Bulk Orders"),
        ],
      },
    ],
  };
}

// 4. GENERAL E-COMMERCE PRESET
export function createGeneralCommercePreset(businessName = "Artisan Showcase Store"): WebsiteConfig {
  const base = createRetailPreset(businessName);
  base.industry = "general_commerce";
  return base;
}

// 5. MARKET HOST PRESET (FOR VENUE & EVENT ORGANIZERS)
export function createHostPreset(hostName = "Amanora Market Weekend"): WebsiteConfig {
  const homeSections: SectionInstance[] = [
    createSection(
      13,
      "hero_banner",
      "Pune's Premier Weekend Artisan Flea",
      "50+ curated stalls featuring handmade jewellery, gourmet food, independent apparel, and live acoustic music.",
      "Every Saturday & Sunday",
      {
        backgroundType: "gradient",
        gradient: { from: "#1f7a4d", to: "#134e32", direction: "to-br" },
        textColor: "#ffffff",
        paddingY: "spacious",
      },
      {
        mediaUrl: "/media/lawn.jpg",
        ctaButtons: [
          { id: "h1", label: "Apply for a Stall Space", href: "#apply", variant: "primary" },
          { id: "h2", label: "View Market Calendar", href: "#dates", variant: "secondary" },
        ],
      }
    ),
    createSection(
      22,
      "why_choose_us",
      "Why Stalls Sell Out With Us",
      "High footfall residential courtyards with pre-approved society approvals and zero setup hassle.",
      "Host Advantages",
      { backgroundColor: "#ffffff", textColor: "#241c16" },
      {
        items: [
          { icon: "👨‍👩‍👧‍👦", title: "5,000+ Weekend Footfall", desc: "Direct walk-in access from township residents." },
          { icon: "🎪", title: "Canopy & Power Provided", desc: "Includes covered 6x6 ft tables and plug points." },
          { icon: "📱", title: "Online Delivery Hub", desc: "Residents can order from your stall before and during the market." },
          { icon: "🛡️", title: "Zero Commission on Goods", desc: "You keep 100% of your sales on the day." },
        ],
      }
    ),
    createSection(
      47,
      "our_stores",
      "Upcoming Market Dates & Courtyards",
      "Reserve your table before category caps fill up.",
      "The Schedule",
      { backgroundColor: "#faf7f2", textColor: "#241c16" }
    ),
    createSection(
      59,
      "call_to_action",
      "Are You an Artisan, Cook, or Independent Brand?",
      "Submit your stall application in 2 minutes. We review catalogs within 24 hours.",
      "Vendor Applications Open",
      {
        backgroundType: "color",
        backgroundColor: "#241c16",
        textColor: "#ffffff",
        paddingY: "spacious",
      },
      {
        ctaButtons: [
          { id: "app1", label: "Apply for Stall", href: "/bookings", variant: "primary" },
          { id: "app2", label: "WhatsApp Organizer", href: "https://wa.me/919876543210", variant: "whatsapp" },
        ],
      }
    ),
  ];

  return {
    version: 2,
    ownerType: "host",
    ownerId: "host_amanora",
    businessName: hostName,
    industry: "market_host",
    theme: {
      primaryColor: "#1f7a4d",
      accentColor: "#c23b22",
      backgroundColor: "#faf7f2",
      textColor: "#241c16",
      fontHeading: "outfit",
      fontBody: "outfit",
      radius: "xl",
    },
    socialLinks: {
      whatsapp: "https://wa.me/919876543210",
      phone: "9876543210",
      instagram: "https://instagram.com/amanoramarket",
    },
    navigation: {
      announcementBar: {
        enabled: true,
        text: "🎪 Stall Applications for Upcoming Weekend Markets Open Now!",
        backgroundColor: "#1f7a4d",
        textColor: "#ffffff",
      },
      headerStyle: "standard",
      showSearch: false,
      sticky: true,
    },
    footer: {
      style: "multi_column",
      showSocials: true,
      showNewsletter: false,
      copyrightText: `© ${new Date().getFullYear()} ${hostName}. Physical markets & digital stalls on Gate.`,
    },
    pages: [
      { id: "home", slug: "", title: "Home", priority: "Essential", enabled: true, sections: homeSections },
      {
        id: "dates",
        slug: "dates",
        title: "Market Dates",
        priority: "Essential",
        enabled: true,
        sections: [
          createSection(13, "hero_banner", "Township Market Calendar", "Upcoming weekend dates at Amanora Mall, Magarpatta, and Kothrud.", "Schedule", { paddingY: "compact" }),
          createSection(47, "our_stores", "Courtyard Dates & Timings", "Check venue timings, footfall estimates, and stall rosters.", "Locations"),
        ],
      },
      {
        id: "apply",
        slug: "apply",
        title: "Stall Applications",
        priority: "Essential",
        enabled: true,
        sections: [
          createSection(22, "why_choose_us", "Vendor Amenities & Inclusions", "Canopy, tables, power, and security provided for every seller.", "Vendor Support"),
          createSection(56, "bulk_order_enquiry", "Vendor Registration Form", "Submit your business category and product photos for stall allotment.", "Apply Now"),
        ],
      },
      {
        id: "contact",
        slug: "contact",
        title: "Contact Host",
        priority: "Essential",
        enabled: true,
        sections: [
          createSection(70, "contact_information", "Host Helpdesk & Office", "Reach out to the market management committee.", "Helpdesk"),
        ],
      },
    ],
  };
}

export function getPresetForIndustry(industry: CommerceIndustry, name?: string): WebsiteConfig {
  switch (industry) {
    case "jewellery":
      return createJewelleryPreset(name);
    case "fashion":
      return createFashionPreset(name);
    case "retail":
      return createRetailPreset(name);
    case "general_commerce":
      return createGeneralCommercePreset(name);
    case "market_host":
      return createHostPreset(name);
  }
}

/**
 * Smart migration between industry presets:
 * Retains seller business name, contact info, social links, footer settings,
 * and preserves custom product listings while intelligently loading the new
 * industry's layout, palette, and page hierarchy without losing data or breaking layers.
 */
export function smartMigrateIndustry(
  currentConfig: WebsiteConfig,
  targetIndustry: CommerceIndustry
): WebsiteConfig {
  const base = getPresetForIndustry(targetIndustry, currentConfig.businessName);

  base.businessName = currentConfig.businessName || base.businessName;
  base.ownerId = currentConfig.ownerId;
  base.ownerType = currentConfig.ownerType;
  base.industry = targetIndustry;
  base.socialLinks = {
    ...base.socialLinks,
    ...currentConfig.socialLinks,
  };

  if (currentConfig.footer?.copyrightText) {
    base.footer.copyrightText = currentConfig.footer.copyrightText;
  }
  if (currentConfig.navigation?.announcementBar?.text) {
    base.navigation.announcementBar = {
      ...base.navigation.announcementBar,
      text: currentConfig.navigation.announcementBar.text,
    };
  }

  // Preserve user custom items in product or catalogue sections
  const currentProductSections = currentConfig.pages
    .flatMap((p) => p.sections)
    .filter((s) => s.typeKey.includes("product") || s.typeKey.includes("catalog"));

  if (currentProductSections.length > 0) {
    const existingItems = currentProductSections.find(
      (s) => s.content.items && s.content.items.length > 0
    )?.content.items;

    if (existingItems && existingItems.length > 0) {
      base.pages.forEach((page) => {
        page.sections.forEach((sec) => {
          if (sec.typeKey === "product_grid" || sec.typeKey === "featured_products") {
            sec.content.items = existingItems;
          }
        });
      });
    }
  }

  return base;
}
