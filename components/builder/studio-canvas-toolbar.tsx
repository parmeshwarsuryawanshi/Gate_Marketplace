"use client";

import React from "react";

interface StudioCanvasToolbarProps {
  viewMode: "desktop" | "tablet" | "mobile";
  setViewMode: (mode: "desktop" | "tablet" | "mobile") => void;
  canvasZoom: number;
  setCanvasZoom: (zoom: number | ((prev: number) => number)) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  spotlightMode: boolean;
  setSpotlightMode: (val: boolean | ((prev: boolean) => boolean)) => void;
  showLayoutGuides?: boolean;
  setShowLayoutGuides?: (val: boolean | ((prev: boolean) => boolean)) => void;
  isCanvasEditing: boolean;
  setIsCanvasEditing: (val: boolean) => void;
  saveStatus: string | null;
  publicUrl?: string;
  isSaving: boolean;
  hasUnsavedDevChanges?: boolean;
  onSave: () => void;
  onPublishProd?: () => void;
  onOpenCheckpoints?: () => void;
  onSaveAndPreview?: () => void;
}

export function StudioCanvasToolbar({
  viewMode,
  setViewMode,
  canvasZoom,
  setCanvasZoom,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  spotlightMode,
  setSpotlightMode,
  showLayoutGuides = false,
  setShowLayoutGuides,
  isCanvasEditing,
  setIsCanvasEditing,
  saveStatus,
  publicUrl,
  isSaving,
  hasUnsavedDevChanges,
  onSave,
  onPublishProd,
  onOpenCheckpoints,
  onSaveAndPreview,
}: StudioCanvasToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-white px-4 py-2.5 shadow-2xs">
      {/* LEFT: DEVICE VIEWPORT TOGGLES */}
      <div className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100 p-1">
        <button
          type="button"
          onClick={() => setViewMode("desktop")}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
            viewMode === "desktop"
              ? "bg-white text-zinc-900 shadow-2xs"
              : "text-zinc-600 hover:text-zinc-900"
          }`}
          title="Desktop Canvas (100% Fluid)"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          <span className="hidden sm:inline">Desktop</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode("tablet")}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
            viewMode === "tablet"
              ? "bg-white text-zinc-900 shadow-2xs"
              : "text-zinc-600 hover:text-zinc-900"
          }`}
          title="Tablet Viewport (768px Frame)"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
          <span className="hidden sm:inline">Tablet</span>
          <span className="text-[10px] text-zinc-400 font-normal">768px</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode("mobile")}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
            viewMode === "mobile"
              ? "bg-white text-zinc-900 shadow-2xs"
              : "text-zinc-600 hover:text-zinc-900"
          }`}
          title="Mobile Viewport (375px iPhone Frame)"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
          <span className="hidden sm:inline">Mobile</span>
          <span className="text-[10px] text-zinc-400 font-normal">375px</span>
        </button>
      </div>

      {/* CENTER: ZOOM & HISTORY CONTROLS */}
      <div className="flex items-center gap-2">
        {/* Undo / Redo */}
        <div className="flex items-center rounded-xl border border-zinc-200 bg-white p-0.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 disabled:hover:bg-transparent transition"
            title="Undo (Ctrl+Z)"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a5 5 0 015 5v2m-15-7l4-4m-4 4l4 4" />
            </svg>
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            className="rounded-lg p-1.5 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 disabled:hover:bg-transparent transition"
            title="Redo (Ctrl+Y)"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 10H11a5 5 0 00-5 5v2m15-7l-4-4m4 4l-4 4" />
            </svg>
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2 py-1 text-xs font-bold text-zinc-700">
          <button
            type="button"
            onClick={() => setCanvasZoom((prev) => Math.max(50, prev - 10))}
            className="rounded p-0.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition"
            title="Zoom Out"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
            </svg>
          </button>
          <span className="w-10 text-center text-[11px] tabular-nums">{canvasZoom}%</span>
          <button
            type="button"
            onClick={() => setCanvasZoom((prev) => Math.min(150, prev + 10))}
            className="rounded p-0.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition"
            title="Zoom In"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
          </button>
          {canvasZoom !== 100 && (
            <button
              type="button"
              onClick={() => setCanvasZoom(100)}
              className="ml-1 text-[10px] text-zinc-400 hover:text-zinc-700"
              title="Reset Zoom to 100%"
            >
              Reset
            </button>
          )}
        </div>

        {/* Edit vs Live Interactive Preview Switch */}
        <div className="flex items-center rounded-xl border border-zinc-200 bg-zinc-100 p-1">
          <button
            type="button"
            onClick={() => setIsCanvasEditing(true)}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
              isCanvasEditing
                ? "bg-white text-zinc-900 shadow-2xs"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
            title="Edit Mode: Click sections to edit, drag to reorder"
          >
            <span>✏️ Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCanvasEditing(false)}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
              !isCanvasEditing
                ? "bg-emerald-600 text-white shadow-2xs"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
            title="Interactive Preview Mode: Test links, pages, sliders & cart right here"
          >
            <span>▶ Test Site</span>
          </button>
        </div>

        {/* Focus Spotlight Toggle */}
        <button
          type="button"
          onClick={() => setSpotlightMode((prev) => !prev)}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
            spotlightMode
              ? "border-red-200 bg-red-50 text-[#E23744]"
              : "border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900"
          }`}
          title="Dim unselected sections to focus on active element"
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
          <span className="hidden sm:inline">Spotlight</span>
        </button>

        {/* Layout X-Ray / Structural Guides Toggle */}
        {setShowLayoutGuides && (
          <button
            type="button"
            onClick={() => setShowLayoutGuides((prev) => !prev)}
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
              showLayoutGuides
                ? "border-sky-300 bg-sky-50 text-sky-700 shadow-2xs"
                : "border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900"
            }`}
            title="Show live structural X-Ray outlines & positioning tags on every element inside the canvas"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h14a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4z" />
            </svg>
            <span className="hidden sm:inline">Layout X-Ray</span>
          </button>
        )}
      </div>

      {/* RIGHT: SAVE, LIVE PREVIEW & PUBLISH */}
      <div className="flex items-center gap-2">
        {saveStatus && (
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center gap-1.5 animate-fade-in">
            <svg className="h-3.5 w-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            {saveStatus}
          </span>
        )}

        {onOpenCheckpoints && (
          <button
            type="button"
            onClick={onOpenCheckpoints}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 px-3 py-1.5 text-xs font-bold text-zinc-800 transition shadow-2xs cursor-pointer"
            title="Manage DEV / UAT / PROD environments, save checkpoints & Git checkout"
          >
            <span className={`h-2 w-2 rounded-full ${hasUnsavedDevChanges ? "bg-amber-500 animate-pulse" : "bg-sky-500"}`} />
            <span>Checkpoints · Env</span>
          </button>
        )}

        {publicUrl && (
          onSaveAndPreview ? (
            <button
              type="button"
              onClick={onSaveAndPreview}
              disabled={isSaving}
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 transition shadow-2xs cursor-pointer disabled:opacity-60"
              title="Save DEV checkpoint and preview unpublished DEV environment in new tab"
            >
              <span>Preview DEV</span>
              <svg className="h-3.5 w-3.5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </button>
          ) : (
            <a
              href={publicUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 transition shadow-2xs"
              title="Open published public website in new tab"
            >
              <span>Preview Live</span>
              <svg className="h-3.5 w-3.5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          )
        )}

        <button
          type="button"
          onClick={onSave}
          disabled={isSaving}
          title="Save checkpoint to DEV without updating live PROD website"
          className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white px-3 py-1.5 text-xs font-bold shadow-xs transition active:scale-95 disabled:opacity-60"
        >
          <span>{isSaving ? "Saving..." : "Save Checkpoint"}</span>
        </button>

        {onPublishProd && (
          <button
            type="button"
            onClick={onPublishProd}
            disabled={isSaving}
            title="Publish changes live to original PROD website"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#E23744] hover:bg-[#c92f3b] text-white px-3.5 py-1.5 text-xs font-bold shadow-xs transition active:scale-95 disabled:opacity-60"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            <span>Deploy PROD</span>
          </button>
        )}
      </div>
    </div>
  );
}
