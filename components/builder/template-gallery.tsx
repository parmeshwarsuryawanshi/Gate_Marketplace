"use client";

import React, { useMemo, useState } from "react";
import { WEBSITE_TEMPLATES, mergeExistingBrandIntoTemplate, type WebsiteTemplate } from "@/lib/builder/templates";
import type { WebsiteConfig } from "@/lib/builder/types";
import type { CustomWebsiteTemplate } from "@/lib/types";
import { SectionRenderer } from "./section-registry";

interface TemplateGalleryProps {
  businessName: string;
  existingConfig?: WebsiteConfig;
  customTemplates?: CustomWebsiteTemplate[];
  onApplyTemplate: (config: WebsiteConfig, templateName: string) => void | Promise<void>;
  onDeleteCustomTemplate?: (templateId: string) => void | Promise<void>;
  onClose?: () => void;
}

const CATEGORIES = [
  "All",
  "My Saved",
  "Jewellery",
  "Fashion",
  "Food & Grocery",
  "Electronics",
  "Events",
  "Services",
] as const;

export function TemplateGallery({
  businessName,
  existingConfig,
  customTemplates = [],
  onApplyTemplate,
  onDeleteCustomTemplate,
  onClose,
}: TemplateGalleryProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [previewTarget, setPreviewTarget] = useState<{
    name: string;
    config: WebsiteConfig;
  } | null>(null);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewPageId, setPreviewPageId] = useState<string>("");
  const [applyCandidate, setApplyCandidate] = useState<{
    name: string;
    buildConfig: (keepBrand: boolean) => WebsiteConfig;
  } | null>(null);
  const [applying, setApplying] = useState(false);

  const combinedItems = useMemo(() => {
    const customMapped = customTemplates.map((ct) => ({
      id: ct.id,
      isCustom: true,
      name: ct.name,
      category: "My Saved",
      styleTag: ct.styleTag || "Saved Design",
      description: `Custom saved template (${ct.config.pages.length} pages)`,
      accentColor: ct.config.theme?.primaryColor || "#0F172A",
      previewImage: "/media/hero-banner-main.jpg",
      buildConfig: (keepBrand: boolean) =>
        keepBrand ? mergeExistingBrandIntoTemplate(ct.config, existingConfig) : ct.config,
    }));

    const builtInMapped = WEBSITE_TEMPLATES.map((tpl: WebsiteTemplate) => ({
      id: tpl.id,
      isCustom: false,
      name: tpl.name,
      category: tpl.category,
      styleTag: tpl.styleTag,
      description: tpl.description,
      accentColor: tpl.accentColor,
      previewImage: tpl.previewImage,
      buildConfig: (keepBrand: boolean) =>
        tpl.createConfig(businessName, keepBrand ? existingConfig : undefined),
    }));

    return [...customMapped, ...builtInMapped];
  }, [customTemplates, businessName, existingConfig]);

  const filtered = useMemo(() => {
    return combinedItems.filter((item) => {
      const matchCat = selectedCategory === "All" || item.category === selectedCategory;
      const matchSearch =
        !search.trim() ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.styleTag.toLowerCase().includes(search.toLowerCase()) ||
        item.description.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [combinedItems, selectedCategory, search]);

  async function confirmApply(keepBrand: boolean) {
    if (!applyCandidate) return;
    setApplying(true);
    try {
      const nextConfig = applyCandidate.buildConfig(keepBrand);
      await onApplyTemplate(nextConfig, applyCandidate.name);
      setApplyCandidate(null);
      setPreviewTarget(null);
    } finally {
      setApplying(false);
    }
  }

  const activePreviewPage = previewTarget
    ? previewTarget.config.pages.find((p) => p.id === previewPageId) || previewTarget.config.pages[0]
    : null;

  return (
    <div className="space-y-5">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Modifiable Website Templates ({WEBSITE_TEMPLATES.length + customTemplates.length})
          </h2>
          <p className="text-xs text-slate-500">
            Preview any layout live, apply it to your storefront or event site, and customize every section in Studio.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates..."
            className="w-52 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-[#E23744] focus:outline-none"
          />
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-full px-3 py-1 text-xs font-bold transition ${
              selectedCategory === cat
                ? "bg-[#0F172A] text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {cat}
            {cat === "My Saved" ? ` (${customTemplates.length})` : ""}
          </button>
        ))}
      </div>

      {/* Template Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center text-xs text-slate-500">
          No templates match &ldquo;{search || selectedCategory}&rdquo;.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="group rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs hover:shadow-md hover:border-[#E23744]/40 transition flex flex-col justify-between"
            >
              <div>
                <div className="relative h-36 bg-slate-100 overflow-hidden">
                  <img
                    src={item.previewImage}
                    alt={item.name}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span
                    className="absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow-xs"
                    style={{ backgroundColor: item.accentColor }}
                  >
                    {item.styleTag}
                  </span>
                  {item.isCustom && onDeleteCustomTemplate && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomTemplate(item.id)}
                      title="Delete saved template"
                      className="absolute top-2 right-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-rose-600 hover:bg-rose-50"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="p-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm text-slate-900 line-clamp-1">{item.name}</h3>
                    <span
                      className="h-3 w-3 rounded-full shrink-0 border border-slate-200"
                      style={{ backgroundColor: item.accentColor }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="p-3.5 pt-0 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const cfg = item.buildConfig(false);
                    setPreviewTarget({ name: item.name, config: cfg });
                    setPreviewPageId(cfg.pages[0]?.id || "");
                    setPreviewDevice("desktop");
                  }}
                  className="flex-1 rounded-xl border border-slate-200 bg-white py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50 transition"
                >
                  Live Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (existingConfig) {
                      setApplyCandidate({ name: item.name, buildConfig: item.buildConfig });
                    } else {
                      void onApplyTemplate(item.buildConfig(false), item.name);
                    }
                  }}
                  className="flex-1 rounded-xl bg-[#E23744] py-1.5 text-xs font-bold text-white hover:brightness-110 transition"
                >
                  Use Template
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* LIVE PREVIEW MODAL */}
      {previewTarget && activePreviewPage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-6">
          <div className="w-full max-w-6xl h-[90vh] rounded-2xl bg-white shadow-2xl flex flex-col overflow-hidden border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E23744]">
                  Interactive Template Preview
                </span>
                <h3 className="font-bold text-sm text-slate-900">{previewTarget.name}</h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Page Switcher */}
                <div className="flex items-center gap-1 rounded-lg bg-white border border-slate-200 p-0.5 text-xs">
                  {previewTarget.config.pages.map((pg) => (
                    <button
                      key={pg.id}
                      type="button"
                      onClick={() => setPreviewPageId(pg.id)}
                      className={`rounded-md px-2.5 py-1 font-semibold transition ${
                        activePreviewPage.id === pg.id
                          ? "bg-[#0F172A] text-white"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {pg.title}
                    </button>
                  ))}
                </div>

                {/* Desktop / Mobile Switcher */}
                <div className="flex items-center gap-1 rounded-lg bg-white border border-slate-200 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("desktop")}
                    className={`rounded-md px-2 py-1 font-bold ${
                      previewDevice === "desktop" ? "bg-[#E23744] text-white" : "text-slate-600"
                    }`}
                  >
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("mobile")}
                    className={`rounded-md px-2 py-1 font-bold ${
                      previewDevice === "mobile" ? "bg-[#E23744] text-white" : "text-slate-600"
                    }`}
                  >
                    Mobile
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const matched = combinedItems.find((i) => i.name === previewTarget.name);
                    if (matched) {
                      if (existingConfig) {
                        setApplyCandidate({ name: matched.name, buildConfig: matched.buildConfig });
                      } else {
                        void onApplyTemplate(matched.buildConfig(false), matched.name);
                      }
                    }
                  }}
                  className="rounded-xl bg-[#E23744] px-3.5 py-1.5 text-xs font-bold text-white hover:brightness-110"
                >
                  Use This Template
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTarget(null)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-slate-100 p-4 flex justify-center">
              <div
                className={`bg-white shadow-lg overflow-y-auto transition-all ${
                  previewDevice === "mobile" ? "w-[390px] rounded-3xl border-4 border-slate-800" : "w-full rounded-xl"
                }`}
              >
                {activePreviewPage.sections.map((sec) => (
                  <SectionRenderer
                    key={sec.id}
                    section={sec}
                    socials={previewTarget.config.socialLinks}
                    pages={previewTarget.config.pages}
                    activePageId={activePreviewPage.id}
                    onSelectPage={setPreviewPageId}
                    shopName={previewTarget.config.businessName}
                    viewMode={previewDevice}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* APPLY CONFIRMATION MODAL */}
      {applyCandidate && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4">
            <h3 className="font-bold text-base text-slate-900">
              Apply &ldquo;{applyCandidate.name}&rdquo;?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Choose whether to keep your existing business name, logo, and social links, or start fresh with the template&apos;s demo content. You can customize every section afterward.
            </p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={applying}
                onClick={() => confirmApply(true)}
                className="w-full rounded-xl bg-[#E23744] py-2.5 text-xs font-bold text-white hover:brightness-110 transition"
              >
                {applying ? "Applying…" : "Apply Template & Keep My Business Info"}
              </button>
              <button
                type="button"
                disabled={applying}
                onClick={() => confirmApply(false)}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 transition"
              >
                Start Fresh with Template Demo Content
              </button>
              <button
                type="button"
                onClick={() => setApplyCandidate(null)}
                className="w-full py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
