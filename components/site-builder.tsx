"use client";

import { STALL_CATALOG, type SitePlan } from "@/lib/site-plan";
import { useState } from "react";

export function SiteBuilder({ plan, onChange }: { plan: SitePlan; onChange: (plan: SitePlan) => void }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    home: true,
    menu: true,
    story: false,
    order: false,
    markets: false,
    reviews: false,
    contact: false,
  });

  function toggleExpand(pageId: string) {
    setExpanded((prev) => ({ ...prev, [pageId]: !prev[pageId] }));
  }

  function setPage(pageId: string, on: boolean) {
    onChange({
      pages: plan.pages.map((page) => (page.id === pageId ? { ...page, on } : page)),
    });
  }

  function setSection(pageId: string, sectionId: string, on: boolean) {
    onChange({
      pages: plan.pages.map((page) =>
        page.id === pageId
          ? { ...page, sections: page.sections.map((section) => (section.id === sectionId ? { ...section, on } : section)) }
          : page,
      ),
    });
  }

  function setComponent(pageId: string, sectionId: string, componentId: string, on: boolean) {
    onChange({
      pages: plan.pages.map((page) =>
        page.id === pageId
          ? {
              ...page,
              sections: page.sections.map((section) =>
                section.id === sectionId
                  ? {
                      ...section,
                      components: section.components.map((component) =>
                        component.id === componentId ? { ...component, on } : component,
                      ),
                    }
                  : section,
              ),
            }
          : page,
      ),
    });
  }

  const pagesOn = plan.pages.filter((page) => page.on).length;
  const sectionsOn = plan.pages.reduce((sum, page) => sum + page.sections.filter((section) => page.on && section.on).length, 0);
  const componentsOn = plan.pages.reduce(
    (sum, page) =>
      sum +
      page.sections.reduce(
        (secSum, sec) => secSum + sec.components.filter((comp) => page.on && sec.on && comp.on).length,
        0,
      ),
    0,
  );

  return (
    <section id="page" className="rounded-3xl border border-[#E4E4E7] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1C1C1C]">Pages, Sections & Components</h2>
          <p className="mt-1 text-xs text-[#71717A]">
            Customize what customers can see on your storefront. Everything defaults to On.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-[#F8F8F8] px-3 py-1.5 text-xs font-semibold text-[#5c5148]">
          <span className="font-bold text-[#E23744]">{pagesOn}/7</span> pages ·{" "}
          <span className="font-bold text-[#E23744]">{sectionsOn}/16</span> sections ·{" "}
          <span className="font-bold text-[#E23744]">{componentsOn}/33</span> components on
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {STALL_CATALOG.map((page) => {
          const choice = plan.pages.find((item) => item.id === page.id);
          const isPageOn = choice?.on !== false;
          const isExpanded = expanded[page.id] ?? false;
          const pageSections = page.sections;
          const activeSecCount = pageSections.filter((s) => choice?.sections.find((cs) => cs.id === s.id)?.on !== false).length;

          return (
            <div
              key={page.id}
              className={`rounded-2xl border transition ${
                isPageOn ? "border-[#E4E4E7] bg-white shadow-2xs" : "border-[#f0eae1] bg-[#faf8f5] opacity-75"
              }`}
            >
              {/* Page Card Header */}
              <div className="flex items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPage(page.id, !isPageOn)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      isPageOn ? "bg-[#1f7a4d]" : "bg-[#d4c8b8]"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        isPageOn ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>

                  <div>
                    <span className="font-bold text-[#1C1C1C]">{page.label}</span>
                    <span className="ml-2 rounded-md bg-[#F4F4F5] px-2 py-0.5 text-[11px] font-medium text-[#71717A]">
                      {page.id === "home" ? "/" : `/${page.id}`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#71717A]">
                    {isPageOn ? `${activeSecCount}/${pageSections.length} sections` : "Turned off"}
                  </span>
                  {isPageOn ? (
                    <button
                      type="button"
                      onClick={() => toggleExpand(page.id)}
                      className="rounded-lg bg-[#F8F8F8] px-2.5 py-1 text-xs font-semibold text-[#5c5148] hover:bg-[#f0e8dc]"
                    >
                      {isExpanded ? "Hide details ▲" : "Edit sections ▼"}
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Collapsible Sections & Components */}
              {isPageOn && isExpanded ? (
                <div className="border-t border-[#f4eee5] bg-[#F8F8F8] p-4">
                  <div className="space-y-4">
                    {page.sections.map((section) => {
                      const sectionChoice = choice?.sections.find((item) => item.id === section.id);
                      const isSecOn = sectionChoice?.on !== false;

                      return (
                        <div key={section.id} className="rounded-xl border border-[#e8ded1] bg-white p-3.5">
                          <label className="flex items-center justify-between gap-3 text-sm font-semibold text-[#1C1C1C]">
                            <span className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full bg-[#E23744]" />
                              {section.label}
                            </span>
                            <input
                              type="checkbox"
                              checked={isSecOn}
                              onChange={(input) => setSection(page.id, section.id, input.target.checked)}
                              className="h-4 w-4 rounded accent-[#E23744]"
                            />
                          </label>

                          {isSecOn ? (
                            <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#f4ece1] pt-2.5">
                              {section.components.map((component) => {
                                const on = sectionChoice?.components.find((item) => item.id === component.id)?.on !== false;
                                return (
                                  <button
                                    key={component.id}
                                    type="button"
                                    onClick={() => setComponent(page.id, section.id, component.id, !on)}
                                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                                      on
                                        ? "bg-[#1C1C1C] text-[#F4F4F5] shadow-2xs hover:bg-[#3d3127]"
                                        : "bg-[#e8ded0] text-[#71717A] line-through hover:bg-[#ddcfbf]"
                                    }`}
                                  >
                                    {component.label} {on ? "✓" : "×"}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="mt-1 text-xs text-[#a39485] italic">Section turned off</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
