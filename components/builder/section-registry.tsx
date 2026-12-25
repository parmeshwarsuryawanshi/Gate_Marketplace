"use client";

import type { CtaButton, SectionContent, SectionInstance, SocialLinks, PageInstance } from "@/lib/builder/types";
import { inr } from "@/lib/format";
import { productImage } from "@/lib/media";
import { SectionWrapper } from "./section-wrapper";
import {
  LayoutSectionScopeProvider,
  NestedElementSlot,
  RenderNestedBlockTree,
  ViewportModeProvider,
  buildElementCssStyle,
  executeElementAction,
  getElementHoverClass,
  hasCustomAction,
  useLayoutXRay,
  useViewportMode,
} from "./nested-block-renderer";
import { DocumentsComplianceVault } from "@/components/documents/documents-compliance-vault";
import React, { useState, useEffect } from "react";

// SIZING & POSITIONING HELPERS
export function getSectionSvgIcon(iconName: string = "default", className = "w-6 h-6 text-[#E23744]") {
  const norm = iconName.toLowerCase().trim();

  // Diamond / Purity / Hallmark
  if (norm.includes("diamond") || norm.includes("pure") || norm.includes("purity") || norm.includes("gem") || norm.includes("💎")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 3h12l4 7-10 11L2 10l4-7z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M2 10h20M12 21L7.5 10 10 3m4 0l2.5 7L12 21" />
      </svg>
    );
  }

  // Craftsmanship / Stars / Sparkles
  if (norm.includes("craft") || norm.includes("hand") || norm.includes("master") || norm.includes("sparkle") || norm.includes("✨") || norm.includes("⭐")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
      </svg>
    );
  }

  // Shield / Buyer Protection / Security / Guaranteed
  if (norm.includes("shield") || norm.includes("protect") || norm.includes("safe") || norm.includes("guarantee") || norm.includes("direct") || norm.includes("price") || norm.includes("🛡️") || norm.includes("✓")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    );
  }

  // Delivery / Truck / Shipping / Doorstep
  if (norm.includes("truck") || norm.includes("delivery") || norm.includes("ship") || norm.includes("transit") || norm.includes("doorstep") || norm.includes("🚚")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a2 2 0 104 0m-10 0a2 2 0 104 0" />
      </svg>
    );
  }

  // Exchange / Returns / Refresh / Circular
  if (norm.includes("return") || norm.includes("exchange") || norm.includes("replace") || norm.includes("🔄")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
      </svg>
    );
  }

  // Padlock / Secure Transit / Insured
  if (norm.includes("lock") || norm.includes("secure") || norm.includes("insured") || norm.includes("transit") || norm.includes("🔒")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
      </svg>
    );
  }

  // Certificate / Hallmark / Award / Stamp
  if (norm.includes("hallmark") || norm.includes("cert") || norm.includes("bis") || norm.includes("award") || norm.includes("transparent")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
      </svg>
    );
  }

  // Location / Floor Map / Pin
  if (norm.includes("map") || norm.includes("floor") || norm.includes("loc") || norm.includes("store") || norm.includes("stall")) {
    return (
      <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    );
  }

  // Default Badge Check
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

export function getHeadingSizeClass(size?: "sm" | "md" | "lg" | "xl") {
  switch (size) {
    case "sm":
      return "text-2xl sm:text-3xl";
    case "md":
      return "text-3xl sm:text-4xl";
    case "lg":
      return "text-4xl sm:text-5xl";
    case "xl":
      return "text-5xl sm:text-6xl sm:leading-tight";
    default:
      return "text-3xl sm:text-5xl sm:leading-tight";
  }
}

export function getFilterClass(filter?: string) {
  switch (filter) {
    case "grayscale":
      return "grayscale";
    case "sepia":
      return "sepia";
    case "warm":
      return "sepia-[.3] contrast-[1.08] saturate-[1.15]";
    case "cool":
      return "hue-rotate-[25deg] saturate-[0.95]";
    case "contrast":
      return "contrast-[1.25]";
    case "blur":
      return "blur-xs";
    default:
      return "";
  }
}

export function getMediaHeightClass(height?: "sm" | "md" | "lg") {
  switch (height) {
    case "sm":
      return "h-64 sm:h-72";
    case "lg":
      return "h-[450px] sm:h-[550px]";
    case "md":
    default:
      return "h-80 sm:h-96";
  }
}

// HELPER: Renders custom CTA Buttons with smart routing (sections, pages, cart, phone, WhatsApp)
function SingleCtaButtonNode({
  btn,
  idx,
  content,
  onOpenCart,
}: {
  btn: CtaButton;
  idx: number;
  content?: SectionContent;
  onOpenCart?: () => void;
}) {
  const viewMode = useViewportMode();
  const slotKey = `cta:${btn.id || idx}`;
  const boxCfg = content?.elementStyles?.[slotKey];
  const xray = useLayoutXRay(slotKey, boxCfg);
  const ctaAction = content?.elementActions?.[slotKey];
  const ctaCss = buildElementCssStyle(boxCfg, viewMode);

  if (
    boxCfg?.responsiveSyncAll === false && viewMode === "mobile"
      ? boxCfg?.mobile?.hidden
      : boxCfg?.responsiveSyncAll === false && viewMode === "tablet"
        ? boxCfg?.tablet?.hidden
        : boxCfg?.hidden
  ) {
    return null;
  }

  const ctaHoverCls = getElementHoverClass(ctaAction);
  const nestedCtaChildren = content?.nestedBySlot?.[slotKey];
  let style = "bg-[#0F172A] text-white hover:bg-black";
  if (btn.variant === "primary") style = "bg-[#E23744] text-white hover:brightness-110 shadow-sm";
  if (btn.variant === "secondary") style = "bg-white text-[#0F172A] hover:bg-[#F8FAFC] shadow-sm";
  if (btn.variant === "outline") style = "border-2 border-current bg-transparent hover:bg-white/10";
  if (btn.variant === "whatsapp") style = "bg-[#25D366] text-white hover:brightness-105 shadow-sm";
  if (btn.variant === "phone") style = "bg-[#1f7a4d] text-white hover:brightness-105 shadow-sm";

  let targetHref = btn.href || "#";
  if (btn.targetType === "section_scroll") {
    const sectionId = btn.targetSectionId || btn.targetAnchor || btn.href;
    targetHref = sectionId?.startsWith("#") ? sectionId : `#${sectionId}`;
  } else if (btn.targetType === "page") {
    targetHref = btn.targetPageId || btn.href || "/";
  } else if (btn.targetType === "cart_drawer") {
    targetHref = "#cart";
  }

  const isCartTrigger =
    btn.targetType === "cart_drawer" ||
    targetHref === "#cart" ||
    targetHref === "#order" ||
    targetHref === "cart" ||
    targetHref === "order";

  if (isCartTrigger && onOpenCart) {
    return (
      <button
        type="button"
        style={ctaCss}
        onClick={
          xray.active
            ? xray.handleXRaySelect
            : hasCustomAction(ctaAction)
              ? (e) => executeElementAction(ctaAction, e)
              : onOpenCart
        }
        className={`inline-flex flex-wrap items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold tracking-wide transition duration-200 shadow-sm ${style} ${xray.xrayClass} ${ctaHoverCls}`}
      >
        {xray.badgeTag}
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
        <span>{btn.label}</span>
        {nestedCtaChildren && nestedCtaChildren.length > 0 && (
          <RenderNestedBlockTree nodes={nestedCtaChildren} isSlotChild />
        )}
      </button>
    );
  }

  const isAnchorScroll = targetHref.startsWith("#") && targetHref.length > 1;
  const handleAnchorClick = (e: React.MouseEvent) => {
    if (isAnchorScroll) {
      e.preventDefault();
      const elemId = targetHref.replace(/^#/, "");
      const targetEl = document.getElementById(elemId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  const isExternal =
    btn.targetType === "external" ||
    btn.targetType === "whatsapp" ||
    btn.targetType === "phone" ||
    targetHref.startsWith("http") ||
    targetHref.startsWith("tel:") ||
    targetHref.startsWith("https://wa.me") ||
    btn.openInNewTab;

  return (
    <a
      href={xray.active || hasCustomAction(ctaAction) ? undefined : targetHref}
      style={ctaCss}
      onClick={
        xray.active
          ? xray.handleXRaySelect
          : hasCustomAction(ctaAction)
            ? (e) => {
                e.preventDefault();
                executeElementAction(ctaAction, e);
              }
            : isAnchorScroll
              ? handleAnchorClick
              : undefined
      }
      target={!xray.active && isExternal && btn.openInNewTab !== false ? "_blank" : undefined}
      rel={isExternal ? "noreferrer" : undefined}
      className={`inline-flex flex-wrap items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold tracking-wide transition duration-200 ${style} ${xray.xrayClass} ${ctaHoverCls} ${hasCustomAction(ctaAction) || xray.active ? "cursor-pointer" : ""}`}
    >
      {xray.badgeTag}
      {btn.variant === "whatsapp" && (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.698c.974.551 1.968.847 2.796.847 3.179 0 5.767-2.587 5.767-5.766.001-3.18-2.585-5.766-5.767-5.766zm3.394 8.204c-.146.411-.741.764-1.026.812-.275.046-.628.077-1.785-.402-1.373-.568-2.276-1.954-2.344-2.046-.068-.092-.56-1.488-.56-2.115 0-.627.327-.935.443-1.054.116-.118.253-.148.338-.148.085 0 .17.001.243.005.078.005.183-.03.285.217.108.261.368.899.401.965.033.066.055.143.011.23-.044.086-.066.14-.131.217-.066.077-.139.172-.198.23-.066.066-.135.138-.058.27.077.133.342.564.733.912.504.448.929.587 1.062.653.133.066.211.055.289-.033.078-.088.334-.388.423-.52.089-.133.177-.111.299-.066.122.044.773.364.906.431.133.066.222.1.255.155.033.055.033.32-.113.731z" />
        </svg>
      )}
      {btn.variant === "phone" && (
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
        </svg>
      )}
      <span>{btn.label}</span>
      {nestedCtaChildren && nestedCtaChildren.length > 0 && (
        <RenderNestedBlockTree nodes={nestedCtaChildren} isSlotChild />
      )}
    </a>
  );
}

export function RenderCtaButtons({
  buttons,
  content,
  fallback,
  onOpenCart,
}: {
  buttons?: CtaButton[];
  content?: SectionContent;
  fallback?: React.ReactNode;
  onOpenCart?: () => void;
}) {
  if (!buttons || buttons.length === 0) return fallback ? <>{fallback}</> : null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {buttons.map((btn, idx) => (
        <SingleCtaButtonNode
          key={btn.id || idx}
          btn={btn}
          idx={idx}
          content={content}
          onOpenCart={onOpenCart}
        />
      ))}
    </div>
  );
}

// HELPER: Renders custom Section Tag / Badge with styles, shapes, custom colors & icons
export function RenderSectionBadge({
  badge,
  content,
  badgeStyle = "soft",
  customFields,
  className = "",
}: {
  badge?: string;
  content?: SectionContent;
  badgeStyle?: string;
  customFields?: Record<string, any>;
  className?: string;
}) {
  const viewMode = useViewportMode();
  const badgeBox = content?.elementStyles?.badge;
  const xray = useLayoutXRay("badge", badgeBox);
  const isHiddenOnScreen =
    badgeBox?.responsiveSyncAll === false && viewMode === "mobile"
      ? badgeBox?.mobile?.hidden
      : badgeBox?.responsiveSyncAll === false && viewMode === "tablet"
        ? badgeBox?.tablet?.hidden
        : badgeBox?.hidden;
  if (isHiddenOnScreen) return null;
  if (!badge || badge.trim() === "" || badge === "none") return null;

  const badgeAction = content?.elementActions?.badge;
  const nestedInBadge = content?.nestedBySlot?.badge;

  const style = customFields?.badgeStyle || badgeStyle;
  const customBg = customFields?.badgeBgColor;
  const customText = customFields?.badgeTextColor;
  const customBorder = customFields?.badgeBorderColor;
  const shape = customFields?.badgeShape || "pill";
  const icon = customFields?.badgeIcon || "dot";

  let styleClass = "bg-[#E23744]/10 text-[#E23744] border border-[#E23744]/20";
  if (style === "solid") {
    styleClass = "bg-[#E23744] text-white shadow-xs border-transparent";
  } else if (style === "outline") {
    styleClass = "bg-transparent text-current border border-current opacity-85";
  } else if (style === "gold") {
    styleClass = "bg-amber-100 text-amber-950 border border-amber-300";
  } else if (style === "emerald") {
    styleClass = "bg-emerald-50 text-emerald-900 border border-emerald-200";
  } else if (style === "dark") {
    styleClass = "bg-zinc-900 text-white border-zinc-700";
  }

  const shapeClass = shape === "sharp" ? "rounded-none" : shape === "capsule" ? "rounded-lg" : "rounded-full";

  const customStyle: React.CSSProperties = {
    ...buildElementCssStyle(badgeBox, viewMode),
  };
  if (customBg && !badgeBox?.backgroundColor) customStyle.backgroundColor = customBg;
  if (customText && !badgeBox?.textColor) customStyle.color = customText;
  if (customBorder && !badgeBox?.borderColor) customStyle.borderColor = customBorder;

  return (
    <span
      style={customStyle}
      onClick={
        xray.active
          ? xray.handleXRaySelect
          : hasCustomAction(badgeAction)
            ? (e) => executeElementAction(badgeAction, e)
            : undefined
      }
      className={`inline-flex flex-wrap items-center gap-1.5 px-3 py-1 text-xs font-bold tracking-widest uppercase mb-2 ${shapeClass} ${styleClass} ${xray.xrayClass} ${getElementHoverClass(badgeAction)} ${hasCustomAction(badgeAction) || xray.active ? "cursor-pointer" : ""} ${className}`}
    >
      {xray.badgeTag}
      {icon === "pulse" && (
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-current" />
        </span>
      )}
      {icon === "dot" && <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80 shrink-0" />}
      {icon === "sparkle" && (
        <svg className="w-3 h-3 text-current shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
        </svg>
      )}
      {icon === "star" && (
        <svg className="w-3 h-3 text-current shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      )}
      {icon === "fire" && (
        <svg className="w-3 h-3 text-current shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
        </svg>
      )}
      <span>{badge}</span>
      {nestedInBadge && nestedInBadge.length > 0 && (
        <RenderNestedBlockTree nodes={nestedInBadge} isSlotChild />
      )}
    </span>
  );
}

// HELPER: Renders custom Subheading / Tagline typography
export function getTaglineProps(customFields?: Record<string, any>) {
  const size = customFields?.taglineSize;
  const style = customFields?.taglineStyle;
  const width = customFields?.taglineMaxWidth;
  const color = customFields?.taglineColor;

  let sizeClass = "text-base sm:text-lg";
  if (size === "sm") sizeClass = "text-xs sm:text-sm";
  if (size === "lg") sizeClass = "text-lg sm:text-xl";
  if (size === "xl") sizeClass = "text-xl sm:text-2xl font-medium";

  let styleClass = "";
  if (style === "serif") styleClass = "font-serif";
  if (style === "italic") styleClass = "italic font-serif";

  let widthClass = "max-w-2xl";
  if (width === "narrow") widthClass = "max-w-xl";
  if (width === "wide") widthClass = "max-w-4xl";
  if (width === "full") widthClass = "max-w-full";

  return {
    className: `${sizeClass} ${styleClass} ${widthClass} leading-relaxed`,
    style: color ? { color } : undefined,
  };
}

// 0. MAIN NAVBAR / HEADER SECTION (Specification 6.1)
export function MainNavbarSection({
  section,
  socials,
  onOpenCart,
  pages,
  activePageId,
  onSelectPage,
  cartCount = 0,
  shopName,
  phone,
  viewMode = "desktop",
}: {
  section: SectionInstance;
  socials?: SocialLinks;
  onOpenCart?: () => void;
  pages?: PageInstance[];
  activePageId?: string;
  onSelectPage?: (pageId: string) => void;
  cartCount?: number;
  shopName?: string;
  phone?: string;
  viewMode?: "desktop" | "tablet" | "mobile";
}) {
  const { content, variant, styles } = section;
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [activeDropdownIdx, setActiveDropdownIdx] = React.useState<number | null>(null);
  const [expandedMobileDropdowns, setExpandedMobileDropdowns] = React.useState<Record<number, boolean>>({});

  const isForcedMobile = viewMode === "mobile";
  const isForcedTablet = viewMode === "tablet";

  // Responsive configurations
  const resp = content.responsiveHeader || (content.customFields?.responsiveHeader as any) || {};
  const hideDesktopNav = Boolean(resp.hideDesktopNav);
  const drawerDirection = resp.drawerDirection || "top"; // "top" | "left" | "right"
  const mobileLogoMode = resp.mobileLogoMode || "full"; // "full" | "monogram"
  const mobileLogoWidth = Number(resp.mobileLogoWidth || 100);
  const mobileLayout = resp.mobileLayout || "stack"; // "stack" | "pills" | "grid"
  const mobileDropdownMode = resp.mobileDropdownMode || "accordion"; // "accordion" | "nested"
  const mobileStickyBottomBar = Boolean(resp.mobileStickyBottomBar);
  const showMobileWhatsApp = resp.showMobileWhatsApp !== false;
  const showMobileBag = resp.showMobileBag !== false;
  const showMobileCall = Boolean(resp.showMobileCall && phone);
  const showMobileSearch = Boolean(resp.showMobileSearch);

  const rawHeading = content.heading;
  const brandName =
    rawHeading && rawHeading !== "Main Header" && rawHeading !== "Desktop Navigation" && rawHeading !== "Mobile Navigation" && rawHeading.trim() !== ""
      ? rawHeading
      : content.brandName || shopName || "Boutique Store";

  const rawSubtitle = content.subtitle || content.subheading;
  const subtitle =
    rawSubtitle === "Primary navigation and branding top bar" ||
      rawSubtitle === "Horizontal menu links and dropdowns" ||
      rawSubtitle === "Slide-out mobile menu drawer"
      ? ""
      : rawSubtitle;
  const badgeText = content.badge === "GLOBAL" ? "" : content.badge;
  const logoUrl = content.logoUrl || content.mediaUrl;
  const logoWidth = Number(content.customFields?.logoWidth) || 140;
  const logoHref = String(content.customFields?.logoHref || "/");
  const isSticky = content.customFields?.sticky !== false && (styles.sticky ?? true);

  // Header Actions Toggles
  const showBag = content.showCart !== false && content.customFields?.showCart !== false;
  const bagLabel = String(content.customFields?.cartLabel || "Bag");
  const showWhatsApp = content.showWhatsApp !== false && content.customFields?.showWhatsApp !== false;
  const waLink = socials?.whatsapp || (phone ? `https://wa.me/91${phone.replace(/[^0-9]/g, "").slice(-10)}` : "");
  const showPhone = Boolean((content.showCall !== false || content.customFields?.showPhone) && phone);
  const showSearch = Boolean(content.showSearch || content.customFields?.showSearch);

  // Smart page resolver so links like "#contact", "#about", "/products", or "Our Story" navigate to real pages
  const resolvePageId = (rawHref?: string, rawTitle?: string): string | undefined => {
    if (!pages || pages.length === 0) return undefined;
    const hrefStr = String(rawHref || "").trim();
    if (hrefStr.startsWith("page:")) {
      const targetId = hrefStr.replace("page:", "");
      if (pages.some((p) => p.id === targetId)) return targetId;
    }

    const cleanSlug = hrefStr.replace(/^[#/]+/, "").toLowerCase();
    const cleanTitle = String(rawTitle || "").trim().toLowerCase();

    const byExact = pages.find(
      (p) =>
        p.id.toLowerCase() === cleanSlug ||
        p.slug.toLowerCase() === cleanSlug ||
        (cleanTitle && p.title.toLowerCase() === cleanTitle)
    );
    if (byExact) return byExact.id;

    const term = cleanSlug || cleanTitle;
    if (!term || term === "home" || term === "hero") {
      return (pages.find((p) => p.id === "home" || p.slug === "") || pages[0])?.id;
    }
    if (term.includes("story") || term.includes("about")) {
      return pages.find((p) => /story|about|journey|craft|lookbook/i.test(`${p.id} ${p.slug} ${p.title}`))?.id;
    }
    if (term.includes("product") || term.includes("catalog") || term.includes("collect") || term.includes("shop") || term.includes("menu")) {
      return pages.find((p) => /product|catalog|shop|collect/i.test(`${p.id} ${p.slug} ${p.title}`))?.id;
    }
    if (term.includes("contact") || term.includes("visit") || term.includes("location")) {
      return pages.find((p) => /contact|visit|location|stall/i.test(`${p.id} ${p.slug} ${p.title}`))?.id;
    }
    if (term.includes("faq") || term.includes("help")) {
      return pages.find((p) => /faq|help|shipping|policy/i.test(`${p.id} ${p.slug} ${p.title}`))?.id;
    }
    if (term.includes("review") || term.includes("testimonial")) {
      return pages.find((p) => /review|testimonial/i.test(`${p.id} ${p.slug} ${p.title}`))?.id;
    }
    return undefined;
  };

  const handleNavClick = (
    e: React.MouseEvent,
    item: { title: string; href?: string; pageId?: string },
    closeMenus?: () => void
  ) => {
    const resolvedId = item.pageId || resolvePageId(item.href, item.title);
    const hrefStr = String(item.href || "");

    // 1. If a real page matches and onSelectPage is available, switch to that page
    if (resolvedId && onSelectPage) {
      e.preventDefault();
      onSelectPage(resolvedId);
      closeMenus?.();
      return;
    }

    // 2. Otherwise check for an in-page anchor or matching section on the current page
    const anchorKey = hrefStr.replace(/^[#/]+/, "").toLowerCase() || String(item.title || "").toLowerCase().replace(/\s+/g, "-");
    if (typeof document !== "undefined") {
      const exactEl = anchorKey ? document.getElementById(anchorKey) : null;
      if (exactEl) {
        e.preventDefault();
        exactEl.scrollIntoView({ behavior: "smooth", block: "start" });
        closeMenus?.();
        return;
      }

      // Check by section type keyword (e.g. #reviews -> customer_reviews, #about -> brand_story)
      const keyword = anchorKey.includes("review")
        ? "review"
        : anchorKey.includes("about") || anchorKey.includes("story")
          ? "story"
          : anchorKey.includes("contact")
            ? "contact"
            : anchorKey.includes("catalog") || anchorKey.includes("collect") || anchorKey.includes("product")
              ? "product"
              : anchorKey;

      const sectionEl = document.querySelector(`[data-section-type*="${keyword}"], [id*="${keyword}"]`);
      if (sectionEl) {
        e.preventDefault();
        sectionEl.scrollIntoView({ behavior: "smooth", block: "start" });
        closeMenus?.();
        return;
      }

      // 3. If a section of that kind exists on another page, switch to that page
      if (pages && onSelectPage) {
        const pageWithSection = pages.find((p) =>
          p.sections.some((s) => s.enabled && s.typeKey.toLowerCase().includes(keyword))
        );
        if (pageWithSection) {
          e.preventDefault();
          onSelectPage(pageWithSection.id);
          closeMenus?.();
          return;
        }
      }
    }

    if (onSelectPage) {
      e.preventDefault();
      closeMenus?.();
    }
  };

  // Dynamic Navigation Items
  const navItems: Array<{
    title: string;
    href?: string;
    pageId?: string;
    dropdownItems?: Array<{ title: string; href?: string; pageId?: string }>;
  }> =
    content.navLinks && content.navLinks.length > 0
      ? content.navLinks.map((l: any) => ({
        title: l.label || l.title,
        href: l.href,
        pageId: resolvePageId(l.href, l.label || l.title),
        dropdownItems: (l.children || []).map((c: any) => ({
          title: c.label || c.title,
          href: c.href,
          pageId: resolvePageId(c.href, c.label || c.title),
        })),
      }))
      : content.items && content.items.length > 0
        ? (content.items as any).map((it: any) => ({
          ...it,
          pageId: resolvePageId(it.href, it.title || it.label),
        }))
        : pages && pages.length > 0
          ? pages.map((p) => ({
            title: p.title,
            pageId: p.id,
            href: p.slug ? `/${p.slug}` : "/",
          }))
          : [
            { title: "Home", href: "#" },
            { title: "Collections", href: "#products" },
            { title: "Our Story", href: "#about" },
            { title: "Reviews", href: "#reviews" },
            { title: "Contact", href: "#contact" },
          ];

  // Layout Variants
  const layout = variant || "standard"; // "standard" | "centered" | "minimal" | "split" | "transparent"

  const stickyClass = isSticky ? "sticky top-0 z-40 backdrop-blur-md shadow-2xs" : "relative z-30";
  const bgClass =
    layout === "transparent"
      ? "bg-black/20 text-white"
      : styles.backgroundColor
        ? ""
        : "bg-white/95 text-[#1C1C1C]";

  const handleLogoClick = (e: React.MouseEvent) => {
    if (onSelectPage && pages && pages.length > 0) {
      e.preventDefault();
      const home = pages.find((p) => p.id === "home" || p.slug === "") || pages[0];
      if (home) onSelectPage(home.id);
    }
  };

  const renderLogo = (
    <div className="flex items-center gap-3">
      {/* Monogram display for mobile when mobileLogoMode === "monogram" */}
      {mobileLogoMode === "monogram" ? (
        <a href={logoHref} onClick={handleLogoClick} className="flex items-center gap-2 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E23744] text-white font-extrabold text-base shadow-xs group-hover:scale-105 transition">
            {brandName.charAt(0).toUpperCase()}
          </span>
          <div className={`leading-tight ${isForcedMobile ? "hidden" : "hidden sm:block"}`}>
            <span className="font-display font-extrabold text-base sm:text-lg tracking-tight text-current block">
              {brandName}
            </span>
            {subtitle && (
              <span className="text-[10px] text-current/70 block font-normal -mt-0.5">{subtitle}</span>
            )}
          </div>
        </a>
      ) : logoUrl ? (
        <a href={logoHref} onClick={handleLogoClick} className="inline-block">
          <img
            src={logoUrl}
            alt={brandName}
            style={{ maxWidth: isForcedMobile ? `${mobileLogoWidth}px` : `${logoWidth}px` }}
            className="h-9 w-auto object-contain rounded-md"
          />
        </a>
      ) : (
        <a href={logoHref} onClick={handleLogoClick} className="flex items-center gap-2 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E23744] text-white font-extrabold text-base shadow-xs group-hover:scale-105 transition">
            {brandName.charAt(0).toUpperCase()}
          </span>
          <div className="leading-tight">
            <span className="font-display font-extrabold text-base sm:text-lg tracking-tight text-current block">
              {brandName}
            </span>
            {subtitle && (
              <span className="text-[10px] text-current/70 block font-normal -mt-0.5">{subtitle}</span>
            )}
          </div>
        </a>
      )}
      {badgeText && (
        <span className={`rounded-full bg-red-50 text-[#E23744] border border-red-200 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider whitespace-nowrap ${isForcedMobile ? "hidden" : "hidden sm:inline-block"}`}>
          {badgeText}
        </span>
      )}
    </div>
  );

  const renderNavLinks = (className = "hidden md:flex items-center gap-4 lg:gap-6 text-xs font-bold tracking-wide") => {
    if (hideDesktopNav || isForcedMobile) return null;
    return (
      <nav className={`${className} text-current/85 flex-wrap`}>
        {navItems.map((item, idx) => {
          const isCurrentActive =
            (item.pageId && activePageId === item.pageId) ||
            (item.href === "/" && (!activePageId || activePageId === "home"));
          const hasDropdown = Boolean(item.dropdownItems && item.dropdownItems.length > 0);

          return (
            <div
              key={idx}
              className="relative whitespace-nowrap"
              onMouseEnter={() => hasDropdown && setActiveDropdownIdx(idx)}
              onMouseLeave={() => hasDropdown && setActiveDropdownIdx(null)}
            >
              {item.pageId && onSelectPage ? (
                <button
                  type="button"
                  onClick={() => onSelectPage(item.pageId!)}
                  className={`flex items-center gap-1 whitespace-nowrap hover:text-[#E23744] transition-colors py-1 ${isCurrentActive ? "text-[#E23744] font-extrabold" : ""
                    }`}
                >
                  <span>{item.title}</span>
                  {hasDropdown && (
                    <svg className="w-3 h-3 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  )}
                </button>
              ) : (
                <a
                  href={String(item.href || `#${String(item.title || "").toLowerCase().replace(/\s+/g, "-")}`)}
                  onClick={(e) => handleNavClick(e, item, () => setActiveDropdownIdx(null))}
                  className={`flex items-center gap-1 whitespace-nowrap hover:text-[#E23744] transition-colors py-1 cursor-pointer ${isCurrentActive ? "text-[#E23744] font-extrabold" : ""
                    }`}
                >
                  <span>{item.title}</span>
                  {hasDropdown && (
                    <svg className="w-3 h-3 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  )}
                </a>
              )}

              {/* DESKTOP FLOATING DROPDOWN MENU */}
              {hasDropdown && activeDropdownIdx === idx && (
                <div className="absolute left-0 top-full pt-1.5 z-50 w-48 animate-fade-in">
                  <div className="rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl text-zinc-900">
                    {item.dropdownItems!.map((sub, sIdx) => (
                      <a
                        key={sIdx}
                        href={String(sub.href || "#")}
                        onClick={(e) => handleNavClick(e, sub, () => setActiveDropdownIdx(null))}
                        className="block rounded-lg px-3 py-1.5 text-xs font-semibold hover:bg-zinc-100 hover:text-[#E23744] transition cursor-pointer"
                      >
                        {sub.title}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </nav>
    );
  };

  const renderActions = (
    <div className="flex items-center gap-2">
      {/* Search Icon */}
      {showSearch && (
        <button
          type="button"
          className={`${!showMobileSearch ? "hidden sm:inline-flex" : "inline-flex"} rounded-xl border border-current/20 p-2 text-current hover:bg-black/5 transition items-center justify-center`}
          title="Search products"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </button>
      )}

      {/* WhatsApp Concierge */}
      {showWhatsApp && waLink && (
        <a
          href={waLink}
          target="_blank"
          rel="noreferrer"
          className={`${!showMobileWhatsApp ? "hidden sm:inline-flex" : "inline-flex"} items-center gap-1.5 rounded-xl border border-emerald-600/30 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition shadow-2xs`}
          title="Chat on WhatsApp"
        >
          <svg className="w-3.5 h-3.5 text-emerald-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.698c.974.551 1.968.847 2.796.847 3.179 0 5.767-2.587 5.767-5.766.001-3.18-2.585-5.766-5.767-5.766zm3.394 8.204c-.146.411-.741.764-1.026.812-.275.046-.628.077-1.785-.402-1.373-.568-2.276-1.954-2.344-2.046-.068-.092-.56-1.488-.56-2.115 0-.627.327-.935.443-1.054.116-.118.253-.148.338-.148.085 0 .17.001.243.005.078.005.183-.03.285.217.108.261.368.899.401.965.033.066.055.143.011.23-.044.086-.066.14-.131.217-.066.077-.139.172-.198.23-.066.066-.135.138-.058.27.077.133.342.564.733.912.504.448.929.587 1.062.653.133.066.211.055.289-.033.078-.088.334-.388.423-.52.089-.133.177-.111.299-.066.122.044.773.364.906.431.133.066.222.1.255.155.033.055.033.32-.113.731z" />
          </svg>
          <span className={isForcedMobile ? "hidden" : "hidden sm:inline"}>WhatsApp</span>
        </a>
      )}

      {/* Phone Call */}
      {showPhone && phone && (
        <a
          href={`tel:${phone}`}
          className={`${!showMobileCall ? "hidden sm:inline-flex" : "inline-flex"} items-center gap-1.5 rounded-xl border border-current/20 px-3 py-1.5 text-xs font-bold text-current hover:bg-black/5 transition`}
          title="Call store"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
          </svg>
          <span className={isForcedMobile ? "hidden" : "hidden sm:inline"}>Call</span>
        </a>
      )}

      {/* Shopping Bag Drawer Button */}
      {showBag && onOpenCart && (
        <button
          type="button"
          onClick={onOpenCart}
          className={`${!showMobileBag ? "hidden sm:inline-flex" : "inline-flex"} relative items-center gap-1.5 rounded-xl bg-[#1C1C1C] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-[#E23744] transition active:scale-95`}
          title="Open Shopping Bag Drawer"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
          <span className={isForcedMobile ? "hidden" : "hidden sm:inline"}>{bagLabel}</span>
          {cartCount > 0 ? (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E23744] text-[10px] font-extrabold text-white">
              {cartCount}
            </span>
          ) : null}
        </button>
      )}

      {/* Primary CTA Buttons */}
      {content.ctaButtons && content.ctaButtons.length > 0 && (
        <div className={isForcedMobile ? "hidden" : "hidden sm:block"}>
          <RenderCtaButtons buttons={content.ctaButtons} onOpenCart={onOpenCart} />
        </div>
      )}

      {/* Mobile Hamburger Toggle Button */}
      <button
        type="button"
        onClick={() => setMobileMenuOpen((prev) => !prev)}
        className={`${hideDesktopNav || isForcedMobile ? "inline-flex" : "md:hidden inline-flex"} rounded-xl border border-current/20 p-2 text-current hover:bg-black/5 transition items-center justify-center`}
        title="Toggle Mobile Navigation"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          {mobileMenuOpen ? (
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          )}
        </svg>
      </button>
    </div>
  );

  return (
    <header
      className={`w-full select-none transition-all duration-200 ${stickyClass} ${bgClass}`}
      style={
        styles.backgroundColor && layout !== "transparent"
          ? { backgroundColor: styles.backgroundColor, color: styles.textColor || undefined }
          : undefined
      }
    >
      {/* 1. STANDARD LAYOUT: Logo Left, Nav Center, Actions Right */}
      {layout === "standard" && (
        <div className="flex items-center justify-between py-3 px-4 sm:px-6">
          {renderLogo}
          {renderNavLinks()}
          {renderActions}
        </div>
      )}

      {/* 2. CENTERED LAYOUT: Logo Center, Nav Below, Actions Right */}
      {layout === "centered" && (
        <div className="py-3 px-4 sm:px-6">
          <div className="flex items-center justify-between">
            <div className="w-24 hidden sm:block" />
            <div className="flex-1 flex justify-center">{renderLogo}</div>
            <div className="w-auto">{renderActions}</div>
          </div>
          <div className="mt-3 pt-2 border-t border-current/10 flex justify-center">
            {renderNavLinks("hidden md:flex items-center gap-8 text-xs font-bold tracking-wide")}
          </div>
        </div>
      )}

      {/* 3. MINIMAL LAYOUT: Logo Left, Nav Right */}
      {layout === "minimal" && (
        <div className="flex items-center justify-between py-3 px-4 sm:px-6">
          {renderLogo}
          <div className="flex items-center gap-6">
            {renderNavLinks()}
            {renderActions}
          </div>
        </div>
      )}

      {/* 4. SPLIT LAYOUT: Nav Left & Right around Centered Logo */}
      {layout === "split" && (
        <div className="flex items-center justify-between py-3 px-4 sm:px-6">
          <div className="hidden md:flex flex-1 justify-start">
            {renderNavLinks("flex items-center gap-6 text-xs font-bold tracking-wide")}
          </div>
          <div className="flex-shrink-0 px-4">{renderLogo}</div>
          <div className="flex flex-1 justify-end">{renderActions}</div>
        </div>
      )}

      {/* 5. TRANSPARENT OVERLAY LAYOUT */}
      {layout === "transparent" && (
        <div className="flex items-center justify-between py-3 px-4 sm:px-6">
          {renderLogo}
          {renderNavLinks()}
          {renderActions}
        </div>
      )}

      {/* RESPONSIVE MOBILE NAVIGATION DRAWER */}
      {mobileMenuOpen && (
        <>
          {/* Drawer backdrop for left/right sliding panel */}
          {(drawerDirection === "left" || drawerDirection === "right") && (
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 animate-fade-in"
              onClick={() => setMobileMenuOpen(false)}
            />
          )}

          {/* Drawer Container */}
          <div
            className={
              drawerDirection === "left"
                ? "fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-white text-zinc-900 z-50 shadow-2xl p-4 flex flex-col justify-between overflow-y-auto animate-slide-right"
                : drawerDirection === "right"
                  ? "fixed inset-y-0 right-0 w-72 max-w-[85vw] bg-white text-zinc-900 z-50 shadow-2xl p-4 flex flex-col justify-between overflow-y-auto animate-slide-left"
                  : `${isForcedMobile ? "block" : "md:hidden block"} border-t border-current/10 bg-white/98 text-zinc-900 p-4 shadow-2xl space-y-4 animate-fade-in`
            }
          >
            {/* Drawer Header for Left/Right panel */}
            {(drawerDirection === "left" || drawerDirection === "right") && (
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100 mb-3">
                <span className="font-bold text-sm text-zinc-900">{brandName}</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                  title="Close Menu"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}

            {/* Mobile Navigation Content */}
            <div className="flex-1 space-y-3">
              {/* PILLS LAYOUT */}
              {mobileLayout === "pills" && (
                <nav className="flex flex-wrap gap-2">
                  {navItems.map((item, idx) => {
                    const isCurrentActive =
                      (item.pageId && activePageId === item.pageId) ||
                      (item.href === "/" && (!activePageId || activePageId === "home"));
                    const hasDropdown = Boolean(item.dropdownItems && item.dropdownItems.length > 0);
                    const isDropdownOpen = Boolean(expandedMobileDropdowns[idx]);

                    return (
                      <div key={idx} className="space-y-1">
                        {item.pageId && onSelectPage ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (hasDropdown && mobileDropdownMode === "accordion") {
                                setExpandedMobileDropdowns((prev) => ({ ...prev, [idx]: !prev[idx] }));
                              } else {
                                onSelectPage(item.pageId!);
                                setMobileMenuOpen(false);
                              }
                            }}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition ${isCurrentActive
                              ? "bg-[#E23744] text-white shadow-xs"
                              : "bg-zinc-100 text-zinc-800 hover:bg-zinc-200"
                              }`}
                          >
                            <span>{item.title}</span>
                            {hasDropdown && (
                              <svg className={`w-3 h-3 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                              </svg>
                            )}
                          </button>
                        ) : (
                          <a
                            href={String(item.href || `#${String(item.title || "").toLowerCase().replace(/\s+/g, "-")}`)}
                            onClick={(e) => {
                              if (hasDropdown && mobileDropdownMode === "accordion") {
                                e.preventDefault();
                                setExpandedMobileDropdowns((prev) => ({ ...prev, [idx]: !prev[idx] }));
                              } else {
                                handleNavClick(e, item, () => setMobileMenuOpen(false));
                              }
                            }}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition ${isCurrentActive
                              ? "bg-[#E23744] text-white shadow-xs"
                              : "bg-zinc-100 text-zinc-800 hover:bg-zinc-200"
                              }`}
                          >
                            <span>{item.title}</span>
                            {hasDropdown && (
                              <svg className={`w-3 h-3 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                              </svg>
                            )}
                          </a>
                        )}

                        {hasDropdown && (mobileDropdownMode === "nested" || isDropdownOpen) && (
                          <div className="pl-2 pt-1 flex flex-wrap gap-1">
                            {item.dropdownItems!.map((sub, sIdx) => (
                              <a
                                key={sIdx}
                                href={String(sub.href || "#")}
                                onClick={() => {
                                  if (sub.pageId && onSelectPage) onSelectPage(sub.pageId);
                                  setMobileMenuOpen(false);
                                }}
                                className="inline-block px-2 py-0.5 rounded-full text-[10px] font-medium bg-zinc-50 border border-zinc-200 text-zinc-700 hover:border-[#E23744] hover:text-[#E23744]"
                              >
                                {sub.title}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </nav>
              )}

              {/* GRID LAYOUT */}
              {mobileLayout === "grid" && (
                <nav className="grid grid-cols-2 gap-2">
                  {navItems.map((item, idx) => {
                    const isCurrentActive =
                      (item.pageId && activePageId === item.pageId) ||
                      (item.href === "/" && (!activePageId || activePageId === "home"));
                    const hasDropdown = Boolean(item.dropdownItems && item.dropdownItems.length > 0);
                    const isDropdownOpen = Boolean(expandedMobileDropdowns[idx]);

                    return (
                      <div key={idx} className="space-y-1">
                        {item.pageId && onSelectPage ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (hasDropdown && mobileDropdownMode === "accordion") {
                                setExpandedMobileDropdowns((prev) => ({ ...prev, [idx]: !prev[idx] }));
                              } else {
                                onSelectPage(item.pageId!);
                                setMobileMenuOpen(false);
                              }
                            }}
                            className={`w-full text-left p-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-between ${isCurrentActive
                              ? "border-[#E23744] bg-[#FEF2F2] text-[#E23744]"
                              : "border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800"
                              }`}
                          >
                            <span className="truncate">{item.title}</span>
                            {hasDropdown && (
                              <svg className={`w-3 h-3 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                              </svg>
                            )}
                          </button>
                        ) : (
                          <a
                            href={String(item.href || `#${String(item.title || "").toLowerCase().replace(/\s+/g, "-")}`)}
                            onClick={(e) => {
                              if (hasDropdown && mobileDropdownMode === "accordion") {
                                e.preventDefault();
                                setExpandedMobileDropdowns((prev) => ({ ...prev, [idx]: !prev[idx] }));
                              } else {
                                handleNavClick(e, item, () => setMobileMenuOpen(false));
                              }
                            }}
                            className={`block p-2.5 rounded-xl border text-xs font-bold transition ${isCurrentActive
                              ? "border-[#E23744] bg-[#FEF2F2] text-[#E23744]"
                              : "border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-800"
                              }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="truncate">{item.title}</span>
                              {hasDropdown && (
                                <svg className={`w-3 h-3 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                                </svg>
                              )}
                            </div>
                          </a>
                        )}

                        {hasDropdown && (mobileDropdownMode === "nested" || isDropdownOpen) && (
                          <div className="pl-1 space-y-0.5">
                            {item.dropdownItems!.map((sub, sIdx) => (
                              <a
                                key={sIdx}
                                href={String(sub.href || "#")}
                                onClick={() => {
                                  if (sub.pageId && onSelectPage) onSelectPage(sub.pageId);
                                  setMobileMenuOpen(false);
                                }}
                                className="block py-0.5 px-1.5 rounded text-[10px] font-medium text-zinc-600 hover:text-[#E23744]"
                              >
                                • {sub.title}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </nav>
              )}

              {/* STACK (DEFAULT) LAYOUT */}
              {mobileLayout !== "pills" && mobileLayout !== "grid" && (
                <nav className="flex flex-col space-y-1">
                  {navItems.map((item, idx) => {
                    const hasDropdown = Boolean(item.dropdownItems && item.dropdownItems.length > 0);
                    const isCurrentActive =
                      (item.pageId && activePageId === item.pageId) ||
                      (item.href === "/" && (!activePageId || activePageId === "home"));
                    const isDropdownOpen = Boolean(expandedMobileDropdowns[idx]);

                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between">
                          {item.pageId && onSelectPage ? (
                            <button
                              type="button"
                              onClick={() => {
                                onSelectPage(item.pageId!);
                                setMobileMenuOpen(false);
                              }}
                              className={`flex-1 text-left py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-between ${isCurrentActive ? "bg-[#FEF2F2] text-[#E23744]" : "hover:bg-zinc-100 text-zinc-800"
                                }`}
                            >
                              <span>{item.title}</span>
                              {isCurrentActive && <span className="h-1.5 w-1.5 rounded-full bg-[#E23744]" />}
                            </button>
                          ) : (
                            <a
                              href={String(item.href || `#${String(item.title || "").toLowerCase().replace(/\s+/g, "-")}`)}
                              onClick={(e) => handleNavClick(e, item, () => setMobileMenuOpen(false))}
                              className={`flex-1 block py-2 px-3 rounded-xl text-xs font-bold transition ${isCurrentActive ? "bg-[#FEF2F2] text-[#E23744]" : "hover:bg-zinc-100 text-zinc-800"
                                }`}
                            >
                              {item.title}
                            </a>
                          )}

                          {hasDropdown && mobileDropdownMode === "accordion" && (
                            <button
                              type="button"
                              onClick={() => setExpandedMobileDropdowns((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                              className="p-2 text-zinc-500 hover:text-zinc-900 rounded-lg hover:bg-zinc-100 transition"
                              title="Toggle submenu"
                            >
                              <svg className={`w-3.5 h-3.5 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>
                          )}
                        </div>

                        {/* Mobile Dropdown Submenu */}
                        {hasDropdown && (mobileDropdownMode === "nested" || isDropdownOpen) && (
                          <div className="pl-4 space-y-1 border-l-2 border-zinc-200 ml-3">
                            {item.dropdownItems!.map((sub, sIdx) => (
                              <a
                                key={sIdx}
                                href={String(sub.href || "#")}
                                onClick={() => {
                                  if (sub.pageId && onSelectPage) onSelectPage(sub.pageId);
                                  setMobileMenuOpen(false);
                                }}
                                className="block py-1 px-2 rounded-lg text-xs font-medium text-zinc-600 hover:text-[#E23744]"
                              >
                                {sub.title}
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </nav>
              )}
            </div>

            {/* Mobile Actions in Drawer */}
            <div className="pt-3 border-t border-zinc-100 flex flex-col gap-2">
              {showBag && onOpenCart && showMobileBag && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenCart();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-xs font-bold text-white hover:bg-black transition shadow-xs"
                >
                  <svg className="w-4 h-4 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                  <span>View Shopping Bag {cartCount > 0 ? `(${cartCount})` : ""}</span>
                </button>
              )}

              {showWhatsApp && waLink && showMobileWhatsApp && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-xs"
                >
                  <span>Order on WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </>
      )}

      {/* FLOATING MOBILE STICKY BOTTOM ACTION BAR */}
      {mobileStickyBottomBar && (
        <div className={`fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-zinc-200 px-4 py-2.5 shadow-lg flex items-center justify-between gap-2 ${isForcedMobile ? "flex" : "md:hidden flex"}`}>
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
            <span className="text-xs font-bold text-zinc-900 truncate">{brandName}</span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {waLink && showMobileWhatsApp && (
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 border border-emerald-300 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition shadow-2xs"
              >
                <svg className="w-3.5 h-3.5 text-emerald-600" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.698c.974.551 1.968.847 2.796.847 3.179 0 5.767-2.587 5.767-5.766.001-3.18-2.585-5.766-5.767-5.766zm3.394 8.204c-.146.411-.741.764-1.026.812-.275.046-.628.077-1.785-.402-1.373-.568-2.276-1.954-2.344-2.046-.068-.092-.56-1.488-.56-2.115 0-.627.327-.935.443-1.054.116-.118.253-.148.338-.148.085 0 .17.001.243.005.078.005.183-.03.285.217.108.261.368.899.401.965.033.066.055.143.011.23-.044.086-.066.14-.131.217-.066.077-.139.172-.198.23-.066.066-.135.138-.058.27.077.133.342.564.733.912.504.448.929.587 1.062.653.133.066.211.055.289-.033.078-.088.334-.388.423-.52.089-.133.177-.111.299-.066.122.044.773.364.906.431.133.066.222.1.255.155.033.055.033.32-.113.731z" />
                </svg>
                <span>Chat</span>
              </a>
            )}
            {onOpenCart && showMobileBag && (
              <button
                type="button"
                onClick={onOpenCart}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#E23744] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-[#c92a36] transition"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                <span>Cart {cartCount > 0 ? `(${cartCount})` : ""}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function resolveTextElementOrder(
  customFields?: Record<string, any>,
  ctaButtons?: CtaButton[]
): string[] {
  const ctaKeys = (ctaButtons || []).map((btn, i) => `cta:${btn.id || i}`);
  const expandLegacyCta = (rawOrder: string[]): string[] => {
    const out: string[] = [];
    for (const item of rawOrder) {
      if (item === "cta") {
        for (const ck of ctaKeys) {
          if (!out.includes(ck)) out.push(ck);
        }
      } else if (!out.includes(item)) {
        out.push(item);
      }
    }
    // Append any newly added CTAs not yet present in saved custom order
    for (const ck of ctaKeys) {
      if (!out.includes(ck)) out.push(ck);
    }
    // Keep only still-existing CTA keys (plus badge/heading/subheading)
    return out.filter((k) => !k.startsWith("cta:") || ctaKeys.includes(k));
  };

  const customOrder = customFields?.textElementOrder;
  if (Array.isArray(customOrder) && customOrder.length > 0) {
    return expandLegacyCta(customOrder.map(String));
  }
  const blockFlow = String(customFields?.blockFlow || "badge_first");
  if (blockFlow === "heading_first") return expandLegacyCta(["heading", "badge", "subheading", "cta"]);
  if (blockFlow === "cta_first") return expandLegacyCta(["badge", "heading", "cta", "subheading"]);
  return expandLegacyCta(["badge", "heading", "subheading", "cta"]);
}

function renderOrderedTextColumnSlots({
  elementOrder,
  slotMap,
  ctaButtons,
  content,
  onOpenCart,
  includeCtas,
}: {
  elementOrder: string[];
  slotMap: Record<string, React.ReactNode>;
  ctaButtons?: CtaButton[];
  content: SectionContent;
  onOpenCart?: () => void;
  includeCtas: boolean;
}): React.ReactNode[] {
  const btnLookup = new Map<string, { btn: CtaButton; idx: number }>();
  (ctaButtons || []).forEach((btn, idx) => {
    btnLookup.set(`cta:${btn.id || idx}`, { btn, idx });
  });

  const nodes: React.ReactNode[] = [];
  let i = 0;
  while (i < elementOrder.length) {
    const key = elementOrder[i];
    if (key.startsWith("cta:")) {
      if (!includeCtas) {
        i++;
        continue;
      }
      // Group consecutive CTAs into one responsive horizontal flex row
      const ctaRun: Array<{ key: string; btn: CtaButton; idx: number }> = [];
      while (i < elementOrder.length && elementOrder[i].startsWith("cta:")) {
        const entry = btnLookup.get(elementOrder[i]);
        if (entry) ctaRun.push({ key: elementOrder[i], ...entry });
        i++;
      }
      if (ctaRun.length > 0) {
        nodes.push(
          <div key={`cta-run-${ctaRun[0].key}`} className="flex flex-wrap items-center gap-3 pt-1">
            {ctaRun.map((cItem) => (
              <SingleCtaButtonNode
                key={cItem.key}
                btn={cItem.btn}
                idx={cItem.idx}
                content={content}
                onOpenCart={onOpenCart}
              />
            ))}
          </div>
        );
      }
      continue;
    }
    if (slotMap[key]) {
      nodes.push(<React.Fragment key={key}>{slotMap[key]}</React.Fragment>);
    }
    i++;
  }
  return nodes;
}

function resolveSplitLayoutClasses(
  mediaPos: "left" | "right" | "top" | "bottom",
  mediaPosMobile: "bottom" | "top" | "hidden",
  viewMode?: "desktop" | "tablet" | "mobile"
) {
  const isSmallViewport = viewMode === "mobile" || viewMode === "tablet";
  const isStackedDesktop = mediaPos === "top" || mediaPos === "bottom";
  const mediaFirstDesktop = mediaPos === "left" || mediaPos === "top";

  const textOrderMobile = mediaPosMobile === "top" ? "order-2" : "order-1";
  const mediaOrderMobile = mediaPosMobile === "top" ? "order-1" : "order-2";

  if (isSmallViewport) {
    return {
      isSmallViewport,
      gridClass: "grid-cols-1",
      textOrderClass: textOrderMobile,
      mediaOrderClass: mediaOrderMobile,
      hideMedia: mediaPosMobile === "hidden",
      mediaVisibilityClass: mediaPosMobile === "hidden" ? "hidden" : "",
    };
  }

  return {
    isSmallViewport: false,
    gridClass: isStackedDesktop ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-2",
    textOrderClass: `${textOrderMobile} ${mediaFirstDesktop ? "lg:order-2" : "lg:order-1"}`,
    mediaOrderClass: `${mediaOrderMobile} ${mediaFirstDesktop ? "lg:order-1" : "lg:order-2"}`,
    hideMedia: false,
    mediaVisibilityClass: mediaPosMobile === "hidden" ? "hidden lg:block" : "",
  };
}

// 1. HERO BANNER
export function HeroBannerSection({
  section,
  onOpenCart,
}: {
  section: SectionInstance;
  onOpenCart?: () => void;
}) {
  const { content, variant, styles } = section;
  const viewMode = useViewportMode();
  const headingClass = getHeadingSizeClass(styles.headingSize);
  const filterClass = getFilterClass(styles.imageFilter);
  const mediaHeight = getMediaHeightClass(styles.mediaHeight);
  const mediaPos = styles.mediaPosition || "right";
  const mediaPosMobile = styles.mediaPositionMobile || "bottom"; // "bottom" (under text), "top" (above text), "hidden"
  const badgeStyle = String(content.customFields?.badgeStyle || "soft");
  const taglineProps = getTaglineProps(content.customFields);

  if (variant === "centered_text") {
    return (
      <div className="mx-auto max-w-3xl text-center">
        <RenderSectionBadge badge={content.badge} content={content} badgeStyle={badgeStyle} customFields={content.customFields} />
        <NestedElementSlot content={content} slotKey="heading">
          <h1 className={`mt-4 font-display font-extrabold tracking-tight ${headingClass}`}>
            {content.heading || "Handcrafted Heritage & Luxury"}
          </h1>
        </NestedElementSlot>
        <NestedElementSlot content={content} slotKey="subheading">
          <p className={`mt-4 ${taglineProps.className} opacity-90 mx-auto`} style={taglineProps.style}>
            {content.subheading || "Explore timeless craftsmanship, ethical purity, and bespoke collections crafted for your finest moments."}
          </p>
        </NestedElementSlot>
        <div className="mt-8 flex justify-center">
          <RenderCtaButtons buttons={content.ctaButtons} content={content} onOpenCart={onOpenCart} />
        </div>
      </div>
    );
  }

  const layoutCls = resolveSplitLayoutClasses(mediaPos, mediaPosMobile, viewMode);
  const elementOrder = resolveTextElementOrder(content.customFields, content.ctaButtons);
  const ctaPlacement = String(content.customFields?.ctaPlacement || "in_text_column");

  const renderBadge = (
    <RenderSectionBadge badge={content.badge} content={content} badgeStyle={badgeStyle} customFields={content.customFields} />
  );

  const renderHeading = (
    <NestedElementSlot content={content} slotKey="heading">
      <h1 className={`font-display font-extrabold tracking-tight ${headingClass}`}>
        {content.heading || "Signature Collections & Direct Orders"}
      </h1>
    </NestedElementSlot>
  );

  const renderTagline = content.subheading ? (
    <NestedElementSlot content={content} slotKey="subheading">
      <p className={`${taglineProps.className} opacity-90`} style={taglineProps.style}>
        {content.subheading}
      </p>
    </NestedElementSlot>
  ) : null;

  const slotMap: Record<string, React.ReactNode> = {
    badge: renderBadge,
    heading: renderHeading,
    subheading: renderTagline,
  };

  return (
    <div className={`grid items-center gap-8 ${layoutCls.gridClass}`}>
      <div className={`space-y-3.5 ${layoutCls.textOrderClass}`}>
        {renderOrderedTextColumnSlots({
          elementOrder,
          slotMap,
          ctaButtons: content.ctaButtons,
          content,
          onOpenCart,
          includeCtas: ctaPlacement === "in_text_column",
        })}
      </div>

      {content.mediaUrl && !layoutCls.hideMedia ? (
        <NestedElementSlot
          content={content}
          slotKey="media"
          className={`relative overflow-hidden rounded-3xl shadow-lg ring-1 ring-black/10 ${layoutCls.mediaVisibilityClass} ${layoutCls.mediaOrderClass}`}
        >
          <img
            src={content.mediaUrl}
            alt={content.heading || ""}
            className={`w-full object-cover ${mediaHeight} ${filterClass}`}
          />
        </NestedElementSlot>
      ) : null}

      {ctaPlacement === "full_bottom" && content.ctaButtons && content.ctaButtons.length > 0 ? (
        <div className={`${layoutCls.isSmallViewport ? "" : "lg:col-span-2"} order-3 pt-1`}>
          <RenderCtaButtons buttons={content.ctaButtons} content={content} onOpenCart={onOpenCart} />
        </div>
      ) : null}
    </div>
  );
}

export const DEFAULT_HERO_SLIDES: Array<Record<string, unknown>> = [
  {
    title: "Artisanal Crafted Creations",
    subtitle: "Handmade heritage, ethically sourced materials and timeless luxury.",
    badge: "LIMITED FESTIVAL COLLECTION",
    bgType: "image",
    image: "/media/jewellery.jpg",
    ctaText: "Explore Collection",
    ctaUrl: "#catalogue",
    secondaryCtaText: "Visit Stall S-04",
    secondaryCtaUrl: "#about",
  },
  {
    title: "Festive Exclusive Offers",
    subtitle: "Up to 30% off on signature handloom and bespoke accessories for this season only.",
    badge: "WEEKEND SPECIAL",
    bgType: "image",
    image: "/media/clothing.jpg",
    ctaText: "Shop Festival Offers",
    ctaUrl: "#catalogue",
    secondaryCtaText: "WhatsApp Order",
    secondaryCtaUrl: "https://wa.me",
  },
  {
    title: "Meet the Creators at Stall S-04",
    subtitle: "Experience live craftsmanship, custom orders and instant personalization at Gate Market.",
    badge: "LIVE AT THE FAIR",
    bgType: "image",
    image: "/media/accessories.jpg",
    ctaText: "Visit Our Stall",
    ctaUrl: "#about",
    secondaryCtaText: "Explore Catalog",
    secondaryCtaUrl: "#catalogue",
  },
];

function SlideCtaLinkNode({
  slotKey,
  label,
  href,
  isPrimary,
  content,
  onOpenCart,
}: {
  slotKey: string;
  label: string;
  href: string;
  isPrimary: boolean;
  content: SectionContent;
  onOpenCart?: () => void;
}) {
  const viewMode = useViewportMode();
  const boxCfg = content.elementStyles?.[slotKey];
  const xray = useLayoutXRay(slotKey, boxCfg);
  const actionCfg = content.elementActions?.[slotKey];
  const customStyle = buildElementCssStyle(boxCfg, viewMode);
  const nestedChildren = content.nestedBySlot?.[slotKey];

  const isHidden =
    boxCfg?.responsiveSyncAll === false && viewMode === "mobile"
      ? boxCfg?.mobile?.hidden
      : boxCfg?.responsiveSyncAll === false && viewMode === "tablet"
        ? boxCfg?.tablet?.hidden
        : boxCfg?.hidden;
  if (isHidden) return null;

  return (
    <a
      href={xray.active || hasCustomAction(actionCfg) ? undefined : href}
      style={customStyle}
      onClick={(e) => {
        if (xray.active) {
          xray.handleXRaySelect?.(e);
          return;
        }
        if (hasCustomAction(actionCfg)) {
          e.preventDefault();
          executeElementAction(actionCfg, e);
          return;
        }
        if (href === "cart" && onOpenCart) {
          e.preventDefault();
          onOpenCart();
        }
      }}
      className={`${
        isPrimary
          ? "px-6 py-3 rounded-2xl bg-[#E23744] hover:bg-[#c92a36] text-white font-bold text-sm shadow-lg hover:shadow-xl"
          : "px-6 py-3 rounded-2xl bg-white/20 hover:bg-white/30 text-white border border-white/40 font-bold text-sm backdrop-blur-md shadow-md"
      } inline-flex flex-wrap items-center gap-2 transition hover:scale-105 transform active:scale-95 cursor-pointer ${xray.xrayClass} ${getElementHoverClass(actionCfg)}`.trim()}
    >
      {xray.badgeTag}
      <span>{label}</span>
      {nestedChildren && nestedChildren.length > 0 && (
        <RenderNestedBlockTree nodes={nestedChildren} isSlotChild />
      )}
    </a>
  );
}

// 1B. HERO SLIDER (INTERACTIVE MULTI-SLIDE CAROUSEL)
export function HeroSliderSection({
  section,
  onOpenCart,
}: {
  section: SectionInstance;
  onOpenCart?: () => void;
}) {
  const { content, styles } = section;
  const headingClass = getHeadingSizeClass(styles.headingSize);
  const viewMode = useViewportMode();

  const isUsingDefaultSlides = !content.items || content.items.length === 0;
  const rawSlides = !isUsingDefaultSlides ? content.items! : DEFAULT_HERO_SLIDES;
  const slides = rawSlides.map((raw: any, idx: number) => {
    const s = raw as Record<string, any>;
    const rawBgType = s.bgType || (s.bgColor ? "color" : s.bgGradient ? "gradient" : s.image || s.mediaUrl ? "image" : "color");
    const bgType = (rawBgType === "color" || rawBgType === "gradient" || rawBgType === "image") ? rawBgType : "image";
    const fallbackImage = isUsingDefaultSlides ? String(DEFAULT_HERO_SLIDES[idx % DEFAULT_HERO_SLIDES.length]?.image || "") : "";
    const image = String(s.image || s.mediaUrl || s.bgImage || fallbackImage || "");
    const bgColor = String(s.bgColor || s.backgroundColor || "#18181b");
    const bgGradient = String(s.bgGradient || s.gradient || "linear-gradient(135deg, #09090b 0%, #1e1b4b 100%)");

    return {
      title: String(s.title || s.heading || s.name || `Featured Showcase #${idx + 1}`),
      subtitle: String(s.subtitle || s.subheading || s.description || s.detail || s.desc || ""),
      badge: String(s.badge || s.tag || ""),
      bgType,
      bgColor,
      bgGradient,
      image,
      overlayOpacity: Number(s.overlayOpacity ?? content.customFields?.overlayOpacity ?? 0.45),
      ctaText: String(s.ctaText || s.buttonText || s.cta || "Explore Collection"),
      ctaUrl: String(s.ctaUrl || s.buttonUrl || s.link || "#catalogue"),
      secondaryCtaText: s.secondaryCtaText ? String(s.secondaryCtaText) : undefined,
      secondaryCtaUrl: s.secondaryCtaUrl ? String(s.secondaryCtaUrl) : undefined,
    };
  });

  const editorActiveIdx =
    typeof content.customFields?.activeSlideIndex === "number"
      ? content.customFields.activeSlideIndex
      : undefined;
  const [currentIndex, setCurrentIndex] = useState(
    editorActiveIdx !== undefined ? Math.min(Math.max(0, editorActiveIdx), Math.max(0, slides.length - 1)) : 0
  );
  const [isHovered, setIsHovered] = useState(false);

  // Sync slider preview index when merchant picks a specific slide in Left Structure / Inspector
  useEffect(() => {
    if (typeof editorActiveIdx === "number" && editorActiveIdx >= 0 && editorActiveIdx < slides.length) {
      setCurrentIndex(editorActiveIdx);
    }
  }, [editorActiveIdx, slides.length]);

  // Interval in seconds: 0 or "manual" = disabled
  const rawInterval = content.customFields?.slideIntervalSec ?? 5;
  const slideIntervalSec = typeof rawInterval === "number" ? rawInterval : Number(rawInterval) || 5;

  // Auto-play timer (pauses while merchant inspects a specific slide or hovers)
  useEffect(() => {
    if (slideIntervalSec <= 0 || isHovered || slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, slideIntervalSec * 1000);
    return () => clearInterval(timer);
  }, [slideIntervalSec, isHovered, slides.length]);

  const safeIdx = currentIndex >= slides.length ? 0 : currentIndex;
  const currentSlide = slides[safeIdx] || slides[0];

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  const sliderHeightKey = String(content.customFields?.sliderHeight || "medium");
  const heightCls =
    sliderHeightKey === "compact"
      ? "min-h-[340px] md:min-h-[380px]"
      : sliderHeightKey === "tall"
        ? "min-h-[540px] md:min-h-[620px]"
        : viewMode === "mobile"
          ? "min-h-[420px]"
          : "min-h-[460px] md:min-h-[540px]";

  const contentAlign = styles.contentAlign || "center";
  const alignWrapperCls =
    contentAlign === "left"
      ? "items-start text-left"
      : contentAlign === "right"
        ? "items-end text-right"
        : "items-center text-center";

  const showArrows = content.customFields?.showArrows !== false;
  const showDots = content.customFields?.showDots !== false;

  const syntheticCtas: CtaButton[] = [
    ...(currentSlide.ctaText
      ? [{ id: "slide-0", label: currentSlide.ctaText, href: currentSlide.ctaUrl || "#catalogue", variant: "primary" as const }]
      : []),
    ...(currentSlide.secondaryCtaText
      ? [{ id: "slide-1", label: currentSlide.secondaryCtaText, href: currentSlide.secondaryCtaUrl || "#about", variant: "secondary" as const }]
      : []),
  ];
  const slideElementOrder = resolveTextElementOrder(content.customFields, syntheticCtas);

  const slideBadgeNode = currentSlide.badge ? (
    <NestedElementSlot content={content} slotKey="badge" as="span">
      <span className="inline-block px-3 py-1 rounded-full text-[10px] md:text-xs font-black tracking-widest uppercase bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-xs">
        {currentSlide.badge}
      </span>
    </NestedElementSlot>
  ) : null;

  const slideHeadingNode = (
    <NestedElementSlot content={content} slotKey="heading">
      <h1 className={`font-display font-extrabold tracking-tight text-white drop-shadow-md transition-all duration-300 ${headingClass}`}>
        {currentSlide.title}
      </h1>
    </NestedElementSlot>
  );

  const slideSubtitleNode = currentSlide.subtitle ? (
    <NestedElementSlot content={content} slotKey="subheading">
      <p className="text-sm sm:text-base md:text-lg text-white/90 max-w-2xl drop-shadow-sm font-medium leading-relaxed">
        {currentSlide.subtitle}
      </p>
    </NestedElementSlot>
  ) : null;

  const mediaBoxXray = useLayoutXRay("media", content.elementStyles?.media);

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={buildElementCssStyle(content.elementStyles?.media, viewMode)}
      className={`relative w-full overflow-hidden rounded-3xl shadow-xl ${heightCls} flex items-center justify-center select-none bg-zinc-950 ${mediaBoxXray.xrayClass}`}
    >
      {mediaBoxXray.badgeTag}
      {/* Background Slides with crossfade */}
      {slides.map((slide, idx) => {
        const isActive = idx === safeIdx;
        const hasImage = slide.bgType === "image" && Boolean(slide.image && slide.image.trim() !== "");
        const isColor = slide.bgType === "color";
        const isGradient = slide.bgType === "gradient";

        let bgStyle: React.CSSProperties = { backgroundColor: "#18181b" };
        if (isGradient) {
          bgStyle = { background: slide.bgGradient };
        } else if (isColor) {
          bgStyle = { backgroundColor: slide.bgColor };
        } else if (!hasImage) {
          bgStyle = { backgroundColor: "#18181b" };
        }

        return (
          <div
            key={idx}
            onClick={mediaBoxXray.active ? mediaBoxXray.handleXRaySelect : undefined}
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
              isActive ? "opacity-100 z-10" : "opacity-0 pointer-events-none z-0"
            }`}
            style={bgStyle}
          >
            {hasImage ? (
              <img
                src={slide.image}
                alt={slide.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.08)_0%,transparent_75%)] pointer-events-none" />
            )}

            {/* Dark gradient overlay for typography readability */}
            {hasImage && (
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/40"
                style={{ opacity: Math.max(0.2, Math.min(0.9, slide.overlayOpacity)) }}
              />
            )}
          </div>
        );
      })}

      {/* Slide Content honoring Text Column Stack Order & Per-Element Overrides */}
      <div className={`relative z-20 max-w-4xl mx-auto px-6 py-16 text-white flex flex-col space-y-4 w-full ${alignWrapperCls}`}>
        {(() => {
          const out: React.ReactNode[] = [];
          let i = 0;
          while (i < slideElementOrder.length) {
            const key = slideElementOrder[i];
            if (key.startsWith("cta:")) {
              const ctaGroup: React.ReactNode[] = [];
              while (i < slideElementOrder.length && slideElementOrder[i].startsWith("cta:")) {
                const ck = slideElementOrder[i];
                const idx = syntheticCtas.findIndex((b, j) => `cta:${b.id || j}` === ck);
                if (idx >= 0) {
                  ctaGroup.push(
                    <SlideCtaLinkNode
                      key={ck}
                      slotKey={ck}
                      label={syntheticCtas[idx].label}
                      href={syntheticCtas[idx].href || "#"}
                      isPrimary={idx === 0}
                      content={content}
                      onOpenCart={onOpenCart}
                    />
                  );
                }
                i++;
              }
              if (ctaGroup.length > 0) {
                out.push(
                  <div
                    key={`slide-cta-row-${i}`}
                    className={`pt-2 flex flex-wrap items-center gap-3 ${
                      contentAlign === "left"
                        ? "justify-start"
                        : contentAlign === "right"
                          ? "justify-end"
                          : "justify-center"
                    }`}
                  >
                    {ctaGroup}
                  </div>
                );
              }
              continue;
            }
            if (key === "badge" && slideBadgeNode) out.push(<React.Fragment key="badge">{slideBadgeNode}</React.Fragment>);
            if (key === "heading") out.push(<React.Fragment key="heading">{slideHeadingNode}</React.Fragment>);
            if (key === "subheading" && slideSubtitleNode) out.push(<React.Fragment key="subheading">{slideSubtitleNode}</React.Fragment>);
            i++;
          }
          return out;
        })()}
      </div>

      {/* Chevrons Navigation (if > 1 slide and enabled) */}
      {slides.length > 1 && showArrows && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              prevSlide();
            }}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/40 hover:bg-black/70 text-white border border-white/20 backdrop-blur-md flex items-center justify-center transition hover:scale-110 cursor-pointer shadow-lg"
            title="Previous slide"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              nextSlide();
            }}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/40 hover:bg-black/70 text-white border border-white/20 backdrop-blur-md flex items-center justify-center transition hover:scale-110 cursor-pointer shadow-lg"
            title="Next slide"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      {/* Dots Indicator */}
      {slides.length > 1 && showDots && (
        <div className="absolute bottom-5 inset-x-0 z-30 flex items-center justify-center gap-2">
          {slides.map((_, dotIdx) => (
            <button
              key={dotIdx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCurrentIndex(dotIdx);
              }}
              className={`transition-all duration-300 rounded-full cursor-pointer ${
                dotIdx === safeIdx
                  ? "w-8 h-2.5 bg-white shadow-md"
                  : "w-2.5 h-2.5 bg-white/50 hover:bg-white/80"
              }`}
              title={`Go to slide ${dotIdx + 1}`}
            />
          ))}
        </div>
      )}

      {/* Slide Timing Indicator Badge */}
      {slides.length > 1 && slideIntervalSec > 0 && (
        <div className="absolute top-4 right-4 z-30 hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 border border-white/20 backdrop-blur-md text-[10px] font-mono font-bold text-white/80">
          <span className={`w-1.5 h-1.5 rounded-full ${isHovered ? "bg-amber-400" : "bg-emerald-400 animate-pulse"}`} />
          <span>{isHovered ? "Paused" : `${slideIntervalSec}s Auto`}</span>
        </div>
      )}
    </div>
  );
}

// 2. SHOP BY CATEGORY
export function ShopByCategorySection({ section }: { section: SectionInstance }) {
  const { content, variant } = section;
  const viewMode = useViewportMode();
  const categories = content.items || [
    { title: "Fine Rings", count: "48 items", image: "/media/jewellery.jpg" },
    { title: "Necklaces & Pendants", count: "32 items", image: "/media/jewellery.jpg" },
    { title: "Bangles & Bracelets", count: "24 items", image: "/media/accessories.jpg" },
    { title: "Bridal Sets", count: "16 items", image: "/media/clothing.jpg" },
  ];
  const taglineProps = getTaglineProps(content.customFields);

  if (variant === "circle_bubbles") {
    return (
      <div>
        <div className="text-center">
          <RenderSectionBadge badge={content.badge} content={content} customFields={content.customFields} />
          <NestedElementSlot content={content} slotKey="heading">
            <h2 className="font-display text-2xl font-bold sm:text-3xl">{content.heading || "Shop by Category"}</h2>
          </NestedElementSlot>
          <NestedElementSlot content={content} slotKey="subheading">
            <p className={`mt-1 ${taglineProps.className} opacity-75 mx-auto`} style={taglineProps.style}>
              {content.subheading || "Browse curated artisanal selections"}
            </p>
          </NestedElementSlot>
        </div>
        <div className="mt-8 flex gap-6 overflow-x-auto pb-4 justify-start sm:justify-center">
          {categories.map((cat, idx) => (
            <NestedElementSlot key={idx} content={content} slotKey={`item:${idx}`} className="w-24 shrink-0 text-center group cursor-pointer">
              <div className="h-20 w-20 mx-auto overflow-hidden rounded-full ring-2 ring-current/20 group-hover:scale-105 transition duration-200">
                <img src={String(cat.image || "/media/jewellery.jpg")} alt="" className="h-full w-full object-cover" />
              </div>
              <p className="mt-2 text-xs font-bold leading-tight line-clamp-1">{String(cat.title)}</p>
            </NestedElementSlot>
          ))}
        </div>
      </div>
    );
  }

  // Default Grid Cards
  const badgeStyle = String(content.customFields?.badgeStyle || "soft");

  return (
    <div>
      <div className="flex items-end justify-between border-b border-current/15 pb-4">
        <div>
          <RenderSectionBadge badge={content.badge} content={content} badgeStyle={badgeStyle} customFields={content.customFields} />
          <NestedElementSlot content={content} slotKey="heading">
            <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">{content.heading || "Shop by Category"}</h2>
          </NestedElementSlot>
          {content.subheading && (
            <NestedElementSlot content={content} slotKey="subheading">
              <p className={`mt-1 ${taglineProps.className} opacity-75`} style={taglineProps.style}>{content.subheading}</p>
            </NestedElementSlot>
          )}
        </div>
        <RenderCtaButtons buttons={content.ctaButtons} content={content} />
      </div>

      <div className={`mt-6 grid gap-4 ${viewMode === "mobile" ? "grid-cols-2" : viewMode === "tablet" ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"}`}>
        {categories.map((cat, idx) => (
          <NestedElementSlot
            key={idx}
            content={content}
            slotKey={`item:${idx}`}
            className="group relative overflow-hidden rounded-2xl border border-current/15 bg-white/50 p-4 transition duration-300 hover:shadow-md cursor-pointer"
          >
            <div className="relative h-36 w-full overflow-hidden rounded-xl bg-black/5">
              {cat.badge || cat.tag ? (
                <span className="absolute top-2 left-2 z-10 rounded-md bg-[#E23744] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-xs">
                  {String(cat.badge || cat.tag)}
                </span>
              ) : null}
              <img
                src={String(cat.image || "/media/jewellery.jpg")}
                alt=""
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            </div>
            <h3 className="mt-3 font-bold text-sm sm:text-base line-clamp-1">{String(cat.title)}</h3>
            {cat.count ? <p className="text-xs opacity-75">{String(cat.count)}</p> : null}
          </NestedElementSlot>
        ))}
      </div>
    </div>
  );
}

// 3. WHY CHOOSE US
export function WhyChooseUsSection({ section }: { section: SectionInstance }) {
  const { content } = section;
  const viewMode = useViewportMode();
  const badgeStyle = String(content.customFields?.badgeStyle || "soft");
  const taglineProps = getTaglineProps(content.customFields);
  const pillars = content.items || [
    { icon: "diamond", title: "100% Certified Purity", desc: "Every piece hallmarked and rigorously tested." },
    { icon: "craft", title: "Master Craftsmanship", desc: "Hand-finished by generational artisans." },
    { icon: "shield", title: "Direct Maker Pricing", desc: "Fair pricing without retail middlemen markups." },
    { icon: "truck", title: "Doorstep Delivery & Pay", desc: "Inspect upon arrival before completing payment." },
  ];

  return (
    <div>
      <div className="text-center max-w-2xl mx-auto">
        <RenderSectionBadge badge={content.badge} content={content} badgeStyle={badgeStyle} customFields={content.customFields} />
        <NestedElementSlot content={content} slotKey="heading">
          <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">{content.heading || "The Standard of Excellence"}</h2>
        </NestedElementSlot>
        <NestedElementSlot content={content} slotKey="subheading">
          <p className={`mt-2 ${taglineProps.className} opacity-80 mx-auto`} style={taglineProps.style}>
            {content.subheading || "Our commitment to honesty, purity, and uncompromising quality."}
          </p>
        </NestedElementSlot>
      </div>

      <div className={`mt-8 grid gap-4 ${viewMode === "mobile" ? "grid-cols-1" : viewMode === "tablet" ? "grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-4"}`}>
        {pillars.map((item, idx) => (
          <NestedElementSlot key={idx} content={content} slotKey={`item:${idx}`} className="group rounded-2xl border border-current/15 bg-white/70 p-5 shadow-2xs backdrop-blur-xs transition duration-200 hover:shadow-md hover:border-[#E23744]/40">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-xl bg-red-50/80 flex items-center justify-center border border-red-100 transition duration-200 group-hover:scale-110">
                {getSectionSvgIcon(String(item.icon || item.title || "craft"), "w-6 h-6 text-[#E23744]")}
              </div>
              {item.badge || item.tag ? (
                <span className="rounded-md bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 text-[9px] font-black uppercase">
                  {String(item.badge || item.tag)}
                </span>
              ) : null}
            </div>
            <h3 className="mt-3.5 font-bold text-base text-[#0F172A]">{String(item.title)}</h3>
            <p className="mt-1 text-xs leading-relaxed opacity-80 text-[#475569]">{String(item.desc)}</p>
          </NestedElementSlot>
        ))}
      </div>
    </div>
  );
}

// 4. BEST SELLERS / PRODUCT GRID
export function ProductGridSection({
  section,
  onAddToCart,
  onOpenCart,
  liveProducts,
}: {
  section: SectionInstance;
  onAddToCart?: (item: { name: string; price: number; detail?: string; image?: string }) => void;
  onOpenCart?: () => void;
  liveProducts?: Array<{ id: string; name: string; price: number; detail: string; image?: string; category?: string }>;
}) {
  const { content } = section;
  const viewMode = useViewportMode();
  const badgeStyle = String(content.customFields?.badgeStyle || "soft");
  const taglineProps = getTaglineProps(content.customFields);
  const products =
    liveProducts && liveProducts.length > 0
      ? liveProducts.map((p) => ({
          name: p.name,
          price: inr(p.price),
          detail: p.detail,
          image: productImage(p.category || "Chocolates", p.id, p.image),
          badge: undefined,
          tag: undefined,
        }))
      : content.items || [
          { name: "Royal Solitaire Ring", price: "₹18,500", detail: "18K Gold · 0.5ct VVS Diamond", image: "/media/jewellery.jpg" },
          { name: "Temple Antique Bangle", price: "₹42,000", detail: "22K Solid Gold · Traditional finish", image: "/media/jewellery.jpg" },
          { name: "Emerald Drop Pendant", price: "₹24,800", detail: "Zambian Emerald · 18K Yellow Gold", image: "/media/accessories.jpg" },
          { name: "Handcrafted Silver Choker", price: "₹8,900", detail: "92.5 Sterling Silver · Oxidized", image: "/media/jewellery.jpg" },
        ];

  return (
    <div>
      <div className="flex items-end justify-between border-b border-current/15 pb-4">
        <div>
          <RenderSectionBadge badge={content.badge} content={content} badgeStyle={badgeStyle} customFields={content.customFields} />
          <NestedElementSlot content={content} slotKey="heading">
            <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">{content.heading || "Signature Best Sellers"}</h2>
          </NestedElementSlot>
          {content.subheading && (
            <NestedElementSlot content={content} slotKey="subheading">
              <p className={`mt-1 ${taglineProps.className} opacity-75`} style={taglineProps.style}>{content.subheading}</p>
            </NestedElementSlot>
          )}
        </div>
        <RenderCtaButtons buttons={content.ctaButtons} content={content} onOpenCart={onOpenCart} />
      </div>

      <div className={`mt-6 grid gap-4 ${viewMode === "mobile" ? "grid-cols-2" : viewMode === "tablet" ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"}`}>
        {products.map((p, idx) => {
          const rawPrice = String(p.price || "0").replace(/[^0-9]/g, "");
          const parsedPrice = parseInt(rawPrice, 10) || 1000;
          return (
            <NestedElementSlot
              key={idx}
              content={content}
              slotKey={`item:${idx}`}
              className="group flex flex-col justify-between rounded-2xl border border-current/15 bg-white p-3.5 shadow-2xs hover:shadow-md transition duration-200"
            >
              <div>
                <div className="relative h-44 w-full overflow-hidden rounded-xl bg-black/5">
                  {p.badge || p.tag ? (
                    <span className="absolute top-2.5 left-2.5 z-10 rounded-md bg-[#E23744] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs">
                      {String(p.badge || p.tag)}
                    </span>
                  ) : null}
                  <img
                    src={String(p.image || "/media/jewellery.jpg")}
                    alt=""
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <h3 className="mt-3 font-bold text-sm text-[#0F172A] line-clamp-1">{String(p.name)}</h3>
                <p className="text-xs text-[#7d6e60] line-clamp-1">{String(p.detail)}</p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-black/5 pt-2.5 gap-2">
                <span className="font-bold text-sm text-[#0F172A]">{String(p.price)}</span>
                <button
                  type="button"
                  onClick={() =>
                    onAddToCart?.({
                      name: String(p.name || "Custom Item"),
                      price: parsedPrice,
                      detail: String(p.detail || ""),
                      image: String(p.image || ""),
                    })
                  }
                  className="rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-[#E23744] transition active:scale-95 shrink-0"
                >
                  + Add to Bag
                </button>
              </div>
            </NestedElementSlot>
          );
        })}
      </div>
    </div>
  );
}

// 5. BRAND STORY & CRAFTSMANSHIP
export function BrandStorySection({ section }: { section: SectionInstance }) {
  const { content, styles } = section;
  const viewMode = useViewportMode();
  const headingClass = getHeadingSizeClass(styles.headingSize);
  const filterClass = getFilterClass(styles.imageFilter);
  const mediaHeight = getMediaHeightClass(styles.mediaHeight);
  const mediaPos = styles.mediaPosition || "left";
  const mediaPosMobile = styles.mediaPositionMobile || "bottom";
  const taglineProps = getTaglineProps(content.customFields);
  const layoutCls = resolveSplitLayoutClasses(mediaPos, mediaPosMobile, viewMode);
  const elementOrder = resolveTextElementOrder(content.customFields, content.ctaButtons);
  const ctaPlacement = String(content.customFields?.ctaPlacement || "in_text_column");

  const renderBadge = (
    <RenderSectionBadge badge={content.badge} content={content} badgeStyle={String(content.customFields?.badgeStyle || "soft")} customFields={content.customFields} />
  );
  const renderHeading = (
    <NestedElementSlot content={content} slotKey="heading">
      <h2 className={`font-display font-bold ${headingClass}`}>{content.heading || "Generations of Craftsmanship"}</h2>
    </NestedElementSlot>
  );
  const renderTagline = content.subheading ? (
    <NestedElementSlot content={content} slotKey="subheading">
      <p className={`${taglineProps.className} opacity-85`} style={taglineProps.style}>{content.subheading}</p>
    </NestedElementSlot>
  ) : null;

  const slotMap: Record<string, React.ReactNode> = {
    badge: renderBadge,
    heading: renderHeading,
    subheading: renderTagline,
  };

  return (
    <div className={`grid items-center gap-8 ${layoutCls.gridClass}`}>
      {content.mediaUrl && !layoutCls.hideMedia ? (
        <NestedElementSlot
          content={content}
          slotKey="media"
          className={`relative overflow-hidden rounded-3xl shadow-md ${layoutCls.mediaVisibilityClass} ${layoutCls.mediaOrderClass}`}
        >
          <img src={content.mediaUrl} alt="" className={`w-full object-cover ${mediaHeight} ${filterClass}`} />
        </NestedElementSlot>
      ) : null}

      <div className={`space-y-3 ${layoutCls.textOrderClass}`}>
        {renderOrderedTextColumnSlots({
          elementOrder,
          slotMap,
          ctaButtons: content.ctaButtons,
          content,
          includeCtas: ctaPlacement === "in_text_column",
        })}

        <NestedElementSlot content={content} slotKey="body">
          <p className="text-sm leading-relaxed opacity-85 sm:text-base whitespace-pre-line pt-1">
            {content.bodyText ||
              "Every piece in our workshop begins with responsibly sourced materials and is brought to life through hundreds of hours of precision hand-carving, setting, and polishing. We bridge historic artistry with modern design."}
          </p>
        </NestedElementSlot>

        {content.items && content.items.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 border-t border-current/15 pt-5">
            {content.items.map((stat, idx) => (
              <NestedElementSlot key={idx} content={content} slotKey={`item:${idx}`}>
                <p className="font-display text-2xl font-bold">{String(stat.value)}</p>
                <p className="text-xs opacity-75">{String(stat.label)}</p>
              </NestedElementSlot>
            ))}
          </div>
        ) : null}
      </div>

      {ctaPlacement === "full_bottom" && content.ctaButtons && content.ctaButtons.length > 0 ? (
        <div className={`${layoutCls.isSmallViewport ? "" : "lg:col-span-2"} order-3 pt-1`}>
          <RenderCtaButtons buttons={content.ctaButtons} content={content} />
        </div>
      ) : null}
    </div>
  );
}

// 6. TRUST BADGES & CERTIFICATIONS
export function TrustBadgesSection({ section }: { section: SectionInstance }) {
  const { content } = section;
  const viewMode = useViewportMode();
  const badges = content.items || [
    { title: "BIS 916 Hallmarked", desc: "Government certified pure gold", icon: "hallmark" },
    { title: "IGI & GIA Certified", desc: "Authentic graded gemstones", icon: "diamond" },
    { title: "Insured Transit", desc: "100% covered direct delivery", icon: "truck" },
    { title: "Transparent Pricing", desc: "Exact gold weight & stone breakdown", icon: "shield" },
  ];

  return (
    <div className="rounded-2xl border border-current/15 bg-white/80 p-6 shadow-xs backdrop-blur-xs">
      <div className={`grid gap-4 ${viewMode === "mobile" ? "grid-cols-1 divide-y" : viewMode === "tablet" ? "grid-cols-2 divide-y-0" : "sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x"} divide-current/15`}>
        {badges.map((b, idx) => (
          <NestedElementSlot key={idx} content={content} slotKey={`item:${idx}`} className={`pt-3 sm:pt-0 flex items-start gap-3.5 ${idx > 0 && viewMode !== "mobile" ? "sm:pl-4" : ""}`}>
            <div className="w-10 h-10 rounded-xl bg-red-50/80 flex items-center justify-center shrink-0 border border-red-100">
              {getSectionSvgIcon(String(b.icon || b.title || "hallmark"), "w-5 h-5 text-[#E23744]")}
            </div>
            <div>
              <p className="font-bold text-sm text-[#0F172A]">{String(b.title)}</p>
              <p className="mt-0.5 text-xs text-[#475569]">{String(b.desc)}</p>
            </div>
          </NestedElementSlot>
        ))}
      </div>
    </div>
  );
}

// 7. FAQ ACCORDION
export function FaqAccordionSection({ section }: { section: SectionInstance }) {
  const { content } = section;
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const taglineProps = getTaglineProps(content.customFields);

  const faqs = content.items || [
    { q: "How do custom or bridal orders work?", a: "You can send us an inspiration photo or book a design consultation on WhatsApp. We provide exact 3D sketches, metal weight estimates, and pricing before starting craftwork." },
    { q: "Is your gold BIS Hallmarked?", a: "Yes, every single 18K and 22K piece comes with laser engraved BIS Hallmark certificate proving authentic karat purity." },
    { q: "How does Pay on Delivery work?", a: "We deliver directly to your gate or home. You inspect the sealed certificate and package, and pay via cash or instant UPI to our courier." },
    { q: "Can I exchange or resize my ring later?", a: "Yes! We offer lifetime buyback/exchange on all gold weight, and complimentary 1-time ring resizing within 30 days." },
  ];

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-center mb-8">
        <RenderSectionBadge badge={content.badge} content={content} customFields={content.customFields} />
        <NestedElementSlot content={content} slotKey="heading">
          <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">{content.heading || "Frequently Asked Questions"}</h2>
        </NestedElementSlot>
        {content.subheading && (
          <NestedElementSlot content={content} slotKey="subheading">
            <p className={`mt-2 ${taglineProps.className} opacity-80 mx-auto`} style={taglineProps.style}>{content.subheading}</p>
          </NestedElementSlot>
        )}
      </div>

      <div className="space-y-3">
        {faqs.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <NestedElementSlot key={idx} content={content} slotKey={`item:${idx}`} className="rounded-2xl border border-current/15 bg-white/80 overflow-hidden shadow-2xs">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full flex items-center justify-between p-4 text-left font-bold text-sm sm:text-base text-[#0F172A]"
              >
                <span>{String(faq.q || faq.title || "")}</span>
                <span className="text-base text-[#E23744]">{isOpen ? "−" : "+"}</span>
              </button>
              {isOpen ? (
                <div className="px-4 pb-4 text-xs sm:text-sm leading-relaxed text-[#6d5e52] border-t border-black/5 pt-3">
                  {String(faq.a || faq.desc || faq.detail || "")}
                </div>
              ) : null}
            </NestedElementSlot>
          );
        })}
      </div>
    </div>
  );
}

// 8. CONTACT & STORE LOCATOR
export function ContactInfoSection({ section, socials }: { section: SectionInstance; socials?: SocialLinks }) {
  const { content } = section;
  const viewMode = useViewportMode();

  return (
    <div className={`grid gap-6 ${viewMode === "mobile" ? "grid-cols-1" : "sm:grid-cols-2"}`}>
      <div className="rounded-3xl border border-current/15 bg-white p-6 shadow-sm">
        <NestedElementSlot content={content} slotKey="heading">
          <h3 className="font-display text-xl font-bold text-[#0F172A]">{content.heading || "Visit or Enquire"}</h3>
        </NestedElementSlot>
        <NestedElementSlot content={content} slotKey="body">
          <p className="mt-2 text-sm text-[#6d5e52]">{content.bodyText || "Reach our workshop directly for bespoke appointments or immediate dispatch."}</p>
        </NestedElementSlot>

        <div className="mt-6 space-y-3 text-sm">
          {socials?.phone ? (
            <a href={`tel:${socials.phone}`} className="flex items-center gap-3 rounded-xl bg-zinc-50 p-3 text-zinc-900 hover:bg-zinc-100 transition">
              <div className="w-9 h-9 rounded-lg bg-red-50 text-[#E23744] flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-zinc-500 font-semibold">Call Workshop</p>
                <p className="font-bold">{socials.phone}</p>
              </div>
            </a>
          ) : null}

          {socials?.whatsapp ? (
            <a href={socials.whatsapp} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl bg-emerald-50 p-3 text-emerald-900 hover:bg-emerald-100 transition">
              <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.698c.974.551 1.968.847 2.796.847 3.179 0 5.767-2.587 5.767-5.766.001-3.18-2.585-5.766-5.767-5.766zm3.394 8.204c-.146.411-.741.764-1.026.812-.275.046-.628.077-1.785-.402-1.373-.568-2.276-1.954-2.344-2.046-.068-.092-.56-1.488-.56-2.115 0-.627.327-.935.443-1.054.116-.118.253-.148.338-.148.085 0 .17.001.243.005.078.005.183-.03.285.217.108.261.368.899.401.965.033.066.055.143.011.23-.044.086-.066.14-.131.217-.066.077-.139.172-.198.23-.066.066-.135.138-.058.27.077.133.342.564.733.912.504.448.929.587 1.062.653.133.066.211.055.289-.033.078-.088.334-.388.423-.52.089-.133.177-.111.299-.066.122.044.773.364.906.431.133.066.222.1.255.155.033.055.033.32-.113.731z" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-emerald-700 font-semibold">Direct WhatsApp Chat</p>
                <p className="font-bold">Instant Order &amp; Enquiries</p>
              </div>
            </a>
          ) : null}
        </div>
      </div>

      <div className="rounded-3xl border border-current/15 bg-white p-6 shadow-sm">
        <h3 className="font-display text-xl font-bold text-zinc-900">Store &amp; Workshop Location</h3>
        <p className="mt-2 text-sm text-zinc-600">Pune, Maharashtra · Delivering citywide and to residential society gates.</p>
        <div className="mt-6 rounded-2xl bg-zinc-50 p-4 text-xs text-zinc-700 border border-zinc-200/80">
          <p className="font-bold text-zinc-900 flex items-center gap-1.5">
            <svg className="w-4 h-4 text-[#E23744]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>Showroom &amp; Floor Map</span>
          </p>
          <p className="mt-1">Available for private consultations by appointment or order online with free doorstep delivery.</p>
        </div>
      </div>
    </div>
  );
}

// 9. CALL TO ACTION BANNER
export function CallToActionSection({
  section,
  onOpenCart,
}: {
  section: SectionInstance;
  onOpenCart?: () => void;
}) {
  const { content } = section;

  return (
    <div className="text-center max-w-2xl mx-auto">
      {content.badge ? (
        <NestedElementSlot content={content} slotKey="badge" as="span">
          <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold tracking-widest uppercase">
            {content.badge}
          </span>
        </NestedElementSlot>
      ) : null}
      <NestedElementSlot content={content} slotKey="heading">
        <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
          {content.heading || "Ready to Create Your Custom Masterpiece?"}
        </h2>
      </NestedElementSlot>
      <NestedElementSlot content={content} slotKey="subheading">
        <p className="mt-3 text-sm sm:text-base opacity-90 leading-relaxed">
          {content.subheading || "Speak directly with our master craftsmen or browse our live collection today."}
        </p>
      </NestedElementSlot>
      <div className="mt-6 flex justify-center">
        <RenderCtaButtons buttons={content.ctaButtons} content={content} onOpenCart={onOpenCart} />
      </div>
    </div>
  );
}

// 10. CUSTOMER REVIEWS & TESTIMONIALS SLIDER
export function CustomerReviewsSection({ section }: { section: SectionInstance }) {
  const { content, styles } = section;
  const viewMode = useViewportMode();
  const headingClass = getHeadingSizeClass(styles.headingSize);
  const taglineProps = getTaglineProps(content.customFields);

  const reviews = content.items || [
    {
      name: "Pooja Deshmukh",
      city: "Kalyani Nagar, Pune",
      rating: 5,
      product: "Royal Solitaire Ring",
      text: "The craftsmanship is astonishing. The hallmark certificate came in a sealed tamper-proof box and paying upon delivery gave complete peace of mind.",
    },
    {
      name: "Ananya Singhania",
      city: "Viman Nagar, Pune",
      rating: 5,
      product: "Bridal Emerald Set",
      text: "Customized on WhatsApp directly with the jeweler. The weight breakdown and gemstone clarity matched exactly what we agreed upon. 10/10 recommend!",
    },
    {
      name: "Rohan Kulkarni",
      city: "Amanora Park Town",
      rating: 5,
      product: "Solid 22K Kada",
      text: "Solid, heavy, and flawless hand-carving. Far superior finish compared to commercial high-street mall chains.",
    },
  ];

  return (
    <div>
      <div className="text-center max-w-2xl mx-auto">
        <RenderSectionBadge badge={content.badge} content={content} badgeStyle={String(content.customFields?.badgeStyle || "soft")} customFields={content.customFields} />
        <NestedElementSlot content={content} slotKey="heading">
          <h2 className={`mt-2 font-display font-bold ${headingClass}`}>{content.heading || "Loved by Connoisseurs"}</h2>
        </NestedElementSlot>
        <NestedElementSlot content={content} slotKey="subheading">
          <p className={`mt-2 ${taglineProps.className} opacity-80 mx-auto`} style={taglineProps.style}>
            {content.subheading || "Authentic feedback from our discerning patrons across Pune."}
          </p>
        </NestedElementSlot>
      </div>

      <div className={`mt-8 grid gap-4 ${viewMode === "mobile" ? "grid-cols-1" : viewMode === "tablet" ? "grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
        {reviews.map((r, idx) => (
          <NestedElementSlot key={idx} content={content} slotKey={`item:${idx}`} className="flex flex-col justify-between rounded-2xl border border-current/15 bg-white/80 p-5 shadow-2xs backdrop-blur-xs">
            <div>
              <div className="flex items-center gap-1 text-amber-500 text-sm">
                {"★".repeat(Number(r.rating) || 5)}
              </div>
              <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#41352b] italic">
                &ldquo;{String(r.text || r.desc || "")}&rdquo;
              </p>
            </div>
            <div className="mt-4 border-t border-black/5 pt-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-xs text-[#0F172A]">{String(r.name || r.title || "Valued Customer")}</p>
                  <p className="text-[11px] text-[#7d6e60]">{String(r.city || r.detail || "")}</p>
                </div>
                {r.badge || r.tag || r.product ? (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    {String(r.badge || r.tag || r.product || "Verified Buyer")}
                  </span>
                ) : null}
              </div>
            </div>
          </NestedElementSlot>
        ))}
      </div>
    </div>
  );
}

// 11. INSTAGRAM & LOOKBOOK GALLERY
export function LookbookGallerySection({ section }: { section: SectionInstance }) {
  const { content, styles } = section;
  const viewMode = useViewportMode();
  const filterClass = getFilterClass(styles.imageFilter);
  const mediaHeight = getMediaHeightClass(styles.mediaHeight);
  const taglineProps = getTaglineProps(content.customFields);

  const images = content.items || [
    { url: "/media/jewellery.jpg", tag: "@heritage_couture", label: "Bridal Symphony" },
    { url: "/media/accessories.jpg", tag: "@artisan_studio", label: "Minimalist Geometry" },
    { url: "/media/clothing.jpg", tag: "@festive_edits", label: "Handwoven Silks" },
    { url: "/media/jewellery.jpg", tag: "@pure_gold", label: "Temple Antique Collection" },
  ];

  return (
    <div>
      <div className="flex items-end justify-between border-b border-current/15 pb-4">
        <div>
          <RenderSectionBadge badge={content.badge} content={content} badgeStyle={String(content.customFields?.badgeStyle || "soft")} customFields={content.customFields} />
          <NestedElementSlot content={content} slotKey="heading">
            <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">{content.heading || "Visual Journal & Moments"}</h2>
          </NestedElementSlot>
          <NestedElementSlot content={content} slotKey="subheading">
            <p className={`mt-1 ${taglineProps.className} opacity-75`} style={taglineProps.style}>
              {content.subheading || "Tag our boutique on Instagram to be featured."}
            </p>
          </NestedElementSlot>
        </div>
        <RenderCtaButtons buttons={content.ctaButtons} content={content} />
      </div>

      <div className={`mt-6 grid gap-3 ${viewMode === "mobile" ? "grid-cols-2" : viewMode === "tablet" ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4"}`}>
        {images.map((item, idx) => (
          <NestedElementSlot key={idx} content={content} slotKey={`item:${idx}`} className="group relative overflow-hidden rounded-2xl bg-black/10 shadow-2xs">
            <img
              src={String(item.url || item.image || "/media/jewellery.jpg")}
              alt=""
              className={`w-full object-cover transition duration-300 group-hover:scale-105 ${mediaHeight} ${filterClass}`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 transition duration-200 group-hover:opacity-100 p-4 flex flex-col justify-end text-white">
              <p className="text-xs font-bold">{String(item.label || item.title || "Signature Piece")}</p>
              <p className="text-[11px] text-white/80">{String(item.tag || item.badge || item.desc || "@artisan")}</p>
            </div>
          </NestedElementSlot>
        ))}
      </div>
    </div>
  );
}

// 12. NEWSLETTER & VIP UPDATES
export function NewsletterSection({ section }: { section: SectionInstance }) {
  const { content } = section;
  const [submitted, setSubmitted] = useState(false);
  const [val, setVal] = useState("");

  return (
    <div className="rounded-3xl border border-current/15 bg-white/60 p-6 sm:p-10 text-center max-w-2xl mx-auto shadow-sm backdrop-blur-xs">
      <span className="text-2xl">💌</span>
      <NestedElementSlot content={content} slotKey="heading">
        <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">{content.heading || "Join the Private Patrons Circle"}</h2>
      </NestedElementSlot>
      <NestedElementSlot content={content} slotKey="subheading">
        <p className="mt-2 text-xs sm:text-sm opacity-80 leading-relaxed">
          {content.subheading || "Receive intimate preview invites to our latest festive releases and private salon exhibits."}
        </p>
      </NestedElementSlot>

      {submitted ? (
        <div className="mt-6 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
          ✓ Welcome to the private circle! You will receive VIP updates on WhatsApp & Email.
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (val.trim()) setSubmitted(true);
          }}
          className="mt-6 flex flex-col sm:flex-row gap-2 max-w-md mx-auto"
        >
          <input
            type="text"
            required
            value={val}
            onChange={(e) => setVal(e.target.value)}
            placeholder="Enter your phone or email…"
            className="flex-1 rounded-xl border border-current/20 bg-white px-3.5 py-2 text-xs text-[#0F172A] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#E23744]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#0F172A] px-5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-[#E23744] transition"
          >
            Join Circle
          </button>
        </form>
      )}
    </div>
  );
}

// 13. POLICIES & SHIPPING / RETURNS / WARRANTY
export function PolicyCardsSection({ section }: { section: SectionInstance }) {
  const { content } = section;
  const viewMode = useViewportMode();
  const taglineProps = getTaglineProps(content.customFields);
  const policies = content.items || [
    { icon: "shield", title: "Direct Inspection at Gate", desc: "Inspect and verify hallmarked certificates before releasing payment." },
    { icon: "return", title: "15-Day Exchange Guarantee", desc: "Effortless exchange or sizing adjustment if it doesn't fit your exact preference." },
    { icon: "lock", title: "Insured Direct Transit", desc: "Tamper-evident security packaging with real-time transit insurance." },
  ];

  return (
    <div>
      <div className="text-center max-w-2xl mx-auto mb-6">
        <RenderSectionBadge badge={content.badge} content={content} customFields={content.customFields} badgeStyle={String(content.customFields?.badgeStyle || "soft")} />
        <NestedElementSlot content={content} slotKey="heading">
          <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">{content.heading || "Shopping Without Compromise"}</h2>
        </NestedElementSlot>
        {content.subheading ? (
          <NestedElementSlot content={content} slotKey="subheading">
            <p className={taglineProps.className} style={taglineProps.style}>
              {content.subheading}
            </p>
          </NestedElementSlot>
        ) : null}
      </div>

      <div className={`grid gap-4 ${viewMode === "mobile" ? "grid-cols-1" : viewMode === "tablet" ? "grid-cols-2" : "sm:grid-cols-3"}`}>
        {policies.map((p, idx) => (
          <NestedElementSlot key={idx} content={content} slotKey={`item:${idx}`} className="group rounded-2xl border border-current/15 bg-white/80 p-5 shadow-2xs backdrop-blur-xs hover:border-[#E23744]/40 hover:shadow-md transition duration-200">
            <div className="w-12 h-12 rounded-xl bg-red-50/80 flex items-center justify-center border border-red-100 transition duration-200 group-hover:scale-110">
              {getSectionSvgIcon(String(p.icon || p.title || "shield"), "w-6 h-6 text-[#E23744]")}
            </div>
            <h3 className="mt-3.5 font-bold text-sm sm:text-base text-[#0F172A]">{String(p.title)}</h3>
            <p className="mt-1 text-xs text-[#6d5e52] leading-relaxed">{String(p.desc)}</p>
          </NestedElementSlot>
        ))}
      </div>
    </div>
  );
}

// 13B. INTERACTIVE ARCHITECTURAL FLOOR PLAN & STALL LOCATOR SECTION
export function FloorPlanSection({ section }: { section: SectionInstance }) {
  const { content } = section;
  const taglineProps = getTaglineProps(content.customFields);
  const cf = (content.customFields || {}) as Record<string, any>;

  const liveCadStalls = Array.isArray(cf.cadStalls) && cf.cadStalls.length > 0 ? cf.cadStalls : null;
  const liveStages = Array.isArray(cf.stages) ? cf.stages : [];
  const liveGates = Array.isArray(cf.gates) ? cf.gates : [];
  const liveRoads = Array.isArray(cf.roads) ? cf.roads : [];
  const venueWidthFt = Number(cf.venueWidthFt) || 200;
  const venueLengthFt = Number(cf.venueLengthFt) || 150;
  const eventSlug = typeof cf.eventSlug === "string" ? cf.eventSlug : "";

  const mappedLiveStalls = liveCadStalls
    ? liveCadStalls.map((s: any, idx: number) => ({
        code: s.code || `S-${idx + 1}`,
        name: s.notes ? s.notes.replace(/^Vendor:\s*/i, "") : `Stall ${s.code || idx + 1}`,
        zone: s.zone || "Main Courtyard",
        status: s.status === "booked" || s.status === "occupied" ? "occupied" : "available",
        color: s.zoneColor || (s.status === "booked" ? "#E23744" : "#059669"),
        sizeLabel: s.sizeLabel || `${s.width || 10}×${s.height || 10} ft`,
        price: Number(s.price) || 2500,
        x: Math.max(2, Math.min(92, (Number(s.x || 10) / venueWidthFt) * 100)),
        y: Math.max(4, Math.min(88, (Number(s.y || 20) / venueLengthFt) * 100)),
        w: Math.max(5, Math.min(28, (Number(s.width || 10) / venueWidthFt) * 100)),
        h: Math.max(6, Math.min(28, (Number(s.height || 10) / venueLengthFt) * 100)),
      }))
    : null;

  const sampleStalls = mappedLiveStalls || [
    { code: "A1", name: "Artisan Fine Gems", zone: "North Gallery", status: "occupied", color: "#E23744", sizeLabel: "10×10 ft", price: 2500, x: 12, y: 15, w: 22, h: 28 },
    { code: "A2", name: "Heritage Gold Studio", zone: "North Gallery", status: "occupied", color: "#E23744", sizeLabel: "10×10 ft", price: 2500, x: 38, y: 15, w: 22, h: 28 },
    { code: "A3", name: "Bespoke Bridal Salon", zone: "North Gallery", status: "available", color: "#059669", sizeLabel: "10×10 ft", price: 2500, x: 64, y: 15, w: 22, h: 28 },
    { code: "B1", name: "Silver & Handloom Row", zone: "Central Walkway", status: "occupied", color: "#4F46E5", sizeLabel: "12×10 ft", price: 3500, x: 12, y: 55, w: 35, h: 32 },
    { code: "B2", name: "Open Tasting & Lounge", zone: "Central Walkway", status: "available", color: "#D97706", sizeLabel: "12×10 ft", price: 3500, x: 51, y: 55, w: 35, h: 32 },
  ];

  const [selectedStall, setSelectedStall] = useState<string | null>(sampleStalls[0]?.code || "A1");
  const activeStallData = sampleStalls.find((s) => s.code === selectedStall) || sampleStalls[0];

  return (
    <div className="rounded-3xl border border-current/15 bg-white/90 p-6 sm:p-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-current/15 pb-4 gap-3">
        <div>
          <RenderSectionBadge badge={content.badge || "Interactive Map"} customFields={content.customFields} badgeStyle={String(content.customFields?.badgeStyle || "soft")} />
          <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl text-[#0F172A]">
            {content.heading || "Boutique Workshop & Stall Locator"}
          </h2>
          <p className={taglineProps.className} style={taglineProps.style}>
            {content.subheading || "Explore our venue 2D layout, stages, entry gates, and event stall numbers."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#0F172A]">
          <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#E23744]" /> Booked / Active</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#059669]" /> Open Stall</span>
          {liveStages.length > 0 && <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> {liveStages.length} Stage</span>}
          {liveGates.length > 0 && <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> {liveGates.length} Gates</span>}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
        {/* SVG CAD Architectural Canvas */}
        <div className="relative rounded-2xl border border-slate-200 bg-slate-50 p-4 text-slate-900 overflow-hidden min-h-[300px] flex items-center justify-center">
          {/* Subtle grid pattern */}
          <div
            className="absolute inset-0 opacity-45 pointer-events-none"
            style={{
              backgroundImage: "linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />

          <svg viewBox="0 0 100 100" className="w-full h-full max-h-[340px] relative z-10">
            {/* Roads / Walkways */}
            {liveRoads.length > 0 ? (
              liveRoads.map((r: any, idx: number) => {
                const rx = (Number(r.x || 10) / venueWidthFt) * 100;
                const ry = (Number(r.y || 35) / venueLengthFt) * 100;
                const rw = Math.max(4, (Number(r.width || 120) / venueWidthFt) * 100);
                const rh = Math.max(3, (Number(r.height || 10) / venueLengthFt) * 100);
                return (
                  <g key={r.id || idx}>
                    <rect x={rx} y={ry} width={rw} height={rh} rx="1" fill="#E2E8F0" stroke="#94A3B8" strokeWidth={0.3} />
                    <text x={rx + rw / 2} y={ry + rh / 2 + 0.8} fill="#334155" fontSize="2.1" textAnchor="middle" fontWeight="bold">
                      {r.label || "WALKWAY"}
                    </text>
                  </g>
                );
              })
            ) : (
              <text x="50" y="49" fill="#64748B" fontSize="3" fontWeight="bold" textAnchor="middle" letterSpacing="0.1em">
                {String(cf.walkwayLabel || "CENTRAL VISITOR PROMENADE").toUpperCase()}
              </text>
            )}

            {/* Stages */}
            {liveStages.map((st: any, idx: number) => {
              const sx = (Number(st.x || 35) / venueWidthFt) * 100;
              const sy = (Number(st.y || 5) / venueLengthFt) * 100;
              const sw = Math.max(8, (Number(st.width || 36) / venueWidthFt) * 100);
              const sh = Math.max(6, (Number(st.height || 16) / venueLengthFt) * 100);
              return (
                <g key={st.id || idx}>
                  <rect x={sx} y={sy} width={sw} height={sh} rx="1.5" fill={st.color || "#6366F1"} fillOpacity={0.85} stroke="#A5B4FC" strokeWidth={0.5} />
                  <text x={sx + sw / 2} y={sy + sh / 2 + 0.8} fill="#FFFFFF" fontSize="2.6" fontWeight="bold" textAnchor="middle">
                    🎤 {st.label || st.name || "STAGE"}
                  </text>
                </g>
              );
            })}

            {/* Entry & Exit Gates */}
            {liveGates.map((g: any, idx: number) => {
              const gx = (Number(g.x || 5) / venueWidthFt) * 100;
              const gy = (Number(g.y || 0) / venueLengthFt) * 100;
              const gw = Math.max(6, (Number(g.width || 14) / venueWidthFt) * 100);
              const gh = Math.max(3.5, (Number(g.height || 5) / venueLengthFt) * 100);
              const isExit = g.type === "emergency";
              return (
                <g key={g.id || idx}>
                  <rect x={gx} y={gy} width={gw} height={gh} rx="1" fill={isExit ? "#EF4444" : "#10B981"} stroke="#FFFFFF" strokeWidth={0.35} />
                  <text x={gx + gw / 2} y={gy + gh / 2 + 0.7} fill="#FFFFFF" fontSize="2" fontWeight="bold" textAnchor="middle">
                    {g.label || (isExit ? "EXIT" : "GATE")}
                  </text>
                </g>
              );
            })}

            {sampleStalls.map((s) => {
              const isSelected = selectedStall === s.code;
              return (
                <g
                  key={s.code}
                  className="cursor-pointer transition-transform hover:opacity-90"
                  onClick={() => setSelectedStall(s.code)}
                >
                  <rect
                    x={s.x}
                    y={s.y}
                    width={s.w}
                    height={s.h}
                    rx="2"
                    fill={s.color}
                    fillOpacity={isSelected ? 0.95 : 0.45}
                    stroke={isSelected ? "#FFFFFF" : s.color}
                    strokeWidth={isSelected ? 1 : 0.4}
                  />
                  <text
                    x={s.x + s.w / 2}
                    y={s.y + s.h / 2 - 1}
                    fill="#FFFFFF"
                    fontSize={mappedLiveStalls ? "2.6" : "3.8"}
                    fontWeight="bold"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {s.code}
                  </text>
                  {!mappedLiveStalls && (
                    <text
                      x={s.x + s.w / 2}
                      y={s.y + s.h / 2 + 4}
                      fill="#F1F5F9"
                      fontSize="2.2"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      opacity={0.9}
                    >
                      {s.name.length > 14 ? s.name.slice(0, 12) + "…" : s.name}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Stall Card */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-[#0F172A] text-white">
                Stall {activeStallData.code}
              </span>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${activeStallData.status === "available" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-[#E23744]"}`}>
                {activeStallData.status === "available" ? "Open Slot" : "Reserved Exhibit"}
              </span>
            </div>

            <h3 className="mt-3 font-display text-lg font-bold text-[#0F172A]">{activeStallData.name}</h3>
            <p className="text-xs text-[#64748B] mt-0.5">{activeStallData.zone}</p>

            <div className="mt-4 space-y-2 text-xs border-t border-slate-200/80 pt-3 text-[#334155]">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Dimensions:</span>
                <span className="font-semibold text-[#0F172A]">{activeStallData.sizeLabel || "10×10 ft"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Stall Rental:</span>
                <span className="font-semibold text-[#0F172A]">₹{(activeStallData.price || 2500).toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Walkway &amp; Power:</span>
                <span className="font-semibold text-emerald-700">Ready on Blueprint</span>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <a
              href={eventSlug ? `/events/${eventSlug}/map` : "#order"}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#E23744] px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-110 transition"
            >
              <span>{eventSlug ? `Open Full 2D Booth Map (${activeStallData.code})` : `Book Appointment at ${activeStallData.code}`}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

// 14. BULK & CUSTOM ORDER ENQUIRY FORM
export function BulkEnquirySection({ section, socials }: { section: SectionInstance; socials?: SocialLinks }) {
  const { content } = section;
  const taglineProps = getTaglineProps(content.customFields);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [qtyReq, setQtyReq] = useState("Single Bespoke Piece");
  const [notes, setNotes] = useState("");

  const waNumber = socials?.phone?.replace(/\D/g, "") || "9822001101";

  function handleSendWhatsApp(e: React.FormEvent) {
    e.preventDefault();
    const msg = encodeURIComponent(
      `Hello! I'm interested in an enquiry for ${content.heading || "your collection"}.\n` +
      `Name: ${name || "Client"}\n` +
      `Phone: ${phone}\n` +
      `Requirement: ${qtyReq}\n` +
      (notes ? `Notes: ${notes}` : "")
    );
    window.open(`https://wa.me/91${waNumber}?text=${msg}`, "_blank");
  }

  return (
    <div className="rounded-3xl border border-current/15 bg-white p-6 sm:p-8 shadow-sm max-w-3xl mx-auto">
      <div className="text-center">
        <RenderSectionBadge badge={content.badge || "Bespoke & Wholesale"} content={content} customFields={content.customFields} badgeStyle={String(content.customFields?.badgeStyle || "soft")} />
        <NestedElementSlot content={content} slotKey="heading">
          <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl text-[#0F172A]">{content.heading || "Custom Order & Bulk Enquiries"}</h2>
        </NestedElementSlot>
        <NestedElementSlot content={content} slotKey="subheading">
          <p className={taglineProps.className} style={taglineProps.style}>{content.subheading || "Planning bridal trousseau gifts or custom designs? Speak directly with our master jeweler."}</p>
        </NestedElementSlot>
      </div>

      <form onSubmit={handleSendWhatsApp} className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-[#41352b]">Your Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Priyadarshini Rao"
              className="mt-1 w-full rounded-xl border border-stone-200 bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E23744]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#41352b]">WhatsApp Contact Number</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 9822001122"
              className="mt-1 w-full rounded-xl border border-stone-200 bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E23744]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#41352b]">Order Scope / Quantity</label>
          <select
            value={qtyReq}
            onChange={(e) => setQtyReq(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E23744]"
          >
            <option>Single Bespoke Piece</option>
            <option>Complete Bridal Trousseau Set</option>
            <option>Corporate or Gifting (10-50 units)</option>
            <option>Wholesale / Retail Partnership</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#41352b]">Tell us about your design inspiration or deadline</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Desired karat purity, budget range, or delivery date…"
            className="mt-1 w-full rounded-xl border border-stone-200 bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E23744]"
          />
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-xs font-bold text-white shadow-sm hover:brightness-105 transition"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.698c.974.551 1.968.847 2.796.847 3.179 0 5.767-2.587 5.767-5.766.001-3.18-2.585-5.766-5.767-5.766zm3.394 8.204c-.146.411-.741.764-1.026.812-.275.046-.628.077-1.785-.402-1.373-.568-2.276-1.954-2.344-2.046-.068-.092-.56-1.488-.56-2.115 0-.627.327-.935.443-1.054.116-.118.253-.148.338-.148.085 0 .17.001.243.005.078.005.183-.03.285.217.108.261.368.899.401.965.033.066.055.143.011.23-.044.086-.066.14-.131.217-.066.077-.139.172-.198.23-.066.066-.135.138-.058.27.077.133.342.564.733.912.504.448.929.587 1.062.653.133.066.211.055.289-.033.078-.088.334-.388.423-.52.089-.133.177-.111.299-.066.122.044.773.364.906.431.133.066.222.1.255.155.033.055.033.32-.113.731z" />
          </svg>
          <span>Send Direct Enquiry via WhatsApp</span>
        </button>
      </form>
    </div>
  );
}

// 14B. DOCUMENTS & COMPLIANCE VAULT SECTION
export function DocumentsComplianceSection({
  section,
  shopName,
}: {
  section: SectionInstance;
  shopName?: string;
}) {
  const content = section.content || {};
  const rawDocs = (content as Record<string, unknown>).documents;
  const docs = Array.isArray(rawDocs) ? (rawDocs as import("@/components/documents/documents-compliance-vault").ComplianceDocument[]) : undefined;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
      <DocumentsComplianceVault
        documents={docs}
        title={content.heading || "Official Compliance, Licenses & Legal Documents"}
        subtitle={content.subheading || "Certified licenses, GSTIN, and customer policies verified by Gate Trust & Safety."}
        entityName={shopName || "Verified Boutique Store"}
        entityType="seller"
        allowUpload={true}
        onDocumentsChange={(updated) => {
          (content as Record<string, unknown>).documents = updated;
        }}
      />
    </div>
  );
}

// 15. ANNOUNCEMENT BAR
export function AnnouncementBarSection({ section }: { section: SectionInstance }) {
  const { content } = section;
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 text-center text-xs font-bold py-1">
      {content.badge ? (
        <NestedElementSlot content={content} slotKey="badge" as="span">
          <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] uppercase tracking-wider">
            {content.badge}
          </span>
        </NestedElementSlot>
      ) : null}
      <NestedElementSlot content={content} slotKey="heading" as="span">
        <span>{content.heading || "✨ Complimentary Insured Doorstep Delivery Across Pune on Orders Above ₹5,000"}</span>
      </NestedElementSlot>
    </div>
  );
}

// 16. MAIN FOOTER
export function MainFooterSection({ section, socials }: { section: SectionInstance; socials?: SocialLinks }) {
  const { content } = section;
  const viewMode = useViewportMode();
  return (
    <div className="border-t border-current/15 pt-8 pb-4 text-xs">
      <div className={`grid gap-6 ${viewMode === "mobile" ? "grid-cols-1" : "sm:grid-cols-4"}`}>
        <div className={viewMode === "mobile" ? "" : "sm:col-span-2"}>
          <NestedElementSlot content={content} slotKey="heading">
            <h3 className="font-display font-bold text-base">{content.heading || "Boutique Commerce"}</h3>
          </NestedElementSlot>
          <NestedElementSlot content={content} slotKey="subheading">
            <p className="mt-2 text-xs opacity-75 max-w-sm leading-relaxed">
              {content.subheading || "Artisanal quality, ethical certifications, and doorstep concierge service. Direct from the makers to your home."}
            </p>
          </NestedElementSlot>
        </div>
        <div>
          <p className="font-bold uppercase tracking-wider opacity-90">Quick Links</p>
          <ul className="mt-2 space-y-1.5 opacity-75">
            <li>Catalog & Menu</li>
            <li>Brand Story & Heritage</li>
            <li>Customer Reviews</li>
            <li>FAQ & Returns</li>
          </ul>
        </div>
        <div>
          <p className="font-bold uppercase tracking-wider opacity-90">Direct Contact</p>
          <div className="mt-2 space-y-1.5 opacity-75">
            {socials?.phone ? <p className="flex items-center gap-1.5"><span>Tel:</span> <strong>{socials.phone}</strong></p> : null}
            {socials?.whatsapp ? <p className="flex items-center gap-1.5"><span>WhatsApp Concierge:</span> <strong>Connected</strong></p> : null}
            {socials?.instagram ? <p className="flex items-center gap-1.5"><span>Instagram:</span> <strong>{socials.instagram}</strong></p> : null}
            <p className="flex items-center gap-1.5"><span>Location:</span> <strong>Pune, Maharashtra</strong></p>
          </div>
        </div>
      </div>
      <div className="mt-8 border-t border-current/10 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 opacity-60 text-[11px]">
        <p>© {new Date().getFullYear()} {content.heading || "Store"}. All rights reserved.</p>
        <p>Commerce Showcase · Powered by Gate</p>
      </div>
    </div>
  );
}

// 17. GENERIC / CONTENT FALLBACK FOR ANY OF THE 75 SECTION TYPES
export function GenericSection({ section }: { section: SectionInstance }) {
  const { content, styles, typeKey } = section;
  const viewMode = useViewportMode();
  const taglineProps = getTaglineProps(content.customFields);
  const formattedKey = typeKey.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const mediaPos = styles.mediaPosition || "right";
  const mediaPosMobile = styles.mediaPositionMobile || "bottom";
  const layoutCls = resolveSplitLayoutClasses(mediaPos, mediaPosMobile, viewMode);
  const hasMedia = Boolean(content.mediaUrl);

  return (
    <div>
      {hasMedia ? (
        <div className={`grid items-center gap-8 ${layoutCls.gridClass}`}>
          <div className={`space-y-3 ${layoutCls.textOrderClass}`}>
            <RenderSectionBadge badge={content.badge} content={content} customFields={content.customFields} badgeStyle={String(content.customFields?.badgeStyle || "soft")} />
            <NestedElementSlot content={content} slotKey="heading">
              <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">{content.heading || formattedKey}</h2>
            </NestedElementSlot>
            {content.subheading ? (
              <NestedElementSlot content={content} slotKey="subheading">
                <p className={taglineProps.className} style={taglineProps.style}>
                  {content.subheading}
                </p>
              </NestedElementSlot>
            ) : null}
            {content.bodyText ? (
              <NestedElementSlot content={content} slotKey="body">
                <p className="mt-3 text-sm sm:text-base leading-relaxed opacity-90 whitespace-pre-line">{content.bodyText}</p>
              </NestedElementSlot>
            ) : null}
            <div className="pt-2">
              <RenderCtaButtons buttons={content.ctaButtons} content={content} />
            </div>
          </div>

          {!layoutCls.hideMedia && (
            <NestedElementSlot
              content={content}
              slotKey="media"
              className={`relative overflow-hidden rounded-3xl shadow-md ring-1 ring-black/10 ${layoutCls.mediaVisibilityClass} ${layoutCls.mediaOrderClass}`}
            >
              <img
                src={content.mediaUrl}
                alt={content.mediaAlt || content.heading || formattedKey}
                className="w-full h-64 sm:h-80 object-cover"
              />
            </NestedElementSlot>
          )}
        </div>
      ) : (
        <>
          <div className="border-b border-current/15 pb-3">
            <RenderSectionBadge badge={content.badge} content={content} customFields={content.customFields} badgeStyle={String(content.customFields?.badgeStyle || "soft")} />
            <NestedElementSlot content={content} slotKey="heading">
              <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">{content.heading || formattedKey}</h2>
            </NestedElementSlot>
            {content.subheading ? (
              <NestedElementSlot content={content} slotKey="subheading">
                <p className={taglineProps.className} style={taglineProps.style}>
                  {content.subheading}
                </p>
              </NestedElementSlot>
            ) : null}
          </div>

          {content.bodyText ? (
            <NestedElementSlot content={content} slotKey="body">
              <p className="mt-4 text-sm sm:text-base leading-relaxed opacity-90 whitespace-pre-line">{content.bodyText}</p>
            </NestedElementSlot>
          ) : null}
        </>
      )}

      {content.items && content.items.length > 0 ? (
        <div className={`mt-6 grid gap-4 ${viewMode === "mobile" ? "grid-cols-1" : viewMode === "tablet" ? "grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
          {content.items.map((item, idx) => (
            <NestedElementSlot key={idx} content={content} slotKey={`item:${idx}`} className="relative rounded-2xl border border-current/15 bg-white/60 p-4 shadow-2xs">
              {item.badge || item.tag ? (
                <span className="inline-block mb-1.5 rounded bg-red-50 text-[#E23744] border border-red-200 px-2 py-0.5 text-[10px] font-bold uppercase">
                  {String(item.badge || item.tag)}
                </span>
              ) : null}
              {item.title ? <p className="font-bold text-sm text-[#0F172A]">{String(item.title)}</p> : null}
              {item.desc ? <p className="mt-1 text-xs text-[#6d5e52]">{String(item.desc)}</p> : null}
            </NestedElementSlot>
          ))}
        </div>
      ) : null}

      {!hasMedia && (
        <div className="mt-6">
          <RenderCtaButtons buttons={content.ctaButtons} content={content} />
        </div>
      )}
    </div>
  );
}

// CENTRAL REGISTRY DISPATCHER
export function SectionRenderer({
  section,
  socials,
  onAddToCart,
  onOpenCart,
  pages,
  activePageId,
  onSelectPage,
  cartCount,
  shopName,
  phone,
  viewMode,
  liveProducts,
}: {
  section: SectionInstance;
  socials?: SocialLinks;
  onAddToCart?: (item: { name: string; price: number; detail?: string; image?: string }) => void;
  onOpenCart?: () => void;
  pages?: PageInstance[];
  activePageId?: string;
  onSelectPage?: (pageId: string) => void;
  cartCount?: number;
  shopName?: string;
  phone?: string;
  viewMode?: "desktop" | "tablet" | "mobile";
  liveProducts?: Array<{ id: string; name: string; price: number; detail: string; image?: string; category?: string }>;
}) {
  if (!section.enabled) return null;

  let componentNode: React.ReactNode = null;

  switch (section.typeKey) {
    case "main_header":
    case "desktop_nav":
    case "mobile_nav":
      componentNode = (
        <MainNavbarSection
          section={section}
          socials={socials}
          onOpenCart={onOpenCart}
          pages={pages}
          activePageId={activePageId}
          onSelectPage={onSelectPage}
          cartCount={cartCount}
          shopName={shopName}
          phone={phone}
          viewMode={viewMode}
        />
      );
      break;
    case "announcement_bar":
      componentNode = <AnnouncementBarSection section={section} />;
      break;
    case "main_footer":
    case "footer_navigation":
      componentNode = <MainFooterSection section={section} socials={socials} />;
      break;
    case "hero_banner":
      componentNode = <HeroBannerSection section={section} onOpenCart={onOpenCart} />;
      break;
    case "hero_slider":
      componentNode = <HeroSliderSection section={section} onOpenCart={onOpenCart} />;
      break;
    case "shop_by_category":
    case "featured_collections":
      componentNode = <ShopByCategorySection section={section} />;
      break;
    case "why_choose_us":
    case "brand_highlights":
      componentNode = <WhyChooseUsSection section={section} />;
      break;
    case "best_sellers":
    case "new_arrivals":
    case "featured_products":
    case "product_listing_grid":
      componentNode = (
        <ProductGridSection
          section={section}
          onAddToCart={onAddToCart}
          onOpenCart={onOpenCart}
          liveProducts={liveProducts}
        />
      );
      break;
    case "about_us":
    case "brand_story":
    case "our_craftsmanship":
    case "mission_vision":
    case "our_journey":
      componentNode = <BrandStorySection section={section} />;
      break;
    case "trust_badges":
    case "brand_certifications":
    case "quality_assurance":
      componentNode = <TrustBadgesSection section={section} />;
      break;
    case "customer_reviews":
    case "customer_testimonials":
    case "testimonials_slider":
      componentNode = <CustomerReviewsSection section={section} />;
      break;
    case "instagram_gallery":
    case "lookbook_gallery":
      componentNode = <LookbookGallerySection section={section} />;
      break;
    case "newsletter_subscription":
      componentNode = <NewsletterSection section={section} />;
      break;
    case "shipping_information":
    case "return_exchange_policy":
    case "warranty_information":
      componentNode = <PolicyCardsSection section={section} />;
      break;
    case "bulk_order_enquiry":
    case "custom_order_enquiry":
    case "contact_form":
      componentNode = <BulkEnquirySection section={section} socials={socials} />;
      break;
    case "faq_accordion":
      componentNode = <FaqAccordionSection section={section} />;
      break;
    case "contact_information":
    case "store_locator":
    case "our_stores":
      componentNode = <ContactInfoSection section={section} socials={socials} />;
      break;
    case "floor_plan":
    case "floor_map":
    case "venue_floor_map":
    case "interactive_floor_plan":
      componentNode = <FloorPlanSection section={section} />;
      break;
    case "call_to_action":
    case "promotional_banner":
      componentNode = <CallToActionSection section={section} onOpenCart={onOpenCart} />;
      break;
    case "documents_compliance":
    case "document_vault":
    case "compliance_vault":
      componentNode = (
        <DocumentsComplianceSection
          section={section}
          shopName={shopName}
        />
      );
      break;
    default:
      componentNode = <GenericSection section={section} />;
      break;
  }

  return (
    <LayoutSectionScopeProvider sectionId={section.id}>
      <ViewportModeProvider viewMode={viewMode}>
        <SectionWrapper
          styles={section.styles}
          rootBoxStyle={section.content.elementStyles?.["__section__"]}
          id={section.interaction?.anchorId || section.id}
          dataSectionType={section.typeKey}
          interaction={section.interaction}
          viewMode={viewMode}
        >
          {componentNode}
          {section.content.nestedBlocks && section.content.nestedBlocks.length > 0 && (
            <RenderNestedBlockTree nodes={section.content.nestedBlocks} />
          )}
        </SectionWrapper>
      </ViewportModeProvider>
    </LayoutSectionScopeProvider>
  );
}
