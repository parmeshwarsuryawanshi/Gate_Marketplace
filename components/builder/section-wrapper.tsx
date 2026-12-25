"use client";

import type { ElementBoxStyle, SectionStyle, SectionInteraction } from "@/lib/builder/types";
import { buildElementCssStyle } from "@/components/builder/nested-block-renderer";
import React from "react";

export function SectionWrapper({
  styles,
  rootBoxStyle,
  children,
  className = "",
  id,
  dataSectionType,
  interaction,
  viewMode = "desktop",
}: {
  styles: SectionStyle;
  rootBoxStyle?: ElementBoxStyle;
  children: React.ReactNode;
  className?: string;
  id?: string;
  dataSectionType?: string;
  interaction?: SectionInteraction;
  viewMode?: "desktop" | "tablet" | "mobile";
}) {
  // Check responsive visibility overrides
  const hideDesktop = !!styles.responsiveOverrides?.desktop?.hideOnDevice;
  const hideTablet = !!styles.responsiveOverrides?.tablet?.hideOnDevice;
  const hideMobile = !!styles.responsiveOverrides?.mobile?.hideOnDevice;

  if (viewMode === "desktop" && hideDesktop) return null;
  if (viewMode === "tablet" && hideTablet) return null;
  if (viewMode === "mobile" && hideMobile) return null;

  // Live responsive classes for storefront export
  const deviceHideClasses = [
    hideDesktop ? "lg:hidden" : "",
    hideTablet ? "md:max-lg:hidden" : "",
    hideMobile ? "max-md:hidden" : "",
  ].filter(Boolean).join(" ");

  // Determine background style
  let bgStyle: React.CSSProperties = {};
  if (styles.backgroundType === "color") {
    bgStyle = { backgroundColor: styles.backgroundColor || "transparent" };
  } else if (styles.backgroundType === "gradient" && styles.gradient) {
    const dirMap = {
      "to-r": "to right",
      "to-b": "to bottom",
      "to-br": "to bottom right",
      "to-tr": "to top right",
    };
    const dir = dirMap[styles.gradient.direction] || "to bottom";
    bgStyle = {
      background: `linear-gradient(${dir}, ${styles.gradient.from}, ${styles.gradient.to})`,
    };
  } else if (styles.backgroundType === "image" && styles.backgroundImageUrl) {
    bgStyle = {
      backgroundImage: `url(${styles.backgroundImageUrl})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundRepeat: "no-repeat",
    };
  }

  // Free-hand padding & margins
  const isMobile = viewMode === "mobile";
  let customPadTop: number | undefined;
  let customPadBottom: number | undefined;

  if (isMobile && typeof styles.mobilePaddingTop === "number") {
    customPadTop = styles.mobilePaddingTop;
    customPadBottom =
      typeof styles.mobilePaddingBottom === "number"
        ? styles.mobilePaddingBottom
        : styles.mobilePaddingTop;
  } else {
    if (typeof styles.customPaddingTop === "number") customPadTop = styles.customPaddingTop;
    if (typeof styles.customPaddingBottom === "number") customPadBottom = styles.customPaddingBottom;
  }

  const hasCustomPadding = customPadTop !== undefined || customPadBottom !== undefined;

  if (customPadTop !== undefined) bgStyle.paddingTop = `${customPadTop}px`;
  if (customPadBottom !== undefined) bgStyle.paddingBottom = `${customPadBottom}px`;
  if (typeof styles.customPaddingLeft === "number") bgStyle.paddingLeft = `${styles.customPaddingLeft}px`;
  if (typeof styles.customPaddingRight === "number") bgStyle.paddingRight = `${styles.customPaddingRight}px`;
  if (typeof styles.customMarginTop === "number") bgStyle.marginTop = `${styles.customMarginTop}px`;
  if (typeof styles.customMarginBottom === "number") bgStyle.marginBottom = `${styles.customMarginBottom}px`;

  // Free-hand dimensions
  if (typeof styles.minHeightPx === "number") bgStyle.minHeight = `${styles.minHeightPx}px`;

  // Free-hand borders & radius
  if (typeof styles.customBorderRadius === "number") {
    bgStyle.borderRadius = `${styles.customBorderRadius}px`;
  }
  if (typeof styles.borderWidth === "number" && styles.borderWidth > 0) {
    bgStyle.borderWidth = `${styles.borderWidth}px`;
    bgStyle.borderStyle = (styles.borderStyle as any) || "solid";
    bgStyle.borderColor = styles.borderColor || "#e2e8f0";
  }

  // Merge fine-grained 4-side margin/padding/position overrides from Target Selector "__section__"
  if (rootBoxStyle) {
    bgStyle = {
      ...bgStyle,
      ...buildElementCssStyle(rootBoxStyle, viewMode),
    };
  }

  // Box shadow
  const shadowMap: Record<string, string> = {
    sm: "shadow-sm",
    md: "shadow-md",
    lg: "shadow-lg",
    xl: "shadow-xl",
    "2xl": "shadow-2xl",
  };
  const shadowClass = styles.boxShadow ? shadowMap[styles.boxShadow] || "" : "";

  // Standard Padding classes (used when custom padding is not explicitly configured)
  const paddingMap = {
    none: "py-0",
    compact: "py-8 sm:py-12",
    normal: "py-14 sm:py-20",
    spacious: "py-20 sm:py-32",
  };
  const padClass = hasCustomPadding ? "" : paddingMap[styles.paddingY] || "py-14 sm:py-20";

  // Radius classes (used when customBorderRadius is not set)
  const radiusMap = {
    none: "rounded-none",
    md: "rounded-xl",
    xl: "rounded-2xl",
    "3xl": "rounded-3xl",
    full: "rounded-full",
  };
  const radClass =
    typeof styles.customBorderRadius === "number"
      ? ""
      : styles.borderRadius
        ? radiusMap[styles.borderRadius]
        : "";

  // Animation classes
  const animToUse = interaction?.scrollAnimation || styles.animation;
  const animMap: Record<string, string> = {
    none: "",
    "fade-up": "animate-fade-up",
    "fade-in": "animate-fade-in",
    "zoom-in": "animate-zoom-in",
    "slide-in": "animate-slide-in",
    "slide-left": "animate-slide-in",
    "slide-right": "animate-slide-in",
  };
  const animClass = animToUse ? animMap[animToUse] || "" : "";

  // Hover micro-interactions
  let hoverClass = "";
  if (interaction?.onHover === "lift") {
    hoverClass = "transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl";
  } else if (interaction?.onHover === "scale") {
    hoverClass = "transition-all duration-300 hover:scale-[1.012]";
  } else if (interaction?.onHover === "glow") {
    hoverClass = "transition-all duration-300 hover:ring-2 hover:ring-emerald-500/40";
  } else if (interaction?.onHover === "shadow_boost") {
    hoverClass = "transition-shadow duration-300 hover:shadow-2xl";
  }

  // Content alignment class
  const alignMap = {
    left: "text-left",
    center: "text-center",
    right: "text-right",
  };
  const alignClass = styles.contentAlign ? alignMap[styles.contentAlign] : "";

  // Container width class
  const widthMap = {
    compact: "max-w-4xl px-5",
    standard: "max-w-6xl px-5",
    wide: "max-w-7xl px-5",
    full: "w-full px-4 sm:px-6",
  };
  const containerClass =
    typeof styles.maxWidthPx === "number"
      ? "w-full px-5"
      : styles.containerWidth
        ? widthMap[styles.containerWidth]
        : styles.fullWidth
          ? widthMap.full
          : widthMap.standard;

  const containerStyle: React.CSSProperties = {
    color: styles.textColor || "inherit",
    ...(typeof styles.maxWidthPx === "number" ? { maxWidth: `${styles.maxWidthPx}px` } : {}),
  };

  // Filter classes
  const filterMap = {
    none: "",
    grayscale: "grayscale",
    sepia: "sepia",
    warm: "sepia-[.3] contrast-[1.08] saturate-[1.1]",
    cool: "hue-rotate-[25deg] saturate-[0.95]",
    contrast: "contrast-[1.25]",
    blur: "blur-xs",
  };
  const filterClass = styles.imageFilter ? filterMap[styles.imageFilter] : "";

  // Overlay opacity
  const overlayOpacity =
    typeof styles.backgroundOverlayOpacity === "number"
      ? styles.backgroundOverlayOpacity / 100
      : 0.4;

  // Section click handler
  const handleSectionClick = () => {
    if (!interaction?.onClick || interaction.onClick.type === "none") return;
    const act = interaction.onClick;
    if (act.type === "scroll_to_section" && (act.targetSectionId || act.target)) {
      const targetId = (act.targetSectionId || act.target || "").replace(/^#/, "");
      const el = document.getElementById(targetId);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    } else if (act.type === "navigate_page" && (act.targetPageId || act.target)) {
      window.location.href = act.targetPageId || act.target || "/";
    } else if (act.type === "external_url" && act.target) {
      window.open(act.target, "_blank");
    } else if (act.type === "open_cart") {
      const cartBtn = document.querySelector("[data-cart-trigger]") as HTMLElement;
      if (cartBtn) cartBtn.click();
    }
  };

  return (
    <section
      id={id}
      data-section-type={dataSectionType}
      style={bgStyle}
      onClick={interaction?.onClick ? handleSectionClick : undefined}
      className={`relative overflow-hidden ${padClass} ${radClass} ${animClass} ${shadowClass} ${hoverClass} ${deviceHideClasses} ${interaction?.onClick ? "cursor-pointer" : ""
        } ${className}`}
    >
      {/* Background Image Dark/Light Overlay with optional filters */}
      {styles.backgroundType === "image" && styles.backgroundImageUrl ? (
        <div
          className={`absolute inset-0 bg-black pointer-events-none transition-opacity ${filterClass}`}
          style={{ opacity: overlayOpacity }}
        />
      ) : null}

      {/* Video Background */}
      {styles.backgroundType === "video" && styles.videoUrl ? (
        <div className={`absolute inset-0 pointer-events-none overflow-hidden ${filterClass}`}>
          <video
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover"
            src={styles.videoUrl}
          />
          <div
            className="absolute inset-0 bg-black"
            style={{ opacity: overlayOpacity }}
          />
        </div>
      ) : null}

      {/* Content Container */}
      <div
        className={`relative z-10 mx-auto ${containerClass} ${alignClass}`}
        style={containerStyle}
      >
        {children}
      </div>
    </section>
  );
}
