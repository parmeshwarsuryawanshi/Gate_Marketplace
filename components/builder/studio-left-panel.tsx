"use client";

import React, { useEffect, useState } from "react";
import type { PageInstance, SectionInstance, WebsiteConfig, SectionCategory } from "@/lib/builder/types";
import { SECTION_LIBRARY } from "@/lib/builder/types";
import { ImageUploadPicker } from "@/components/builder/image-upload-picker";
import { SectionStructurePanel } from "@/components/builder/section-structure-panel";

export type LeftPanelTab = "layers" | "structure" | "sections" | "elements" | "pages" | "assets";

interface StudioLeftPanelProps {
  config: WebsiteConfig;
  activePage: PageInstance;
  activePageId: string;
  setActivePageId: (id: string) => void;
  selectedSectionId: string | null;
  selectedTargetKey?: string;
  onSelectTarget?: (targetKey: string) => void;
  viewMode?: "desktop" | "tablet" | "mobile";
  onChangeViewMode?: (mode: "desktop" | "tablet" | "mobile") => void;
  showLayoutGuides?: boolean;
  onToggleLayoutGuides?: () => void;
  onSelectSection: (id: string | null) => void;
  onAddSection: (typeKey: string, atIndex?: number) => void;
  onDuplicateSection: (id: string) => void;
  onDeleteSection: (id: string) => void;
  onToggleSectionEnabled: (id: string) => void;
  onToggleSectionLocked: (id: string) => void;
  onMoveSection: (id: string, direction: "up" | "down") => void;
  onReorderSections?: (fromIndex: number, toIndex: number) => void;
  onAddPage: (name: string, slug: string) => void;
  onDeletePage: (id: string) => void;
  onUpdatePageSeo: (pageId: string, seo: { seoTitle?: string; seoDescription?: string; slug?: string }) => void;
  onInsertElementIntoSection?: (sectionId: string, elementType: string) => void;
  onSelectAsset?: (url: string) => void;
  onUpdateSection?: (id: string, patch: Partial<SectionInstance>) => void;
}

export function StudioLeftPanel({
  config,
  activePage,
  activePageId,
  setActivePageId,
  selectedSectionId,
  selectedTargetKey = "section",
  onSelectTarget,
  viewMode = "desktop",
  onChangeViewMode,
  showLayoutGuides = false,
  onToggleLayoutGuides,
  onSelectSection,
  onAddSection,
  onDuplicateSection,
  onDeleteSection,
  onToggleSectionEnabled,
  onToggleSectionLocked,
  onMoveSection,
  onReorderSections,
  onAddPage,
  onDeletePage,
  onUpdatePageSeo,
  onInsertElementIntoSection,
  onSelectAsset,
  onUpdateSection,
}: StudioLeftPanelProps) {
  const [activeTab, setActiveTab] = useState<LeftPanelTab>("layers");
  const [sectionSearch, setSectionSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [newPageName, setNewPageName] = useState("");
  const [newPageSlug, setNewPageSlug] = useState("");
  const [showAddPageForm, setShowAddPageForm] = useState(false);
  const [assetFilter, setAssetFilter] = useState<"all" | "image" | "preset">("all");
  const [selectedSectionIds, setSelectedSectionIds] = useState<string[]>([]);
  const [localCanvaHero, setLocalCanvaHero] = useState<{ url: string; name: string; updatedAt?: string } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("gate_studio_hero_asset_v1");
      if (!raw) return;
      const parsed = JSON.parse(raw) as { url?: string; name?: string; updatedAt?: string };
      if (parsed?.url) {
        setLocalCanvaHero({ url: parsed.url, name: parsed.name || "Canva Studio Banner", updatedAt: parsed.updatedAt });
      }
    } catch {
      /* ignore */
    }
  }, []);

  const studioAssets = React.useMemo(() => {
    const list: Array<{ id: string; name: string; url: string; source: "canva" | "config" }> = [];
    const seen = new Set<string>();
    if (localCanvaHero?.url) {
      seen.add(localCanvaHero.url);
      list.push({
        id: "canva-local-hero",
        name: localCanvaHero.name,
        url: localCanvaHero.url,
        source: "canva",
      });
    }
    for (const a of config.assets || []) {
      if (a.url && !seen.has(a.url)) {
        seen.add(a.url);
        list.push({
          id: a.id,
          name: a.name || "Studio Asset",
          url: a.url,
          source: "config",
        });
      }
    }
    return list;
  }, [localCanvaHero, config.assets]);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState<boolean>(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [draggedLayerIdx, setDraggedLayerIdx] = useState<number | null>(null);
  const [dragOverLayerIdx, setDragOverLayerIdx] = useState<number | null>(null);

  const pageTitle = activePage?.title || "Home";
  const pageSlug = activePage?.slug || "/";

  const isHomePage = pageSlug === "/" || pageTitle.toLowerCase().includes("home");
  const isAboutPage = pageSlug.includes("about") || pageTitle.toLowerCase().includes("about") || pageTitle.toLowerCase().includes("story");
  const isCatalogPage = pageSlug.includes("catalog") || pageSlug.includes("shop") || pageTitle.toLowerCase().includes("shop") || pageTitle.toLowerCase().includes("catalog");
  const isContactPage = pageSlug.includes("contact") || pageSlug.includes("visit") || pageTitle.toLowerCase().includes("contact");

  const recommendedCategories = isHomePage
    ? ["homepage", "trust", "marketing"]
    : isAboutPage
    ? ["brand", "content", "trust"]
    : isCatalogPage
    ? ["catalogue", "marketing"]
    : isContactPage
    ? ["content", "global"]
    : ["homepage", "catalogue", "brand"];

  const categories: Array<{ id: string; label: string }> = [
    { id: "recommended", label: `⭐ Best for ${pageTitle}` },
    { id: "all", label: "All (75)" },
    { id: "homepage", label: "Hero & Home" },
    { id: "catalogue", label: "Catalog & Shop" },
    { id: "brand", label: "Brand & Story" },
    { id: "trust", label: "Reviews & Trust" },
    { id: "marketing", label: "Offers & Banners" },
    { id: "content", label: "FAQs & Info" },
    { id: "global", label: "Header & Footer" },
  ];

  const filteredSections = SECTION_LIBRARY.filter((s) => {
    let matchesCat = true;
    if (selectedCategory === "recommended") {
      matchesCat = recommendedCategories.includes(s.category);
    } else if (selectedCategory !== "all") {
      matchesCat = s.category === selectedCategory;
    }

    const matchesSearch =
      s.label.toLowerCase().includes(sectionSearch.toLowerCase()) ||
      s.purpose.toLowerCase().includes(sectionSearch.toLowerCase()) ||
      s.typeKey.toLowerCase().includes(sectionSearch.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const selectedSectionObj =
    activePage?.sections.find((s) => s.id === selectedSectionId) || null;

  return (
    <div className="flex h-full w-full flex-col bg-white border-r border-zinc-200 shadow-2xs select-none">
      {/* 6 TOOLBAR TABS */}
      <div className="grid grid-cols-6 border-b border-zinc-200 bg-zinc-50/80 p-1 gap-0.5">
        {[
          {
            id: "layers" as const,
            label: "Layers",
            icon: (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            ),
          },
          {
            id: "structure" as const,
            label: "Structure",
            icon: (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h14a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4z" />
              </svg>
            ),
          },
          {
            id: "sections" as const,
            label: "Sections",
            icon: (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            ),
          },
          {
            id: "elements" as const,
            label: "Elements",
            icon: (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
              </svg>
            ),
          },
          {
            id: "pages" as const,
            label: "Pages",
            icon: (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            ),
          },
          {
            id: "assets" as const,
            label: "Assets",
            icon: (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            ),
          },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg text-[10px] font-bold transition ${
                isActive
                  ? "bg-white text-zinc-900 shadow-2xs border border-zinc-200/80"
                  : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100/60"
              }`}
            >
              <div className={isActive ? "text-[#E23744]" : "text-zinc-500"}>{tab.icon}</div>
              <span className="mt-1 leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT VIEWPORT */}
      <div className="flex-1 overflow-y-auto p-3">
        {/* TAB 1B: SELECTED SECTION CONTENT STRUCTURE & TREE */}
        {activeTab === "structure" && (
          <SectionStructurePanel
            activePage={activePage}
            selectedSection={selectedSectionObj}
            selectedTargetKey={selectedTargetKey}
            viewMode={viewMode}
            showLayoutGuides={showLayoutGuides}
            onToggleLayoutGuides={onToggleLayoutGuides}
            onChangeViewMode={(m) => onChangeViewMode?.(m)}
            onSelectSection={(id) => onSelectSection(id)}
            onSelectTarget={(tk) => onSelectTarget?.(tk)}
            onUpdateSection={(id, patch) => onUpdateSection?.(id, patch)}
          />
        )}

        {/* TAB 1: LAYERS (PAGE STRUCTURE HIERARCHY) */}
        {activeTab === "layers" && (
          <div className="space-y-3">
            {selectedSectionObj && (
              <button
                type="button"
                onClick={() => setActiveTab("structure")}
                className="w-full flex items-center justify-between rounded-xl border border-red-200 bg-red-50/80 px-3 py-2 text-left hover:bg-red-100/80 transition"
              >
                <div className="min-w-0">
                  <span className="block text-[9px] font-extrabold uppercase tracking-wider text-[#E23744]">
                    Selected Section Layout
                  </span>
                  <span className="block text-xs font-bold text-zinc-900 truncate">
                    {selectedSectionObj.displayName || selectedSectionObj.content.heading || selectedSectionObj.typeKey}
                  </span>
                </div>
                <span className="shrink-0 rounded-lg bg-[#E23744] px-2 py-1 text-[10px] font-bold text-white">
                  Content Tree →
                </span>
              </button>
            )}
            <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
              <div>
                <h3 className="text-xs font-extrabold text-zinc-900 uppercase tracking-wider">Page Layers</h3>
                <p className="text-[10px] text-zinc-500">{activePage?.sections.length || 0} sections on {activePage?.title}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsMultiSelectMode((prev) => !prev);
                    if (isMultiSelectMode) setSelectedSectionIds([]);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                    isMultiSelectMode
                      ? "bg-amber-100 text-amber-900 border border-amber-300"
                      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                  }`}
                  title="Select multiple sections for bulk grouping/deletion"
                >
                  <span>{isMultiSelectMode ? "Done" : "Group / Bulk"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("sections")}
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#E23744] transition shadow-2xs"
                >
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  <span>Add</span>
                </button>
              </div>
            </div>

            {/* STICKY BULK OPERATIONS BAR */}
            {selectedSectionIds.length > 0 && (
              <div className="sticky top-0 z-20 rounded-xl bg-zinc-900 text-white p-2.5 shadow-lg space-y-2 animate-fade-in">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>{selectedSectionIds.length} sections selected</span>
                  <button
                    type="button"
                    onClick={() => setSelectedSectionIds([])}
                    className="text-[10px] text-zinc-400 hover:text-white"
                  >
                    Clear
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      const newGroupId = `group_${Date.now()}`;
                      const groupName = prompt("Enter a name for this section group:", "Section Group") || "Section Group";
                      if (onUpdateSection) {
                        selectedSectionIds.forEach((id) => {
                          onUpdateSection(id, { groupId: newGroupId, groupName });
                        });
                      }
                      setSelectedSectionIds([]);
                      setIsMultiSelectMode(false);
                    }}
                    className="rounded-lg bg-[#E23744] px-2 py-1 text-white hover:bg-[#CB202D] transition"
                  >
                    📁 Group
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      selectedSectionIds.forEach((id) => onToggleSectionEnabled(id));
                    }}
                    className="rounded-lg bg-zinc-700 px-2 py-1 text-white hover:bg-zinc-600 transition"
                  >
                    👁️ Toggle Vis
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`Delete ${selectedSectionIds.length} sections?`)) {
                        selectedSectionIds.forEach((id) => onDeleteSection(id));
                        setSelectedSectionIds([]);
                      }
                    }}
                    className="rounded-lg bg-red-600 px-2 py-1 text-white hover:bg-red-700 transition"
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              {(() => {
                const processedGroupIds = new Set<string>();

                const renderSectionCard = (section: SectionInstance, idx: number, isInsideGroup = false) => {
                  const isSelected = selectedSectionId === section.id;
                  const isLocked = Boolean(section.locked);
                  const isEnabled = section.enabled;
                  const isChecked = selectedSectionIds.includes(section.id);

                  return (
                    <div
                      key={section.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", String(idx));
                        e.dataTransfer.effectAllowed = "move";
                        setDraggedLayerIdx(idx);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        if (draggedLayerIdx !== null && draggedLayerIdx !== idx) {
                          setDragOverLayerIdx(idx);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedLayerIdx !== null && draggedLayerIdx !== idx && onReorderSections) {
                          onReorderSections(draggedLayerIdx, idx);
                        }
                        setDraggedLayerIdx(null);
                        setDragOverLayerIdx(null);
                      }}
                      onDragEnd={() => {
                        setDraggedLayerIdx(null);
                        setDragOverLayerIdx(null);
                      }}
                      onClick={() => onSelectSection(section.id)}
                      className={`group relative rounded-xl border p-2.5 transition cursor-pointer ${
                        isSelected
                          ? "border-[#E23744] bg-[#FEF2F2]/60 ring-1 ring-[#E23744]"
                          : isChecked
                          ? "border-indigo-400 bg-indigo-50/50"
                          : isInsideGroup
                          ? "border-zinc-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/20"
                          : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/70"
                      } ${!isEnabled ? "opacity-50" : ""} ${
                        draggedLayerIdx === idx ? "opacity-35 border-dashed border-[#E23744]" : ""
                      } ${dragOverLayerIdx === idx ? "border-t-4 border-t-[#E23744] ring-2 ring-red-300" : ""}`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {/* Drag handle icon */}
                          <div
                            className="cursor-grab active:cursor-grabbing text-zinc-400 hover:text-zinc-700 p-0.5"
                            title="Drag to reorder"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" />
                            </svg>
                          </div>

                          {/* Checkbox for Multi-Select */}
                          {(isMultiSelectMode || selectedSectionIds.length > 0) && (
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                e.stopPropagation();
                                if (isChecked) {
                                  setSelectedSectionIds(selectedSectionIds.filter((id) => id !== section.id));
                                } else {
                                  setSelectedSectionIds([...selectedSectionIds, section.id]);
                                }
                              }}
                              className="rounded accent-[#E23744] cursor-pointer"
                            />
                          )}

                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-zinc-100 text-[10px] font-bold text-zinc-600">
                            {idx + 1}
                          </span>
                          <div className="min-w-0 truncate">
                            <p className="text-xs font-bold text-zinc-900 truncate">
                              {section.displayName || section.content.heading || section.typeKey.replace(/_/g, " ")}
                            </p>
                            <p className="text-[10px] text-zinc-500 font-mono truncate">
                              {section.typeKey} · {section.variant}
                            </p>
                          </div>
                        </div>

                        {/* QUICK ACTION BUTTONS */}
                        <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100">
                          {/* Move Up */}
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              onMoveSection(section.id, "up");
                            }}
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-800 disabled:opacity-20"
                            title="Move section up"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                            </svg>
                          </button>

                          {/* Move Down */}
                          <button
                            type="button"
                            disabled={idx === activePage.sections.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              onMoveSection(section.id, "down");
                            }}
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-800 disabled:opacity-20"
                            title="Move section down"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>

                          {/* Lock / Unlock */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleSectionLocked(section.id);
                            }}
                            className={`rounded p-1 transition ${
                              isLocked ? "text-amber-600 bg-amber-50" : "text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-800"
                            }`}
                            title={isLocked ? "Unlock section" : "Lock section"}
                          >
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              {isLocked ? (
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                              ) : (
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                              )}
                            </svg>
                          </button>

                          {/* Visibility Eye */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleSectionEnabled(section.id);
                            }}
                            className={`rounded p-1 transition ${
                              !isEnabled ? "text-zinc-400 hover:text-zinc-700" : "text-zinc-600 hover:text-zinc-900"
                            }`}
                            title={isEnabled ? "Hide section" : "Show section"}
                          >
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              {isEnabled ? (
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              ) : (
                                <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                              )}
                            </svg>
                          </button>

                          {/* Duplicate */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDuplicateSection(section.id);
                            }}
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-800"
                            title="Duplicate section"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm("Delete this section?")) onDeleteSection(section.id);
                            }}
                            className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                            title="Delete section"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      {/* EXPANDED NESTED ELEMENTS HIERARCHY */}
                      {isSelected && (
                        <div className="mt-2.5 pt-2 border-t border-red-200/60 pl-2 space-y-1 text-[11px] text-zinc-700 animate-fade-in">
                          {section.content.badge && (
                            <div className="flex items-center gap-1.5 py-0.5 text-zinc-600">
                              <span className="text-[10px] text-zinc-400">🏷️</span>
                              <span className="font-semibold text-zinc-700">Badge:</span>
                              <span className="truncate text-zinc-900 font-mono text-[10px]">{section.content.badge}</span>
                            </div>
                          )}
                          {section.content.heading && (
                            <div className="flex items-center gap-1.5 py-0.5 text-zinc-600">
                              <span className="text-[10px] text-zinc-400">🔤</span>
                              <span className="font-semibold text-zinc-700">Heading:</span>
                              <span className="truncate text-zinc-900 font-bold">{section.content.heading}</span>
                            </div>
                          )}
                          {section.content.subheading && (
                            <div className="flex items-center gap-1.5 py-0.5 text-zinc-600">
                              <span className="text-[10px] text-zinc-400">📝</span>
                              <span className="font-semibold text-zinc-700">Body:</span>
                              <span className="truncate text-zinc-500 italic">{section.content.subheading}</span>
                            </div>
                          )}
                          {section.content.mediaUrl && (
                            <div className="flex items-center gap-1.5 py-0.5 text-zinc-600">
                              <span className="text-[10px] text-zinc-400">🖼️</span>
                              <span className="font-semibold text-zinc-700">Media:</span>
                              <span className="truncate text-zinc-500 font-mono text-[10px]">{section.content.mediaUrl}</span>
                            </div>
                          )}
                          {(section.content.ctaButtons || []).length > 0 && (
                            <div className="flex items-center gap-1.5 py-0.5 text-zinc-600">
                              <span className="text-[10px] text-zinc-400">🔘</span>
                              <span className="font-semibold text-zinc-700">Actions:</span>
                              <span className="rounded bg-zinc-100 px-1.5 py-0.2 text-[9px] font-bold text-zinc-800">
                                {section.content.ctaButtons?.length} CTAs
                              </span>
                            </div>
                          )}
                          {(section.content.items || []).length > 0 && (
                            <div className="flex items-center gap-1.5 py-0.5 text-zinc-600">
                              <span className="text-[10px] text-zinc-400">🃏</span>
                              <span className="font-semibold text-zinc-700">Grid Cards:</span>
                              <span className="rounded bg-zinc-100 px-1.5 py-0.2 text-[9px] font-bold text-zinc-800">
                                {section.content.items?.length} items
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                };

                return activePage?.sections.map((section, idx) => {
                  if (section.groupId) {
                    if (processedGroupIds.has(section.groupId)) return null;
                    processedGroupIds.add(section.groupId);
                    const groupSections = activePage.sections.filter((s) => s.groupId === section.groupId);
                    const isCollapsed = Boolean(collapsedGroups[section.groupId]);

                    return (
                      <div key={section.groupId} className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/30 p-2 space-y-1.5 shadow-2xs">
                        {/* Group Header Card */}
                        <div className="flex items-center justify-between pb-1.5 border-b border-indigo-100">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => setCollapsedGroups((prev) => ({ ...prev, [section.groupId!]: !prev[section.groupId!] }))}
                              className="text-indigo-600 hover:text-indigo-900 p-0.5"
                              title="Collapse/Expand group"
                            >
                              <svg className={`h-3.5 w-3.5 transition-transform ${isCollapsed ? "-rotate-90" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>
                            <span className="text-xs font-extrabold text-indigo-950 truncate">
                              📁 {section.groupName || "Section Group"}
                            </span>
                            <span className="rounded-full bg-indigo-100 px-1.5 py-0.2 text-[9px] font-extrabold text-indigo-700">
                              {groupSections.length} sections
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                if (onUpdateSection) {
                                  groupSections.forEach((s) => onUpdateSection(s.id, { groupId: undefined, groupName: undefined }));
                                }
                              }}
                              className="rounded px-1.5 py-0.5 text-[10px] font-bold text-indigo-600 hover:bg-indigo-100 hover:text-indigo-900 transition"
                              title="Ungroup all sections in this group"
                            >
                              Ungroup
                            </button>
                          </div>
                        </div>

                        {/* Nested Group Sections */}
                        {!isCollapsed && (
                          <div className="space-y-1.5 pl-1.5">
                            {groupSections.map((childSection, cIdx) => renderSectionCard(childSection, cIdx, true))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  return renderSectionCard(section, idx, false);
                });
              })()}
            </div>
          </div>
        )}

        {/* TAB 2: SECTIONS (75 READY-MADE SECTION LIBRARY) */}
        {activeTab === "sections" && (
          <div className="space-y-3">
            <div>
              <h3 className="text-xs font-extrabold text-zinc-900 uppercase tracking-wider">75-Section Library</h3>
              <p className="text-[10px] text-zinc-500">Pick any section to add directly to {activePage?.title}</p>
            </div>

            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                value={sectionSearch}
                onChange={(e) => setSectionSearch(e.target.value)}
                placeholder="Search sections (e.g. Hero, Testimonials, FAQ)..."
                className="w-full rounded-xl border border-zinc-200 bg-white py-1.5 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#E23744] focus:outline-none"
              />
              <svg className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-lg px-2 py-0.5 text-[10px] font-bold transition ${
                    selectedCategory === cat.id
                      ? "bg-zinc-900 text-white"
                      : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Sections Grid / Cards */}
            <div className="space-y-2 pt-1">
              {filteredSections.map((meta) => {
                const isRecommended = recommendedCategories.includes(meta.category);
                return (
                  <div
                    key={meta.typeKey}
                    className={`rounded-xl border p-3 hover:shadow-xs transition flex flex-col justify-between gap-2 ${
                      isRecommended
                        ? "border-amber-300 bg-amber-50/20 hover:border-amber-400"
                        : "border-zinc-200 bg-white hover:border-zinc-400"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-zinc-900">{meta.label}</span>
                        <div className="flex items-center gap-1">
                          {isRecommended && (
                            <span className="rounded bg-amber-100 text-amber-800 px-1.5 py-0.2 text-[8px] font-extrabold uppercase">
                              ⭐ Recommended
                            </span>
                          )}
                          <span className="rounded bg-zinc-100 px-1.5 py-0.2 text-[9px] font-bold text-zinc-600 uppercase">
                            {meta.category}
                          </span>
                        </div>
                      </div>
                      <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">{meta.purpose}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {meta.availableVariants.slice(0, 3).map((v) => (
                          <span key={v} className="rounded bg-zinc-50 border border-zinc-100 px-1.5 py-0.2 text-[9px] text-zinc-500 font-mono">
                            {v}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAddSection(meta.typeKey)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold text-white transition shadow-2xs ${
                        isRecommended ? "bg-amber-700 hover:bg-amber-800" : "bg-zinc-900 hover:bg-[#E23744]"
                      }`}
                    >
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                      </svg>
                      <span>Add to {pageTitle}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: ELEMENTS (INDIVIDUAL BUILDING BLOCKS & WIDGETS) */}
        {activeTab === "elements" && (
          <div className="space-y-3.5">
            <div>
              <h3 className="text-xs font-extrabold text-zinc-900 uppercase tracking-wider">Building Elements</h3>
              <p className="text-[10px] text-zinc-500">Insert granular widgets into your selected section</p>
            </div>

            {/* Clear Plain-English Guidance Card */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3 text-[11px] text-amber-950 leading-relaxed shadow-2xs">
              <div className="flex items-center gap-1.5 font-bold mb-1 text-amber-900">
                <span className="text-base">💡</span>
                <span>Sections vs. Elements</span>
              </div>
              <p className="text-amber-900/90">
                <strong>Sections</strong> are fully pre-designed blocks (like Hero Slider, Best Sellers). For 95% of stores, you only need Sections!
              </p>
              <p className="mt-1.5 text-amber-800 text-[10px]">
                <strong>Elements</strong> are quick widgets to insert inside an existing section (e.g. an extra WhatsApp button, badge, or card).
              </p>
            </div>

            {/* Target Section Indicator / Selector */}
            {(() => {
              const activeTargetId = selectedSectionId || activePage?.sections[0]?.id;
              const targetSec = activePage?.sections.find((s) => s.id === activeTargetId);

              return (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 flex items-center justify-between">
                  <div className="min-w-0">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 block">Target Section:</span>
                    <span className="text-xs font-bold text-zinc-800 truncate block">
                      {targetSec ? (targetSec.content.heading || targetSec.typeKey) : "No section available"}
                    </span>
                  </div>
                  <span className="rounded-md bg-emerald-100 text-emerald-800 text-[9px] font-bold px-1.5 py-0.5 shrink-0">
                    Active Target
                  </span>
                </div>
              );
            })()}

            {/* Conversion & Action Widgets */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Conversion Actions</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { name: "💬 WhatsApp CTA", type: "cta_button", desc: "1-Click Direct Order" },
                  { name: "🛒 Store Checkout", type: "cta_button", desc: "View Cart / Checkout" },
                  { name: "🏷️ Eyebrow Badge", type: "badge", desc: "Limited Edition Tag" },
                  { name: "⭐ Trust Seal", type: "badge", desc: "Handcrafted Guarantee" },
                ].map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => {
                      const targetId = selectedSectionId || activePage?.sections[0]?.id;
                      if (targetId && onInsertElementIntoSection) {
                        onInsertElementIntoSection(targetId, item.type);
                      } else {
                        alert("Please add a section to your page first before inserting elements.");
                      }
                    }}
                    className="rounded-xl border border-zinc-200 bg-white p-2 text-left hover:border-[#E23744] hover:bg-[#FEF2F2]/40 transition cursor-pointer"
                  >
                    <p className="text-xs font-bold text-zinc-900">{item.name}</p>
                    <p className="text-[10px] text-zinc-500">{item.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Content & Showcase Tiles */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Content &amp; Media</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { name: "📦 Product Card", type: "card_item", desc: "Add showcase item" },
                  { name: "🖼️ Image Asset", type: "image", desc: "Media showcase" },
                  { name: "🎬 Video Reel", type: "video", desc: "Craft workshop teaser" },
                  { name: "📝 Rich Subtitle", type: "subheading", desc: "Supporting copy" },
                ].map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => {
                      const targetId = selectedSectionId || activePage?.sections[0]?.id;
                      if (targetId && onInsertElementIntoSection) {
                        onInsertElementIntoSection(targetId, item.type);
                      } else {
                        alert("Please add a section to your page first before inserting elements.");
                      }
                    }}
                    className="rounded-xl border border-zinc-200 bg-white p-2 text-left hover:border-[#E23744] hover:bg-[#FEF2F2]/40 transition cursor-pointer"
                  >
                    <p className="text-xs font-bold text-zinc-900">{item.name}</p>
                    <p className="text-[10px] text-zinc-500">{item.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: PAGES MANAGER */}
        {activeTab === "pages" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-extrabold text-zinc-900 uppercase tracking-wider">Pages ({config.pages.length})</h3>
                <p className="text-[10px] text-zinc-500">Manage multi-page website navigation and SEO</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddPageForm((prev) => !prev)}
                className="rounded-lg bg-zinc-900 px-2 py-1 text-[11px] font-bold text-white hover:bg-[#E23744] transition"
              >
                + Add Page
              </button>
            </div>

            {/* Add Page Modal / Inline Drawer */}
            {showAddPageForm && (
              <div className="rounded-2xl border border-red-200 bg-red-50/50 p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#E23744]">Create New Website Page</p>
                  <span className="text-[10px] text-zinc-500">Pick template or custom</span>
                </div>

                {/* Quick 1-Click Page Presets */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-600 block">Quick Page Templates:</label>
                  <div className="flex flex-wrap gap-1">
                    {[
                      { name: "Terms & Conditions", slug: "terms" },
                      { name: "Licenses & Documents", slug: "documents" },
                      { name: "Privacy Policy", slug: "privacy-policy" },
                      { name: "Return & Exchange Policy", slug: "return-policy" },
                      { name: "About Us", slug: "about" },
                      { name: "Contact Us", slug: "contact" },
                    ].map((tpl) => (
                      <button
                        key={tpl.slug}
                        type="button"
                        onClick={() => {
                          setNewPageName(tpl.name);
                          setNewPageSlug(tpl.slug);
                        }}
                        className="px-2 py-0.5 rounded-md bg-white border border-red-200 hover:bg-red-100 text-[10px] font-semibold text-zinc-800 transition cursor-pointer"
                      >
                        + {tpl.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-zinc-600">Page Name</label>
                  <input
                    type="text"
                    value={newPageName}
                    onChange={(e) => {
                      setNewPageName(e.target.value);
                      if (!newPageSlug) {
                        setNewPageSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
                      }
                    }}
                    placeholder="e.g. Terms & Conditions, Documents Vault"
                    className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900 focus:outline-none focus:border-[#E23744]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-zinc-600">URL Slug</label>
                  <input
                    type="text"
                    value={newPageSlug}
                    onChange={(e) => setNewPageSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                    placeholder="e.g. lookbook"
                    className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900 font-mono focus:outline-none focus:border-[#E23744]"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddPageForm(false)}
                    className="rounded-lg px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!newPageName.trim()}
                    onClick={() => {
                      onAddPage(newPageName.trim(), newPageSlug.trim() || newPageName.trim().toLowerCase());
                      setNewPageName("");
                      setNewPageSlug("");
                      setShowAddPageForm(false);
                    }}
                    className="rounded-lg bg-[#E23744] px-3 py-1 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    Create Page
                  </button>
                </div>
              </div>
            )}

            {/* List of Pages */}
            <div className="space-y-2">
              {config.pages.map((p) => {
                const isActive = p.id === activePageId;
                return (
                  <div
                    key={p.id}
                    onClick={() => setActivePageId(p.id)}
                    className={`rounded-xl border p-3 transition cursor-pointer ${
                      isActive
                        ? "border-[#E23744] bg-[#FEF2F2] ring-1 ring-[#E23744]"
                        : "border-zinc-200 bg-white hover:border-zinc-300"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-zinc-900">{p.title}</span>
                        {isActive && (
                          <span className="rounded bg-red-100 px-1.5 py-0.2 text-[9px] font-extrabold text-[#E23744]">
                            Active
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {p.slug ? `/${p.slug}` : "/"}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-500">
                      <span>{p.sections.length} sections</span>
                      {config.pages.length > 1 && p.id !== "home" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm(`Delete page "${p.title}"?`)) onDeletePage(p.id);
                          }}
                          className="text-red-500 hover:text-red-700 font-bold"
                        >
                          Delete Page
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Page SEO Metadata Settings */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-3 space-y-2">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                SEO Metadata for {activePage?.title}
              </label>
              <div>
                <label className="text-[11px] font-bold text-zinc-700">SEO Page Title</label>
                <input
                  type="text"
                  value={activePage?.seoTitle || ""}
                  onChange={(e) => onUpdatePageSeo(activePage.id, { seoTitle: e.target.value })}
                  placeholder={`${config.businessName} · Official Storefront`}
                  className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900 focus:outline-none focus:border-[#E23744]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-zinc-700">Meta Description</label>
                <textarea
                  rows={2}
                  value={activePage?.seoDescription || ""}
                  onChange={(e) => onUpdatePageSeo(activePage.id, { seoDescription: e.target.value })}
                  placeholder="Handcrafted boutique items, live inventory and instant checkout on GATE."
                  className="mt-0.5 w-full rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-900 focus:outline-none focus:border-[#E23744]"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: ASSETS (CENTRALIZED MEDIA ASSET MANAGER) */}
        {activeTab === "assets" && (
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-extrabold text-zinc-900 uppercase tracking-wider">Media Assets</h3>
              <p className="text-[10px] text-zinc-500">Upload or choose from curated boutique media library</p>
            </div>

            {/* Asset Upload Dropzone */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3">
              <label className="text-[11px] font-bold text-zinc-800 mb-2 block">Upload New Asset (Image/Logo)</label>
              <ImageUploadPicker
                value=""
                onChange={(url) => {
                  if (onSelectAsset) onSelectAsset(url);
                }}
                label="Choose Device Media"
              />
            </div>

            {/* Synced Canva & Brand Studio Assets */}
            {studioAssets.length > 0 && (
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-[#E23744] uppercase tracking-wider">
                  Synced Creative &amp; Studio Assets
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {studioAssets.map((asset) => (
                    <div
                      key={asset.id}
                      onClick={() => {
                        if (onSelectAsset) onSelectAsset(asset.url);
                      }}
                      className="group relative rounded-xl border border-[#ECE5D8] bg-white p-1.5 overflow-hidden hover:border-[#E23744] cursor-pointer transition"
                    >
                      <div className="h-20 w-full rounded-lg bg-zinc-100 overflow-hidden relative">
                        <img src={asset.url} alt={asset.name} className="h-full w-full object-cover group-hover:scale-105 transition" />
                      </div>
                      <p className="text-[10px] font-bold text-zinc-800 mt-1 truncate">{asset.name}</p>
                      <span className="text-[9px] text-[#E23744] font-bold">
                        {asset.source === "canva" ? "Canva Draft · Apply ↗" : "Click to Apply ↗"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Curated Presets Library */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Curated Stock Library</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { name: "Fine Jewellery", url: "/media/jewellery.jpg" },
                  { name: "Silk Apparel", url: "/media/apparel.jpg" },
                  { name: "Gourmet Confections", url: "/media/food.jpg" },
                  { name: "Artisan Handicrafts", url: "/media/craft.jpg" },
                  { name: "Flea Market Carnival", url: "/media/market.jpg" },
                  { name: "Festival Evening Lights", url: "/media/festival.jpg" },
                ].map((asset) => (
                  <div
                    key={asset.url}
                    onClick={() => {
                      if (onSelectAsset) onSelectAsset(asset.url);
                    }}
                    className="group relative rounded-xl border border-zinc-200 bg-white p-1.5 overflow-hidden hover:border-[#E23744] cursor-pointer transition"
                  >
                    <div className="h-20 w-full rounded-lg bg-zinc-100 overflow-hidden relative">
                      <img src={asset.url} alt={asset.name} className="h-full w-full object-cover group-hover:scale-105 transition" />
                    </div>
                    <p className="text-[10px] font-bold text-zinc-800 mt-1 truncate">{asset.name}</p>
                    <span className="text-[9px] text-[#E23744] font-bold opacity-0 group-hover:opacity-100 transition">
                      Click to Apply ↗
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
