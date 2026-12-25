"use client";

import React, { useState } from "react";
import type {
  ElementActionConfig,
  ElementActionType,
  ElementBoxStyle,
  ElementBoxStyleLeaf,
  ElementHoverEffect,
  ElementPositionMode,
  NestedBlockNode,
  NestedBlockType,
  PageInstance,
  SectionContent,
  SectionInstance,
} from "@/lib/builder/types";
import { ImageUploadPicker } from "@/components/builder/image-upload-picker";
import { DEFAULT_HERO_SLIDES } from "@/components/builder/section-registry";

export type TargetNodeOption = {
  key: string;
  label: string;
  badgeText: string;
  depth: number;
  kind: "section" | "slot" | "nested";
  blockType?: NestedBlockType;
};

export const NESTED_BLOCK_CATALOG: Array<{
  type: NestedBlockType;
  label: string;
  shortTag: string;
}> = [
  { type: "textbox", label: "Text Box", shortTag: "TXT" },
  { type: "heading", label: "Heading", shortTag: "H3" },
  { type: "badge", label: "Badge / Tag", shortTag: "TAG" },
  { type: "button", label: "Button / CTA", shortTag: "BTN" },
  { type: "image", label: "Image", shortTag: "IMG" },
  { type: "video", label: "Video", shortTag: "VID" },
  { type: "container", label: "Container Box", shortTag: "BOX" },
  { type: "card", label: "Card Block", shortTag: "CRD" },
  { type: "divider", label: "Divider Line", shortTag: "DIV" },
];

const GRADIENT_PRESETS = [
  { label: "Sunset Coral", value: "linear-gradient(135deg, #E23744 0%, #FB923C 100%)" },
  { label: "Royal Plum", value: "linear-gradient(135deg, #6366F1 0%, #A855F7 100%)" },
  { label: "Mint Breeze", value: "linear-gradient(135deg, #059669 0%, #34D399 100%)" },
  { label: "Warm Cream", value: "linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%)" },
  { label: "Noir Slate", value: "linear-gradient(135deg, #18181B 0%, #3F3F46 100%)" },
];

export function createDefaultNestedBlock(type: NestedBlockType): NestedBlockNode {
  const id = `nb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const defaults: Record<NestedBlockType, Partial<NestedBlockNode>> = {
    textbox: { label: "Text Box", text: "Add your custom text description here." },
    heading: { label: "Heading", text: "Custom Heading", subtext: "" },
    badge: { label: "Badge / Tag", text: "NEW FEATURE" },
    button: { label: "Button", text: "Explore More", variant: "primary", href: "#" },
    image: { label: "Image", text: "", mediaUrl: "" },
    video: { label: "Video", text: "", mediaUrl: "" },
    container: { label: "Container", text: "", style: { display: "flex", flexDirection: "column", gap: 8, paddingTop: 12, paddingRight: 12, paddingBottom: 12, paddingLeft: 12 } },
    card: { label: "Card", text: "Card Title", subtext: "Card supporting details", style: { paddingTop: 16, paddingRight: 16, paddingBottom: 16, paddingLeft: 16, borderRadiusPx: 14 } },
    divider: { label: "Divider", text: "" },
  };
  return {
    id,
    type,
    enabled: true,
    children: [],
    ...defaults[type],
  };
}

function appendNestedTreeOptions(
  nodes: NestedBlockNode[] | undefined,
  depth: number,
  out: TargetNodeOption[]
) {
  if (!nodes || nodes.length === 0) return;
  for (const node of nodes) {
    const shortType =
      NESTED_BLOCK_CATALOG.find((c) => c.type === node.type)?.shortTag || node.type.toUpperCase();
    const previewText = (node.text || node.label || node.type).trim();
    const truncated = previewText.length > 26 ? `${previewText.slice(0, 26)}...` : previewText;
    out.push({
      key: `nested:${node.id}`,
      label: truncated,
      badgeText: shortType,
      depth,
      kind: "nested",
      blockType: node.type,
    });
    if (node.children && node.children.length > 0) {
      appendNestedTreeOptions(node.children, depth + 1, out);
    }
  }
}

/**
 * Builds the flattened hierarchical Target Dropdown options for the selected SectionInstance:
 * Entire Section -> Built-in Elements (Badge, Heading, Subheading, Body, Media, CTAs, Items)
 * + any nested blocks attached inside those slots or at section root.
 */
export function buildTargetOptions(section: SectionInstance): TargetNodeOption[] {
  const c = section.content || {};
  const opts: TargetNodeOption[] = [
    {
      key: "section",
      label: "Entire Section (Root)",
      badgeText: "ROOT",
      depth: 0,
      kind: "section",
    },
  ];

  const pushSlot = (key: string, label: string, badgeText: string, alwaysShow = false) => {
    const hasNested = Boolean(c.nestedBySlot?.[key] && c.nestedBySlot[key].length > 0);
    const hasStyle = Boolean(c.elementStyles?.[key]);
    if (!alwaysShow && !hasNested && !hasStyle) return;
    opts.push({ key, label, badgeText, depth: 1, kind: "slot" });
    if (hasNested) {
      appendNestedTreeOptions(c.nestedBySlot?.[key], 2, opts);
    }
  };

  pushSlot("badge", `Badge / Tag${c.badge ? `: ${String(c.badge).slice(0, 20)}` : ""}`, "TAG", true);
  pushSlot("heading", `Heading${c.heading ? `: ${String(c.heading).slice(0, 20)}` : ""}`, "H1/H2", true);
  pushSlot("subheading", `Description${c.subheading ? `: ${String(c.subheading).slice(0, 20)}` : ""}`, "DESC", true);
  pushSlot("body", "Body Copy", "TEXT", Boolean(c.bodyText !== undefined));
  pushSlot("media", "Media (Image / Video)", "MEDIA", true);

  const isSlider = section.typeKey === "hero_slider";
  const ctaList = c.ctaButtons || [];
  if (isSlider && ctaList.length === 0) {
    const slides = c.items && c.items.length > 0 ? c.items : DEFAULT_HERO_SLIDES;
    const activeSlideIdx = Math.min(
      Math.max(0, Number(c.customFields?.activeSlideIndex ?? 0)),
      Math.max(0, slides.length - 1)
    );
    const activeSlide = (slides[activeSlideIdx] || slides[0] || {}) as Record<string, unknown>;
    pushSlot(
      "cta:slide-0",
      `CTA #1: ${String(activeSlide.ctaText || "Primary CTA")}`,
      "CTA",
      true
    );
    if (activeSlide.secondaryCtaText !== undefined || c.elementStyles?.["cta:slide-1"]) {
      pushSlot(
        "cta:slide-1",
        `CTA #2: ${String(activeSlide.secondaryCtaText || "Secondary CTA")}`,
        "CTA",
        true
      );
    }
  } else {
    ctaList.forEach((btn, idx) => {
      const slotKey = `cta:${btn.id || idx}`;
      pushSlot(slotKey, `CTA #${idx + 1}: ${btn.label || "Button"}`, "CTA", true);
    });
  }

  const itemsForOptions =
    isSlider && (!c.items || c.items.length === 0) ? DEFAULT_HERO_SLIDES : c.items || [];

  itemsForOptions.forEach((item, idx) => {
    const rawName = String(
      item.title ||
        item.name ||
        item.q ||
        item.question ||
        item.label ||
        item.text ||
        item.value ||
        `${isSlider ? "Slide" : "Card"} #${idx + 1}`
    );
    const slotKey = `item:${idx}`;
    pushSlot(
      slotKey,
      `${isSlider ? "Slide" : "Card"} #${idx + 1}: ${rawName.slice(0, 22)}`,
      isSlider ? "SLIDE" : "ITEM",
      true
    );
  });

  if (c.nestedBlocks && c.nestedBlocks.length > 0) {
    appendNestedTreeOptions(c.nestedBlocks, 1, opts);
  }

  return opts;
}

export function findNestedNodeById(
  content: SectionContent,
  nodeId: string
): NestedBlockNode | null {
  const search = (list?: NestedBlockNode[]): NestedBlockNode | null => {
    if (!list) return null;
    for (const item of list) {
      if (item.id === nodeId) return item;
      const deep = search(item.children);
      if (deep) return deep;
    }
    return null;
  };

  const inRoot = search(content.nestedBlocks);
  if (inRoot) return inRoot;

  if (content.nestedBySlot) {
    for (const slotList of Object.values(content.nestedBySlot)) {
      const found = search(slotList);
      if (found) return found;
    }
  }
  return null;
}

function updateNestedList(
  list: NestedBlockNode[] | undefined,
  nodeId: string,
  updater: (node: NestedBlockNode) => NestedBlockNode | null
): { next: NestedBlockNode[]; changed: boolean } {
  if (!list) return { next: [], changed: false };
  let changed = false;
  const next: NestedBlockNode[] = [];

  for (const item of list) {
    if (item.id === nodeId) {
      changed = true;
      const updated = updater(item);
      if (updated) next.push(updated);
      continue;
    }
    if (item.children && item.children.length > 0) {
      const childRes = updateNestedList(item.children, nodeId, updater);
      if (childRes.changed) {
        changed = true;
        next.push({ ...item, children: childRes.next });
        continue;
      }
    }
    next.push(item);
  }
  return { next, changed };
}

export function mutateNestedNodeInContent(
  content: SectionContent,
  nodeId: string,
  updater: (node: NestedBlockNode) => NestedBlockNode | null
): SectionContent {
  const rootRes = updateNestedList(content.nestedBlocks, nodeId, updater);
  if (rootRes.changed) {
    return { ...content, nestedBlocks: rootRes.next };
  }

  if (content.nestedBySlot) {
    const nextSlots: Record<string, NestedBlockNode[]> = { ...content.nestedBySlot };
    for (const [slotKey, slotList] of Object.entries(content.nestedBySlot)) {
      const slotRes = updateNestedList(slotList, nodeId, updater);
      if (slotRes.changed) {
        nextSlots[slotKey] = slotRes.next;
        return { ...content, nestedBySlot: nextSlots };
      }
    }
  }
  return content;
}

export function insertNestedBlockIntoTarget(
  content: SectionContent,
  targetKey: string,
  newNode: NestedBlockNode
): SectionContent {
  if (targetKey === "section") {
    return {
      ...content,
      nestedBlocks: [...(content.nestedBlocks || []), newNode],
    };
  }
  if (targetKey.startsWith("nested:")) {
    const parentId = targetKey.slice("nested:".length);
    return mutateNestedNodeInContent(content, parentId, (node) => ({
      ...node,
      children: [...(node.children || []), newNode],
    }));
  }
  // Built-in slot key (badge, heading, subheading, body, media, cta:*, item:*)
  const prevMap = content.nestedBySlot || {};
  const prevList = prevMap[targetKey] || [];
  return {
    ...content,
    nestedBySlot: {
      ...prevMap,
      [targetKey]: [...prevList, newNode],
    },
  };
}

/**
 * Reusable 4-Side Padding, 4-Side Margin, CSS Position, Sizing & Flex Alignment controls.
 */
export function BoxModelAndPositionEditor({
  style,
  onChange,
  title = "Box Model & Positioning",
  showDisplayControls = true,
}: {
  style: ElementBoxStyle;
  onChange: (patch: Partial<ElementBoxStyle>) => void;
  title?: string;
  showDisplayControls?: boolean;
}) {
  const [linkPadding, setLinkPadding] = useState(false);
  const [linkMargin, setLinkMargin] = useState(false);

  const setPaddingSide = (
    side: "paddingTop" | "paddingRight" | "paddingBottom" | "paddingLeft",
    val: number | undefined
  ) => {
    if (linkPadding) {
      onChange({
        paddingTop: val,
        paddingRight: val,
        paddingBottom: val,
        paddingLeft: val,
      });
    } else {
      onChange({ [side]: val });
    }
  };

  const setMarginSide = (
    side: "marginTop" | "marginRight" | "marginBottom" | "marginLeft",
    val: number | undefined
  ) => {
    if (linkMargin) {
      onChange({
        marginTop: val,
        marginRight: val,
        marginBottom: val,
        marginLeft: val,
      });
    } else {
      onChange({ [side]: val });
    }
  };

  const parseNumInput = (raw: string): number | undefined => {
    if (raw.trim() === "") return undefined;
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  };

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/60 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-700">
          {title}
        </span>
        <button
          type="button"
          onClick={() =>
            onChange({
              paddingTop: undefined,
              paddingRight: undefined,
              paddingBottom: undefined,
              paddingLeft: undefined,
              marginTop: undefined,
              marginRight: undefined,
              marginBottom: undefined,
              marginLeft: undefined,
              position: undefined,
              offsetTop: undefined,
              offsetRight: undefined,
              offsetBottom: undefined,
              offsetLeft: undefined,
              zIndex: undefined,
            })
          }
          className="text-[10px] font-semibold text-zinc-500 hover:text-red-600"
        >
          Reset Box
        </button>
      </div>

      {/* 4-Side Padding */}
      <div className="rounded-lg border border-zinc-200 bg-white p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase text-zinc-600">
            Inner Padding (px)
          </span>
          <button
            type="button"
            onClick={() => setLinkPadding((p) => !p)}
            className={`rounded px-1.5 py-0.5 text-[9px] font-bold border ${
              linkPadding
                ? "border-red-500 bg-red-50 text-red-700"
                : "border-zinc-200 bg-zinc-50 text-zinc-500"
            }`}
          >
            {linkPadding ? "Linked All Sides" : "Link 4 Sides"}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              ["paddingTop", "Top"],
              ["paddingRight", "Right"],
              ["paddingBottom", "Bottom"],
              ["paddingLeft", "Left"],
            ] as const
          ).map(([field, lbl]) => (
            <label key={field} className="block space-y-0.5">
              <span className="block text-[9px] font-semibold text-zinc-400 text-center">
                {lbl}
              </span>
              <input
                type="number"
                value={style[field] ?? ""}
                placeholder="auto"
                onChange={(e) => setPaddingSide(field, parseNumInput(e.target.value))}
                className="w-full rounded border border-zinc-200 bg-zinc-50 px-1.5 py-1 text-center text-[11px] font-semibold text-zinc-800 outline-none focus:border-zinc-900"
              />
            </label>
          ))}
        </div>
      </div>

      {/* 4-Side Margin */}
      <div className="rounded-lg border border-zinc-200 bg-white p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase text-zinc-600">
            Outer Margin (px)
          </span>
          <button
            type="button"
            onClick={() => setLinkMargin((m) => !m)}
            className={`rounded px-1.5 py-0.5 text-[9px] font-bold border ${
              linkMargin
                ? "border-red-500 bg-red-50 text-red-700"
                : "border-zinc-200 bg-zinc-50 text-zinc-500"
            }`}
          >
            {linkMargin ? "Linked All Sides" : "Link 4 Sides"}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              ["marginTop", "Top"],
              ["marginRight", "Right"],
              ["marginBottom", "Bottom"],
              ["marginLeft", "Left"],
            ] as const
          ).map(([field, lbl]) => (
            <label key={field} className="block space-y-0.5">
              <span className="block text-[9px] font-semibold text-zinc-400 text-center">
                {lbl}
              </span>
              <input
                type="number"
                value={style[field] ?? ""}
                placeholder="auto"
                onChange={(e) => setMarginSide(field, parseNumInput(e.target.value))}
                className="w-full rounded border border-zinc-200 bg-zinc-50 px-1.5 py-1 text-center text-[11px] font-semibold text-zinc-800 outline-none focus:border-zinc-900"
              />
            </label>
          ))}
        </div>
      </div>

      {/* CSS Position & Layering */}
      <div className="rounded-lg border border-zinc-200 bg-white p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase text-zinc-600">Position</span>
          <div className="flex items-center gap-1">
            <span className="text-[9px] font-semibold text-zinc-400">z-index</span>
            <input
              type="number"
              value={style.zIndex ?? ""}
              placeholder="auto"
              onChange={(e) => onChange({ zIndex: parseNumInput(e.target.value) })}
              className="w-14 rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-center text-[11px] font-semibold text-zinc-800 outline-none"
            />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {(["static", "relative", "sticky", "absolute"] as ElementPositionMode[]).map(
            (mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChange({ position: mode })}
                className={`rounded border px-1.5 py-1 text-[10px] font-bold capitalize transition ${
                  (style.position || "static") === mode
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                {mode}
              </button>
            )
          )}
        </div>
        {style.position && style.position !== "static" && (
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {(
              [
                ["offsetTop", "Top"],
                ["offsetRight", "Right"],
                ["offsetBottom", "Bottom"],
                ["offsetLeft", "Left"],
              ] as const
            ).map(([field, lbl]) => (
              <label key={field} className="block space-y-0.5">
                <span className="block text-[9px] font-semibold text-zinc-400 text-center">
                  {lbl} px
                </span>
                <input
                  type="number"
                  value={style[field] ?? ""}
                  placeholder="auto"
                  onChange={(e) => onChange({ [field]: parseNumInput(e.target.value) })}
                  className="w-full rounded border border-zinc-200 bg-zinc-50 px-1.5 py-1 text-center text-[11px] font-semibold text-zinc-800 outline-none"
                />
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Sizing & Self Alignment */}
      {showDisplayControls && (
        <div className="rounded-lg border border-zinc-200 bg-white p-2.5 space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Width
              </span>
              <select
                value={style.widthMode || "auto"}
                onChange={(e) =>
                  onChange({
                    widthMode: e.target.value as ElementBoxStyle["widthMode"],
                  })
                }
                className="w-full rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-semibold text-zinc-800"
              >
                <option value="auto">Auto</option>
                <option value="full">Full (100%)</option>
                <option value="fit">Fit Content</option>
                <option value="custom">Custom (px / %)</option>
              </select>
            </div>
            <div>
              <span className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Align Self
              </span>
              <select
                value={style.alignSelf || "auto"}
                onChange={(e) =>
                  onChange({
                    alignSelf: e.target.value as ElementBoxStyle["alignSelf"],
                  })
                }
                className="w-full rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-semibold text-zinc-800"
              >
                <option value="auto">Auto</option>
                <option value="start">Start</option>
                <option value="center">Center</option>
                <option value="end">End</option>
                <option value="stretch">Stretch</option>
              </select>
            </div>
          </div>

          {style.widthMode === "custom" && (
            <input
              type="text"
              value={style.customWidth || ""}
              onChange={(e) => onChange({ customWidth: e.target.value })}
              placeholder="e.g. 280px or 65%"
              className="w-full rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-medium"
            />
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Text Align
              </span>
              <div className="grid grid-cols-3 gap-1">
                {(["left", "center", "right"] as const).map((al) => (
                  <button
                    key={al}
                    type="button"
                    onClick={() => onChange({ textAlign: al })}
                    className={`rounded border py-1 text-[10px] font-bold capitalize ${
                      style.textAlign === al
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-200 bg-white text-zinc-600"
                    }`}
                  >
                    {al}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">
                Child Layout
              </span>
              <select
                value={style.display || ""}
                onChange={(e) =>
                  onChange({
                    display: (e.target.value || undefined) as ElementBoxStyle["display"],
                  })
                }
                className="w-full rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-semibold text-zinc-800"
              >
                <option value="">Default</option>
                <option value="flex">Flex Container</option>
                <option value="inline-flex">Inline Flex</option>
                <option value="block">Block</option>
                <option value="grid">Grid</option>
              </select>
            </div>
          </div>

          {(style.display === "flex" || style.display === "inline-flex") && (
            <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-zinc-100">
              <select
                value={style.flexDirection || "row"}
                onChange={(e) =>
                  onChange({
                    flexDirection: e.target.value as ElementBoxStyle["flexDirection"],
                  })
                }
                className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-1 text-[10px] font-semibold"
              >
                <option value="row">Row</option>
                <option value="column">Column</option>
              </select>
              <select
                value={style.justifyContent || "flex-start"}
                onChange={(e) =>
                  onChange({
                    justifyContent: e.target.value as ElementBoxStyle["justifyContent"],
                  })
                }
                className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-1 text-[10px] font-semibold"
              >
                <option value="flex-start">Justify Start</option>
                <option value="center">Justify Center</option>
                <option value="flex-end">Justify End</option>
                <option value="space-between">Space Between</option>
              </select>
              <input
                type="number"
                value={style.gap ?? ""}
                placeholder="Gap px"
                onChange={(e) => onChange({ gap: parseNumInput(e.target.value) })}
                className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-1 text-[10px] font-semibold text-center"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export type BreakpointKey = "desktop" | "tablet" | "mobile";

/**
 * Resolves the effective leaf style being edited for a given screen breakpoint.
 */
export function resolveEditingBoxStyle(
  fullStyle: ElementBoxStyle,
  screen: BreakpointKey
): ElementBoxStyleLeaf {
  const { responsiveSyncAll, tablet, mobile, ...base } = fullStyle;
  if (responsiveSyncAll !== false || screen === "desktop") {
    return base;
  }
  return { ...base, ...(screen === "tablet" ? tablet || {} : mobile || {}) };
}

/**
 * Applies a partial box/style patch either globally (when synced across all screens
 * or editing desktop) or only to the chosen screen breakpoint (`tablet` / `mobile`).
 */
export function applyResponsiveBoxPatch(
  fullStyle: ElementBoxStyle,
  patch: Partial<ElementBoxStyleLeaf>,
  screen: BreakpointKey
): ElementBoxStyle {
  if (fullStyle.responsiveSyncAll !== false || screen === "desktop") {
    return { ...fullStyle, ...patch };
  }
  return {
    ...fullStyle,
    [screen]: {
      ...(fullStyle[screen] || {}),
      ...patch,
    },
  };
}

/**
 * Shared control for toggling "Same Layout/Design for All Screens" vs
 * "Custom per Screen (Desktop / Tablet / Mobile)" on any section or block.
 */
export function ResponsiveScreenBar({
  style,
  editingScreen,
  onSelectScreen,
  onToggleSyncAll,
  onResetScreenOverride,
}: {
  style: ElementBoxStyle;
  editingScreen: BreakpointKey;
  onSelectScreen: (scr: BreakpointKey) => void;
  onToggleSyncAll: (syncAll: boolean) => void;
  onResetScreenOverride: (scr: "tablet" | "mobile") => void;
}) {
  const syncAll = style.responsiveSyncAll !== false;
  const hasTabletOverrides = Boolean(style.tablet && Object.keys(style.tablet).length > 0);
  const hasMobileOverrides = Boolean(style.mobile && Object.keys(style.mobile).length > 0);

  return (
    <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/90 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-600">
          Responsive Screen Layout
        </span>
        <span
          className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
            syncAll
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "bg-amber-50 text-amber-800 border border-amber-200"
          }`}
        >
          {syncAll ? "Same All Screens" : `Custom: ${editingScreen}`}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => onToggleSyncAll(true)}
          className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold transition ${
            syncAll
              ? "border-zinc-900 bg-zinc-900 text-white shadow-2xs"
              : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
          }`}
        >
          Same for All Screens
        </button>
        <button
          type="button"
          onClick={() => onToggleSyncAll(false)}
          className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold transition ${
            !syncAll
              ? "border-[#E23744] bg-[#E23744] text-white shadow-2xs"
              : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
          }`}
        >
          Custom Per Screen
        </button>
      </div>

      {!syncAll && (
        <div className="space-y-1.5 pt-1 border-t border-zinc-200">
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: "desktop", label: "Desktop", hasDot: false },
                { id: "tablet", label: "Tablet", hasDot: hasTabletOverrides },
                { id: "mobile", label: "Mobile", hasDot: hasMobileOverrides },
              ] as const
            ).map((scr) => (
              <button
                key={scr.id}
                type="button"
                onClick={() => onSelectScreen(scr.id)}
                className={`flex items-center justify-center gap-1 rounded-md border py-1 text-[10px] font-bold transition ${
                  editingScreen === scr.id
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                <span>{scr.label}</span>
                {scr.hasDot && (
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" title="Has overrides" />
                )}
              </button>
            ))}
          </div>

          {(editingScreen === "tablet" && hasTabletOverrides) ||
          (editingScreen === "mobile" && hasMobileOverrides) ? (
            <button
              type="button"
              onClick={() => onResetScreenOverride(editingScreen)}
              className="w-full rounded border border-zinc-200 bg-white py-1 text-[10px] font-semibold text-zinc-600 hover:text-red-600"
            >
              Reset {editingScreen} overrides back to Desktop
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

/**
 * Compact Add Nested Block control for inserting any child element inside the selected node.
 */
export function AddNestedBlockBar({
  targetLabel,
  onAdd,
}: {
  targetLabel: string;
  onAdd: (type: NestedBlockType) => void;
}) {
  const [pickedType, setPickedType] = useState<NestedBlockType>("badge");

  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-dashed border-zinc-300 bg-white p-1.5">
      <select
        value={pickedType}
        onChange={(e) => setPickedType(e.target.value as NestedBlockType)}
        title={`Choose block to insert inside ${targetLabel}`}
        className="flex-1 min-w-0 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-semibold text-zinc-800 outline-none"
      >
        {NESTED_BLOCK_CATALOG.map((item) => (
          <option key={item.type} value={item.type}>
            + {item.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => onAdd(pickedType)}
        className="shrink-0 rounded-md bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-zinc-800 transition"
      >
        Add Inside
      </button>
    </div>
  );
}

type ScopedElementInspectorProps = {
  section: SectionInstance;
  targetKey: string;
  targetOption: TargetNodeOption;
  activeTab: "content" | "style" | "layout" | "actions";
  allSections: SectionInstance[];
  pages: PageInstance[];
  viewMode?: BreakpointKey;
  onChangeViewMode?: (mode: BreakpointKey) => void;
  onUpdateContent: (nextContent: SectionContent) => void;
  onSelectTarget: (nextKey: string) => void;
  onAddChildInsideSelected: (type: NestedBlockType) => void;
};

/**
 * Scoped 4-Tab Property Inspector for ANY selected built-in element (Badge, Heading,
 * Description, Media, CTA Button, Card/Item) OR any recursively nested NestedBlockNode.
 */
export function ScopedElementInspector({
  section,
  targetKey,
  targetOption,
  activeTab,
  allSections,
  pages,
  viewMode = "desktop",
  onChangeViewMode,
  onUpdateContent,
  onSelectTarget,
  onAddChildInsideSelected,
}: ScopedElementInspectorProps) {
  const [editingScreen, setEditingScreen] = useState<BreakpointKey>(viewMode);
  const c = section.content;
  const isNested = targetKey.startsWith("nested:");
  const nestedId = isNested ? targetKey.slice("nested:".length) : "";
  const nestedNode = isNested ? findNestedNodeById(c, nestedId) : null;

  if (isNested && !nestedNode) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
        This nested block was removed.
        <button
          type="button"
          onClick={() => onSelectTarget("section")}
          className="ml-2 font-bold underline"
        >
          Back to Root Section
        </button>
      </div>
    );
  }

  const currentStyle: ElementBoxStyle = isNested
    ? nestedNode?.style || {}
    : c.elementStyles?.[targetKey] || {};

  const activeScreenStyle = resolveEditingBoxStyle(currentStyle, editingScreen);

  const currentAction: ElementActionConfig = isNested
    ? nestedNode?.action || { type: "none" }
    : c.elementActions?.[targetKey] || { type: "none" };

  const directChildren: NestedBlockNode[] = isNested
    ? nestedNode?.children || []
    : c.nestedBySlot?.[targetKey] || [];

  const saveFullStyle = (nextFullStyle: ElementBoxStyle) => {
    if (isNested) {
      onUpdateContent(
        mutateNestedNodeInContent(c, nestedId, (node) => ({
          ...node,
          style: nextFullStyle,
        }))
      );
    } else {
      onUpdateContent({
        ...c,
        elementStyles: {
          ...(c.elementStyles || {}),
          [targetKey]: nextFullStyle,
        },
      });
    }
  };

  const updateCurrentStyle = (patch: Partial<ElementBoxStyleLeaf>) => {
    saveFullStyle(applyResponsiveBoxPatch(currentStyle, patch, editingScreen));
  };

  const renderScreenControl = () => (
    <ResponsiveScreenBar
      style={currentStyle}
      editingScreen={editingScreen}
      onSelectScreen={(scr) => {
        setEditingScreen(scr);
        onChangeViewMode?.(scr);
      }}
      onToggleSyncAll={(syncAll) => {
        saveFullStyle({ ...currentStyle, responsiveSyncAll: syncAll });
        if (syncAll) {
          setEditingScreen("desktop");
          onChangeViewMode?.("desktop");
        }
      }}
      onResetScreenOverride={(scr) => {
        const nextFull = { ...currentStyle };
        delete nextFull[scr];
        saveFullStyle(nextFull);
      }}
    />
  );

  const updateCurrentAction = (patch: Partial<ElementActionConfig>) => {
    const merged: ElementActionConfig = { ...currentAction, ...patch };
    if (isNested) {
      onUpdateContent(
        mutateNestedNodeInContent(c, nestedId, (node) => ({
          ...node,
          action: merged,
        }))
      );
    } else {
      onUpdateContent({
        ...c,
        elementActions: {
          ...(c.elementActions || {}),
          [targetKey]: merged,
        },
      });
    }
  };

  const updateNestedFields = (patch: Partial<NestedBlockNode>) => {
    if (!isNested) return;
    onUpdateContent(
      mutateNestedNodeInContent(c, nestedId, (node) => ({
        ...node,
        ...patch,
      }))
    );
  };

  const deleteSelectedNestedNode = () => {
    if (!isNested) return;
    onUpdateContent(mutateNestedNodeInContent(c, nestedId, () => null));
    onSelectTarget("section");
  };

  const deleteDirectChild = (childId: string) => {
    if (isNested) {
      onUpdateContent(
        mutateNestedNodeInContent(c, nestedId, (node) => ({
          ...node,
          children: (node.children || []).filter((ch) => ch.id !== childId),
        }))
      );
    } else {
      onUpdateContent({
        ...c,
        nestedBySlot: {
          ...(c.nestedBySlot || {}),
          [targetKey]: (c.nestedBySlot?.[targetKey] || []).filter(
            (ch) => ch.id !== childId
          ),
        },
      });
    }
  };

  const renderChildSectionManager = () => (
    <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/70 p-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-700">
          Nested Blocks Inside ({directChildren.length})
        </span>
        <span className="text-[10px] text-zinc-500">Recursive</span>
      </div>

      <AddNestedBlockBar
        targetLabel={targetOption.label}
        onAdd={onAddChildInsideSelected}
      />

      {directChildren.length > 0 && (
        <div className="space-y-1.5 pt-1">
          {directChildren.map((child) => (
            <div
              key={child.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5"
            >
              <button
                type="button"
                onClick={() => onSelectTarget(`nested:${child.id}`)}
                className="flex items-center gap-1.5 min-w-0 text-left flex-1"
              >
                <span className="rounded bg-zinc-900 px-1 py-0.5 text-[9px] font-bold text-white uppercase">
                  {child.type}
                </span>
                <span className="truncate text-xs font-semibold text-zinc-800 hover:underline">
                  {child.text || child.label || child.type}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTarget(`nested:${child.id}`)}
                className="text-[10px] font-bold text-zinc-600 hover:text-zinc-900 px-1.5 py-0.5 rounded bg-zinc-100"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => deleteDirectChild(child.id)}
                className="text-[10px] font-bold text-red-600 hover:bg-red-50 px-1.5 py-0.5 rounded"
              >
                Del
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // =========================================================================
  // TAB 1: CONTENT
  // =========================================================================
  if (activeTab === "content") {
    const isSlider = section.typeKey === "hero_slider";
    const sliderDeck =
      isSlider && (!c.items || c.items.length === 0)
        ? DEFAULT_HERO_SLIDES.map((s) => ({ ...s }))
        : [...(c.items || [])];
    const sliderActiveIdx = isSlider
      ? Math.min(
          Math.max(0, Number(c.customFields?.activeSlideIndex ?? 0)),
          Math.max(0, sliderDeck.length - 1)
        )
      : 0;
    const activeSlideObj = isSlider
      ? ((sliderDeck[sliderActiveIdx] || {}) as Record<string, unknown>)
      : null;

    const updateActiveSlideField = (patch: Record<string, unknown>) => {
      if (!isSlider) return;
      sliderDeck[sliderActiveIdx] = { ...(sliderDeck[sliderActiveIdx] || {}), ...patch };
      onUpdateContent({ ...c, items: sliderDeck });
    };

    return (
      <div className="space-y-4">
        {/* Built-in Slot Content Editors */}
        {targetKey === "badge" && (
          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase text-zinc-700">
              {isSlider ? `Slide #${sliderActiveIdx + 1} Badge / Tag` : "Badge / Tag Text"}
            </span>
            <input
              type="text"
              value={isSlider ? String(activeSlideObj?.badge ?? "") : c.badge || ""}
              onChange={(e) =>
                isSlider
                  ? updateActiveSlideField({ badge: e.target.value })
                  : onUpdateContent({ ...c, badge: e.target.value })
              }
              placeholder="e.g. HANDCRAFTED DAILY"
              className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium outline-none focus:border-zinc-900"
            />
          </label>
        )}

        {targetKey === "heading" && (
          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase text-zinc-700">
              {isSlider ? `Slide #${sliderActiveIdx + 1} Headline` : "Heading Text"}
            </span>
            <textarea
              rows={2}
              value={isSlider ? String(activeSlideObj?.title ?? "") : c.heading || ""}
              onChange={(e) =>
                isSlider
                  ? updateActiveSlideField({ title: e.target.value })
                  : onUpdateContent({ ...c, heading: e.target.value })
              }
              placeholder="Main section heading"
              className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium outline-none focus:border-zinc-900"
            />
          </label>
        )}

        {targetKey === "subheading" && (
          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase text-zinc-700">
              {isSlider ? `Slide #${sliderActiveIdx + 1} Subtitle` : "Description / Subtitle Text"}
            </span>
            <textarea
              rows={3}
              value={isSlider ? String(activeSlideObj?.subtitle ?? "") : c.subheading || ""}
              onChange={(e) =>
                isSlider
                  ? updateActiveSlideField({ subtitle: e.target.value })
                  : onUpdateContent({ ...c, subheading: e.target.value })
              }
              placeholder="Supporting copy"
              className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium outline-none focus:border-zinc-900"
            />
          </label>
        )}

        {targetKey === "body" && (
          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase text-zinc-700">
              Body Copy
            </span>
            <textarea
              rows={4}
              value={c.bodyText || ""}
              onChange={(e) => onUpdateContent({ ...c, bodyText: e.target.value })}
              className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium outline-none focus:border-zinc-900"
            />
          </label>
        )}

        {targetKey === "media" && (
          <div className="space-y-2">
            <ImageUploadPicker
              label="Element Media"
              value={c.mediaUrl || ""}
              onChange={(url) => onUpdateContent({ ...c, mediaUrl: url })}
            />
            <label className="block space-y-1">
              <span className="text-[11px] font-bold uppercase text-zinc-700">
                Alt Text
              </span>
              <input
                type="text"
                value={c.mediaAlt || ""}
                onChange={(e) => onUpdateContent({ ...c, mediaAlt: e.target.value })}
                className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs outline-none"
              />
            </label>
          </div>
        )}

        {targetKey.startsWith("cta:") &&
          (() => {
            const ctaKey = targetKey.slice("cta:".length);
            if (section.typeKey === "hero_slider" && (ctaKey === "slide-0" || ctaKey === "slide-1")) {
              const slides = c.items && c.items.length > 0 ? [...c.items] : DEFAULT_HERO_SLIDES.map((s) => ({ ...s }));
              const activeIdx = Math.min(
                Math.max(0, Number(c.customFields?.activeSlideIndex ?? 0)),
                Math.max(0, slides.length - 1)
              );
              const slide = { ...(slides[activeIdx] || {}) } as Record<string, unknown>;
              const isPrimary = ctaKey === "slide-0";
              const textField = isPrimary ? "ctaText" : "secondaryCtaText";
              const urlField = isPrimary ? "ctaUrl" : "secondaryCtaUrl";
              const updateSlideCta = (patch: Record<string, unknown>) => {
                slides[activeIdx] = { ...slide, ...patch };
                onUpdateContent({ ...c, items: slides });
              };
              return (
                <div className="space-y-2.5">
                  <div className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[10px] font-bold text-sky-900">
                    Editing Slide #{activeIdx + 1} {isPrimary ? "Primary CTA" : "Secondary CTA"}
                  </div>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-bold uppercase text-zinc-700">Button Label</span>
                    <input
                      type="text"
                      value={String(slide[textField] ?? "")}
                      onChange={(e) => updateSlideCta({ [textField]: e.target.value })}
                      className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-bold uppercase text-zinc-700">Link URL</span>
                    <input
                      type="text"
                      value={String(slide[urlField] ?? "")}
                      onChange={(e) => updateSlideCta({ [urlField]: e.target.value })}
                      placeholder="#catalogue or https://..."
                      className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs"
                    />
                  </label>
                </div>
              );
            }
            const idx = (c.ctaButtons || []).findIndex(
              (b, i) => (b.id || String(i)) === ctaKey
            );
            const btn = idx >= 0 ? (c.ctaButtons || [])[idx] : undefined;
            if (!btn) return null;
            const updateBtn = (patch: Partial<typeof btn>) => {
              const nextBtns = [...(c.ctaButtons || [])];
              nextBtns[idx] = { ...btn, ...patch };
              onUpdateContent({ ...c, ctaButtons: nextBtns });
            };
            return (
              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <span className="text-[11px] font-bold uppercase text-zinc-700">
                    Button Label
                  </span>
                  <input
                    type="text"
                    value={btn.label}
                    onChange={(e) => updateBtn({ label: e.target.value })}
                    className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-bold uppercase text-zinc-700">
                    Link URL
                  </span>
                  <input
                    type="text"
                    value={btn.href || ""}
                    onChange={(e) => updateBtn({ href: e.target.value })}
                    placeholder="#products or /contact"
                    className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-bold uppercase text-zinc-700">
                    Style Variant
                  </span>
                  <select
                    value={btn.variant}
                    onChange={(e) =>
                      updateBtn({ variant: e.target.value as typeof btn.variant })
                    }
                    className="w-full rounded-lg border border-zinc-200 px-2 py-1.5 text-xs font-semibold"
                  >
                    <option value="primary">Primary</option>
                    <option value="secondary">Secondary</option>
                    <option value="outline">Outline</option>
                    <option value="whatsapp">WhatsApp</option>
                  </select>
                </label>
              </div>
            );
          })()}

        {targetKey.startsWith("item:") &&
          (() => {
            const idx = Number(targetKey.slice("item:".length));
            const isSliderSection = section.typeKey === "hero_slider";
            const itemsList =
              isSliderSection && (!c.items || c.items.length === 0)
                ? DEFAULT_HERO_SLIDES.map((s) => ({ ...s }))
                : [...(c.items || [])];
            const item = Number.isInteger(idx) ? itemsList[idx] : undefined;
            if (!item) return null;

            const updateItem = (patch: Record<string, unknown>) => {
              const nextItems = [...itemsList];
              nextItems[idx] = { ...item, ...patch };
              onUpdateContent({
                ...c,
                items: nextItems,
                ...(isSliderSection
                  ? {
                      customFields: {
                        ...(c.customFields || {}),
                        activeSlideIndex: idx,
                      },
                    }
                  : {}),
              });
            };

            if (isSliderSection) {
              const bgType = String(item.bgType || (item.image ? "image" : "color"));
              return (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5">
                    <span className="text-[10px] font-extrabold text-sky-900 uppercase">
                      Slide #{idx + 1} Settings
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateContent({
                          ...c,
                          customFields: { ...(c.customFields || {}), activeSlideIndex: idx },
                        })
                      }
                      className="text-[10px] font-bold text-sky-700 underline"
                    >
                      Focus on Canvas
                    </button>
                  </div>
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold uppercase text-zinc-600">Slide Badge</span>
                    <input
                      type="text"
                      value={String(item.badge ?? "")}
                      onChange={(e) => updateItem({ badge: e.target.value })}
                      className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold uppercase text-zinc-600">Slide Headline</span>
                    <input
                      type="text"
                      value={String(item.title ?? "")}
                      onChange={(e) => updateItem({ title: e.target.value })}
                      className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold uppercase text-zinc-600">Slide Subtitle</span>
                    <textarea
                      rows={2}
                      value={String(item.subtitle ?? "")}
                      onChange={(e) => updateItem({ subtitle: e.target.value })}
                      className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs"
                    />
                  </label>
                  <div className="space-y-1.5">
                    <span className="block text-[10px] font-bold uppercase text-zinc-600">Slide Background</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(["image", "color", "gradient"] as const).map((bt) => (
                        <button
                          key={bt}
                          type="button"
                          onClick={() => updateItem({ bgType: bt })}
                          className={`rounded border py-1 text-[10px] font-bold capitalize ${
                            bgType === bt
                              ? "border-zinc-900 bg-zinc-900 text-white"
                              : "border-zinc-200 bg-white text-zinc-600"
                          }`}
                        >
                          {bt}
                        </button>
                      ))}
                    </div>
                  </div>
                  {bgType === "image" && (
                    <ImageUploadPicker
                      label="Slide Image"
                      value={String(item.image ?? "")}
                      onChange={(url) => updateItem({ bgType: "image", image: url })}
                    />
                  )}
                  {bgType === "color" && (
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={String(item.bgColor || "#18181b")}
                        onChange={(e) => updateItem({ bgType: "color", bgColor: e.target.value })}
                        className="h-8 w-10 rounded border border-zinc-200 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={String(item.bgColor || "#18181b")}
                        onChange={(e) => updateItem({ bgType: "color", bgColor: e.target.value })}
                        className="flex-1 rounded border border-zinc-200 px-2 py-1 text-xs font-mono"
                      />
                    </div>
                  )}
                  {bgType === "gradient" && (
                    <div className="grid grid-cols-5 gap-1">
                      {GRADIENT_PRESETS.map((g) => (
                        <button
                          key={g.label}
                          type="button"
                          onClick={() => updateItem({ bgType: "gradient", bgGradient: g.value })}
                          style={{ background: g.value }}
                          className="h-6 rounded border border-zinc-200"
                          title={g.label}
                        />
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-[10px] font-bold uppercase text-zinc-600">CTA #1 Label</span>
                      <input
                        type="text"
                        value={String(item.ctaText ?? "")}
                        onChange={(e) => updateItem({ ctaText: e.target.value })}
                        className="w-full rounded border border-zinc-200 px-2 py-1 text-xs"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[10px] font-bold uppercase text-zinc-600">CTA #1 URL</span>
                      <input
                        type="text"
                        value={String(item.ctaUrl ?? "")}
                        onChange={(e) => updateItem({ ctaUrl: e.target.value })}
                        className="w-full rounded border border-zinc-200 px-2 py-1 text-xs"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block space-y-1">
                      <span className="text-[10px] font-bold uppercase text-zinc-600">CTA #2 Label</span>
                      <input
                        type="text"
                        value={String(item.secondaryCtaText ?? "")}
                        onChange={(e) => updateItem({ secondaryCtaText: e.target.value })}
                        className="w-full rounded border border-zinc-200 px-2 py-1 text-xs"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[10px] font-bold uppercase text-zinc-600">CTA #2 URL</span>
                      <input
                        type="text"
                        value={String(item.secondaryCtaUrl ?? "")}
                        onChange={(e) => updateItem({ secondaryCtaUrl: e.target.value })}
                        className="w-full rounded border border-zinc-200 px-2 py-1 text-xs"
                      />
                    </label>
                  </div>
                </div>
              );
            }

            const titleField =
              item.title !== undefined
                ? "title"
                : item.name !== undefined
                  ? "name"
                  : item.q !== undefined
                    ? "q"
                    : item.question !== undefined
                      ? "question"
                      : item.label !== undefined
                        ? "label"
                        : item.value !== undefined
                          ? "value"
                          : "title";
            const descField =
              item.description !== undefined
                ? "description"
                : item.desc !== undefined
                  ? "desc"
                  : item.detail !== undefined
                    ? "detail"
                    : item.subtitle !== undefined
                      ? "subtitle"
                      : item.a !== undefined
                        ? "a"
                        : item.answer !== undefined
                          ? "answer"
                          : item.text !== undefined
                            ? "text"
                            : item.count !== undefined
                              ? "count"
                              : item.label !== undefined && titleField === "value"
                                ? "label"
                                : "desc";
            const imgField = item.url !== undefined ? "url" : "image";
            const supportsImage =
              item.image !== undefined ||
              item.url !== undefined ||
              section.typeKey.includes("product") ||
              section.typeKey.includes("category") ||
              section.typeKey.includes("lookbook") ||
              section.typeKey.includes("gallery") ||
              section.typeKey.includes("best_sellers");

            return (
              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <span className="text-[11px] font-bold uppercase text-zinc-700">
                    {titleField === "q" ? "Question" : "Item Title"}
                  </span>
                  <input
                    type="text"
                    value={String(item[titleField] ?? "")}
                    onChange={(e) => updateItem({ [titleField]: e.target.value })}
                    className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold"
                  />
                </label>
                {item.price !== undefined && (
                  <label className="block space-y-1">
                    <span className="text-[11px] font-bold uppercase text-zinc-700">Price</span>
                    <input
                      type="text"
                      value={String(item.price ?? "")}
                      onChange={(e) => updateItem({ price: e.target.value })}
                      className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </label>
                )}
                <label className="block space-y-1">
                  <span className="text-[11px] font-bold uppercase text-zinc-700">
                    {descField === "a" ? "Answer" : "Item Description"}
                  </span>
                  <textarea
                    rows={3}
                    value={String(item[descField] ?? "")}
                    onChange={(e) => updateItem({ [descField]: e.target.value })}
                    className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs"
                  />
                </label>
                {(item.badge !== undefined || item.tag !== undefined) && (
                  <label className="block space-y-1">
                    <span className="text-[11px] font-bold uppercase text-zinc-700">
                      Card Tag / Badge
                    </span>
                    <input
                      type="text"
                      value={String(item.badge ?? item.tag ?? "")}
                      onChange={(e) =>
                        updateItem(item.badge !== undefined ? { badge: e.target.value } : { tag: e.target.value })
                      }
                      className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs"
                    />
                  </label>
                )}
                {supportsImage && (
                  <ImageUploadPicker
                    label="Item Image"
                    value={String(item[imgField] ?? "")}
                    onChange={(url) => updateItem({ [imgField]: url })}
                  />
                )}
              </div>
            );
          })()}

        {/* Nested Custom Block Content Editors */}
        {isNested && nestedNode && (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2">
              <span className="text-[11px] font-bold text-zinc-700 uppercase">
                {nestedNode.type} Block
              </span>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nestedNode.enabled !== false}
                  onChange={(e) => updateNestedFields({ enabled: e.target.checked })}
                />
                Enabled
              </label>
            </div>

            {nestedNode.type !== "divider" && (
              <label className="block space-y-1">
                <span className="text-[11px] font-bold uppercase text-zinc-700">
                  {nestedNode.type === "image" || nestedNode.type === "video"
                    ? "Caption (Optional)"
                    : "Text Content"}
                </span>
                <textarea
                  rows={nestedNode.type === "textbox" ? 3 : 2}
                  value={nestedNode.text || ""}
                  onChange={(e) => updateNestedFields({ text: e.target.value })}
                  className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium outline-none focus:border-zinc-900"
                />
              </label>
            )}

            {(nestedNode.type === "heading" || nestedNode.type === "card") && (
              <label className="block space-y-1">
                <span className="text-[11px] font-bold uppercase text-zinc-700">
                  Subtitle / Body
                </span>
                <textarea
                  rows={2}
                  value={nestedNode.subtext || ""}
                  onChange={(e) => updateNestedFields({ subtext: e.target.value })}
                  className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs outline-none"
                />
              </label>
            )}

            {nestedNode.type === "button" && (
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-[10px] font-bold uppercase text-zinc-600">
                    Variant
                  </span>
                  <select
                    value={nestedNode.variant || "primary"}
                    onChange={(e) =>
                      updateNestedFields({
                        variant: e.target.value as NestedBlockNode["variant"],
                      })
                    }
                    className="w-full rounded border border-zinc-200 px-2 py-1 text-xs font-semibold"
                  >
                    <option value="primary">Primary</option>
                    <option value="secondary">Dark</option>
                    <option value="outline">Outline</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[10px] font-bold uppercase text-zinc-600">
                    Fallback Link
                  </span>
                  <input
                    type="text"
                    value={nestedNode.href || ""}
                    onChange={(e) => updateNestedFields({ href: e.target.value })}
                    placeholder="#section or https://..."
                    className="w-full rounded border border-zinc-200 px-2 py-1 text-xs"
                  />
                </label>
              </div>
            )}

            {nestedNode.type === "image" && (
              <ImageUploadPicker
                label="Nested Image"
                value={nestedNode.mediaUrl || ""}
                onChange={(url) => updateNestedFields({ mediaUrl: url })}
              />
            )}

            {nestedNode.type === "video" && (
              <label className="block space-y-1">
                <span className="text-[11px] font-bold uppercase text-zinc-700">
                  Video URL (MP4 / WebM)
                </span>
                <input
                  type="text"
                  value={nestedNode.mediaUrl || ""}
                  onChange={(e) => updateNestedFields({ mediaUrl: e.target.value })}
                  placeholder="https://.../promo.mp4"
                  className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs"
                />
              </label>
            )}
          </div>
        )}

        {/* Always let user nest additional blocks inside ANY selected element */}
        {renderChildSectionManager()}
      </div>
    );
  }

  // =========================================================================
  // TAB 2: BACKGROUND & SURFACE STYLE
  // =========================================================================
  if (activeTab === "style") {
    return (
      <div className="space-y-4">
        {renderScreenControl()}

        {/* Background Fill */}
        <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3">
          <span className="block text-[11px] font-bold uppercase text-zinc-700">
            Element Background
          </span>
          <div className="grid grid-cols-5 gap-1">
            {(
              [
                ["inherit", "Inherit"],
                ["transparent", "None"],
                ["color", "Color"],
                ["gradient", "Grad"],
                ["image", "Image"],
              ] as const
            ).map(([bgType, lbl]) => (
              <button
                key={bgType}
                type="button"
                onClick={() => updateCurrentStyle({ backgroundType: bgType })}
                className={`rounded border py-1 text-[10px] font-bold ${
                  (activeScreenStyle.backgroundType || "inherit") === bgType
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-600"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {activeScreenStyle.backgroundType === "color" && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="color"
                value={activeScreenStyle.backgroundColor || "#ffffff"}
                onChange={(e) =>
                  updateCurrentStyle({ backgroundColor: e.target.value })
                }
                className="h-8 w-10 cursor-pointer rounded border border-zinc-200"
              />
              <input
                type="text"
                value={activeScreenStyle.backgroundColor || ""}
                onChange={(e) =>
                  updateCurrentStyle({ backgroundColor: e.target.value })
                }
                placeholder="#FFFFFF"
                className="flex-1 rounded border border-zinc-200 bg-white px-2 py-1 text-xs font-mono"
              />
            </div>
          )}

          {activeScreenStyle.backgroundType === "gradient" && (
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-5 gap-1">
                {GRADIENT_PRESETS.map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    title={g.label}
                    onClick={() => updateCurrentStyle({ gradient: g.value })}
                    style={{ background: g.value }}
                    className={`h-6 rounded border ${
                      activeScreenStyle.gradient === g.value
                        ? "border-zinc-900 ring-2 ring-zinc-900/20"
                        : "border-zinc-200"
                    }`}
                  />
                ))}
              </div>
              <input
                type="text"
                value={activeScreenStyle.gradient || ""}
                onChange={(e) => updateCurrentStyle({ gradient: e.target.value })}
                placeholder="linear-gradient(...)"
                className="w-full rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] font-mono"
              />
            </div>
          )}

          {activeScreenStyle.backgroundType === "image" && (
            <ImageUploadPicker
              label="Background Image"
              value={activeScreenStyle.backgroundImageUrl || ""}
              onChange={(url) => updateCurrentStyle({ backgroundImageUrl: url })}
            />
          )}
        </div>

        {/* Typography */}
        <div className="space-y-2.5 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3">
          <span className="block text-[11px] font-bold uppercase text-zinc-700">
            Typography & Color
          </span>
          <div className="grid grid-cols-3 gap-2">
            <label className="block space-y-1">
              <span className="text-[10px] font-semibold text-zinc-500">Text Color</span>
              <div className="flex items-center gap-1">
                <input
                  type="color"
                  value={activeScreenStyle.textColor || "#18181b"}
                  onChange={(e) => updateCurrentStyle({ textColor: e.target.value })}
                  className="h-7 w-8 rounded border border-zinc-200 cursor-pointer"
                />
                {activeScreenStyle.textColor && (
                  <button
                    type="button"
                    onClick={() => updateCurrentStyle({ textColor: undefined })}
                    className="text-[9px] text-zinc-500 hover:text-red-600"
                  >
                    Clear
                  </button>
                )}
              </div>
            </label>

            <label className="block space-y-1">
              <span className="text-[10px] font-semibold text-zinc-500">Size (px)</span>
              <input
                type="number"
                value={activeScreenStyle.fontSize ?? ""}
                placeholder="auto"
                onChange={(e) =>
                  updateCurrentStyle({
                    fontSize: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full rounded border border-zinc-200 bg-white px-2 py-1 text-xs font-semibold"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[10px] font-semibold text-zinc-500">Weight</span>
              <select
                value={activeScreenStyle.fontWeight || ""}
                onChange={(e) =>
                  updateCurrentStyle({
                    fontWeight: (e.target.value || undefined) as ElementBoxStyle["fontWeight"],
                  })
                }
                className="w-full rounded border border-zinc-200 bg-white px-1.5 py-1 text-xs font-semibold"
              >
                <option value="">Auto</option>
                <option value="400">Regular</option>
                <option value="500">Medium</option>
                <option value="600">Semibold</option>
                <option value="700">Bold</option>
                <option value="800">ExtraBold</option>
              </select>
            </label>
          </div>
        </div>

        {/* Border, Radius, Shadow & Opacity */}
        <div className="space-y-2.5 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3">
          <span className="block text-[11px] font-bold uppercase text-zinc-700">
            Border, Corners & Shadow
          </span>
          <div className="grid grid-cols-3 gap-2">
            <label className="block space-y-1">
              <span className="text-[10px] font-semibold text-zinc-500">Border px</span>
              <input
                type="number"
                min={0}
                value={activeScreenStyle.borderWidth ?? ""}
                placeholder="0"
                onChange={(e) =>
                  updateCurrentStyle({
                    borderWidth: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full rounded border border-zinc-200 bg-white px-2 py-1 text-xs font-semibold"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[10px] font-semibold text-zinc-500">Radius px</span>
              <input
                type="number"
                min={0}
                value={activeScreenStyle.borderRadiusPx ?? ""}
                placeholder="auto"
                onChange={(e) =>
                  updateCurrentStyle({
                    borderRadiusPx: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full rounded border border-zinc-200 bg-white px-2 py-1 text-xs font-semibold"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[10px] font-semibold text-zinc-500">Shadow</span>
              <select
                value={activeScreenStyle.boxShadow || ""}
                onChange={(e) =>
                  updateCurrentStyle({
                    boxShadow: (e.target.value || undefined) as ElementBoxStyle["boxShadow"],
                  })
                }
                className="w-full rounded border border-zinc-200 bg-white px-1.5 py-1 text-xs font-semibold"
              >
                <option value="">Auto</option>
                <option value="none">None</option>
                <option value="sm">Subtle</option>
                <option value="md">Medium</option>
                <option value="lg">Large</option>
                <option value="xl">Deep</option>
              </select>
            </label>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <label className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-600">
              <span>Border Color:</span>
              <input
                type="color"
                value={activeScreenStyle.borderColor || "#e4e4e7"}
                onChange={(e) => updateCurrentStyle({ borderColor: e.target.value })}
                className="h-6 w-8 rounded border border-zinc-200 cursor-pointer"
              />
            </label>
            <label className="flex items-center gap-2 text-[10px] font-semibold text-zinc-600">
              <span>Opacity ({activeScreenStyle.opacity ?? 100}%)</span>
              <input
                type="range"
                min={10}
                max={100}
                value={activeScreenStyle.opacity ?? 100}
                onChange={(e) => updateCurrentStyle({ opacity: Number(e.target.value) })}
                className="w-20 accent-zinc-900"
              />
            </label>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // TAB 3: LAYOUT (4-SIDE PADDING, 4-SIDE MARGIN, POSITION, SIZING, FLEX)
  // =========================================================================
  if (activeTab === "layout") {
    return (
      <div className="space-y-3">
        {renderScreenControl()}

        <BoxModelAndPositionEditor
          style={activeScreenStyle}
          onChange={updateCurrentStyle}
          title={`${targetOption.badgeText} Padding, Margin & Position`}
        />
        <label className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-3 py-2 cursor-pointer">
          <span className="text-xs font-semibold text-zinc-700">
            {currentStyle.responsiveSyncAll === false
              ? `Hide This Element on ${editingScreen}`
              : "Hide This Element"}
          </span>
          <input
            type="checkbox"
            checked={Boolean(activeScreenStyle.hidden)}
            onChange={(e) => updateCurrentStyle({ hidden: e.target.checked })}
          />
        </label>
      </div>
    );
  }

  // =========================================================================
  // TAB 4: ACTIONS
  // =========================================================================
  return (
    <div className="space-y-4">
      <div className="space-y-2.5 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3">
        <span className="block text-[11px] font-bold uppercase text-zinc-700">
          On-Click Action
        </span>
        <select
          value={currentAction.type || "none"}
          onChange={(e) =>
            updateCurrentAction({
              type: e.target.value as ElementActionType,
            })
          }
          className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-800"
        >
          <option value="none">No Click Action</option>
          <option value="scroll_to_section">Scroll to Section on Page</option>
          <option value="navigate_page">Navigate to Page / Path</option>
          <option value="external_url">Open External URL</option>
          <option value="open_cart">Open Shopping Cart</option>
          <option value="whatsapp_chat">Open WhatsApp Chat</option>
          <option value="call_phone">Call Phone Number</option>
        </select>

        {currentAction.type === "scroll_to_section" && (
          <select
            value={currentAction.target || ""}
            onChange={(e) => updateCurrentAction({ target: e.target.value })}
            className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="">Select section...</option>
            {allSections.map((sec) => (
              <option key={sec.id} value={sec.id}>
                #{sec.typeId} {sec.displayName || sec.content.heading || sec.typeKey}
              </option>
            ))}
          </select>
        )}

        {currentAction.type === "navigate_page" && (
          <div className="space-y-1.5">
            <select
              value={currentAction.target || ""}
              onChange={(e) => updateCurrentAction({ target: e.target.value })}
              className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium"
            >
              <option value="">Pick page route or enter custom below...</option>
              {pages.map((p) => (
                <option key={p.id} value={p.slug === "home" ? "/" : `/${p.slug}`}>
                  {p.title} ({p.slug})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={currentAction.target || ""}
              onChange={(e) => updateCurrentAction({ target: e.target.value })}
              placeholder="/collections or ?page=story"
              className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>
        )}

        {(currentAction.type === "external_url" ||
          currentAction.type === "whatsapp_chat" ||
          currentAction.type === "call_phone") && (
          <input
            type="text"
            value={currentAction.target || ""}
            onChange={(e) => updateCurrentAction({ target: e.target.value })}
            placeholder={
              currentAction.type === "whatsapp_chat"
                ? "9198XXXXXXXX"
                : currentAction.type === "call_phone"
                  ? "+91 98XXXXXXXX"
                  : "https://example.com"
            }
            className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
          />
        )}

        {currentAction.type !== "none" &&
          currentAction.type !== "open_cart" &&
          currentAction.type !== "scroll_to_section" && (
            <label className="flex items-center gap-2 text-[11px] font-semibold text-zinc-600 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(currentAction.openInNewTab)}
                onChange={(e) =>
                  updateCurrentAction({ openInNewTab: e.target.checked })
                }
              />
              Open in new tab
            </label>
          )}
      </div>

      {/* Hover Effect */}
      <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3">
        <span className="block text-[11px] font-bold uppercase text-zinc-700">
          Hover Animation
        </span>
        <div className="grid grid-cols-5 gap-1">
          {(["none", "lift", "glow", "zoom", "pulse"] as ElementHoverEffect[]).map(
            (fx) => (
              <button
                key={fx}
                type="button"
                onClick={() => updateCurrentAction({ hoverEffect: fx })}
                className={`rounded border py-1 text-[10px] font-bold capitalize ${
                  (currentAction.hoverEffect || "none") === fx
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-600"
                }`}
              >
                {fx}
              </button>
            )
          )}
        </div>
      </div>

      {/* Reset or Remove */}
      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => {
            updateCurrentStyle({
              paddingTop: undefined,
              paddingRight: undefined,
              paddingBottom: undefined,
              paddingLeft: undefined,
              marginTop: undefined,
              marginRight: undefined,
              marginBottom: undefined,
              marginLeft: undefined,
              position: undefined,
              offsetTop: undefined,
              offsetRight: undefined,
              offsetBottom: undefined,
              offsetLeft: undefined,
              zIndex: undefined,
              widthMode: undefined,
              customWidth: undefined,
              alignSelf: undefined,
              textAlign: undefined,
              display: undefined,
              backgroundType: undefined,
              backgroundColor: undefined,
              gradient: undefined,
              backgroundImageUrl: undefined,
              textColor: undefined,
              fontSize: undefined,
              fontWeight: undefined,
              borderWidth: undefined,
              borderColor: undefined,
              borderRadiusPx: undefined,
              boxShadow: undefined,
              opacity: undefined,
              hidden: undefined,
            });
            updateCurrentAction({ type: "none", target: "", hoverEffect: "none" });
          }}
          className="flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50"
        >
          Reset Overrides
        </button>

        {isNested && (
          <button
            type="button"
            onClick={deleteSelectedNestedNode}
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
          >
            Delete Block
          </button>
        )}
      </div>
    </div>
  );
}
