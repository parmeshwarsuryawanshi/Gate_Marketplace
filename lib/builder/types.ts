export type CommerceIndustry = "jewellery" | "fashion" | "retail" | "general_commerce" | "market_host";

export type SectionCategory =
  | "global"
  | "homepage"
  | "catalogue"
  | "brand"
  | "trust"
  | "marketing"
  | "content";

export type BackgroundType = "color" | "gradient" | "image" | "video";

export type SectionStyle = {
  backgroundType: BackgroundType;
  backgroundColor: string;
  gradient?: {
    from: string;
    to: string;
    direction: "to-r" | "to-b" | "to-br" | "to-tr";
  };
  backgroundImageUrl?: string;
  backgroundOverlayOpacity?: number; // 0 to 100
  videoUrl?: string; // MP4 or YouTube embed
  textColor: string;
  paddingY: "compact" | "normal" | "spacious" | "none";
  sticky?: boolean;
  borderRadius?: "none" | "md" | "xl" | "3xl" | "full";
  animation?: "none" | "fade-up" | "fade-in" | "zoom-in" | "slide-in";
  fullWidth?: boolean;
  contentAlign?: "left" | "center" | "right";
  mediaPosition?: "right" | "left" | "top" | "bottom";
  headingSize?: "sm" | "md" | "lg" | "xl";
  containerWidth?: "compact" | "standard" | "wide" | "full";
  mediaHeight?: "sm" | "md" | "lg";
  imageFilter?: "none" | "grayscale" | "sepia" | "warm" | "cool" | "contrast" | "blur";
  // Free-hand spacing & dimensions
  customPaddingTop?: number;
  customPaddingBottom?: number;
  customPaddingLeft?: number;
  customPaddingRight?: number;
  mobilePaddingTop?: number;
  mobilePaddingBottom?: number;
  customMarginTop?: number;
  customMarginBottom?: number;
  customBorderRadius?: number;
  borderWidth?: number;
  borderColor?: string;
  borderStyle?: "none" | "solid" | "dashed" | "dotted";
  boxShadow?: "none" | "sm" | "md" | "lg" | "xl" | "2xl" | "inner" | "glow";
  shadowColor?: string;
  maxWidthPx?: number;
  minHeightPx?: number;
  // Device-specific placement & overrides
  mediaPositionMobile?: "top" | "bottom" | "hidden";
  contentAlignMobile?: "left" | "center" | "right";
  responsiveOverrides?: ResponsiveOverrides;
};

export type LinkTargetType =
  | "section_scroll"
  | "page"
  | "external"
  | "whatsapp"
  | "phone"
  | "cart_drawer";

export type CtaButton = {
  id: string;
  label: string;
  href: string;
  variant: "primary" | "secondary" | "outline" | "whatsapp" | "phone";
  targetType?: LinkTargetType;
  targetPageId?: string;
  targetSectionId?: string;
  targetAnchor?: string;
  openInNewTab?: boolean;
};

export type DeviceResponsiveOverride = {
  mediaPosition?: "right" | "left" | "top" | "bottom";
  contentAlign?: "left" | "center" | "right";
  paddingTop?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  paddingRight?: number;
  hideOnDevice?: boolean;
  columns?: number;
  carouselMode?: boolean;
};

export type ResponsiveOverrides = {
  desktop?: DeviceResponsiveOverride;
  tablet?: DeviceResponsiveOverride;
  mobile?: DeviceResponsiveOverride;
};

export type HoverEffect =
  | "none"
  | "lift"
  | "scale"
  | "glow"
  | "shadow_boost"
  | "border_pulse";

export type ClickAction = {
  type:
    | "none"
    | "scroll_to_section"
    | "navigate_page"
    | "external_url"
    | "open_cart"
    | "whatsapp_chat"
    | "call_phone";
  target?: string;
  targetPageId?: string;
  targetSectionId?: string;
};

export type SectionInteraction = {
  onClick?: ClickAction;
  onHover?: HoverEffect;
  scrollAnimation?: "none" | "fade-up" | "fade-in" | "zoom-in" | "slide-left" | "slide-right";
  animationDuration?: number;
  anchorId?: string;
};

export type ResponsiveHeaderConfig = {
  drawerDirection?: "top" | "left" | "right";
  mobileLogoMode?: "full" | "monogram";
  mobileLogoWidth?: number;
  mobileLayout?: "stack" | "pills" | "grid";
  mobileDropdownMode?: "accordion" | "nested";
  hideDesktopNav?: boolean;
  mobileStickyBottomBar?: boolean;
  showMobileWhatsApp?: boolean;
  showMobileBag?: boolean;
  showMobileCall?: boolean;
  showMobileSearch?: boolean;
};

export type NestedBlockType =
  | "textbox"
  | "heading"
  | "badge"
  | "button"
  | "image"
  | "video"
  | "container"
  | "card"
  | "divider";

export type ElementPositionMode = "static" | "relative" | "sticky" | "absolute";

export type ElementWidthMode = "auto" | "full" | "fit" | "custom";

export type ElementAlignSelf = "auto" | "start" | "center" | "end" | "stretch";

export type ElementBackgroundType = "inherit" | "transparent" | "color" | "gradient" | "image";

export type ElementHoverEffect = "none" | "lift" | "glow" | "zoom" | "pulse";

export type ElementActionType =
  | "none"
  | "scroll_to_section"
  | "navigate_page"
  | "external_url"
  | "open_cart"
  | "whatsapp_chat"
  | "call_phone";

export type ElementActionConfig = {
  type: ElementActionType;
  target?: string;
  openInNewTab?: boolean;
  hoverEffect?: ElementHoverEffect;
};

export type ResponsiveScreenMode = "all" | "desktop" | "tablet" | "mobile";

export type ElementBoxStyleLeaf = {
  // 4-side inner padding (px)
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  // 4-side outer margin (px)
  marginTop?: number;
  marginRight?: number;
  marginBottom?: number;
  marginLeft?: number;
  // CSS Position & offsets (px)
  position?: ElementPositionMode;
  offsetTop?: number;
  offsetRight?: number;
  offsetBottom?: number;
  offsetLeft?: number;
  zIndex?: number;
  // Sizing & Alignment
  widthMode?: ElementWidthMode;
  customWidth?: string; // e.g. "240px" or "60%"
  maxWidth?: string;
  minHeight?: string;
  alignSelf?: ElementAlignSelf;
  textAlign?: "left" | "center" | "right" | "inherit";
  // Container flex/layout
  display?: "block" | "inline-flex" | "flex" | "grid";
  flexDirection?: "row" | "column";
  justifyContent?: "flex-start" | "center" | "flex-end" | "space-between";
  alignItems?: "flex-start" | "center" | "flex-end" | "stretch";
  flexWrap?: "nowrap" | "wrap";
  gap?: number;
  // Background & Surface
  backgroundType?: ElementBackgroundType;
  backgroundColor?: string;
  gradient?: string;
  backgroundImageUrl?: string;
  textColor?: string;
  fontSize?: number;
  fontWeight?: "400" | "500" | "600" | "700" | "800";
  letterSpacing?: number;
  lineHeight?: string;
  borderWidth?: number;
  borderStyle?: "solid" | "dashed" | "dotted" | "none";
  borderColor?: string;
  borderRadiusPx?: number;
  boxShadow?: "none" | "sm" | "md" | "lg" | "xl";
  opacity?: number; // 0 to 100
  hidden?: boolean;
};

export type ElementBoxStyle = ElementBoxStyleLeaf & {
  /** When true (or undefined), desktop layout/style applies identically to all screen sizes */
  responsiveSyncAll?: boolean;
  /** Screen-specific style/layout overrides when responsiveSyncAll is false */
  tablet?: Partial<ElementBoxStyleLeaf>;
  mobile?: Partial<ElementBoxStyleLeaf>;
};

export type NestedBlockNode = {
  id: string;
  type: NestedBlockType;
  label?: string;
  text?: string;
  subtext?: string;
  href?: string;
  mediaUrl?: string;
  mediaAlt?: string;
  variant?: "primary" | "secondary" | "outline" | "soft" | "pill" | "card" | "default";
  enabled: boolean;
  style?: ElementBoxStyle;
  action?: ElementActionConfig;
  children?: NestedBlockNode[];
};

export type SectionContent = {
  badge?: string;
  heading?: string;
  subheading?: string;
  brandName?: string;
  subtitle?: string;
  logoUrl?: string;
  navLinks?: Array<{
    id: string;
    label: string;
    href: string;
    target?: string;
    children?: Array<{ id: string; label: string; href: string }>;
  }>;
  showCart?: boolean;
  showWhatsApp?: boolean;
  showCall?: boolean;
  showSearch?: boolean;
  responsiveHeader?: ResponsiveHeaderConfig;
  bodyText?: string;
  mediaUrl?: string;
  mediaAlt?: string;
  ctaButtons?: CtaButton[];
  items?: Array<Record<string, unknown>>;
  documents?: import("@/components/documents/documents-compliance-vault").ComplianceDocument[] | Array<Record<string, unknown>>;
  customFields?: Record<string, unknown>;
  /** Per-element style/padding/margin/position/background overrides keyed by targetKey (e.g. "__section__", "badge", "heading", "subheading", "body", "media", "cta:<id>", "item:<idx>") */
  elementStyles?: Record<string, ElementBoxStyle>;
  /** Per-element click/hover action overrides keyed by targetKey */
  elementActions?: Record<string, ElementActionConfig>;
  /** Recursive nested blocks attached directly to this section */
  nestedBlocks?: NestedBlockNode[];
  /** Recursive nested blocks inserted INSIDE specific built-in slots (e.g. "badge", "heading", "subheading", "media", "cta:<id>", "item:<idx>") */
  nestedBySlot?: Record<string, NestedBlockNode[]>;
};

export type SectionInstance = {
  id: string;
  typeId: number; // 1 to 75
  typeKey: string; // e.g. "hero_banner", "product_grid", "why_choose_us"
  variant: string; // e.g. "split", "cards", "centered", "slider", "masonry"
  enabled: boolean;
  locked?: boolean;
  displayName?: string;
  groupId?: string;
  groupName?: string;
  interaction?: SectionInteraction;
  styles: SectionStyle;
  content: SectionContent;
};

export type PageInstance = {
  id: string; // "home", "all_products", "about_us", "contact", etc.
  slug: string; // "" for home, "products", "about", etc.
  title: string;
  priority: "Essential" | "Recommended" | "Optional";
  enabled: boolean;
  seoTitle?: string;
  seoDescription?: string;
  socialImage?: string;
  navVisible?: boolean;
  sections: SectionInstance[];
};

export type AssetItem = {
  id: string;
  name: string;
  type: "image" | "video" | "logo" | "icon";
  url: string;
  size?: number;
  createdAt: string;
};

export type GlobalTheme = {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontHeading: "outfit" | "serif" | "sans" | "mono";
  fontBody: "outfit" | "sans";
  radius: "none" | "md" | "xl" | "3xl";
};

export type SocialLinks = {
  instagram?: string;
  whatsapp?: string;
  facebook?: string;
  maps?: string;
  youtube?: string;
  phone?: string;
  email?: string;
};

export type WebsiteEnvironment = "dev" | "uat" | "prod";

export type WebsiteSnapshot = {
  version: 2;
  ownerType: "seller" | "host";
  ownerId: string;
  businessName: string;
  industry: CommerceIndustry;
  theme: GlobalTheme;
  socialLinks: SocialLinks;
  navigation: {
    announcementBar: {
      enabled: boolean;
      text: string;
      link?: string;
      backgroundColor?: string;
      textColor?: string;
    };
    headerStyle: "standard" | "centered" | "minimal" | "mega";
    showSearch: boolean;
    sticky: boolean;
  };
  footer: {
    style: "multi_column" | "simple" | "artisan";
    showSocials: boolean;
    showNewsletter: boolean;
    copyrightText?: string;
  };
  assets?: AssetItem[];
  pages: PageInstance[];
};

export type WebsiteCheckpoint = {
  id: string;
  shortHash: string;
  number: number;
  message: string;
  createdAt: string;
  author?: string;
  environment: WebsiteEnvironment;
  parentId?: string;
  snapshot: WebsiteSnapshot;
};

export type WebsiteEnvironmentDeployment = {
  checkpointId: string;
  shortHash: string;
  message: string;
  updatedAt: string;
  snapshot: WebsiteSnapshot;
};

export type WebsiteVersioningState = {
  environments: Record<WebsiteEnvironment, WebsiteEnvironmentDeployment>;
  checkpoints: WebsiteCheckpoint[];
  checkedOutCheckpointId?: string;
};

export type WebsiteConfig = WebsiteSnapshot & {
  versioning?: WebsiteVersioningState;
};

export type SectionMeta = {
  typeId: number;
  typeKey: string;
  label: string;
  category: SectionCategory;
  purpose: string;
  required: "Yes" | "Optional" | "Inner pages";
  defaultVariant: string;
  availableVariants: string[];
};

// THE 75 REUSABLE SECTION TYPES
export const SECTION_LIBRARY: SectionMeta[] = [
  // A. Global Sections (1 - 12)
  { typeId: 1, typeKey: "announcement_bar", label: "Announcement Bar", category: "global", purpose: "Promotions, alerts & free delivery notices", required: "Optional", defaultVariant: "bar", availableVariants: ["bar", "marquee", "badge"] },
  { typeId: 2, typeKey: "main_header", label: "Main Header", category: "global", purpose: "Primary navigation and branding top bar", required: "Yes", defaultVariant: "standard", availableVariants: ["standard", "centered", "minimal", "split"] },
  { typeId: 3, typeKey: "logo_identity", label: "Logo / Brand Identity", category: "global", purpose: "Brand emblem, logo and tagline", required: "Yes", defaultVariant: "text_badge", availableVariants: ["text_badge", "image_logo", "monogram"] },
  { typeId: 4, typeKey: "desktop_nav", label: "Desktop Navigation", category: "global", purpose: "Horizontal menu links and dropdowns", required: "Yes", defaultVariant: "pills", availableVariants: ["pills", "underline", "clean"] },
  { typeId: 5, typeKey: "mega_menu", label: "Mega Menu", category: "global", purpose: "Expanded multi-column category drawer", required: "Optional", defaultVariant: "columns", availableVariants: ["columns", "cards"] },
  { typeId: 6, typeKey: "mobile_nav", label: "Mobile Navigation", category: "global", purpose: "Drawer & bottom sheet for smartphones", required: "Yes", defaultVariant: "drawer", availableVariants: ["drawer", "bottom_bar"] },
  { typeId: 7, typeKey: "search_bar", label: "Search Bar", category: "global", purpose: "Instant product & catalogue keyword search", required: "Yes", defaultVariant: "modal", availableVariants: ["modal", "inline", "expandable"] },
  { typeId: 8, typeKey: "breadcrumbs", label: "Breadcrumbs", category: "global", purpose: "Hierarchical page navigation path", required: "Inner pages", defaultVariant: "simple", availableVariants: ["simple", "chips"] },
  { typeId: 9, typeKey: "main_footer", label: "Main Footer", category: "global", purpose: "Comprehensive sitemap, contacts & brand summary", required: "Yes", defaultVariant: "four_column", availableVariants: ["four_column", "three_column", "minimal"] },
  { typeId: 10, typeKey: "footer_nav", label: "Footer Navigation", category: "global", purpose: "Policy and secondary links", required: "Yes", defaultVariant: "list", availableVariants: ["list", "horizontal"] },
  { typeId: 11, typeKey: "social_links", label: "Social Media Links", category: "global", purpose: "Instagram, WhatsApp, Facebook, Maps links", required: "Yes", defaultVariant: "icons_row", availableVariants: ["icons_row", "badges", "branded_buttons"] },
  { typeId: 12, typeKey: "back_to_top", label: "Back to Top", category: "global", purpose: "Smooth scroll to top floating button", required: "Optional", defaultVariant: "floating_circle", availableVariants: ["floating_circle", "footer_pill"] },

  // B. Homepage Sections (13 - 27)
  { typeId: 13, typeKey: "hero_banner", label: "Hero Banner", category: "homepage", purpose: "Main brand introduction and hero impact", required: "Yes", defaultVariant: "split", availableVariants: ["split", "full_overlay", "centered_text", "video_bg"] },
  { typeId: 14, typeKey: "hero_slider", label: "Hero Slider", category: "homepage", purpose: "Multiple rotating campaigns and promotions", required: "Optional", defaultVariant: "carousel", availableVariants: ["carousel", "fade_slider"] },
  { typeId: 15, typeKey: "shop_by_category", label: "Shop by Category", category: "homepage", purpose: "Visual category collection tiles", required: "Yes", defaultVariant: "grid_cards", availableVariants: ["grid_cards", "circle_bubbles", "masonry_tiles"] },
  { typeId: 16, typeKey: "featured_collections", label: "Featured Collections", category: "homepage", purpose: "Highlight seasonal or luxury curated sets", required: "Optional", defaultVariant: "card_deck", availableVariants: ["card_deck", "banner_grid"] },
  { typeId: 17, typeKey: "best_sellers", label: "Best Sellers", category: "homepage", purpose: "Most popular items with high purchase intent", required: "Yes", defaultVariant: "scroll_shelf", availableVariants: ["scroll_shelf", "four_column_grid"] },
  { typeId: 18, typeKey: "new_arrivals", label: "New Arrivals", category: "homepage", purpose: "Fresh releases and newly launched items", required: "Optional", defaultVariant: "four_column_grid", availableVariants: ["four_column_grid", "badge_strip"] },
  { typeId: 19, typeKey: "featured_products", label: "Featured Products", category: "homepage", purpose: "Hand-picked spotlight items", required: "Yes", defaultVariant: "spotlight", availableVariants: ["spotlight", "duo_showcase"] },
  { typeId: 20, typeKey: "promotional_banner", label: "Promotional Banner", category: "homepage", purpose: "Discount campaigns, seasonal festivals and offers", required: "Optional", defaultVariant: "full_strip", availableVariants: ["full_strip", "floating_card", "countdown"] },
  { typeId: 21, typeKey: "brand_intro", label: "Brand Introduction", category: "homepage", purpose: "Short authentic story of the maker or brand", required: "Yes", defaultVariant: "quote_story", availableVariants: ["quote_story", "side_image_text"] },
  { typeId: 22, typeKey: "why_choose_us", label: "Why Choose Us", category: "homepage", purpose: "Key business competitive advantages and pillars", required: "Yes", defaultVariant: "four_pillars", availableVariants: ["four_pillars", "three_cards", "minimal_icons"] },
  { typeId: 23, typeKey: "brand_highlights", label: "Brand Highlights", category: "homepage", purpose: "Quality, trust, craftsmanship and heritage", required: "Optional", defaultVariant: "stats_strip", availableVariants: ["stats_strip", "feature_rows"] },
  { typeId: 24, typeKey: "featured_brands", label: "Featured Brands / Partners", category: "homepage", purpose: "Sourcing partners and certified brand logos", required: "Optional", defaultVariant: "logo_carousel", availableVariants: ["logo_carousel", "logo_grid"] },
  { typeId: 25, typeKey: "customer_testimonials", label: "Customer Testimonials", category: "homepage", purpose: "Real verified buyer reviews and ratings", required: "Yes", defaultVariant: "three_cards", availableVariants: ["three_cards", "quote_slider", "masonry_reviews"] },
  { typeId: 26, typeKey: "instagram_gallery", label: "Instagram Gallery", category: "homepage", purpose: "Social media visual lookbook and feed preview", required: "Optional", defaultVariant: "quad_grid", availableVariants: ["quad_grid", "carousel", "hashtag_wall"] },
  { typeId: 27, typeKey: "newsletter_subscription", label: "Newsletter Subscription", category: "homepage", purpose: "VIP community updates and discount signups", required: "Optional", defaultVariant: "boxed_card", availableVariants: ["boxed_card", "inline_banner"] },

  // C. Product & Catalogue Sections (28 - 39)
  { typeId: 28, typeKey: "product_listing_grid", label: "Product Listing Grid", category: "catalogue", purpose: "Master grid of products with enquiry/intent action", required: "Yes", defaultVariant: "responsive_grid", availableVariants: ["responsive_grid", "list_view", "large_cards"] },
  { typeId: 29, typeKey: "product_category_nav", label: "Product Category Navigation", category: "catalogue", purpose: "Quick filter pills between shelves and categories", required: "Yes", defaultVariant: "pill_bar", availableVariants: ["pill_bar", "sidebar_tree"] },
  { typeId: 30, typeKey: "product_filters", label: "Product Filters", category: "catalogue", purpose: "Price range, purity, size, color and availability", required: "Optional", defaultVariant: "filter_chips", availableVariants: ["filter_chips", "collapsible_panel"] },
  { typeId: 31, typeKey: "product_sorting", label: "Product Sorting", category: "catalogue", purpose: "Sort by price, newest, popularity", required: "Yes", defaultVariant: "dropdown", availableVariants: ["dropdown", "tabs"] },
  { typeId: 32, typeKey: "product_image_gallery", label: "Product Image Gallery", category: "catalogue", purpose: "Multi-angle photo gallery and zoom preview", required: "Yes", defaultVariant: "thumbnail_stacked", availableVariants: ["thumbnail_stacked", "carousel_zoom", "grid_showcase"] },
  { typeId: 33, typeKey: "product_information", label: "Product Information", category: "catalogue", purpose: "Name, price/price-on-request, short summary", required: "Yes", defaultVariant: "card", availableVariants: ["card", "minimal"] },
  { typeId: 34, typeKey: "product_specifications", label: "Product Specifications", category: "catalogue", purpose: "Purity (22K/18K), material, fabric, dimensions", required: "Yes", defaultVariant: "spec_table", availableVariants: ["spec_table", "key_value_badges"] },
  { typeId: 35, typeKey: "product_variants", label: "Product Variants", category: "catalogue", purpose: "Size selector, color swatches, metal purity", required: "Yes", defaultVariant: "swatch_chips", availableVariants: ["swatch_chips", "radio_boxes"] },
  { typeId: 36, typeKey: "product_highlights", label: "Product Highlights", category: "catalogue", purpose: "Key feature bullets (e.g. BIS Hallmarked, Dry Clean Only)", required: "Optional", defaultVariant: "bullet_icons", availableVariants: ["bullet_icons", "checklist"] },
  { typeId: 37, typeKey: "related_products", label: "Related Products", category: "catalogue", purpose: "Cross-sell similar items from same collection", required: "Yes", defaultVariant: "card_row", availableVariants: ["card_row", "grid_4"] },
  { typeId: 38, typeKey: "recently_viewed", label: "Recently Viewed Products", category: "catalogue", purpose: "Quick access to customer browsing trail", required: "Optional", defaultVariant: "card_row", availableVariants: ["card_row", "compact_chips"] },
  { typeId: 39, typeKey: "product_enquiry_cta", label: "Product Enquiry CTA", category: "catalogue", purpose: "WhatsApp enquiry & custom order intent buttons", required: "Yes", defaultVariant: "whatsapp_direct", availableVariants: ["whatsapp_direct", "modal_form", "call_now"] },

  // D. Business & Brand Sections (40 - 49)
  { typeId: 40, typeKey: "about_us", label: "About Us", category: "brand", purpose: "Core business intro and overview", required: "Yes", defaultVariant: "story_card", availableVariants: ["story_card", "hero_and_text"] },
  { typeId: 41, typeKey: "brand_story", label: "Brand Story", category: "brand", purpose: "In-depth history, heritage and philosophy", required: "Yes", defaultVariant: "editorial_narrative", availableVariants: ["editorial_narrative", "split_chapters"] },
  { typeId: 42, typeKey: "mission_vision", label: "Mission & Vision", category: "brand", purpose: "Core values and brand purpose", required: "Optional", defaultVariant: "two_cards", availableVariants: ["two_cards", "quote_block"] },
  { typeId: 43, typeKey: "our_journey", label: "Our Journey / Timeline", category: "brand", purpose: "Milestones from founding to today", required: "Optional", defaultVariant: "vertical_timeline", availableVariants: ["vertical_timeline", "horizontal_scroll"] },
  { typeId: 44, typeKey: "our_craftsmanship", label: "Our Craftsmanship", category: "brand", purpose: "Jewellery, handloom and fashion craft details", required: "Yes", defaultVariant: "craft_cards", availableVariants: ["craft_cards", "full_bleed_visual"] },
  { typeId: 45, typeKey: "manufacturing_process", label: "Manufacturing Process", category: "brand", purpose: "Raw material sourcing to finished masterpiece", required: "Optional", defaultVariant: "numbered_steps", availableVariants: ["numbered_steps", "infographic"] },
  { typeId: 46, typeKey: "quality_assurance", label: "Quality Assurance", category: "brand", purpose: "Purity standards, gold testing and quality checks", required: "Yes", defaultVariant: "assurance_badge_box", availableVariants: ["assurance_badge_box", "checklist"] },
  { typeId: 47, typeKey: "our_stores", label: "Our Stores / Outlets", category: "brand", purpose: "Physical locations, flagship boutiques & stall spots", required: "Optional", defaultVariant: "store_cards", availableVariants: ["store_cards", "map_and_list"] },
  { typeId: 48, typeKey: "our_team", label: "Our Team", category: "brand", purpose: "Master artisans, designers and founders", required: "Optional", defaultVariant: "profile_grid", availableVariants: ["profile_grid", "leader_quote"] },
  { typeId: 49, typeKey: "brand_certifications", label: "Brand Certifications", category: "brand", purpose: "BIS Hallmark, FSSAI, ISO, Ethical Sourcing logos", required: "Yes", defaultVariant: "cert_badges", availableVariants: ["cert_badges", "seal_row"] },

  // E. Trust & Customer Experience Sections (50 - 58)
  { typeId: 50, typeKey: "customer_reviews", label: "Customer Reviews", category: "trust", purpose: "Rating breakdown, filter by rating, verified buyer tags", required: "Yes", defaultVariant: "review_list", availableVariants: ["review_list", "grid_cards"] },
  { typeId: 51, typeKey: "testimonials_slider", label: "Testimonials Slider", category: "trust", purpose: "High impact visual quotes from VIP clients", required: "Optional", defaultVariant: "single_slider", availableVariants: ["single_slider", "card_carousel"] },
  { typeId: 52, typeKey: "trust_badges", label: "Trust Badges", category: "trust", purpose: "100% Genuine, Handcrafted, Fast Delivery, Easy Returns", required: "Yes", defaultVariant: "horizontal_bar", availableVariants: ["horizontal_bar", "card_strip", "circle_icons"] },
  { typeId: 53, typeKey: "shipping_info", label: "Shipping Information", category: "trust", purpose: "Delivery zones, timeframes, packing details", required: "Yes", defaultVariant: "delivery_box", availableVariants: ["delivery_box", "faq_snippet"] },
  { typeId: 54, typeKey: "return_policy_snippet", label: "Return & Exchange Policy", category: "trust", purpose: "Clear 7-day or same-day exchange guidelines", required: "Yes", defaultVariant: "policy_card", availableVariants: ["policy_card", "summary_bullets"] },
  { typeId: 55, typeKey: "warranty_info", label: "Warranty Information", category: "trust", purpose: "Lifetime plating guarantee, gold repair, authentic stone", required: "Optional", defaultVariant: "warranty_seal", availableVariants: ["warranty_seal", "table"] },
  { typeId: 56, typeKey: "secure_shopping_info", label: "Secure Shopping Information", category: "trust", purpose: "Pay on arrival / secure UPI info", required: "Yes", defaultVariant: "security_badge", availableVariants: ["security_badge", "clean_banner"] },
  { typeId: 57, typeKey: "faq_accordion", label: "FAQ Accordion", category: "trust", purpose: "Common questions on custom orders, sizing, payment", required: "Yes", defaultVariant: "accordion", availableVariants: ["accordion", "two_column_cards"] },
  { typeId: 58, typeKey: "contact_information", label: "Contact Information", category: "trust", purpose: "Phone, WhatsApp, address, opening hours", required: "Yes", defaultVariant: "contact_cards", availableVariants: ["contact_cards", "split_box"] },

  // F. Marketing & Conversion Sections (59 - 67)
  { typeId: 59, typeKey: "call_to_action", label: "Call to Action", category: "marketing", purpose: "High converting closing CTA block", required: "Yes", defaultVariant: "colored_banner", availableVariants: ["colored_banner", "minimal_box", "gradient_strip"] },
  { typeId: 60, typeKey: "contact_form", label: "Contact Form", category: "marketing", purpose: "Direct lead and general inquiry form", required: "Yes", defaultVariant: "standard_form", availableVariants: ["standard_form", "two_column"] },
  { typeId: 61, typeKey: "bulk_order_enquiry", label: "Bulk Order Enquiry", category: "marketing", purpose: "Wholesale, wedding gifts & corporate orders form", required: "Optional", defaultVariant: "bulk_card", availableVariants: ["bulk_card", "quote_form"] },
  { typeId: 62, typeKey: "customisation_enquiry", label: "Customisation Enquiry", category: "marketing", purpose: "Bespoke jewellery, bridal outfits & custom sizing", required: "Optional", defaultVariant: "custom_builder_card", availableVariants: ["custom_builder_card", "whatsapp_direct"] },
  { typeId: 63, typeKey: "whatsapp_contact", label: "WhatsApp Contact", category: "marketing", purpose: "Direct instant chat widget with pre-filled message", required: "Yes", defaultVariant: "prominent_card", availableVariants: ["prominent_card", "floating_button"] },
  { typeId: 64, typeKey: "store_locator", label: "Store Locator", category: "marketing", purpose: "Google Maps integration & address pin", required: "Optional", defaultVariant: "map_embed", availableVariants: ["map_embed", "directions_card"] },
  { typeId: 65, typeKey: "promotional_offers", label: "Promotional Offers", category: "marketing", purpose: "Festival discounts, coupon codes, combo deals", required: "Optional", defaultVariant: "coupon_cards", availableVariants: ["coupon_cards", "marquee_tape"] },
  { typeId: 66, typeKey: "download_catalogue", label: "Download Catalogue", category: "marketing", purpose: "PDF Lookbook / Wholesale Catalog download", required: "Optional", defaultVariant: "download_box", availableVariants: ["download_box", "button_pill"] },
  { typeId: 67, typeKey: "newsletter_popup", label: "Newsletter Popup", category: "marketing", purpose: "Welcome voucher modal for new visitors", required: "Optional", defaultVariant: "bottom_banner", availableVariants: ["bottom_banner", "modal"] },

  // G. Content & SEO Sections (68 - 75)
  { typeId: 68, typeKey: "blog_listing", label: "Blog Listing", category: "content", purpose: "Articles, seasonal fashion trends, customer guides", required: "Optional", defaultVariant: "three_column_cards", availableVariants: ["three_column_cards", "magazine_layout"] },
  { typeId: 69, typeKey: "blog_details", label: "Blog Details", category: "content", purpose: "Article content, headings, author info, published date", required: "Optional", defaultVariant: "clean_prose", availableVariants: ["clean_prose", "sidebar_layout"] },
  { typeId: 70, typeKey: "editorial_features", label: "Editorial Features", category: "content", purpose: "High fashion editorial spreads and magazine features", required: "Optional", defaultVariant: "fullscreen_spread", availableVariants: ["fullscreen_spread", "split_photo"] },
  { typeId: 71, typeKey: "style_guides", label: "Style Guides", category: "content", purpose: "How to style, pairing suggestions, color palettes", required: "Optional", defaultVariant: "look_cards", availableVariants: ["look_cards", "carousel"] },
  { typeId: 72, typeKey: "jewellery_care_guide", label: "Jewellery Care Guide", category: "content", purpose: "How to clean gold/silver, avoid perfume damage", required: "Optional", defaultVariant: "dos_and_donts", availableVariants: ["dos_and_donts", "guide_grid"] },
  { typeId: 73, typeKey: "product_care_instructions", label: "Product Care Instructions", category: "content", purpose: "Washing, storage and preservation instructions", required: "Optional", defaultVariant: "icon_table", availableVariants: ["icon_table", "bullets"] },
  { typeId: 74, typeKey: "media_press", label: "Media & Press", category: "content", purpose: "Newspaper articles, interviews, influencer mentions", required: "Optional", defaultVariant: "press_cards", availableVariants: ["press_cards", "logo_quotes"] },
  { typeId: 75, typeKey: "related_articles", label: "Related Articles", category: "content", purpose: "Recommended reading at bottom of blog posts", required: "Optional", defaultVariant: "card_row", availableVariants: ["card_row", "compact_links"] },
  { typeId: 76, typeKey: "documents_compliance", label: "Documents & Compliance Vault", category: "trust", purpose: "Upload and display official licenses, NOC, terms, and certificates for public customer viewing", required: "Optional", defaultVariant: "grid_cards", availableVariants: ["grid_cards", "compact_list"] },
];

export const STANDARD_PAGE_TEMPLATES: Array<{
  id: string;
  slug: string;
  title: string;
  category: "main" | "catalogue" | "brand" | "policy";
  priority: "Essential" | "Recommended" | "Optional";
  defaultSectionKeys: string[];
}> = [
  // A. Main Business Pages (1 - 5)
  {
    id: "home",
    slug: "",
    title: "Home",
    category: "main",
    priority: "Essential",
    defaultSectionKeys: [
      "announcement_bar",
      "main_header",
      "hero_banner",
      "shop_by_category",
      "featured_collections",
      "best_sellers",
      "promotional_banner",
      "new_arrivals",
      "brand_intro",
      "why_choose_us",
      "featured_brands",
      "customer_testimonials",
      "instagram_gallery",
      "newsletter_subscription",
      "main_footer",
    ],
  },
  {
    id: "about_us",
    slug: "about",
    title: "About Us",
    category: "main",
    priority: "Essential",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "brand_intro",
      "brand_story",
      "mission_vision",
      "our_journey",
      "why_choose_us",
      "our_craftsmanship",
      "our_team",
      "brand_certifications",
      "call_to_action",
      "main_footer",
    ],
  },
  {
    id: "contact_us",
    slug: "contact",
    title: "Contact Us",
    category: "main",
    priority: "Essential",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "contact_information",
      "contact_form",
      "whatsapp_contact",
      "store_locator",
      "faq_accordion",
      "main_footer",
    ],
  },
  {
    id: "our_stores",
    slug: "stores",
    title: "Our Stores / Locations",
    category: "main",
    priority: "Optional",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "our_stores",
      "store_locator",
      "contact_information",
      "main_footer",
    ],
  },
  {
    id: "our_brands",
    slug: "brands",
    title: "Our Brands",
    category: "main",
    priority: "Optional",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "featured_brands",
      "call_to_action",
      "main_footer",
    ],
  },

  // B. Product Catalogue Pages (6 - 10)
  {
    id: "all_products",
    slug: "products",
    title: "All Products",
    category: "catalogue",
    priority: "Essential",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "product_category_nav",
      "product_filters",
      "product_sorting",
      "product_listing_grid",
      "main_footer",
    ],
  },
  {
    id: "product_category",
    slug: "category",
    title: "Product Category",
    category: "catalogue",
    priority: "Essential",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "product_category_nav",
      "product_listing_grid",
      "main_footer",
    ],
  },
  {
    id: "product_details",
    slug: "product-details",
    title: "Product Details",
    category: "catalogue",
    priority: "Essential",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "product_image_gallery",
      "product_information",
      "product_variants",
      "product_specifications",
      "product_highlights",
      "product_enquiry_cta",
      "shipping_info",
      "customer_reviews",
      "related_products",
      "main_footer",
    ],
  },
  {
    id: "collections",
    slug: "collections",
    title: "Collections",
    category: "catalogue",
    priority: "Recommended",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "featured_collections",
      "promotional_banner",
      "main_footer",
    ],
  },
  {
    id: "collection_details",
    slug: "collection-details",
    title: "Collection Details",
    category: "catalogue",
    priority: "Recommended",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "brand_story",
      "product_listing_grid",
      "call_to_action",
      "main_footer",
    ],
  },

  // C. Brand and Information Pages (11 - 15)
  {
    id: "our_story",
    slug: "story",
    title: "Our Story",
    category: "brand",
    priority: "Recommended",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "brand_story",
      "our_journey",
      "our_craftsmanship",
      "call_to_action",
      "main_footer",
    ],
  },
  {
    id: "gallery_lookbook",
    slug: "lookbook",
    title: "Gallery / Lookbook",
    category: "brand",
    priority: "Recommended",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "instagram_gallery",
      "editorial_features",
      "style_guides",
      "call_to_action",
      "main_footer",
    ],
  },
  {
    id: "blog_listing",
    slug: "blog",
    title: "Blog Listing",
    category: "brand",
    priority: "Recommended",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "blog_listing",
      "newsletter_subscription",
      "main_footer",
    ],
  },
  {
    id: "blog_details",
    slug: "blog-details",
    title: "Blog Details",
    category: "brand",
    priority: "Recommended",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "blog_details",
      "related_articles",
      "main_footer",
    ],
  },
  {
    id: "faq",
    slug: "faq",
    title: "FAQ",
    category: "brand",
    priority: "Essential",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "faq_accordion",
      "whatsapp_contact",
      "main_footer",
    ],
  },

  // D. Policies and Customer Support (16 - 20)
  {
    id: "shipping_policy",
    slug: "shipping-policy",
    title: "Shipping Policy",
    category: "policy",
    priority: "Essential",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "shipping_info",
      "faq_accordion",
      "main_footer",
    ],
  },
  {
    id: "return_policy",
    slug: "return-policy",
    title: "Return & Exchange Policy",
    category: "policy",
    priority: "Essential",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "return_policy_snippet",
      "faq_accordion",
      "main_footer",
    ],
  },
  {
    id: "privacy_policy",
    slug: "privacy-policy",
    title: "Privacy Policy",
    category: "policy",
    priority: "Essential",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "editorial_features",
      "main_footer",
    ],
  },
  {
    id: "terms_conditions",
    slug: "terms",
    title: "Terms & Conditions",
    category: "policy",
    priority: "Essential",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "documents_compliance",
      "return_policy_snippet",
      "main_footer",
    ],
  },
  {
    id: "compliance_documents",
    slug: "documents",
    title: "Licenses & Compliance",
    category: "policy",
    priority: "Recommended",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "documents_compliance",
      "trust_badges",
      "main_footer",
    ],
  },
  {
    id: "cancellation_policy",
    slug: "cancellation-policy",
    title: "Cancellation Policy",
    category: "policy",
    priority: "Recommended",
    defaultSectionKeys: [
      "main_header",
      "breadcrumbs",
      "return_policy_snippet",
      "main_footer",
    ],
  },
];
