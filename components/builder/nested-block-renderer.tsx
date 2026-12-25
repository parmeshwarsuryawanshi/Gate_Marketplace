"use client";

import React, { createContext, useContext, useId } from "react";
import type {
  ElementActionConfig,
  ElementBoxStyle,
  ElementBoxStyleLeaf,
  NestedBlockNode,
  SectionContent,
} from "@/lib/builder/types";

const ViewportModeContext = createContext<"desktop" | "tablet" | "mobile" | undefined>(undefined);

export function ViewportModeProvider({
  viewMode,
  children,
}: {
  viewMode?: "desktop" | "tablet" | "mobile";
  children: React.ReactNode;
}) {
  return (
    <ViewportModeContext.Provider value={viewMode}>
      {children}
    </ViewportModeContext.Provider>
  );
}

export function useViewportMode() {
  return useContext(ViewportModeContext);
}

type LayoutXRayContextValue = {
  enabled: boolean;
  activeSectionId?: string | null;
  selectedTargetKey?: string;
  onSelectSlot?: (sectionId: string, targetKey: string) => void;
};

const LayoutXRayContext = createContext<LayoutXRayContextValue>({
  enabled: false,
});

const LayoutSectionScopeContext = createContext<string>("");

export function LayoutXRayProvider({
  value,
  children,
}: {
  value: LayoutXRayContextValue;
  children: React.ReactNode;
}) {
  return (
    <LayoutXRayContext.Provider value={value}>
      {children}
    </LayoutXRayContext.Provider>
  );
}

export function LayoutSectionScopeProvider({
  sectionId,
  children,
}: {
  sectionId: string;
  children: React.ReactNode;
}) {
  return (
    <LayoutSectionScopeContext.Provider value={sectionId}>
      {children}
    </LayoutSectionScopeContext.Provider>
  );
}

export function formatSlotShortLabel(slotKey: string): string {
  if (slotKey === "badge") return "TAG";
  if (slotKey === "heading") return "HEADING";
  if (slotKey === "subheading") return "DESC";
  if (slotKey === "body") return "BODY";
  if (slotKey === "media") return "MEDIA";
  if (slotKey.startsWith("cta:")) return `CTA #${slotKey.split(":")[1] || ""}`;
  if (slotKey.startsWith("item:")) return `CARD #${Number(slotKey.split(":")[1] || 0) + 1}`;
  if (slotKey.startsWith("nested:")) return "NESTED";
  return slotKey.toUpperCase();
}

export function useLayoutXRay(slotKey: string, boxStyle?: ElementBoxStyle) {
  const xray = useContext(LayoutXRayContext);
  const sectionId = useContext(LayoutSectionScopeContext);
  if (!xray.enabled) {
    return {
      active: false,
      isSelectedSlot: false,
      badgeTag: null as React.ReactNode,
      xrayClass: "",
      handleXRaySelect: undefined as ((e: React.MouseEvent) => void) | undefined,
    };
  }

  const isSelectedSection = Boolean(sectionId && xray.activeSectionId === sectionId);
  const isSelectedSlot = isSelectedSection && xray.selectedTargetKey === slotKey;

  const posTag =
    boxStyle?.position && boxStyle.position !== "static"
      ? ` · ${boxStyle.position}`
      : "";
  const padSum =
    boxStyle?.paddingTop !== undefined ||
    boxStyle?.paddingRight !== undefined ||
    boxStyle?.paddingBottom !== undefined ||
    boxStyle?.paddingLeft !== undefined
      ? ` · p`
      : "";

  const handleXRaySelect = sectionId
    ? (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        xray.onSelectSlot?.(sectionId, slotKey);
      }
    : undefined;

  const badgeTag = (
    <span
      className={`pointer-events-none absolute -top-2.5 left-1 z-30 rounded px-1.5 py-0.5 font-mono text-[8px] font-extrabold uppercase tracking-wider shadow-xs whitespace-nowrap ${
        isSelectedSlot
          ? "bg-[#E23744] text-white"
          : isSelectedSection
            ? "bg-sky-600 text-white"
            : "bg-zinc-800/90 text-white"
      }`}
    >
      {formatSlotShortLabel(slotKey)}
      {posTag}
      {padSum}
    </span>
  );

  const xrayClass = isSelectedSlot
    ? "relative outline-2 outline-solid outline-[#E23744] bg-[#E23744]/5 cursor-pointer"
    : isSelectedSection
      ? "relative outline-[1.5px] outline-dashed outline-sky-500/80 hover:bg-sky-500/5 cursor-pointer"
      : "relative outline outline-dashed outline-zinc-400/60 hover:outline-sky-500 cursor-pointer";

  return {
    active: true,
    isSelectedSlot,
    badgeTag,
    xrayClass,
    handleXRaySelect,
  };
}

/**
 * Strips responsive override maps and resolves active screen overrides
 * when `responsiveSyncAll` is explicitly disabled (`false`).
 */
export function resolveElementStyleForScreen(
  style?: ElementBoxStyle,
  screen?: "desktop" | "tablet" | "mobile"
): ElementBoxStyleLeaf | undefined {
  if (!style) return undefined;
  const { responsiveSyncAll, tablet, mobile, ...baseLeaf } = style;
  if (responsiveSyncAll !== false || !screen || screen === "desktop") {
    return baseLeaf;
  }
  if (screen === "tablet") {
    return { ...baseLeaf, ...(tablet || {}) };
  }
  // Mobile inherits base desktop defaults + mobile overrides
  return { ...baseLeaf, ...(mobile || {}) };
}

function cssPropsToRuleString(css: React.CSSProperties): string {
  const parts: string[] = [];
  for (const [key, val] of Object.entries(css)) {
    if (val === undefined || val === null || val === "") continue;
    const kebab = key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
    parts.push(`${kebab}: ${String(val)} !important;`);
  }
  return parts.join(" ");
}

/**
 * Resolves per-element inline CSS for active Studio viewport OR emits scoped `@media` rules
 * for real responsive browser resizing when `responsiveSyncAll === false`.
 */
export function useResponsiveElementProps(style?: ElementBoxStyle) {
  const viewMode = useViewportMode();
  const rawId = useId();
  const respClass = `gr-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const resolvedLeaf = resolveElementStyleForScreen(style, viewMode);
  const inlineStyle = buildElementCssStyle(resolvedLeaf);
  const isHidden = Boolean(resolvedLeaf?.hidden);

  let responsiveCssText = "";
  if (!viewMode && style && style.responsiveSyncAll === false) {
    const tabletRules: string[] = [];
    if (style.tablet) {
      const decl = cssPropsToRuleString(buildElementCssStyle(style.tablet));
      if (decl) tabletRules.push(decl);
      if (style.tablet.hidden === true) tabletRules.push("display: none !important;");
    }
    const mobileRules: string[] = [];
    if (style.mobile) {
      const decl = cssPropsToRuleString(buildElementCssStyle(style.mobile));
      if (decl) mobileRules.push(decl);
      if (style.mobile.hidden === true) mobileRules.push("display: none !important;");
    }
    if (tabletRules.length > 0) {
      responsiveCssText += `@media (max-width: 1023px) { .${respClass} { ${tabletRules.join(" ")} } } `;
    }
    if (mobileRules.length > 0) {
      responsiveCssText += `@media (max-width: 767px) { .${respClass} { ${mobileRules.join(" ")} } }`;
    }
  }

  return {
    inlineStyle,
    isHidden,
    respClassName: responsiveCssText ? respClass : "",
    responsiveCssText,
  };
}

const SHADOW_MAP: Record<NonNullable<ElementBoxStyle["boxShadow"]>, string> = {
  none: "none",
  sm: "0 1px 2px 0 rgba(15, 23, 42, 0.08)",
  md: "0 4px 12px -2px rgba(15, 23, 42, 0.12)",
  lg: "0 12px 24px -4px rgba(15, 23, 42, 0.16)",
  xl: "0 20px 40px -8px rgba(15, 23, 42, 0.22)",
};

/**
 * Converts per-element box, position, layout, background, border, and typography overrides
 * into React inline CSS properties.
 */
export function buildElementCssStyle(
  style?: ElementBoxStyle | ElementBoxStyleLeaf,
  screen?: "desktop" | "tablet" | "mobile"
): React.CSSProperties {
  if (!style) return {};
  const resolved =
    "responsiveSyncAll" in style || "tablet" in style || "mobile" in style
      ? resolveElementStyleForScreen(style as ElementBoxStyle, screen) || {}
      : (style as ElementBoxStyleLeaf);
  const css: React.CSSProperties = {};

  // 4-side padding
  if (typeof resolved.paddingTop === "number") css.paddingTop = `${resolved.paddingTop}px`;
  if (typeof resolved.paddingRight === "number") css.paddingRight = `${resolved.paddingRight}px`;
  if (typeof resolved.paddingBottom === "number") css.paddingBottom = `${resolved.paddingBottom}px`;
  if (typeof resolved.paddingLeft === "number") css.paddingLeft = `${resolved.paddingLeft}px`;

  // 4-side margin
  if (typeof resolved.marginTop === "number") css.marginTop = `${resolved.marginTop}px`;
  if (typeof resolved.marginRight === "number") css.marginRight = `${resolved.marginRight}px`;
  if (typeof resolved.marginBottom === "number") css.marginBottom = `${resolved.marginBottom}px`;
  if (typeof resolved.marginLeft === "number") css.marginLeft = `${resolved.marginLeft}px`;

  // Position & offsets
  if (resolved.position) css.position = resolved.position;
  if (typeof resolved.offsetTop === "number") css.top = `${resolved.offsetTop}px`;
  if (typeof resolved.offsetRight === "number") css.right = `${resolved.offsetRight}px`;
  if (typeof resolved.offsetBottom === "number") css.bottom = `${resolved.offsetBottom}px`;
  if (typeof resolved.offsetLeft === "number") css.left = `${resolved.offsetLeft}px`;
  if (typeof resolved.zIndex === "number") css.zIndex = resolved.zIndex;

  // Sizing & alignment
  if (resolved.widthMode === "full") css.width = "100%";
  else if (resolved.widthMode === "fit") css.width = "fit-content";
  else if (resolved.widthMode === "custom" && resolved.customWidth) css.width = resolved.customWidth;

  if (resolved.maxWidth) css.maxWidth = resolved.maxWidth;
  if (resolved.minHeight) css.minHeight = resolved.minHeight;

  if (resolved.alignSelf && resolved.alignSelf !== "auto") {
    css.alignSelf =
      resolved.alignSelf === "start"
        ? "flex-start"
        : resolved.alignSelf === "end"
          ? "flex-end"
          : resolved.alignSelf;
  }

  if (resolved.textAlign && resolved.textAlign !== "inherit") {
    css.textAlign = resolved.textAlign;
  }

  // Container layout
  if (resolved.display) css.display = resolved.display;
  if (resolved.flexDirection) css.flexDirection = resolved.flexDirection;
  if (resolved.justifyContent) css.justifyContent = resolved.justifyContent;
  if (resolved.alignItems) css.alignItems = resolved.alignItems;
  if (resolved.flexWrap) css.flexWrap = resolved.flexWrap;
  if (typeof resolved.gap === "number") css.gap = `${resolved.gap}px`;

  // Background & surface
  if (resolved.backgroundType === "transparent") {
    css.background = "transparent";
  } else if (resolved.backgroundType === "color" && resolved.backgroundColor) {
    css.backgroundColor = resolved.backgroundColor;
  } else if (resolved.backgroundType === "gradient" && resolved.gradient) {
    css.background = resolved.gradient;
  } else if (resolved.backgroundType === "image" && resolved.backgroundImageUrl) {
    css.backgroundImage = `url(${resolved.backgroundImageUrl})`;
    css.backgroundSize = "cover";
    css.backgroundPosition = "center";
  }

  // Typography
  if (resolved.textColor) css.color = resolved.textColor;
  if (typeof resolved.fontSize === "number" && resolved.fontSize > 0) css.fontSize = `${resolved.fontSize}px`;
  if (resolved.fontWeight) css.fontWeight = Number(resolved.fontWeight);
  if (typeof resolved.letterSpacing === "number") css.letterSpacing = `${resolved.letterSpacing}px`;
  if (resolved.lineHeight) css.lineHeight = resolved.lineHeight;

  // Border & radius & elevation
  if (typeof resolved.borderWidth === "number" && resolved.borderWidth > 0) {
    css.borderWidth = `${resolved.borderWidth}px`;
    css.borderStyle = resolved.borderStyle || "solid";
    css.borderColor = resolved.borderColor || "#e4e4e7";
  } else if (resolved.borderStyle === "none") {
    css.borderWidth = 0;
  }
  if (typeof resolved.borderRadiusPx === "number") {
    css.borderRadius = `${resolved.borderRadiusPx}px`;
  }
  if (resolved.boxShadow && resolved.boxShadow !== "none") {
    css.boxShadow = SHADOW_MAP[resolved.boxShadow];
  } else if (resolved.boxShadow === "none") {
    css.boxShadow = "none";
  }
  if (typeof resolved.opacity === "number") {
    css.opacity = Math.max(0, Math.min(100, resolved.opacity)) / 100;
  }

  return css;
}

export function getElementHoverClass(action?: ElementActionConfig): string {
  switch (action?.hoverEffect) {
    case "lift":
      return "transition-transform duration-200 hover:-translate-y-0.5";
    case "glow":
      return "transition-shadow duration-200 hover:shadow-lg";
    case "zoom":
      return "transition-transform duration-200 hover:scale-[1.03]";
    case "pulse":
      return "hover:animate-pulse";
    default:
      return "";
  }
}

export function hasCustomAction(action?: ElementActionConfig): boolean {
  return Boolean(action && action.type && action.type !== "none");
}

export function executeElementAction(action?: ElementActionConfig, e?: React.MouseEvent): void {
  if (!action || action.type === "none") return;
  if (e) e.stopPropagation();

  const target = (action.target || "").trim();
  if (action.type === "scroll_to_section" && target) {
    const cleanId = target.replace(/^#/, "");
    const el = document.getElementById(cleanId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    return;
  }

  if (action.type === "navigate_page" && target) {
    if (action.openInNewTab) {
      window.open(target, "_blank", "noopener,noreferrer");
    } else {
      window.location.assign(target);
    }
    return;
  }

  if (action.type === "external_url" && target) {
    const href = target.startsWith("http") || target.startsWith("/") ? target : `https://${target}`;
    window.open(href, action.openInNewTab === false ? "_self" : "_blank", "noopener,noreferrer");
    return;
  }

  if (action.type === "whatsapp_chat") {
    const phone = target.replace(/[^0-9]/g, "");
    if (phone) window.open(`https://wa.me/${phone}`, "_blank", "noopener,noreferrer");
    return;
  }

  if (action.type === "call_phone" && target) {
    window.location.href = `tel:${target}`;
    return;
  }

  if (action.type === "open_cart") {
    window.dispatchEvent(new CustomEvent("gate:open-cart"));
  }
}

export function hasAnyElementOverride(
  content: SectionContent,
  slotKey: string
): boolean {
  const st = content.elementStyles?.[slotKey];
  const act = content.elementActions?.[slotKey];
  const children = content.nestedBySlot?.[slotKey];
  return Boolean(
    (st && Object.keys(st).length > 0) ||
      (act && act.type !== "none") ||
      (children && children.length > 0)
  );
}

type NestedElementSlotProps = {
  content: SectionContent;
  slotKey: string;
  className?: string;
  as?: "div" | "span";
  children: React.ReactNode;
};

/**
 * Wraps a built-in section element (badge, heading, subheading, media, cta, etc.)
 * with its per-element ElementBoxStyle, ElementActionConfig, and any child NestedBlockNodes
 * added inside this built-in element.
 */
export function NestedElementSlot({
  content,
  slotKey,
  className = "",
  as = "div",
  children,
}: NestedElementSlotProps) {
  const styleCfg = content.elementStyles?.[slotKey];
  const { inlineStyle, isHidden, respClassName, responsiveCssText } = useResponsiveElementProps(styleCfg);
  const xray = useLayoutXRay(slotKey, styleCfg);
  if (isHidden) return null;

  const actionCfg = content.elementActions?.[slotKey];
  const nestedChildren = content.nestedBySlot?.[slotKey] || [];
  const hasOverride = hasAnyElementOverride(content, slotKey);

  // Fast path: when no style/action/children exist and X-Ray Guides are off, keep DOM footprint minimal
  if (!hasOverride && !xray.active) {
    return as === "span" ? (
      <span className={className}>{children}</span>
    ) : (
      <div className={className}>{children}</div>
    );
  }

  const hoverCls = getElementHoverClass(actionCfg);
  const clickable = hasCustomAction(actionCfg);
  const Tag = as;

  return (
    <Tag
      data-slot-key={slotKey}
      style={inlineStyle}
      onClick={
        xray.active
          ? xray.handleXRaySelect
          : clickable
            ? (e) => executeElementAction(actionCfg, e)
            : undefined
      }
      role={clickable || xray.active ? "button" : undefined}
      tabIndex={clickable || xray.active ? 0 : undefined}
      className={`${className} ${respClassName} ${xray.xrayClass} ${hoverCls} ${clickable ? "cursor-pointer" : ""}`.trim()}
    >
      {xray.badgeTag}
      {responsiveCssText ? <style>{responsiveCssText}</style> : null}
      {children}
      {nestedChildren.length > 0 && (
        <RenderNestedBlockTree nodes={nestedChildren} isSlotChild />
      )}
    </Tag>
  );
}

type RenderNestedBlockTreeProps = {
  nodes?: NestedBlockNode[];
  className?: string;
  isSlotChild?: boolean;
};

/**
 * Renders custom NestedBlockNodes added inside a section or recursively inside another block/slot.
 */
export function RenderNestedBlockTree({
  nodes,
  className = "",
  isSlotChild = false,
}: RenderNestedBlockTreeProps) {
  if (!nodes || nodes.length === 0) return null;

  const visibleNodes = nodes.filter((n) => n.enabled !== false);
  if (visibleNodes.length === 0) return null;

  return (
    <div
      className={`${
        isSlotChild ? "mt-2 flex flex-wrap items-center gap-2" : "mt-4 flex flex-col gap-3"
      } ${className}`.trim()}
    >
      {visibleNodes.map((node) => (
        <NestedBlockItem key={node.id} node={node} />
      ))}
    </div>
  );
}

function NestedBlockItem({ node }: { node: NestedBlockNode }) {
  const { inlineStyle, isHidden, respClassName, responsiveCssText } = useResponsiveElementProps(node.style);
  const xray = useLayoutXRay(`nested:${node.id}`, node.style);
  if (isHidden) return null;

  const hoverCls = getElementHoverClass(node.action);
  const clickable = hasCustomAction(node.action);
  const childNodes = node.children && node.children.length > 0 ? node.children : undefined;
  const cssTag = (
    <>
      {xray.badgeTag}
      {responsiveCssText ? <style>{responsiveCssText}</style> : null}
    </>
  );

  const renderChildren = () =>
    childNodes ? <RenderNestedBlockTree nodes={childNodes} isSlotChild /> : null;

  const handleClick = (e: React.MouseEvent) => {
    if (xray.active) {
      xray.handleXRaySelect?.(e);
      return;
    }
    if (clickable) {
      executeElementAction(node.action, e);
    } else if (node.href && node.type === "button") {
      e.stopPropagation();
      if (node.href.startsWith("http")) {
        window.open(node.href, "_blank", "noopener,noreferrer");
      } else {
        window.location.assign(node.href);
      }
    }
  };

  if (node.type === "divider") {
    return (
      <div
        style={inlineStyle}
        onClick={xray.active ? handleClick : undefined}
        className={`w-full py-1 ${respClassName} ${xray.xrayClass}`.trim()}
      >
        {cssTag}
        <hr className="border-t border-current/20" />
        {renderChildren()}
      </div>
    );
  }

  if (node.type === "badge") {
    return (
      <span
        data-nested-id={node.id}
        style={inlineStyle}
        onClick={clickable || xray.active ? handleClick : undefined}
        className={`inline-flex flex-wrap items-center gap-1.5 rounded-full border border-current/15 bg-black/5 px-3 py-1 text-xs font-bold tracking-wide ${respClassName} ${xray.xrayClass} ${hoverCls} ${clickable ? "cursor-pointer" : ""}`.trim()}
      >
        {cssTag}
        <span>{node.text || "Badge"}</span>
        {renderChildren()}
      </span>
    );
  }

  if (node.type === "heading") {
    return (
      <div
        data-nested-id={node.id}
        style={inlineStyle}
        onClick={clickable || xray.active ? handleClick : undefined}
        className={`${respClassName} ${xray.xrayClass} ${hoverCls} ${clickable ? "cursor-pointer" : ""}`.trim()}
      >
        {cssTag}
        <h3 className="text-xl md:text-2xl font-bold tracking-tight leading-snug">
          {node.text || "Section Heading"}
        </h3>
        {node.subtext && <p className="mt-1 text-sm opacity-80">{node.subtext}</p>}
        {renderChildren()}
      </div>
    );
  }

  if (node.type === "textbox") {
    return (
      <div
        data-nested-id={node.id}
        style={inlineStyle}
        onClick={clickable || xray.active ? handleClick : undefined}
        className={`text-sm leading-relaxed ${respClassName} ${xray.xrayClass} ${hoverCls} ${clickable ? "cursor-pointer" : ""}`.trim()}
      >
        {cssTag}
        <p className="whitespace-pre-line">{node.text || "Custom text block"}</p>
        {renderChildren()}
      </div>
    );
  }

  if (node.type === "button") {
    const variantCls =
      node.variant === "outline"
        ? "border border-current/30 bg-transparent hover:bg-black/5"
        : node.variant === "secondary"
          ? "bg-zinc-900 text-white hover:bg-zinc-800"
          : "bg-[#E23744] text-white hover:bg-[#c82333]";

    return (
      <button
        type="button"
        data-nested-id={node.id}
        style={inlineStyle}
        onClick={handleClick}
        className={`inline-flex flex-wrap items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold shadow-xs transition ${variantCls} ${respClassName} ${xray.xrayClass} ${hoverCls}`.trim()}
      >
        {cssTag}
        <span>{node.text || "Click Here"}</span>
        {renderChildren()}
      </button>
    );
  }

  if (node.type === "image") {
    return (
      <div
        data-nested-id={node.id}
        style={inlineStyle}
        onClick={clickable || xray.active ? handleClick : undefined}
        className={`overflow-hidden rounded-xl border border-black/10 ${respClassName} ${xray.xrayClass} ${hoverCls} ${clickable ? "cursor-pointer" : ""}`.trim()}
      >
        {cssTag}
        {node.mediaUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={node.mediaUrl}
            alt={node.mediaAlt || node.text || "Nested image"}
            className="w-full h-auto max-h-[360px] object-cover"
          />
        ) : (
          <div className="flex h-36 w-full items-center justify-center bg-zinc-100 text-xs font-semibold text-zinc-500">
            Select or upload an image in Content tab
          </div>
        )}
        {node.text && <p className="px-3 py-2 text-xs font-medium opacity-80">{node.text}</p>}
        {renderChildren()}
      </div>
    );
  }

  if (node.type === "video") {
    return (
      <div
        data-nested-id={node.id}
        style={inlineStyle}
        onClick={clickable || xray.active ? handleClick : undefined}
        className={`overflow-hidden rounded-xl border border-black/10 bg-black/5 ${respClassName} ${xray.xrayClass} ${hoverCls}`.trim()}
      >
        {cssTag}
        {node.mediaUrl ? (
          <video
            src={node.mediaUrl}
            controls
            playsInline
            className="w-full max-h-[360px] object-cover"
          />
        ) : (
          <div className="flex h-36 w-full items-center justify-center bg-zinc-900/5 text-xs font-semibold text-zinc-500">
            Paste video MP4 URL in Content tab
          </div>
        )}
        {node.text && <p className="px-3 py-2 text-xs font-medium opacity-80">{node.text}</p>}
        {renderChildren()}
      </div>
    );
  }

  // "container" or "card"
  const isCard = node.type === "card";
  return (
    <div
      data-nested-id={node.id}
      style={inlineStyle}
      onClick={clickable || xray.active ? handleClick : undefined}
      className={`${
        isCard
          ? "rounded-2xl border border-black/10 bg-white/80 p-4 shadow-xs backdrop-blur-xs"
          : "rounded-xl border border-dashed border-black/15 p-3"
      } ${respClassName} ${xray.xrayClass} ${hoverCls} ${clickable ? "cursor-pointer" : ""}`.trim()}
    >
      {cssTag}
      {node.text && (
        <h4 className="text-sm font-bold leading-snug">{node.text}</h4>
      )}
      {node.subtext && (
        <p className="mt-1 text-xs opacity-75 leading-relaxed">{node.subtext}</p>
      )}
      {renderChildren()}
    </div>
  );
}
