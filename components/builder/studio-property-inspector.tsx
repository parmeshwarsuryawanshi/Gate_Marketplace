"use client";

import React, { useState } from "react";
import type {
  PageInstance,
  SectionInstance,
  WebsiteConfig,
  CtaButton,
  BackgroundType,
} from "@/lib/builder/types";
import { SECTION_LIBRARY } from "@/lib/builder/types";
import { ImageUploadPicker } from "@/components/builder/image-upload-picker";
import {
  AddNestedBlockBar,
  BoxModelAndPositionEditor,
  ResponsiveScreenBar,
  ScopedElementInspector,
  applyResponsiveBoxPatch,
  buildTargetOptions,
  createDefaultNestedBlock,
  insertNestedBlockIntoTarget,
  resolveEditingBoxStyle,
  type BreakpointKey,
  type TargetNodeOption,
} from "@/components/builder/nested-element-inspector";

interface StudioPropertyInspectorProps {
  config: WebsiteConfig;
  setConfig: React.Dispatch<React.SetStateAction<WebsiteConfig>>;
  activePage: PageInstance;
  editingSection: SectionInstance | null;
  onClose: () => void;
  viewMode?: BreakpointKey;
  onChangeViewMode?: (mode: BreakpointKey) => void;
  controlledTargetKey?: string;
  onSelectTargetKey?: (targetKey: string) => void;
  updateSection: (sectionId: string, patch: Partial<SectionInstance>) => void;
  deleteSection: (sectionId: string) => void;
  moveContentItem: (sectionId: string, itemIdx: number, direction: "up" | "down") => void;
  transferItemToSection: (fromSectionId: string, toSectionId: string, itemIdx: number) => void;
  moveSectionToPage: (sectionId: string, targetPageId: string) => void;
}

export function StudioPropertyInspector({
  config,
  setConfig,
  activePage,
  editingSection,
  onClose,
  viewMode = "desktop",
  onChangeViewMode,
  controlledTargetKey,
  onSelectTargetKey,
  updateSection,
  deleteSection,
  moveContentItem,
  transferItemToSection,
  moveSectionToPage,
}: StudioPropertyInspectorProps) {
  const [activeTab, setActiveTab] = useState<"content" | "style" | "layout" | "actions">("content");
  const [rootEditingScreen, setRootEditingScreen] = useState<BreakpointKey>(viewMode);
  const [selectedTargetBySection, setSelectedTargetBySection] = useState<Record<string, string>>({});
  const targetOptions: TargetNodeOption[] = editingSection ? buildTargetOptions(editingSection) : [];
  const rawTargetKey =
    controlledTargetKey ??
    (editingSection ? selectedTargetBySection[editingSection.id] || "section" : "section");
  const selectedTargetKey = targetOptions.some((o) => o.key === rawTargetKey) ? rawTargetKey : "section";
  const setResolvedTargetKey = (nextKey: string) => {
    if (onSelectTargetKey) {
      onSelectTargetKey(nextKey);
    } else if (editingSection) {
      setSelectedTargetBySection((prev) => ({
        ...prev,
        [editingSection.id]: nextKey,
      }));
    }
  };
  const activeTargetOption = targetOptions.find((o) => o.key === selectedTargetKey) || targetOptions[0];
  const [headerSyncStatus, setHeaderSyncStatus] = useState<string | null>(null);
  const [expandedSubmenuId, setExpandedSubmenuId] = useState<string | null>(null);

  // If no section is selected, show Global Theme & Quick Page Properties
  if (!editingSection) {
    return (
      <div className="flex h-full w-full flex-col bg-white border-l border-zinc-200 shadow-2xs select-none overflow-y-auto p-4 space-y-5">
        <div className="pb-3 border-b border-zinc-100">
          <div className="flex items-center justify-between">
            <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-zinc-600">
              Site Settings
            </span>
            <span className="text-[10px] text-zinc-400 font-mono">v2.0</span>
          </div>
          <h3 className="mt-1 text-sm font-extrabold text-zinc-900">Global Styling &amp; Theme</h3>
          <p className="text-xs text-zinc-500">Click any section or layer to open its property inspector.</p>
        </div>

        {/* Global Brand Colors */}
        <div className="space-y-3">
          <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Brand Color Palette</label>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <label className="text-[10px] font-bold text-zinc-600">Primary Brand</label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 p-1.5">
                <input
                  type="color"
                  value={config.theme.primaryColor || "#E23744"}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      theme: { ...config.theme, primaryColor: e.target.value },
                    })
                  }
                  className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent"
                />
                <span className="font-mono text-[11px] font-bold text-zinc-700">{config.theme.primaryColor}</span>
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-zinc-600">Accent Tone</label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 p-1.5">
                <input
                  type="color"
                  value={config.theme.accentColor || "#1f7a4d"}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      theme: { ...config.theme, accentColor: e.target.value },
                    })
                  }
                  className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent"
                />
                <span className="font-mono text-[11px] font-bold text-zinc-700">{config.theme.accentColor}</span>
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-zinc-600">Background</label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 p-1.5">
                <input
                  type="color"
                  value={config.theme.backgroundColor || "#FFFFFF"}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      theme: { ...config.theme, backgroundColor: e.target.value },
                    })
                  }
                  className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent"
                />
                <span className="font-mono text-[11px] font-bold text-zinc-700">{config.theme.backgroundColor}</span>
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-zinc-600">Body Text</label>
              <div className="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 p-1.5">
                <input
                  type="color"
                  value={config.theme.textColor || "#1C1C1C"}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      theme: { ...config.theme, textColor: e.target.value },
                    })
                  }
                  className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent"
                />
                <span className="font-mono text-[11px] font-bold text-zinc-700">{config.theme.textColor}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Global Typography & Radius */}
        <div className="space-y-3">
          <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Typography &amp; Shape</label>
          <div className="space-y-2">
            <div>
              <label className="text-[10px] font-bold text-zinc-600">Heading Font</label>
              <select
                value={config.theme.fontHeading}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    theme: { ...config.theme, fontHeading: e.target.value as any },
                  })
                }
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-800 focus:outline-none focus:border-[#E23744]"
              >
                <option value="outfit">Outfit (Modern Clean)</option>
                <option value="serif">Classic Serif (Luxury / Heritage)</option>
                <option value="sans">System Sans (Neutral Commercial)</option>
                <option value="mono">Monospace (Technical / Bold)</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-zinc-600">Corner Radius</label>
              <div className="mt-1 grid grid-cols-4 gap-1.5">
                {[
                  { id: "none", label: "Sharp" },
                  { id: "md", label: "Medium" },
                  { id: "xl", label: "Smooth" },
                  { id: "3xl", label: "Pill" },
                ].map((rad) => (
                  <button
                    key={rad.id}
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        theme: { ...config.theme, radius: rad.id as any },
                      })
                    }
                    className={`rounded-lg border py-1.5 text-center text-xs font-bold transition ${
                      config.theme.radius === rad.id
                        ? "border-[#E23744] bg-[#FEF2F2] text-[#E23744]"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                    }`}
                  >
                    {rad.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Active Section Metadata
  const meta = SECTION_LIBRARY.find((s) => s.typeKey === editingSection.typeKey);
  const items = editingSection.content.items || [];
  const ctaButtons = editingSection.content.ctaButtons || [];
  const otherSections = activePage.sections.filter((s) => s.id !== editingSection.id);
  const otherPages = config.pages.filter((p) => p.id !== activePage.id);

  const isHeader =
    editingSection.typeKey === "main_header" ||
    editingSection.typeKey === "desktop_nav" ||
    editingSection.typeKey === "mobile_nav";

  const handleApplyHeaderToAllPages = () => {
    if (!editingSection) return;
    const updatedPages = config.pages.map((p) => {
      const hasHeader = p.sections.some(
        (s) => s.typeKey === "main_header" || s.typeKey === "desktop_nav" || s.typeKey === "mobile_nav"
      );
      if (hasHeader) {
        return {
          ...p,
          sections: p.sections.map((s) =>
            s.typeKey === "main_header" || s.typeKey === "desktop_nav" || s.typeKey === "mobile_nav"
              ? { ...editingSection, id: s.id }
              : s
          ),
        };
      }
      return {
        ...p,
        sections: [{ ...editingSection, id: `header_${p.id}` }, ...p.sections],
      };
    });
    setConfig({ ...config, pages: updatedPages });
    setHeaderSyncStatus("Synced to all pages!");
    setTimeout(() => setHeaderSyncStatus(null), 3000);
  };

  return (
    <div className="flex h-full w-full flex-col bg-white border-l border-zinc-200 shadow-2xs select-none">
      {/* SECTION HEADER & QUICK TOGGLES */}
      <div className="border-b border-zinc-200 bg-zinc-50/90 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-zinc-900 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase font-mono">
              #{meta?.typeId || 1}
            </span>
            <span className="text-xs font-bold text-zinc-900 truncate max-w-[170px]">
              {editingSection.displayName || editingSection.content.heading || meta?.label || editingSection.typeKey}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateSection(editingSection.id, { enabled: !editingSection.enabled })}
              className={`rounded-lg px-2 py-0.5 text-[10px] font-bold transition ${
                editingSection.enabled ? "bg-emerald-100 text-emerald-800" : "bg-zinc-200 text-zinc-600"
              }`}
              title="Toggle visibility"
            >
              {editingSection.enabled ? "Visible" : "Hidden"}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-800 transition"
              title="Close Inspector"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* VARIANT PICKER */}
        {meta?.availableVariants && meta.availableVariants.length > 1 && (
          <div className="flex items-center gap-2">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Variant</label>
            <select
              value={editingSection.variant}
              onChange={(e) => updateSection(editingSection.id, { variant: e.target.value })}
              className="flex-1 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs font-bold text-zinc-800 focus:outline-none focus:border-[#E23744]"
            >
              {meta.availableVariants.map((v) => (
                <option key={v} value={v}>
                  {v.replace(/_/g, " ").toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* TARGET ELEMENT / NESTED LAYER SELECTOR */}
        <div className="space-y-1.5 rounded-xl border border-zinc-200 bg-white p-2 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Target Element
            </span>
            {selectedTargetKey !== "section" && (
              <button
                type="button"
                onClick={() => setResolvedTargetKey("section")}
                className="text-[10px] font-bold text-[#E23744] hover:underline"
              >
                Reset to Root Section
              </button>
            )}
          </div>
          <select
            value={selectedTargetKey}
            onChange={(e) => setResolvedTargetKey(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs font-bold text-zinc-800 outline-none focus:border-zinc-900"
          >
            {targetOptions.map((opt) => {
              const indent = opt.depth > 0 ? `${"— ".repeat(opt.depth)}` : "";
              return (
                <option key={opt.key} value={opt.key}>
                  {indent}[{opt.badgeText}] {opt.label}
                </option>
              );
            })}
          </select>
          <AddNestedBlockBar
            targetLabel={activeTargetOption?.label || "Section"}
            onAdd={(type) => {
              const newNode = createDefaultNestedBlock(type);
              const nextContent = insertNestedBlockIntoTarget(
                editingSection.content,
                selectedTargetKey,
                newNode
              );
              updateSection(editingSection.id, { content: nextContent });
              setResolvedTargetKey(`nested:${newNode.id}`);
            }}
          />
        </div>

        {/* 4 SUB-TABS */}
        <div className="grid grid-cols-4 gap-1 pt-1">
          {[
            { id: "content" as const, label: "Content" },
            { id: "style" as const, label: "Background" },
            { id: "layout" as const, label: "Layout" },
            { id: "actions" as const, label: "Actions" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg py-1 text-center text-[10px] font-bold transition ${
                activeTab === tab.id
                  ? "bg-zinc-900 text-white shadow-2xs"
                  : "bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* INSPECTOR BODY (SCROLLABLE) */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {selectedTargetKey !== "section" && activeTargetOption ? (
          <ScopedElementInspector
            section={editingSection}
            targetKey={selectedTargetKey}
            targetOption={activeTargetOption}
            activeTab={activeTab}
            allSections={activePage.sections}
            pages={config.pages}
            viewMode={viewMode}
            onChangeViewMode={onChangeViewMode}
            onUpdateContent={(nextContent) =>
              updateSection(editingSection.id, { content: nextContent })
            }
            onSelectTarget={(nextKey) => setResolvedTargetKey(nextKey)}
            onAddChildInsideSelected={(type) => {
              const newNode = createDefaultNestedBlock(type);
              const nextContent = insertNestedBlockIntoTarget(
                editingSection.content,
                selectedTargetKey,
                newNode
              );
              updateSection(editingSection.id, { content: nextContent });
              setResolvedTargetKey(`nested:${newNode.id}`);
            }}
          />
        ) : (
          <>
        {/* SUB-TAB 1: CONTENT FOR STOREFRONT HEADER */}
        {activeTab === "content" && isHeader && (
          <div className="space-y-4">
            {/* Header Scope & Sync Banner */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                  Storefront Navigation
                </span>
                <span className="text-[10px] text-zinc-500 font-medium">Page: {activePage.title}</span>
              </div>
              <p className="text-[11px] text-zinc-600 leading-snug">
                Configure your storefront logo, navigation menu, dropdown links, and customer action buttons.
              </p>
              <div className="pt-1 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleApplyHeaderToAllPages}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 py-1.5 px-3 text-[11px] font-bold text-white hover:bg-[#E23744] transition shadow-2xs"
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                  <span>Apply Header to All Pages</span>
                </button>
              </div>
              {headerSyncStatus ? (
                <p className="text-[10px] font-bold text-emerald-600 text-center animate-pulse">{headerSyncStatus}</p>
              ) : null}
            </div>

            {/* Layout Preset Switcher */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Header Layout Preset</label>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: "standard", label: "Standard", desc: "Logo left · Nav center · Actions right" },
                  { id: "centered", label: "Centered", desc: "Logo centered · Nav below" },
                  { id: "minimal", label: "Minimal", desc: "Compact logo left · Actions right" },
                  { id: "split", label: "Split", desc: "Nav left · Logo center · Actions right" },
                  { id: "transparent", label: "Transparent", desc: "Overlay on hero banner" },
                ].map((preset) => {
                  const currentPreset =
                    (editingSection.content.customFields?.layoutPreset as string) || editingSection.variant || "standard";
                  const isActive = currentPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        updateSection(editingSection.id, {
                          variant: preset.id,
                          content: {
                            ...editingSection.content,
                            customFields: {
                              ...editingSection.content.customFields,
                              layoutPreset: preset.id,
                            },
                          },
                        })
                      }
                      className={`rounded-xl p-2 text-left border transition ${
                        isActive
                          ? "border-zinc-900 bg-zinc-900 text-white shadow-2xs"
                          : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                      }`}
                    >
                      <p className={`text-xs font-bold ${isActive ? "text-white" : "text-zinc-900"}`}>{preset.label}</p>
                      <p className={`text-[10px] line-clamp-1 ${isActive ? "text-zinc-300" : "text-zinc-500"}`}>{preset.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Branding & Logo Details */}
            <div className="space-y-3 pt-2 border-t border-zinc-100">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Store Branding &amp; Logo</label>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-700">Store / Brand Name</label>
                <input
                  type="text"
                  value={editingSection.content.brandName || editingSection.content.heading || ""}
                  onChange={(e) =>
                    updateSection(editingSection.id, {
                      content: {
                        ...editingSection.content,
                        brandName: e.target.value,
                        heading: e.target.value,
                      },
                    })
                  }
                  placeholder="e.g. Kaju Katli Co"
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-900 focus:outline-none focus:border-[#E23744]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-600">Location / Subtitle</label>
                  <input
                    type="text"
                    value={editingSection.content.subtitle || editingSection.content.subheading || ""}
                    onChange={(e) =>
                      updateSection(editingSection.id, {
                        content: {
                          ...editingSection.content,
                          subtitle: e.target.value,
                          subheading: e.target.value,
                        },
                      })
                    }
                    placeholder="e.g. Hadapsar, Pune"
                    className="w-full rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:outline-none focus:border-[#E23744]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-600">Badge / Tagline</label>
                  <input
                    type="text"
                    value={editingSection.content.badge || ""}
                    onChange={(e) =>
                      updateSection(editingSection.id, {
                        content: { ...editingSection.content, badge: e.target.value },
                      })
                    }
                    placeholder="e.g. GLOBAL / VERIFIED"
                    className="w-full rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:outline-none focus:border-[#E23744]"
                  />
                </div>
              </div>

              {/* Logo Image Picker & Width Slider */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-zinc-700">Logo Image (Optional)</label>
                  {(editingSection.content.logoUrl || editingSection.content.mediaUrl) ? (
                    <button
                      type="button"
                      onClick={() =>
                        updateSection(editingSection.id, {
                          content: { ...editingSection.content, logoUrl: "", mediaUrl: "" },
                        })
                      }
                      className="text-[10px] font-bold text-red-500 hover:text-red-700"
                    >
                      Clear Logo (Use Monogram)
                    </button>
                  ) : null}
                </div>
                <ImageUploadPicker
                  value={editingSection.content.logoUrl || editingSection.content.mediaUrl || ""}
                  onChange={(url) =>
                    updateSection(editingSection.id, {
                      content: { ...editingSection.content, logoUrl: url, mediaUrl: url },
                    })
                  }
                  label="Upload or Pick Logo"
                />

                <div className="pt-1">
                  <div className="flex items-center justify-between text-[10px] font-bold text-zinc-600">
                    <span>Logo Width</span>
                    <span className="font-mono">{Number(editingSection.content.customFields?.logoWidth || 130)}px</span>
                  </div>
                  <input
                    type="range"
                    min="70"
                    max="260"
                    step="5"
                    value={Number(editingSection.content.customFields?.logoWidth || 130)}
                    onChange={(e) =>
                      updateSection(editingSection.id, {
                        content: {
                          ...editingSection.content,
                          customFields: {
                            ...editingSection.content.customFields,
                            logoWidth: Number(e.target.value),
                          },
                        },
                      })
                    }
                    className="w-full mt-1 accent-[#E23744]"
                  />
                </div>
              </div>
            </div>

            {/* Dynamic Navigation Items & Dropdowns */}
            <div className="space-y-3 pt-3 border-t border-zinc-100">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Navigation Menu Links (
                    {((editingSection.content.navLinks as any[]) || []).length}
                    )
                  </label>
                  <p className="text-[10px] text-zinc-400">Manage links, anchors, and dropdown submenus</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const fallbackPageLinks = config.pages.map((p) => ({
                      id: `nav_${p.id}`,
                      label: p.title,
                      href: `page:${p.id}`,
                    }));
                    const currentLinks = (editingSection.content.navLinks as any[]) || fallbackPageLinks;
                    const newLink = {
                      id: `nav_${Date.now()}`,
                      label: "New Link",
                      href: `page:${config.pages[0]?.id || "home"}`,
                      children: [],
                    };
                    updateSection(editingSection.id, {
                      content: { ...editingSection.content, navLinks: [...currentLinks, newLink] },
                    });
                  }}
                  className="rounded-lg bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#E23744] transition shadow-2xs"
                >
                  + Add Link
                </button>
              </div>

              {/* Navigation Items List */}
              <div className="space-y-2.5">
                {(((editingSection.content.navLinks as any[]) ||
                  config.pages.map((p) => ({
                    id: `nav_${p.id}`,
                    label: p.title,
                    href: `page:${p.id}`,
                  })))).map((link: any, linkIdx: number, allLinks: any[]) => {
                  const isSubmenuOpen = expandedSubmenuId === link.id;
                  const children = link.children || [];

                  return (
                    <div key={link.id || linkIdx} className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-2.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                          Link #{linkIdx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={linkIdx === 0}
                            onClick={() => {
                              const next = [...allLinks];
                              const temp = next[linkIdx];
                              next[linkIdx] = next[linkIdx - 1];
                              next[linkIdx - 1] = temp;
                              updateSection(editingSection.id, {
                                content: { ...editingSection.content, navLinks: next },
                              });
                            }}
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-200 disabled:opacity-20 text-xs"
                            title="Move Up"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            disabled={linkIdx === allLinks.length - 1}
                            onClick={() => {
                              const next = [...allLinks];
                              const temp = next[linkIdx];
                              next[linkIdx] = next[linkIdx + 1];
                              next[linkIdx + 1] = temp;
                              updateSection(editingSection.id, {
                                content: { ...editingSection.content, navLinks: next },
                              });
                            }}
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-200 disabled:opacity-20 text-xs"
                            title="Move Down"
                          >
                            ▼
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const next = allLinks.filter((_, i) => i !== linkIdx);
                              updateSection(editingSection.id, {
                                content: { ...editingSection.content, navLinks: next },
                              });
                            }}
                            className="rounded p-1 text-red-400 hover:bg-red-50 hover:text-red-600 transition"
                            title="Delete Link"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      {/* Label and Destination */}
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-zinc-600">Label</label>
                          <input
                            type="text"
                            value={link.label}
                            onChange={(e) => {
                              const next = [...allLinks];
                              next[linkIdx] = { ...next[linkIdx], label: e.target.value };
                              updateSection(editingSection.id, {
                                content: { ...editingSection.content, navLinks: next },
                              });
                            }}
                            className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-zinc-600">Destination</label>
                          <select
                            value={link.href}
                            onChange={(e) => {
                              const next = [...allLinks];
                              next[linkIdx] = { ...next[linkIdx], href: e.target.value };
                              updateSection(editingSection.id, {
                                content: { ...editingSection.content, navLinks: next },
                              });
                            }}
                            className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-1.5 py-1 text-xs font-bold text-zinc-800"
                          >
                            <optgroup label="Website Pages">
                              {config.pages.map((p) => (
                                <option key={p.id} value={`page:${p.id}`}>
                                  Page: {p.title}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="Section Anchors">
                              <option value="#hero">Anchor: #hero</option>
                              <option value="#catalog">Anchor: #catalog (Products)</option>
                              <option value="#about">Anchor: #about (Story)</option>
                              <option value="#reviews">Anchor: #reviews (Reviews)</option>
                              <option value="#contact">Anchor: #contact (Contact)</option>
                            </optgroup>
                            <optgroup label="External or Custom">
                              <option value="/">Home (/)</option>
                              <option value="https://">External URL</option>
                            </optgroup>
                          </select>
                        </div>
                      </div>

                      {/* Dropdown Submenu items accordion */}
                      <div className="pt-1 border-t border-zinc-200/50">
                        <button
                          type="button"
                          onClick={() => setExpandedSubmenuId(isSubmenuOpen ? null : link.id)}
                          className="w-full flex items-center justify-between text-[10px] font-bold text-zinc-600 hover:text-zinc-900 py-0.5"
                        >
                          <span className="flex items-center gap-1">
                            <span>Dropdown Submenu ({children.length})</span>
                            {children.length > 0 ? (
                              <span className="rounded bg-zinc-200 px-1 text-[9px] font-bold text-zinc-700">Active</span>
                            ) : null}
                          </span>
                          <span className="text-zinc-400 font-mono">{isSubmenuOpen ? "▲" : "▼"}</span>
                        </button>

                        {isSubmenuOpen && (
                          <div className="mt-2 space-y-2 pl-2 border-l-2 border-zinc-300">
                            {children.map((child: any, cIdx: number) => (
                              <div key={child.id || cIdx} className="flex items-center gap-1.5 bg-white p-1.5 rounded-lg border border-zinc-200">
                                <input
                                  type="text"
                                  value={child.label}
                                  placeholder="Sub-item name"
                                  onChange={(e) => {
                                    const next = [...allLinks];
                                    const nextChildren = [...(next[linkIdx].children || [])];
                                    nextChildren[cIdx] = { ...nextChildren[cIdx], label: e.target.value };
                                    next[linkIdx] = { ...next[linkIdx], children: nextChildren };
                                    updateSection(editingSection.id, {
                                      content: { ...editingSection.content, navLinks: next },
                                    });
                                  }}
                                  className="w-1/2 rounded border border-zinc-200 px-1.5 py-0.5 text-[11px] text-zinc-900"
                                />
                                <input
                                  type="text"
                                  value={child.href}
                                  placeholder="#section or url"
                                  onChange={(e) => {
                                    const next = [...allLinks];
                                    const nextChildren = [...(next[linkIdx].children || [])];
                                    nextChildren[cIdx] = { ...nextChildren[cIdx], href: e.target.value };
                                    next[linkIdx] = { ...next[linkIdx], children: nextChildren };
                                    updateSection(editingSection.id, {
                                      content: { ...editingSection.content, navLinks: next },
                                    });
                                  }}
                                  className="w-1/2 rounded border border-zinc-200 px-1.5 py-0.5 text-[11px] text-zinc-900"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = [...allLinks];
                                    const nextChildren = (next[linkIdx].children || []).filter((_: any, i: number) => i !== cIdx);
                                    next[linkIdx] = { ...next[linkIdx], children: nextChildren };
                                    updateSection(editingSection.id, {
                                      content: { ...editingSection.content, navLinks: next },
                                    });
                                  }}
                                  className="text-red-400 hover:text-red-600 px-1 text-xs"
                                >
                                  ×
                                </button>
                              </div>
                            ))}

                            <button
                              type="button"
                              onClick={() => {
                                const next = [...allLinks];
                                const currentChildren = next[linkIdx].children || [];
                                next[linkIdx] = {
                                  ...next[linkIdx],
                                  children: [
                                    ...currentChildren,
                                    {
                                      id: `sub_${Date.now()}`,
                                      label: "Sub Item",
                                      href: "#catalog",
                                    },
                                  ],
                                };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, navLinks: next },
                                });
                              }}
                              className="text-[10px] font-bold text-zinc-700 hover:text-[#E23744] inline-flex items-center gap-1"
                            >
                              <span>+ Add Sub-item</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Header Actions & Concierge Toggles */}
            <div className="space-y-3 pt-3 border-t border-zinc-100">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Header Action Controls</label>

              <div className="space-y-2">
                {[
                  {
                    key: "showCart",
                    label: "Shopping Bag Drawer Button",
                    desc: "Interactive bag drawer with item count badge",
                    val: editingSection.content.showCart ?? true,
                  },
                  {
                    key: "showWhatsApp",
                    label: "WhatsApp Order Button",
                    desc: "Direct concierge chat with store phone number",
                    val: editingSection.content.showWhatsApp ?? true,
                  },
                  {
                    key: "showCall",
                    label: "Direct Phone Call Button",
                    desc: "One-click dialing for customer inquiries",
                    val: editingSection.content.showCall ?? true,
                  },
                  {
                    key: "showSearch",
                    label: "Search Icon / Bar",
                    desc: "Instant product filter & search trigger",
                    val: editingSection.content.showSearch ?? false,
                  },
                ].map((act) => (
                  <div key={act.key} className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-2.5">
                    <div>
                      <p className="text-xs font-bold text-zinc-900">{act.label}</p>
                      <p className="text-[10px] text-zinc-500">{act.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateSection(editingSection.id, {
                          content: { ...editingSection.content, [act.key]: !act.val },
                        })
                      }
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
                        act.val ? "bg-zinc-900" : "bg-zinc-200"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                          act.val ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>

              {/* Primary CTA Button */}
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-900">Custom CTA Button</span>
                  <input
                    type="checkbox"
                    checked={Boolean(editingSection.content.customFields?.hasPrimaryCta)}
                    onChange={(e) =>
                      updateSection(editingSection.id, {
                        content: {
                          ...editingSection.content,
                          customFields: {
                            ...editingSection.content.customFields,
                            hasPrimaryCta: e.target.checked,
                            primaryCta: e.target.checked
                              ? { label: "Order Online", href: "#catalog" }
                              : undefined,
                          },
                        },
                      })
                    }
                    className="h-4 w-4 rounded accent-[#E23744]"
                  />
                </div>

                {editingSection.content.customFields?.hasPrimaryCta ? (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <label className="text-[10px] font-bold text-zinc-600">Button Label</label>
                      <input
                        type="text"
                        value={(editingSection.content.customFields?.primaryCta as any)?.label || "Order Online"}
                        onChange={(e) =>
                          updateSection(editingSection.id, {
                            content: {
                              ...editingSection.content,
                              customFields: {
                                ...editingSection.content.customFields,
                                primaryCta: {
                                  ...((editingSection.content.customFields?.primaryCta as any) || {}),
                                  label: e.target.value,
                                },
                              },
                            },
                          })
                        }
                        className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-zinc-600">Action / Link</label>
                      <input
                        type="text"
                        value={(editingSection.content.customFields?.primaryCta as any)?.href || "#catalog"}
                        onChange={(e) =>
                          updateSection(editingSection.id, {
                            content: {
                              ...editingSection.content,
                              customFields: {
                                ...editingSection.content.customFields,
                                primaryCta: {
                                  ...((editingSection.content.customFields?.primaryCta as any) || {}),
                                  href: e.target.value,
                                },
                              },
                            },
                          })
                        }
                        className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                      />
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Sticky Header Positioning */}
              <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-2.5">
                <div>
                  <p className="text-xs font-bold text-zinc-900">Sticky Navigation Bar</p>
                  <p className="text-[10px] text-zinc-500">Sticks to top of screen as user scrolls</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateSection(editingSection.id, {
                      styles: { ...editingSection.styles, sticky: !(editingSection.styles.sticky ?? true) },
                    })
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
                    (editingSection.styles.sticky ?? true) ? "bg-zinc-900" : "bg-zinc-200"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                      (editingSection.styles.sticky ?? true) ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Responsive & Mobile Experience */}
              {(() => {
                const resp = (editingSection.content.responsiveHeader ||
                  (editingSection.content.customFields?.responsiveHeader as any) ||
                  {}) as any;
                const updateResp = (patch: any) => {
                  const updatedResp = { ...resp, ...patch };
                  updateSection(editingSection.id, {
                    content: {
                      ...editingSection.content,
                      responsiveHeader: updatedResp,
                      customFields: {
                        ...editingSection.content.customFields,
                        responsiveHeader: updatedResp,
                      },
                    },
                  });
                };

                return (
                  <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-zinc-900 text-white">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-wide text-zinc-800">
                          Mobile & Responsive Settings
                        </h4>
                        <p className="text-[10px] text-zinc-500">Fine-tune mobile drawer, logo and navigation</p>
                      </div>
                    </div>

                    {/* Hide Desktop Nav Toggle */}
                    <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-2.5">
                      <div>
                        <p className="text-xs font-bold text-zinc-900">Hide Desktop Navigation Links</p>
                        <p className="text-[10px] text-zinc-500">Replaces desktop links with hamburger menu</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateResp({ hideDesktopNav: !resp.hideDesktopNav })}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
                          resp.hideDesktopNav ? "bg-[#E23744]" : "bg-zinc-200"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                            resp.hideDesktopNav ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>

                    {/* Mobile Drawer Direction */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-zinc-600">Mobile Drawer Style / Direction</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: "top", label: "Dropdown", desc: "Top Down" },
                          { id: "left", label: "Left Drawer", desc: "Slide Left" },
                          { id: "right", label: "Right Drawer", desc: "Slide Right" },
                        ].map((dir) => {
                          const currentDir = resp.drawerDirection || "top";
                          const isSelected = currentDir === dir.id;
                          return (
                            <button
                              key={dir.id}
                              type="button"
                              onClick={() => updateResp({ drawerDirection: dir.id })}
                              className={`rounded-xl border p-2 text-center transition ${
                                isSelected
                                  ? "border-[#E23744] bg-[#FEF2F2] text-[#E23744] shadow-2xs"
                                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                              }`}
                            >
                              <span className="block text-[11px] font-bold leading-tight">{dir.label}</span>
                              <span className="block text-[9px] text-zinc-400 mt-0.5">{dir.desc}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Mobile Logo Presentation */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-zinc-600">Mobile Logo Display</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { id: "full", label: "Full Logo / Text", desc: "Shows full logo" },
                          { id: "monogram", label: "Compact Monogram", desc: "Single letter badge" },
                        ].map((mode) => {
                          const currentMode = resp.mobileLogoMode || "full";
                          const isSelected = currentMode === mode.id;
                          return (
                            <button
                              key={mode.id}
                              type="button"
                              onClick={() => updateResp({ mobileLogoMode: mode.id })}
                              className={`rounded-xl border p-2 text-center transition ${
                                isSelected
                                  ? "border-[#E23744] bg-[#FEF2F2] text-[#E23744] shadow-2xs"
                                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                              }`}
                            >
                              <span className="block text-[11px] font-bold leading-tight">{mode.label}</span>
                              <span className="block text-[9px] text-zinc-400 mt-0.5">{mode.desc}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Mobile Logo Width Slider */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold text-zinc-600">Mobile Logo Max Width</label>
                        <span className="text-[10px] font-mono text-zinc-500">
                          {resp.mobileLogoWidth || 100}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min="40"
                        max="180"
                        step="5"
                        value={resp.mobileLogoWidth || 100}
                        onChange={(e) => updateResp({ mobileLogoWidth: Number(e.target.value) })}
                        className="w-full accent-[#E23744] h-1.5 bg-zinc-200 rounded-lg cursor-pointer"
                      />
                    </div>

                    {/* Mobile Menu Layout */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-zinc-600">Mobile Navigation Layout</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: "stack", label: "Stacked List", desc: "Full width list" },
                          { id: "pills", label: "Pill Tags", desc: "Compact chips" },
                          { id: "grid", label: "2-Col Grid", desc: "Tile cards" },
                        ].map((lay) => {
                          const currentLayout = resp.mobileLayout || "stack";
                          const isSelected = currentLayout === lay.id;
                          return (
                            <button
                              key={lay.id}
                              type="button"
                              onClick={() => updateResp({ mobileLayout: lay.id })}
                              className={`rounded-xl border p-2 text-center transition ${
                                isSelected
                                  ? "border-[#E23744] bg-[#FEF2F2] text-[#E23744] shadow-2xs"
                                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                              }`}
                            >
                              <span className="block text-[11px] font-bold leading-tight">{lay.label}</span>
                              <span className="block text-[9px] text-zinc-400 mt-0.5">{lay.desc}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Mobile Dropdown Behavior */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-zinc-600">Mobile Submenu Behavior</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { id: "accordion", label: "Accordion", desc: "Tap to expand/collapse" },
                          { id: "nested", label: "Always Expanded", desc: "Visible sub-links" },
                        ].map((dp) => {
                          const currentMode = resp.mobileDropdownMode || "accordion";
                          const isSelected = currentMode === dp.id;
                          return (
                            <button
                              key={dp.id}
                              type="button"
                              onClick={() => updateResp({ mobileDropdownMode: dp.id })}
                              className={`rounded-xl border p-2 text-center transition ${
                                isSelected
                                  ? "border-[#E23744] bg-[#FEF2F2] text-[#E23744] shadow-2xs"
                                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                              }`}
                            >
                              <span className="block text-[11px] font-bold leading-tight">{dp.label}</span>
                              <span className="block text-[9px] text-zinc-400 mt-0.5">{dp.desc}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Mobile Action Buttons Toggles */}
                    <div className="space-y-1.5 pt-1 border-t border-zinc-200/60">
                      <label className="text-[10px] font-bold text-zinc-600 uppercase tracking-wide">
                        Mobile Top Bar Actions
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { key: "showMobileBag", label: "Shopping Bag", defaultVal: true },
                          { key: "showMobileWhatsApp", label: "WhatsApp", defaultVal: true },
                          { key: "showMobileCall", label: "Call Store", defaultVal: false },
                          { key: "showMobileSearch", label: "Search Icon", defaultVal: false },
                        ].map((act) => {
                          const isEnabled = resp[act.key] !== undefined ? Boolean(resp[act.key]) : act.defaultVal;
                          return (
                            <button
                              key={act.key}
                              type="button"
                              onClick={() => updateResp({ [act.key]: !isEnabled })}
                              className={`flex items-center justify-between p-2 rounded-xl border text-xs font-bold transition ${
                                isEnabled
                                  ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                                  : "border-zinc-200 bg-white text-zinc-400 hover:text-zinc-600"
                              }`}
                            >
                              <span>{act.label}</span>
                              <span className={`h-2 w-2 rounded-full ${isEnabled ? "bg-emerald-600" : "bg-zinc-300"}`} />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Mobile Floating Sticky Bottom Action Bar */}
                    <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-2.5">
                      <div>
                        <p className="text-xs font-bold text-zinc-900">Floating Mobile Bottom Bar</p>
                        <p className="text-[10px] text-zinc-500">Fixed conversion bar at bottom with WhatsApp & Bag</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateResp({ mobileStickyBottomBar: !resp.mobileStickyBottomBar })}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
                          resp.mobileStickyBottomBar ? "bg-[#E23744]" : "bg-zinc-200"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                            resp.mobileStickyBottomBar ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* SUB-TAB 1: CONTENT FOR NON-HEADER SECTIONS */}
        {activeTab === "content" && !isHeader && (
          <div className="space-y-4">
            {/* Eyebrow / Badge */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-zinc-700">Eyebrow / Badge Tagline</label>
              <input
                type="text"
                value={editingSection.content.badge || ""}
                onChange={(e) =>
                  updateSection(editingSection.id, {
                    content: { ...editingSection.content, badge: e.target.value },
                  })
                }
                placeholder="e.g. DELIVERED FRESH TODAY / BEST SELLER"
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:outline-none focus:border-[#E23744]"
              />
            </div>

            {/* Main Headline */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-zinc-700">Main Headline</label>
              <textarea
                rows={2}
                value={editingSection.content.heading || ""}
                onChange={(e) =>
                  updateSection(editingSection.id, {
                    content: { ...editingSection.content, heading: e.target.value },
                  })
                }
                placeholder="Section Headline"
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-900 focus:outline-none focus:border-[#E23744]"
              />
            </div>

            {/* Subheading / Description */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-zinc-700">Subheading / Description</label>
              <textarea
                rows={3}
                value={editingSection.content.subheading || ""}
                onChange={(e) =>
                  updateSection(editingSection.id, {
                    content: { ...editingSection.content, subheading: e.target.value },
                  })
                }
                placeholder="Supporting description or story"
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:outline-none focus:border-[#E23744]"
              />
            </div>

            {/* Main Media Upload */}
            <div className="space-y-1.5 pt-2 border-t border-zinc-100">
              <label className="text-[11px] font-bold text-zinc-700">Section Media Asset</label>
              <ImageUploadPicker
                value={editingSection.content.mediaUrl || ""}
                onChange={(url) =>
                  updateSection(editingSection.id, {
                    content: { ...editingSection.content, mediaUrl: url },
                  })
                }
                label="Choose Section Media"
              />
            </div>

            {/* HERO SLIDER SPECIFIC CONTROLS */}
            {editingSection.typeKey === "hero_slider" ? (
              <div className="space-y-4 pt-3 border-t border-zinc-100">
                {/* 1. Slide Auto-Play Timer */}
                <div className="rounded-2xl border border-zinc-200 bg-zinc-50/80 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-zinc-800 flex items-center gap-1.5">
                      <span>⏱️</span>
                      <span>Slide Auto-Play Timer</span>
                    </label>
                    <span className="text-[10px] font-mono font-bold text-zinc-500">
                      {editingSection.content.customFields?.slideIntervalSec === 0
                        ? "Manual Swipe"
                        : `${editingSection.content.customFields?.slideIntervalSec ?? 5}s Auto`}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { label: "Manual", val: 0 },
                      { label: "3 Sec", val: 3 },
                      { label: "5 Sec", val: 5 },
                      { label: "7 Sec", val: 7 },
                    ].map((opt) => {
                      const currentVal = editingSection.content.customFields?.slideIntervalSec ?? 5;
                      const isSelected = Number(currentVal) === opt.val;
                      return (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() =>
                            updateSection(editingSection.id, {
                              content: {
                                ...editingSection.content,
                                customFields: {
                                  ...editingSection.content.customFields,
                                  slideIntervalSec: opt.val,
                                },
                              },
                            })
                          }
                          className={`py-1.5 text-[10px] font-bold rounded-xl border transition ${
                            isSelected
                              ? "bg-zinc-900 text-white border-zinc-900 shadow-xs"
                              : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Dark Contrast Overlay */}
                  <div className="pt-2 border-t border-zinc-200/60">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-bold text-zinc-700">Slide Dark Contrast Overlay</label>
                      <span className="text-[10px] font-mono text-zinc-500">
                        {Math.round(Number(editingSection.content.customFields?.overlayOpacity ?? 0.45) * 100)}%
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { label: "Soft 25%", val: 0.25 },
                        { label: "Med 45%", val: 0.45 },
                        { label: "Dark 65%", val: 0.65 },
                        { label: "Deep 85%", val: 0.85 },
                      ].map((opt) => {
                        const currentVal = Number(editingSection.content.customFields?.overlayOpacity ?? 0.45);
                        const isSelected = Math.abs(currentVal - opt.val) < 0.05;
                        return (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() =>
                              updateSection(editingSection.id, {
                                content: {
                                  ...editingSection.content,
                                  customFields: {
                                    ...editingSection.content.customFields,
                                    overlayOpacity: opt.val,
                                  },
                                },
                              })
                            }
                            className={`py-1 text-[10px] font-bold rounded-lg border transition ${
                              isSelected
                                ? "bg-zinc-900 text-white border-zinc-900"
                                : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 2. Slide Deck Manager */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-zinc-900 flex items-center gap-1.5">
                        <span>🎞️</span>
                        <span>Carousel Slides ({items.length})</span>
                      </label>
                      <p className="text-[10px] text-zinc-500">Add, reorder, and customize each slide</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const newSlide = {
                          title: `Slide #${items.length + 1} Headline`,
                          subtitle: "Supporting description or festival promotion detail.",
                          badge: "LIMITED COLLECTION",
                          bgType: "gradient",
                          bgColor: "#18181b",
                          bgGradient: "linear-gradient(135deg, #09090b 0%, #1e1b4b 100%)",
                          image: "",
                          overlayOpacity: 0.45,
                          ctaText: "Explore Collection",
                          ctaUrl: "#catalogue",
                          secondaryCtaText: "Visit Stall",
                          secondaryCtaUrl: "#about",
                        };
                        updateSection(editingSection.id, {
                          content: { ...editingSection.content, items: [...items, newSlide] },
                        });
                      }}
                      className="rounded-xl bg-[#E23744] hover:bg-[#c92a36] px-3 py-1.5 text-xs font-bold text-white transition shadow-xs flex items-center gap-1 cursor-pointer"
                    >
                      <span>+ Add Slide</span>
                    </button>
                  </div>

                  {items.length === 0 ? (
                    <div className="rounded-2xl border-2 border-dashed border-zinc-300 p-6 text-center space-y-3 bg-zinc-50/50">
                      <span className="text-3xl">🎠</span>
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-zinc-800">No Custom Slides Yet</p>
                        <p className="text-[11px] text-zinc-500">
                          Currently showing default presentation slides. Click below to add your custom slides.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const demoSlides = [
                            {
                              title: "Artisanal Crafted Creations",
                              subtitle: "Handmade heritage, ethically sourced materials and timeless luxury.",
                              badge: "LIMITED FESTIVAL COLLECTION",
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
                              image: "/media/clothing.jpg",
                              ctaText: "Shop Festival Offers",
                              ctaUrl: "#catalogue",
                              secondaryCtaText: "WhatsApp Order",
                              secondaryCtaUrl: "https://wa.me",
                            },
                          ];
                          updateSection(editingSection.id, {
                            content: { ...editingSection.content, items: demoSlides },
                          });
                        }}
                        className="rounded-xl bg-zinc-900 hover:bg-black text-white px-4 py-2 text-xs font-bold transition shadow-xs cursor-pointer"
                      >
                        Load 2 Editable Slides
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {items.map((item, idx) => (
                        <div key={idx} className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-3.5 space-y-3 shadow-2xs">
                          {/* Slide Header */}
                          <div className="flex items-center justify-between pb-2 border-b border-zinc-200/80">
                            <div className="flex items-center gap-2">
                              <span className="rounded-md bg-zinc-900 px-2 py-0.5 text-[10px] font-mono font-bold text-white">
                                Slide #{idx + 1}
                              </span>
                              <span className="text-xs font-bold text-zinc-800 truncate max-w-[150px]">
                                {String(item.title || item.heading || "Untitled Slide")}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveContentItem(editingSection.id, idx, "up")}
                                className="rounded p-1 text-zinc-500 hover:bg-zinc-200 disabled:opacity-20 transition"
                                title="Move slide up"
                              >
                                ▲
                              </button>
                              <button
                                type="button"
                                disabled={idx === items.length - 1}
                                onClick={() => moveContentItem(editingSection.id, idx, "down")}
                                className="rounded p-1 text-zinc-500 hover:bg-zinc-200 disabled:opacity-20 transition"
                                title="Move slide down"
                              >
                                ▼
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...items];
                                  next.splice(idx, 1);
                                  updateSection(editingSection.id, {
                                    content: { ...editingSection.content, items: next },
                                  });
                                }}
                                className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 transition"
                                title="Delete slide"
                              >
                                🗑️
                              </button>
                            </div>
                          </div>

                          {/* Slide Background Mode Controls (Image / Color / Gradient) */}
                          {(() => {
                            const slideBgType = (item.bgType === "color" || item.bgType === "gradient" || item.bgType === "image")
                              ? item.bgType
                              : (item.bgColor && !item.image ? "color" : item.bgGradient && !item.image ? "gradient" : item.image ? "image" : "gradient");
                            const slideBgColor = String(item.bgColor || "#18181b");
                            const slideBgGradient = String(item.bgGradient || "linear-gradient(135deg, #09090b 0%, #1e1b4b 100%)");

                            const GRADIENT_PRESETS = [
                              { name: "🌌 Obsidian Night", gradient: "linear-gradient(135deg, #09090b 0%, #1e1b4b 100%)" },
                              { name: "🌅 Crimson Sunset", gradient: "linear-gradient(135deg, #831843 0%, #dc2626 50%, #ea580c 100%)" },
                              { name: "💎 Royal Sapphire", gradient: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #3b82f6 100%)" },
                              { name: "🌲 Forest Emerald", gradient: "linear-gradient(135deg, #022c22 0%, #065f46 50%, #059669 100%)" },
                              { name: "👑 Gold & Onyx", gradient: "linear-gradient(135deg, #1c1917 0%, #78350f 50%, #d97706 100%)" },
                              { name: "🔮 Mystic Plum", gradient: "linear-gradient(135deg, #3b0764 0%, #6b21a8 50%, #db2777 100%)" },
                            ];

                            const COLOR_SWATCHES = [
                              { name: "Obsidian", color: "#09090b" },
                              { name: "Charcoal", color: "#18181b" },
                              { name: "Crimson", color: "#991b1b" },
                              { name: "Burgundy", color: "#4c0519" },
                              { name: "Emerald", color: "#064e3b" },
                              { name: "Navy", color: "#0f172a" },
                              { name: "Indigo", color: "#1e1b4b" },
                              { name: "Terracotta", color: "#7c2d12" },
                              { name: "Amber", color: "#78350f" },
                              { name: "Plum", color: "#3b0764" },
                            ];

                            return (
                              <div className="space-y-2 rounded-2xl border border-zinc-200 bg-white p-3 shadow-2xs">
                                <div className="flex items-center justify-between">
                                  <label className="text-[11px] font-bold text-zinc-800">
                                    Slide Background #{idx + 1}
                                  </label>
                                  <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600">
                                    {slideBgType}
                                  </span>
                                </div>

                                {/* Background Type Selector Pills */}
                                <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-xl text-center border border-zinc-200">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...items];
                                      next[idx] = { ...next[idx], bgType: "image" };
                                      updateSection(editingSection.id, {
                                        content: { ...editingSection.content, items: next },
                                      });
                                    }}
                                    className={`py-1 text-[10px] font-bold rounded-lg transition cursor-pointer ${
                                      slideBgType === "image"
                                        ? "bg-white text-zinc-900 shadow-xs"
                                        : "text-zinc-500 hover:text-zinc-900"
                                    }`}
                                  >
                                    🖼️ Image
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...items];
                                      next[idx] = { ...next[idx], bgType: "color", bgColor: slideBgColor, image: "" };
                                      updateSection(editingSection.id, {
                                        content: { ...editingSection.content, items: next },
                                      });
                                    }}
                                    className={`py-1 text-[10px] font-bold rounded-lg transition cursor-pointer ${
                                      slideBgType === "color"
                                        ? "bg-white text-zinc-900 shadow-xs"
                                        : "text-zinc-500 hover:text-zinc-900"
                                    }`}
                                  >
                                    🎨 Solid Color
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...items];
                                      next[idx] = { ...next[idx], bgType: "gradient", bgGradient: slideBgGradient, image: "" };
                                      updateSection(editingSection.id, {
                                        content: { ...editingSection.content, items: next },
                                      });
                                    }}
                                    className={`py-1 text-[10px] font-bold rounded-lg transition cursor-pointer ${
                                      slideBgType === "gradient"
                                        ? "bg-white text-zinc-900 shadow-xs"
                                        : "text-zinc-500 hover:text-zinc-900"
                                    }`}
                                  >
                                    🌈 Gradient
                                  </button>
                                </div>

                                {/* OPTION 1: IMAGE BACKGROUND */}
                                {slideBgType === "image" && (
                                  <div className="space-y-2 pt-1">
                                    <ImageUploadPicker
                                      value={String(item.image || item.mediaUrl || item.bgImage || "")}
                                      onChange={(url) => {
                                        const next = [...items];
                                        next[idx] = {
                                          ...next[idx],
                                          bgType: "image",
                                          image: url,
                                          mediaUrl: url,
                                          bgImage: url,
                                        };
                                        updateSection(editingSection.id, {
                                          content: { ...editingSection.content, items: next },
                                        });
                                      }}
                                      label={`Choose Image for Slide #${idx + 1}`}
                                      helperText="Upload from your computer, choose from Store Gallery, or paste an image URL."
                                    />

                                    {/* Typography Dark Overlay Opacity Slider */}
                                    <div className="pt-1.5 border-t border-zinc-100">
                                      <div className="flex items-center justify-between text-[10px] font-bold text-zinc-600 mb-1">
                                        <span>Image Overlay Contrast</span>
                                        <span className="font-mono text-zinc-800">
                                          {Math.round(Number(item.overlayOpacity ?? 0.45) * 100)}%
                                        </span>
                                      </div>
                                      <input
                                        type="range"
                                        min={0.1}
                                        max={0.9}
                                        step={0.05}
                                        value={Number(item.overlayOpacity ?? 0.45)}
                                        onChange={(e) => {
                                          const next = [...items];
                                          next[idx] = { ...next[idx], overlayOpacity: parseFloat(e.target.value) };
                                          updateSection(editingSection.id, {
                                            content: { ...editingSection.content, items: next },
                                          });
                                        }}
                                        className="w-full h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-[#E23744]"
                                      />
                                    </div>
                                  </div>
                                )}

                                {/* OPTION 2: SOLID BACKGROUND COLOR */}
                                {slideBgType === "color" && (
                                  <div className="space-y-2.5 pt-1">
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="color"
                                        value={slideBgColor}
                                        onChange={(e) => {
                                          const next = [...items];
                                          next[idx] = {
                                            ...next[idx],
                                            bgType: "color",
                                            bgColor: e.target.value,
                                            image: "",
                                          };
                                          updateSection(editingSection.id, {
                                            content: { ...editingSection.content, items: next },
                                          });
                                        }}
                                        className="w-9 h-9 rounded-xl border border-zinc-200 cursor-pointer p-0.5 bg-white shadow-2xs shrink-0"
                                      />
                                      <div className="flex-1">
                                        <input
                                          type="text"
                                          value={slideBgColor}
                                          onChange={(e) => {
                                            const next = [...items];
                                            next[idx] = {
                                              ...next[idx],
                                              bgType: "color",
                                              bgColor: e.target.value,
                                              image: "",
                                            };
                                            updateSection(editingSection.id, {
                                              content: { ...editingSection.content, items: next },
                                            });
                                          }}
                                          placeholder="#18181b"
                                          className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-mono text-zinc-900"
                                        />
                                      </div>
                                      <div
                                        className="w-9 h-9 rounded-xl border border-zinc-300 shadow-inner shrink-0"
                                        style={{ backgroundColor: slideBgColor }}
                                      />
                                    </div>

                                    {/* Swatches */}
                                    <div>
                                      <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                                        Curated Color Palette:
                                      </span>
                                      <div className="flex flex-wrap gap-1.5">
                                        {COLOR_SWATCHES.map((swatch) => (
                                          <button
                                            key={swatch.color}
                                            type="button"
                                            onClick={() => {
                                              const next = [...items];
                                              next[idx] = {
                                                ...next[idx],
                                                bgType: "color",
                                                bgColor: swatch.color,
                                                image: "",
                                              };
                                              updateSection(editingSection.id, {
                                                content: { ...editingSection.content, items: next },
                                              });
                                            }}
                                            title={swatch.name}
                                            className={`w-6 h-6 rounded-lg border transition shadow-2xs cursor-pointer ${
                                              slideBgColor.toLowerCase() === swatch.color.toLowerCase()
                                                ? "ring-2 ring-[#E23744] scale-110"
                                                : "border-zinc-300 hover:scale-105"
                                            }`}
                                            style={{ backgroundColor: swatch.color }}
                                          />
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* OPTION 3: GRADIENT BACKGROUND */}
                                {slideBgType === "gradient" && (
                                  <div className="space-y-2.5 pt-1">
                                    {/* Live Gradient Preview Strip */}
                                    <div
                                      className="h-10 w-full rounded-xl border border-zinc-300 shadow-inner flex items-center justify-center text-[10px] font-bold text-white drop-shadow-sm"
                                      style={{ background: slideBgGradient }}
                                    >
                                      Slide #{idx + 1} Gradient Preview
                                    </div>

                                    {/* 1-Click Gradient Presets */}
                                    <div>
                                      <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                                        Curated Gradient Presets:
                                      </span>
                                      <div className="grid grid-cols-2 gap-1.5">
                                        {GRADIENT_PRESETS.map((preset) => {
                                          const isSelected = slideBgGradient === preset.gradient;
                                          return (
                                            <button
                                              key={preset.name}
                                              type="button"
                                              onClick={() => {
                                                const next = [...items];
                                                next[idx] = {
                                                  ...next[idx],
                                                  bgType: "gradient",
                                                  bgGradient: preset.gradient,
                                                  image: "",
                                                };
                                                updateSection(editingSection.id, {
                                                  content: { ...editingSection.content, items: next },
                                                });
                                              }}
                                              className={`flex items-center gap-2 p-1.5 rounded-xl border text-left transition cursor-pointer ${
                                                isSelected
                                                  ? "border-[#E23744] ring-2 ring-[#E23744] bg-red-50/30"
                                                  : "border-zinc-200 bg-zinc-50 hover:border-zinc-300"
                                              }`}
                                            >
                                              <div
                                                className="w-5 h-5 rounded-lg border border-black/10 shrink-0"
                                                style={{ background: preset.gradient }}
                                              />
                                              <span className="text-[10px] font-bold text-zinc-800 truncate">
                                                {preset.name}
                                              </span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    {/* Custom Gradient Generator */}
                                    <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-2 space-y-1.5">
                                      <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">
                                        Custom Gradient Generator:
                                      </span>
                                      <div className="flex items-center gap-2">
                                        <div className="flex-1">
                                          <label className="text-[9px] font-bold text-zinc-600 block mb-0.5">Color 1 (From)</label>
                                          <div className="flex items-center gap-1.5">
                                            <input
                                              type="color"
                                              defaultValue="#09090b"
                                              onChange={(e) => {
                                                const fromColor = e.target.value;
                                                const match = slideBgGradient.match(/#([0-9a-fA-F]{3,6})/g) || ["#09090b", "#1e1b4b"];
                                                const toColor = match[1] || "#1e1b4b";
                                                const newGrad = `linear-gradient(135deg, ${fromColor} 0%, ${toColor} 100%)`;
                                                const next = [...items];
                                                next[idx] = { ...next[idx], bgType: "gradient", bgGradient: newGrad, image: "" };
                                                updateSection(editingSection.id, { content: { ...editingSection.content, items: next } });
                                              }}
                                              className="w-7 h-7 rounded-lg border border-zinc-200 cursor-pointer p-0.5 bg-white"
                                            />
                                            <span className="text-[10px] font-mono text-zinc-600">From</span>
                                          </div>
                                        </div>

                                        <div className="flex-1">
                                          <label className="text-[9px] font-bold text-zinc-600 block mb-0.5">Color 2 (To)</label>
                                          <div className="flex items-center gap-1.5">
                                            <input
                                              type="color"
                                              defaultValue="#1e1b4b"
                                              onChange={(e) => {
                                                const toColor = e.target.value;
                                                const match = slideBgGradient.match(/#([0-9a-fA-F]{3,6})/g) || ["#09090b", "#1e1b4b"];
                                                const fromColor = match[0] || "#09090b";
                                                const newGrad = `linear-gradient(135deg, ${fromColor} 0%, ${toColor} 100%)`;
                                                const next = [...items];
                                                next[idx] = { ...next[idx], bgType: "gradient", bgGradient: newGrad, image: "" };
                                                updateSection(editingSection.id, { content: { ...editingSection.content, items: next } });
                                              }}
                                              className="w-7 h-7 rounded-lg border border-zinc-200 cursor-pointer p-0.5 bg-white"
                                            />
                                            <span className="text-[10px] font-mono text-zinc-600">To</span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })()}

                          {/* Slide Eyebrow Badge & Title */}
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[10px] font-bold text-zinc-600">Badge / Tag</label>
                              <input
                                type="text"
                                value={String(item.badge || item.tag || "")}
                                onChange={(e) => {
                                  const next = [...items];
                                  next[idx] = { ...next[idx], badge: e.target.value, tag: e.target.value };
                                  updateSection(editingSection.id, {
                                    content: { ...editingSection.content, items: next },
                                  });
                                }}
                                placeholder="e.g. LIMITED OFFER"
                                className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-zinc-600">Headline</label>
                              <input
                                type="text"
                                value={String(item.title || item.heading || "")}
                                onChange={(e) => {
                                  const next = [...items];
                                  next[idx] = { ...next[idx], title: e.target.value, heading: e.target.value };
                                  updateSection(editingSection.id, {
                                    content: { ...editingSection.content, items: next },
                                  });
                                }}
                                placeholder="Slide Headline"
                                className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs font-bold text-zinc-900"
                              />
                            </div>
                          </div>

                          {/* Slide Description */}
                          <div>
                            <label className="text-[10px] font-bold text-zinc-600">Subtitle / Tagline</label>
                            <textarea
                              rows={2}
                              value={String(item.subtitle || item.description || item.subheading || item.detail || "")}
                              onChange={(e) => {
                                const next = [...items];
                                next[idx] = {
                                  ...next[idx],
                                  subtitle: e.target.value,
                                  description: e.target.value,
                                  subheading: e.target.value,
                                  detail: e.target.value,
                                };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, items: next },
                                });
                              }}
                              placeholder="Supporting description for this slide"
                              className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                            />
                          </div>

                          {/* Slide CTA Button */}
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[10px] font-bold text-zinc-600">Button Label</label>
                              <input
                                type="text"
                                value={String(item.ctaText || item.buttonText || "")}
                                onChange={(e) => {
                                  const next = [...items];
                                  next[idx] = { ...next[idx], ctaText: e.target.value, buttonText: e.target.value };
                                  updateSection(editingSection.id, {
                                    content: { ...editingSection.content, items: next },
                                  });
                                }}
                                placeholder="e.g. Explore Collection"
                                className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold text-zinc-600">Button Link / Action</label>
                              <input
                                type="text"
                                value={String(item.ctaUrl || item.buttonUrl || "")}
                                onChange={(e) => {
                                  const next = [...items];
                                  next[idx] = { ...next[idx], ctaUrl: e.target.value, buttonUrl: e.target.value };
                                  updateSection(editingSection.id, {
                                    content: { ...editingSection.content, items: next },
                                  });
                                }}
                                placeholder="e.g. #catalogue or cart"
                                className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* CARD / MULTI-ITEM MANAGER FOR OTHER SECTIONS */
              <div className="space-y-3 pt-3 border-t border-zinc-100">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                      Content Cards / Items ({items.length})
                    </label>
                    <p className="text-[10px] text-zinc-400">Cards, features, and showcase tiles</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newItem = {
                        title: `Item #${items.length + 1}`,
                        badge: "Featured",
                        detail: "Product specification or feature description",
                        price: "₹1,499",
                        image: "/media/jewellery.jpg",
                      };
                      updateSection(editingSection.id, {
                        content: { ...editingSection.content, items: [...items, newItem] },
                      });
                    }}
                    className="rounded-lg bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#E23744] transition cursor-pointer"
                  >
                    + Add Card
                  </button>
                </div>

                {items.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-200 p-4 text-center space-y-1.5 bg-zinc-50/50">
                    <p className="text-xs font-semibold text-zinc-600">No cards added yet</p>
                    <p className="text-[10px] text-zinc-400">Click &quot;+ Add Card&quot; above to add cards to this section.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {items.map((item, idx) => (
                      <div key={idx} className="rounded-2xl border border-zinc-200 bg-zinc-50/60 p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-zinc-500">Card #{idx + 1}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveContentItem(editingSection.id, idx, "up")}
                              className="rounded p-1 text-zinc-400 hover:bg-zinc-200 disabled:opacity-20 cursor-pointer"
                              title="Move item up"
                            >
                              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                              </svg>
                            </button>
                            <button
                              type="button"
                              disabled={idx === items.length - 1}
                              onClick={() => moveContentItem(editingSection.id, idx, "down")}
                              className="rounded p-1 text-zinc-400 hover:bg-zinc-200 disabled:opacity-20 cursor-pointer"
                              title="Move item down"
                            >
                              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...items];
                                next.splice(idx, 1);
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, items: next },
                                });
                              }}
                              className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                              title="Delete card"
                            >
                              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] font-bold text-zinc-600">Title</label>
                            <input
                              type="text"
                              value={String(item.title || item.name || "")}
                              onChange={(e) => {
                                const next = [...items];
                                next[idx] = { ...next[idx], title: e.target.value, name: e.target.value };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, items: next },
                                });
                              }}
                              className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-zinc-600">Badge / Tag</label>
                            <input
                              type="text"
                              value={String(item.badge || item.tag || "")}
                              onChange={(e) => {
                                const next = [...items];
                                next[idx] = { ...next[idx], badge: e.target.value, tag: e.target.value };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, items: next },
                                });
                              }}
                              className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-zinc-600">Price / Details</label>
                          <input
                            type="text"
                            value={String(item.price || item.detail || item.desc || "")}
                            onChange={(e) => {
                              const next = [...items];
                              next[idx] = { ...next[idx], price: e.target.value, detail: e.target.value, desc: e.target.value };
                              updateSection(editingSection.id, {
                                content: { ...editingSection.content, items: next },
                              });
                            }}
                            className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                          />
                        </div>

                        {/* Card Image */}
                        <div>
                          <label className="text-[10px] font-bold text-zinc-600 mb-1 block">Card Image</label>
                          <ImageUploadPicker
                            value={String(item.image || "")}
                            onChange={(url) => {
                              const next = [...items];
                              next[idx] = { ...next[idx], image: url };
                              updateSection(editingSection.id, {
                                content: { ...editingSection.content, items: next },
                              });
                            }}
                            label="Choose Card Image"
                          />
                        </div>

                        {/* Transfer to another section */}
                        {otherSections.length > 0 && (
                          <div className="pt-1.5 border-t border-zinc-200/60 flex items-center justify-between text-[10px]">
                            <span className="text-zinc-500">Move to Section:</span>
                            <select
                              onChange={(e) => {
                                if (e.target.value) {
                                  transferItemToSection(editingSection.id, e.target.value, idx);
                                }
                              }}
                              defaultValue=""
                              className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-zinc-700"
                            >
                              <option value="" disabled>
                                Select target...
                              </option>
                              {otherSections.map((sec) => (
                                <option key={sec.id} value={sec.id}>
                                  {sec.displayName || sec.content.heading || sec.typeKey}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 2: UNIVERSAL BACKGROUND */}
        {activeTab === "style" && (
          <div className="space-y-4">
            <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Background Style</label>

            {/* Background Type Toggle */}
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-zinc-200 bg-zinc-100 p-1">
              {[
                { id: "color" as const, label: "Color" },
                { id: "gradient" as const, label: "Gradient" },
                { id: "image" as const, label: "Image" },
                { id: "video" as const, label: "Video" },
              ].map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() =>
                    updateSection(editingSection.id, {
                      styles: { ...editingSection.styles, backgroundType: bg.id },
                    })
                  }
                  className={`rounded-lg py-1 text-center text-xs font-bold transition ${
                    editingSection.styles.backgroundType === bg.id
                      ? "bg-white text-zinc-900 shadow-2xs"
                      : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  {bg.label}
                </button>
              ))}
            </div>

            {/* Solid Color */}
            {editingSection.styles.backgroundType === "color" && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-600">Background Color</label>
                    <div className="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 p-1.5">
                      <input
                        type="color"
                        value={editingSection.styles.backgroundColor || "#ffffff"}
                        onChange={(e) =>
                          updateSection(editingSection.id, {
                            styles: { ...editingSection.styles, backgroundColor: e.target.value },
                          })
                        }
                        className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent"
                      />
                      <span className="font-mono text-xs font-bold text-zinc-700">
                        {editingSection.styles.backgroundColor}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-600">Text Color</label>
                    <div className="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 p-1.5">
                      <input
                        type="color"
                        value={editingSection.styles.textColor || "#1C1C1C"}
                        onChange={(e) =>
                          updateSection(editingSection.id, {
                            styles: { ...editingSection.styles, textColor: e.target.value },
                          })
                        }
                        className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent"
                      />
                      <span className="font-mono text-xs font-bold text-zinc-700">
                        {editingSection.styles.textColor}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Gradient */}
            {editingSection.styles.backgroundType === "gradient" && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-600">From Color</label>
                    <div className="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 p-1.5">
                      <input
                        type="color"
                        value={editingSection.styles.gradient?.from || "#1C1C1C"}
                        onChange={(e) =>
                          updateSection(editingSection.id, {
                            styles: {
                              ...editingSection.styles,
                              gradient: {
                                from: e.target.value,
                                to: editingSection.styles.gradient?.to || "#E23744",
                                direction: editingSection.styles.gradient?.direction || "to-r",
                              },
                            },
                          })
                        }
                        className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent"
                      />
                      <span className="font-mono text-xs font-bold text-zinc-700">
                        {editingSection.styles.gradient?.from || "#1C1C1C"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-600">To Color</label>
                    <div className="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 p-1.5">
                      <input
                        type="color"
                        value={editingSection.styles.gradient?.to || "#E23744"}
                        onChange={(e) =>
                          updateSection(editingSection.id, {
                            styles: {
                              ...editingSection.styles,
                              gradient: {
                                from: editingSection.styles.gradient?.from || "#1C1C1C",
                                to: e.target.value,
                                direction: editingSection.styles.gradient?.direction || "to-r",
                              },
                            },
                          })
                        }
                        className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent"
                      />
                      <span className="font-mono text-xs font-bold text-zinc-700">
                        {editingSection.styles.gradient?.to || "#E23744"}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-zinc-600">Direction</label>
                  <div className="mt-1 grid grid-cols-4 gap-1">
                    {[
                      { id: "to-r", label: "Right →" },
                      { id: "to-b", label: "Bottom ↓" },
                      { id: "to-br", label: "Diag ↘" },
                      { id: "to-tr", label: "Diag ↗" },
                    ].map((dir) => (
                      <button
                        key={dir.id}
                        type="button"
                        onClick={() =>
                          updateSection(editingSection.id, {
                            styles: {
                              ...editingSection.styles,
                              gradient: {
                                from: editingSection.styles.gradient?.from || "#1C1C1C",
                                to: editingSection.styles.gradient?.to || "#E23744",
                                direction: dir.id as any,
                              },
                            },
                          })
                        }
                        className={`rounded-lg py-1 text-center text-xs font-bold transition ${
                          editingSection.styles.gradient?.direction === dir.id
                            ? "bg-zinc-900 text-white"
                            : "border border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                        }`}
                      >
                        {dir.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Background Image */}
            {editingSection.styles.backgroundType === "image" && (
              <div className="space-y-3">
                <ImageUploadPicker
                  value={editingSection.styles.backgroundImageUrl || ""}
                  onChange={(url) =>
                    updateSection(editingSection.id, {
                      styles: { ...editingSection.styles, backgroundImageUrl: url },
                    })
                  }
                  label="Choose Background Image"
                />

                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-zinc-700">
                    <span>Dark Overlay</span>
                    <span>{editingSection.styles.backgroundOverlayOpacity ?? 40}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="90"
                    step="5"
                    value={editingSection.styles.backgroundOverlayOpacity ?? 40}
                    onChange={(e) =>
                      updateSection(editingSection.id, {
                        styles: { ...editingSection.styles, backgroundOverlayOpacity: Number(e.target.value) },
                      })
                    }
                    className="w-full mt-1 accent-[#E23744]"
                  />
                </div>
              </div>
            )}

            {/* Video */}
            {editingSection.styles.backgroundType === "video" && (
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-zinc-700">Video Embed URL (MP4 / WebM / YouTube)</label>
                <input
                  type="text"
                  value={editingSection.styles.videoUrl || ""}
                  onChange={(e) =>
                    updateSection(editingSection.id, {
                      styles: { ...editingSection.styles, videoUrl: e.target.value },
                    })
                  }
                  placeholder="https://example.com/video.mp4"
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:outline-none focus:border-[#E23744]"
                />
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 3: LAYOUT & STACKING */}
        {activeTab === "layout" && (
          <div className="space-y-4">
            {/* Element Stacking Order */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Element Stacking Order</label>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: "badge_first", label: "Badge 1st" },
                  { id: "heading_first", label: "Heading 1st" },
                  { id: "cta_first", label: "CTA 1st" },
                ].map((flow) => {
                  const currentFlow = (editingSection.content.customFields?.blockFlow as string) || "badge_first";
                  return (
                    <button
                      key={flow.id}
                      type="button"
                      onClick={() =>
                        updateSection(editingSection.id, {
                          content: {
                            ...editingSection.content,
                            customFields: { ...editingSection.content.customFields, blockFlow: flow.id },
                          },
                        })
                      }
                      className={`rounded-lg py-1.5 text-center text-xs font-bold transition ${
                        currentFlow === flow.id
                          ? "bg-zinc-900 text-white"
                          : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      {flow.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Content Alignment */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">Content Alignment</label>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: "left", label: "Left" },
                  { id: "center", label: "Center" },
                  { id: "right", label: "Right" },
                ].map((align) => (
                  <button
                    key={align.id}
                    type="button"
                    onClick={() =>
                      updateSection(editingSection.id, {
                        styles: { ...editingSection.styles, contentAlign: align.id as any },
                      })
                    }
                    className={`rounded-lg py-1.5 text-center text-xs font-bold transition ${
                      editingSection.styles.contentAlign === align.id
                        ? "bg-zinc-900 text-white"
                        : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                    }`}
                  >
                    {align.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Media Position (Desktop vs Mobile) */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-zinc-900">Media Placement & Order</h4>
                  <p className="text-[10px] text-zinc-500">Position image/video relative to text</p>
                </div>
              </div>

              {/* Desktop Media Placement */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-zinc-600">Desktop & Tablet (Wide Screens)</label>
                  <span className="text-[9px] font-mono text-zinc-400">Side-by-side or stacked</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { id: "left", label: "Left" },
                    { id: "right", label: "Right" },
                    { id: "top", label: "Top" },
                    { id: "bottom", label: "Bottom" },
                  ].map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() =>
                        updateSection(editingSection.id, {
                          styles: { ...editingSection.styles, mediaPosition: pos.id as any },
                        })
                      }
                      className={`rounded-lg py-1.5 text-center text-xs font-bold transition ${
                        (editingSection.styles.mediaPosition || "right") === pos.id
                          ? "bg-zinc-900 text-white shadow-2xs"
                          : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile Media Placement (Independent Override) */}
              <div className="space-y-1 pt-2 border-t border-zinc-200/60">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded bg-amber-100 text-[8px] font-bold text-amber-800">M</span>
                    <label className="text-[10px] font-bold text-zinc-700">Mobile Phone Viewport Override</label>
                  </div>
                  <span className="text-[9px] text-emerald-600 font-bold">Phones Only</span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: "bottom", label: "Under Text", desc: "Text on top" },
                    { id: "top", label: "Above Text", desc: "Media on top" },
                    { id: "hidden", label: "Hide Media", desc: "Text only" },
                  ].map((mPos) => {
                    const currentMobilePos = editingSection.styles.mediaPositionMobile || "bottom";
                    const isSelected = currentMobilePos === mPos.id;
                    return (
                      <button
                        key={mPos.id}
                        type="button"
                        onClick={() =>
                          updateSection(editingSection.id, {
                            styles: {
                              ...editingSection.styles,
                              mediaPositionMobile: mPos.id as any,
                            },
                          })
                        }
                        className={`rounded-xl border p-2 text-center transition ${
                          isSelected
                            ? "border-[#E23744] bg-[#FEF2F2] text-[#E23744] shadow-2xs font-extrabold"
                            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                        }`}
                      >
                        <span className="block text-[11px] font-bold">{mPos.label}</span>
                        <span className="block text-[9px] text-zinc-400 mt-0.5">{mPos.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* FREE-HAND PADDING & SPACING */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-zinc-900">Free-Hand Spacing & Padding</h4>
                  <p className="text-[10px] text-zinc-500">Fine-tune section vertical and horizontal padding</p>
                </div>
              </div>

              {/* Quick Presets */}
              <div className="grid grid-cols-4 gap-1">
                {[
                  { id: "none", label: "0px", top: 0, bottom: 0 },
                  { id: "compact", label: "24px", top: 24, bottom: 24 },
                  { id: "normal", label: "56px", top: 56, bottom: 56 },
                  { id: "spacious", label: "96px", top: 96, bottom: 96 },
                ].map((ps) => (
                  <button
                    key={ps.id}
                    type="button"
                    onClick={() =>
                      updateSection(editingSection.id, {
                        styles: {
                          ...editingSection.styles,
                          paddingY: ps.id as any,
                          customPaddingTop: ps.top,
                          customPaddingBottom: ps.bottom,
                        },
                      })
                    }
                    className="rounded-lg border border-zinc-200 bg-white py-1 text-center text-[10px] font-bold text-zinc-700 hover:bg-zinc-100 transition"
                  >
                    {ps.label}
                  </button>
                ))}
              </div>

              {/* Free-hand Top Padding Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-zinc-600">Top Padding</label>
                  <span className="text-[10px] font-mono text-zinc-500">
                    {editingSection.styles.customPaddingTop ?? (editingSection.styles.paddingY === "none" ? 0 : editingSection.styles.paddingY === "compact" ? 24 : editingSection.styles.paddingY === "spacious" ? 96 : 56)}px
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="160"
                  step="4"
                  value={editingSection.styles.customPaddingTop ?? (editingSection.styles.paddingY === "none" ? 0 : editingSection.styles.paddingY === "compact" ? 24 : editingSection.styles.paddingY === "spacious" ? 96 : 56)}
                  onChange={(e) =>
                    updateSection(editingSection.id, {
                      styles: { ...editingSection.styles, customPaddingTop: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[#E23744] h-1.5 bg-zinc-200 rounded-lg cursor-pointer"
                />
              </div>

              {/* Free-hand Bottom Padding Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-zinc-600">Bottom Padding</label>
                  <span className="text-[10px] font-mono text-zinc-500">
                    {editingSection.styles.customPaddingBottom ?? (editingSection.styles.paddingY === "none" ? 0 : editingSection.styles.paddingY === "compact" ? 24 : editingSection.styles.paddingY === "spacious" ? 96 : 56)}px
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="160"
                  step="4"
                  value={editingSection.styles.customPaddingBottom ?? (editingSection.styles.paddingY === "none" ? 0 : editingSection.styles.paddingY === "compact" ? 24 : editingSection.styles.paddingY === "spacious" ? 96 : 56)}
                  onChange={(e) =>
                    updateSection(editingSection.id, {
                      styles: { ...editingSection.styles, customPaddingBottom: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[#E23744] h-1.5 bg-zinc-200 rounded-lg cursor-pointer"
                />
              </div>

              {/* Free-hand Mobile Specific Padding */}
              <div className="space-y-1 pt-1.5 border-t border-zinc-200/60">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded bg-amber-100 text-[8px] font-bold text-amber-800">M</span>
                    <label className="text-[10px] font-bold text-zinc-700">Mobile Vertical Padding Override</label>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500">
                    {editingSection.styles.mobilePaddingTop ?? 24}px
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="4"
                  value={editingSection.styles.mobilePaddingTop ?? 24}
                  onChange={(e) =>
                    updateSection(editingSection.id, {
                      styles: {
                        ...editingSection.styles,
                        mobilePaddingTop: Number(e.target.value),
                        mobilePaddingBottom: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-amber-600 h-1.5 bg-zinc-200 rounded-lg cursor-pointer"
                />
              </div>
            </div>

            {/* FREE-HAND DIMENSIONS & CONTAINER WIDTH */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-zinc-900">Container Dimensions</h4>
                  <p className="text-[10px] text-zinc-500">Width constraints and minimum height</p>
                </div>
              </div>

              {/* Full Width Toggle */}
              <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-2.5">
                <div>
                  <p className="text-xs font-bold text-zinc-900">Full Edge-to-Edge Width</p>
                  <p className="text-[10px] text-zinc-500">Expands content to 100% of browser window</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateSection(editingSection.id, {
                      styles: { ...editingSection.styles, fullWidth: !editingSection.styles.fullWidth },
                    })
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
                    editingSection.styles.fullWidth ? "bg-zinc-900" : "bg-zinc-200"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out mt-0.5 ml-0.5 ${
                      editingSection.styles.fullWidth ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Max Width Slider */}
              {!editingSection.styles.fullWidth && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-zinc-600">Max Container Width</label>
                    <span className="text-[10px] font-mono text-zinc-500">
                      {editingSection.styles.maxWidthPx || (editingSection.styles.containerWidth === "compact" ? 800 : editingSection.styles.containerWidth === "wide" ? 1440 : 1200)}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min="600"
                    max="1600"
                    step="50"
                    value={editingSection.styles.maxWidthPx || (editingSection.styles.containerWidth === "compact" ? 800 : editingSection.styles.containerWidth === "wide" ? 1440 : 1200)}
                    onChange={(e) =>
                      updateSection(editingSection.id, {
                        styles: { ...editingSection.styles, maxWidthPx: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-[#E23744] h-1.5 bg-zinc-200 rounded-lg cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* BORDERS & CORNER RADIUS */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 space-y-3">
              <h4 className="text-xs font-bold text-zinc-900">Borders & Corner Radius</h4>

              {/* Corner Radius Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-zinc-600">Corner Radius</label>
                  <span className="text-[10px] font-mono text-zinc-500">
                    {editingSection.styles.customBorderRadius ?? 0}px
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="48"
                  step="2"
                  value={editingSection.styles.customBorderRadius ?? 0}
                  onChange={(e) =>
                    updateSection(editingSection.id, {
                      styles: { ...editingSection.styles, customBorderRadius: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-[#E23744] h-1.5 bg-zinc-200 rounded-lg cursor-pointer"
                />
              </div>

              {/* Border Width & Color */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-zinc-600">Border Width</label>
                  <select
                    value={editingSection.styles.borderWidth || 0}
                    onChange={(e) =>
                      updateSection(editingSection.id, {
                        styles: { ...editingSection.styles, borderWidth: Number(e.target.value) },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-2 py-1.5 text-xs font-bold text-zinc-800"
                  >
                    <option value={0}>None (0px)</option>
                    <option value={1}>1px Thin</option>
                    <option value={2}>2px Medium</option>
                    <option value={4}>4px Thick</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-zinc-600">Border Color</label>
                  <div className="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 bg-white p-1">
                    <input
                      type="color"
                      value={editingSection.styles.borderColor || "#E5E7EB"}
                      onChange={(e) =>
                        updateSection(editingSection.id, {
                          styles: { ...editingSection.styles, borderColor: e.target.value },
                        })
                      }
                      className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span className="font-mono text-[10px] text-zinc-600">
                      {editingSection.styles.borderColor || "#E5E7EB"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Shadow Elevation */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-600">Elevation / Box Shadow</label>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: "none", label: "None" },
                    { id: "sm", label: "Subtle" },
                    { id: "md", label: "Medium" },
                    { id: "xl", label: "Deep" },
                    { id: "glow", label: "Soft Glow" },
                    { id: "accent", label: "Brand Glow" },
                  ].map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() =>
                        updateSection(editingSection.id, {
                          styles: { ...editingSection.styles, boxShadow: sh.id as any },
                        })
                      }
                      className={`rounded-lg py-1.5 text-center text-xs font-bold transition ${
                        (editingSection.styles.boxShadow || "none") === sh.id
                          ? "bg-zinc-900 text-white shadow-xs"
                          : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
                      }`}
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4-SIDE MARGIN, PADDING & POSITION (SECTION BOX MODEL + RESPONSIVE) */}
            {(() => {
              const rootBox = editingSection.content.elementStyles?.["__section__"] || {};
              const saveRootBox = (nextBox: typeof rootBox) =>
                updateSection(editingSection.id, {
                  content: {
                    ...editingSection.content,
                    elementStyles: {
                      ...(editingSection.content.elementStyles || {}),
                      __section__: nextBox,
                    },
                  },
                });
              return (
                <div className="space-y-2.5">
                  <ResponsiveScreenBar
                    style={rootBox}
                    editingScreen={rootEditingScreen}
                    onSelectScreen={(scr) => {
                      setRootEditingScreen(scr);
                      onChangeViewMode?.(scr);
                    }}
                    onToggleSyncAll={(syncAll) => {
                      saveRootBox({ ...rootBox, responsiveSyncAll: syncAll });
                      if (syncAll) {
                        setRootEditingScreen("desktop");
                        onChangeViewMode?.("desktop");
                      }
                    }}
                    onResetScreenOverride={(scr) => {
                      const next = { ...rootBox };
                      delete next[scr];
                      saveRootBox(next);
                    }}
                  />
                  <BoxModelAndPositionEditor
                    title="Fine-Grained 4-Side Padding, Margin & Position"
                    showDisplayControls={false}
                    style={resolveEditingBoxStyle(rootBox, rootEditingScreen)}
                    onChange={(patch) =>
                      saveRootBox(applyResponsiveBoxPatch(rootBox, patch, rootEditingScreen))
                    }
                  />
                </div>
              );
            })()}

            {/* DEVICE VISIBILITY TOGGLES */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 space-y-2">
              <h4 className="text-xs font-bold text-zinc-900">Device Visibility</h4>
              <p className="text-[10px] text-zinc-500">Show or hide this entire section on specific screen sizes</p>
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {[
                  { key: "desktop" as const, label: "Desktop" },
                  { key: "tablet" as const, label: "Tablet" },
                  { key: "mobile" as const, label: "Mobile" },
                ].map((dev) => {
                  const isHidden = Boolean(editingSection.styles.responsiveOverrides?.[dev.key]?.hideOnDevice);
                  return (
                    <button
                      key={dev.key}
                      type="button"
                      onClick={() => {
                        const currentOverrides = editingSection.styles.responsiveOverrides || {};
                        const devOverride = currentOverrides[dev.key] || {};
                        const updated = {
                          ...currentOverrides,
                          [dev.key]: {
                            ...devOverride,
                            hideOnDevice: !isHidden,
                          },
                        };
                        updateSection(editingSection.id, {
                          styles: { ...editingSection.styles, responsiveOverrides: updated },
                        });
                      }}
                      className={`p-2 rounded-xl border text-center transition ${
                        isHidden
                          ? "border-red-300 bg-red-50 text-red-700"
                          : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      <span className="block text-xs font-bold">{dev.label}</span>
                      <span className={`block text-[9px] font-bold mt-0.5 ${isHidden ? "text-red-600" : "text-emerald-600"}`}>
                        {isHidden ? "Hidden" : "Visible"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SUB-TAB 4: BUTTONS & FULLSTACK ACTIONS */}
        {activeTab === "actions" && (
          <div className="space-y-4">
            {/* SECTION-LEVEL INTERACTION & ANCHOR */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3 space-y-3">
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-zinc-900 text-white">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-zinc-900">Section Interaction & Triggers</h4>
                  <p className="text-[10px] text-zinc-500">Configure onClick, onHover, animations and scroll ID</p>
                </div>
              </div>

              {/* Section Anchor ID (Scroll Target) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-zinc-700">Section Anchor ID (Scroll Target)</label>
                  <span className="text-[9px] font-mono text-zinc-400">e.g. #reviews, #catalog</span>
                </div>
                <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2 py-1">
                  <span className="text-zinc-400 font-mono text-xs">#</span>
                  <input
                    type="text"
                    value={editingSection.interaction?.anchorId || ""}
                    onChange={(e) => {
                      const val = e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "");
                      updateSection(editingSection.id, {
                        interaction: {
                          ...editingSection.interaction,
                          anchorId: val,
                        },
                      });
                    }}
                    placeholder={editingSection.typeKey.replace(/_/g, "-")}
                    className="w-full text-xs font-mono text-zinc-900 focus:outline-none"
                  />
                </div>
                <p className="text-[9px] text-zinc-400">Any button or link on your site can scroll directly here using this ID.</p>
              </div>

              {/* Hover Micro-Interaction */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-700">Hover Micro-Interaction</label>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: "none", label: "None" },
                    { id: "lift", label: "Float / Lift" },
                    { id: "scale", label: "Scale (1.02x)" },
                    { id: "glow", label: "Accent Ring" },
                    { id: "shadow_boost", label: "Deep Shadow" },
                    { id: "border_pulse", label: "Border Pulse" },
                  ].map((hov) => {
                    const currentHov = editingSection.interaction?.onHover || "none";
                    return (
                      <button
                        key={hov.id}
                        type="button"
                        onClick={() =>
                          updateSection(editingSection.id, {
                            interaction: {
                              ...editingSection.interaction,
                              onHover: hov.id as any,
                            },
                          })
                        }
                        className={`rounded-lg py-1.5 text-center text-xs font-bold transition ${
                          currentHov === hov.id
                            ? "bg-zinc-900 text-white shadow-2xs"
                            : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
                        }`}
                      >
                        {hov.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scroll Entrance Animation */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-700">Entrance Animation</label>
                <select
                  value={editingSection.interaction?.scrollAnimation || editingSection.styles.animation || "none"}
                  onChange={(e) =>
                    updateSection(editingSection.id, {
                      interaction: {
                        ...editingSection.interaction,
                        scrollAnimation: e.target.value as any,
                      },
                      styles: {
                        ...editingSection.styles,
                        animation: e.target.value as any,
                      },
                    })
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-white px-2 py-1.5 text-xs font-bold text-zinc-800"
                >
                  <option value="none">None (Instant)</option>
                  <option value="fade-up">Fade In Upward</option>
                  <option value="fade-in">Smooth Fade In</option>
                  <option value="zoom-in">Zoom In Scale</option>
                  <option value="slide-left">Slide In Left</option>
                  <option value="slide-right">Slide In Right</option>
                </select>
              </div>

              {/* Section Click Action */}
              <div className="space-y-1 pt-1 border-t border-zinc-200/60">
                <label className="text-[10px] font-bold text-zinc-700">Section onClick Action (Optional)</label>
                <select
                  value={editingSection.interaction?.onClick?.type || "none"}
                  onChange={(e) =>
                    updateSection(editingSection.id, {
                      interaction: {
                        ...editingSection.interaction,
                        onClick: {
                          type: e.target.value as any,
                          target: "",
                        },
                      },
                    })
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-white px-2 py-1.5 text-xs font-bold text-zinc-800"
                >
                  <option value="none">No click action (Default)</option>
                  <option value="scroll_to_section">Scroll to Another Section</option>
                  <option value="navigate_page">Navigate to Another Page</option>
                  <option value="open_cart">Open Shopping Bag Drawer</option>
                  <option value="whatsapp_chat">Open WhatsApp Concierge</option>
                  <option value="call_phone">Call Store Phone</option>
                </select>

                {/* If Scroll to Section */}
                {editingSection.interaction?.onClick?.type === "scroll_to_section" && (
                  <select
                    value={editingSection.interaction.onClick.targetSectionId || ""}
                    onChange={(e) =>
                      updateSection(editingSection.id, {
                        interaction: {
                          ...editingSection.interaction,
                          onClick: {
                            type: "scroll_to_section",
                            targetSectionId: e.target.value,
                            target: `#${e.target.value}`,
                          },
                        },
                      })
                    }
                    className="w-full mt-1.5 rounded-xl border border-zinc-200 bg-white px-2 py-1.5 text-xs font-bold text-zinc-800"
                  >
                    <option value="" disabled>Select target section to scroll to...</option>
                    {activePage.sections
                      .filter((s) => s.id !== editingSection.id)
                      .map((s) => (
                        <option key={s.id} value={s.interaction?.anchorId || s.id}>
                          {s.displayName || s.content.heading || s.typeKey.replace(/_/g, " ")} (#{s.interaction?.anchorId || s.id})
                        </option>
                      ))}
                  </select>
                )}

                {/* If Navigate Page */}
                {editingSection.interaction?.onClick?.type === "navigate_page" && (
                  <select
                    value={editingSection.interaction.onClick.targetPageId || ""}
                    onChange={(e) =>
                      updateSection(editingSection.id, {
                        interaction: {
                          ...editingSection.interaction,
                          onClick: {
                            type: "navigate_page",
                            targetPageId: e.target.value,
                            target: `/${config.pages.find((p) => p.id === e.target.value)?.slug || ""}`,
                          },
                        },
                      })
                    }
                    className="w-full mt-1.5 rounded-xl border border-zinc-200 bg-white px-2 py-1.5 text-xs font-bold text-zinc-800"
                  >
                    <option value="" disabled>Select target page...</option>
                    {config.pages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} (/{p.slug})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* CALL TO ACTION BUTTONS BUILDER */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-zinc-900">Call-to-Action Buttons ({ctaButtons.length})</h4>
                  <p className="text-[10px] text-zinc-500">Configure button labels, styling & where to take the user</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const newBtn: CtaButton = {
                      id: `btn_${Date.now()}`,
                      label: "Explore Now",
                      href: "#cart",
                      variant: "primary",
                      targetType: "cart_drawer",
                    };
                    updateSection(editingSection.id, {
                      content: { ...editingSection.content, ctaButtons: [...ctaButtons, newBtn] },
                    });
                  }}
                  className="rounded-lg bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#E23744] transition shadow-2xs"
                >
                  + Add Button
                </button>
              </div>

              <div className="space-y-2.5">
                {ctaButtons.map((btn, idx) => {
                  const targetType = btn.targetType || (btn.href?.startsWith("#") ? (btn.href === "#cart" ? "cart_drawer" : "section_scroll") : btn.href?.startsWith("http") ? "external" : "page");

                  return (
                    <div key={btn.id} className="rounded-2xl border border-zinc-200 bg-white p-3 space-y-2.5 shadow-2xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold text-zinc-800">Button #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = ctaButtons.filter((b) => b.id !== btn.id);
                            updateSection(editingSection.id, {
                              content: { ...editingSection.content, ctaButtons: next },
                            });
                          }}
                          className="text-[10px] font-bold text-red-500 hover:text-red-700"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-zinc-600">Button Label</label>
                          <input
                            type="text"
                            value={btn.label}
                            onChange={(e) => {
                              const next = [...ctaButtons];
                              next[idx] = { ...next[idx], label: e.target.value };
                              updateSection(editingSection.id, {
                                content: { ...editingSection.content, ctaButtons: next },
                              });
                            }}
                            className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-zinc-600">Style Variant</label>
                          <select
                            value={btn.variant}
                            onChange={(e) => {
                              const next = [...ctaButtons];
                              next[idx] = { ...next[idx], variant: e.target.value as any };
                              updateSection(editingSection.id, {
                                content: { ...editingSection.content, ctaButtons: next },
                              });
                            }}
                            className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs font-bold text-zinc-800"
                          >
                            <option value="primary">Primary (Accent Color)</option>
                            <option value="secondary">Secondary (Dark)</option>
                            <option value="outline">Outline Border</option>
                            <option value="whatsapp">WhatsApp Direct</option>
                            <option value="phone">Phone Dialer</option>
                          </select>
                        </div>
                      </div>

                      {/* SMART LINK TYPE SELECTOR */}
                      <div className="space-y-1.5 pt-1 border-t border-zinc-100">
                        <label className="text-[10px] font-bold text-zinc-700">Where does this button take the user?</label>
                        <select
                          value={targetType}
                          onChange={(e) => {
                            const newType = e.target.value as any;
                            const next = [...ctaButtons];
                            let newHref = btn.href;
                            if (newType === "cart_drawer") newHref = "#cart";
                            if (newType === "whatsapp") newHref = config.socialLinks?.whatsapp || "https://wa.me/";
                            if (newType === "phone") newHref = `tel:${config.socialLinks?.phone || ""}`;
                            next[idx] = { ...next[idx], targetType: newType, href: newHref };
                            updateSection(editingSection.id, {
                              content: { ...editingSection.content, ctaButtons: next },
                            });
                          }}
                          className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs font-bold text-zinc-800"
                        >
                          <option value="section_scroll">📍 Smooth Scroll to a Section on this Page</option>
                          <option value="page">📄 Navigate to Another Website Page</option>
                          <option value="cart_drawer">🛍️ Open Shopping Bag / Checkout Drawer</option>
                          <option value="whatsapp">💬 Open WhatsApp Concierge Chat</option>
                          <option value="phone">📞 Direct Phone Dial</option>
                          <option value="external">🌐 Custom / External Website URL</option>
                        </select>

                        {/* CASE 1: SCROLL TO SECTION DROPDOWN */}
                        {targetType === "section_scroll" && (
                          <div className="pt-1">
                            <label className="text-[10px] font-bold text-zinc-600">Select Section to Scroll to:</label>
                            <select
                              value={btn.targetSectionId || btn.href.replace("#", "")}
                              onChange={(e) => {
                                const selectedTarget = e.target.value;
                                const next = [...ctaButtons];
                                next[idx] = {
                                  ...next[idx],
                                  targetType: "section_scroll",
                                  targetSectionId: selectedTarget,
                                  href: `#${selectedTarget}`,
                                };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, ctaButtons: next },
                                });
                              }}
                              className="mt-1 w-full rounded-xl border border-emerald-300 bg-emerald-50/50 px-2 py-1.5 text-xs font-bold text-emerald-900"
                            >
                              <option value="" disabled>Choose section...</option>
                              {activePage.sections.map((s) => {
                                const anchor = s.interaction?.anchorId || s.id;
                                return (
                                  <option key={s.id} value={anchor}>
                                    {s.displayName || s.content.heading || s.typeKey.replace(/_/g, " ")} (#{anchor})
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                        )}

                        {/* CASE 2: INTERNAL PAGE DROPDOWN */}
                        {targetType === "page" && (
                          <div className="pt-1">
                            <label className="text-[10px] font-bold text-zinc-600">Select Website Page:</label>
                            <select
                              value={btn.targetPageId || ""}
                              onChange={(e) => {
                                const pId = e.target.value;
                                const selectedPage = config.pages.find((p) => p.id === pId);
                                const next = [...ctaButtons];
                                next[idx] = {
                                  ...next[idx],
                                  targetType: "page",
                                  targetPageId: pId,
                                  href: selectedPage?.slug ? `/${selectedPage.slug}` : "/",
                                };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, ctaButtons: next },
                                });
                              }}
                              className="mt-1 w-full rounded-xl border border-blue-300 bg-blue-50/50 px-2 py-1.5 text-xs font-bold text-blue-900"
                            >
                              <option value="" disabled>Choose destination page...</option>
                              {config.pages.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.title} (/{p.slug})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {/* CASE 3: EXTERNAL URL INPUT */}
                        {targetType === "external" && (
                          <div className="pt-1 space-y-1">
                            <label className="text-[10px] font-bold text-zinc-600">External Web Address</label>
                            <input
                              type="text"
                              value={btn.href}
                              onChange={(e) => {
                                const next = [...ctaButtons];
                                next[idx] = { ...next[idx], href: e.target.value, targetType: "external" };
                                updateSection(editingSection.id, {
                                  content: { ...editingSection.content, ctaButtons: next },
                                });
                              }}
                              placeholder="https://example.com/special-offer"
                              className="w-full rounded-xl border border-zinc-200 bg-white px-2 py-1.5 text-xs font-mono text-zinc-900"
                            />
                            <label className="flex items-center gap-1.5 text-[10px] text-zinc-600 cursor-pointer pt-0.5">
                              <input
                                type="checkbox"
                                checked={btn.openInNewTab ?? true}
                                onChange={(e) => {
                                  const next = [...ctaButtons];
                                  next[idx] = { ...next[idx], openInNewTab: e.target.checked };
                                  updateSection(editingSection.id, {
                                    content: { ...editingSection.content, ctaButtons: next },
                                  });
                                }}
                                className="rounded accent-[#E23744]"
                              />
                              <span>Open in new browser tab</span>
                            </label>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Move Section to another page */}
            {otherPages.length > 0 && (
              <div className="pt-3 border-t border-zinc-200 space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Transfer Section to Another Page
                </label>
                <div className="flex items-center gap-2">
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        moveSectionToPage(editingSection.id, e.target.value);
                      }
                    }}
                    className="flex-1 rounded-xl border border-zinc-200 bg-white px-2 py-1.5 text-xs font-bold text-zinc-800"
                  >
                    <option value="" disabled>
                      Select Destination Page...
                    </option>
                    {otherPages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} (/{p.slug})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Danger: Delete Section */}
            <div className="pt-3 border-t border-zinc-200">
              <button
                type="button"
                onClick={() => {
                  if (confirm("Are you sure you want to delete this section?")) {
                    deleteSection(editingSection.id);
                  }
                }}
                className="w-full rounded-xl border border-red-200 bg-red-50 py-2 text-xs font-bold text-red-600 hover:bg-red-100 transition"
              >
                Delete This Section
              </button>
            </div>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}
