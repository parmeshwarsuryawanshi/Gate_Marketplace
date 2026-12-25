"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useMarket } from "@/components/market-provider";
import { postJson } from "@/components/market-store";
import { inr } from "@/lib/format";
import { exportElementAsImage, exportElementAsSvg, renderElementToDataUrl } from "@/lib/creative-export";
import { QrCodeSvg } from "@/lib/event-planner/qr-code";
import { DoorwayGMark } from "@/components/brand-logo";
import { BrandKitModal } from "@/components/brand-kit-modal";
import { CanvaRightInspector } from "./canva-right-inspector";

// -------------------------------------------------------------
// TYPES & DATA STRUCTURES
// -------------------------------------------------------------
export type CanvasFormat =
  | "instagram_post"
  | "story_status"
  | "portrait_flyer"
  | "web_banner"
  | "product_square"
  | "floor_plan"
  | "standee_a5";

export interface FormatConfig {
  id: CanvasFormat;
  label: string;
  desc: string;
  width: number;
  height: number;
  aspect: string;
}

export const FORMATS: FormatConfig[] = [
  { id: "instagram_post", label: "Instagram Post", desc: "1080 × 1080 · Square 1:1", width: 540, height: 540, aspect: "aspect-square" },
  { id: "story_status", label: "Story / Status", desc: "1080 × 1920 · Vertical 9:16", width: 340, height: 604, aspect: "aspect-[9/16]" },
  { id: "portrait_flyer", label: "Portrait Flyer", desc: "1080 × 1350 · Showcase 4:5", width: 440, height: 550, aspect: "aspect-[4/5]" },
  { id: "web_banner", label: "Web Banner", desc: "1200 × 630 · Landscape 16:9", width: 620, height: 348, aspect: "aspect-[16/9]" },
  { id: "product_square", label: "Product Card", desc: "800 × 800 · Clean 1:1", width: 500, height: 500, aspect: "aspect-square" },
  { id: "floor_plan", label: "Floor Plan Blueprint", desc: "1200 × 800 · Landscape 3:2", width: 660, height: 440, aspect: "aspect-[3/2]" },
  { id: "standee_a5", label: "Tabletop Standee", desc: "A5 Printable · 5×7 Ratio", width: 400, height: 560, aspect: "aspect-[5/7]" },
];

export type LayerType = "text" | "shape" | "image" | "badge" | "qr" | "button";

export interface ButtonActionConfig {
  type: "url" | "whatsapp" | "call" | "store" | "catalogue" | "social";
  url?: string;
  phone?: string;
  whatsappMessage?: string;
  platform?: "instagram" | "whatsapp" | "facebook" | "youtube" | "twitter" | "linkedin" | "telegram";
  openInNewTab?: boolean;
}

export interface CanvasLayer {
  id: string;
  type: LayerType;
  name: string;
  x: number; // percentage (0 - 100)
  y: number; // percentage (0 - 100)
  width?: number; // percentage (0 - 100)
  height?: number; // percentage (0 - 100)
  rotation?: number; // degrees (-180 to 180)
  opacity?: number; // 0 to 1
  zIndex: number;
  locked?: boolean;
  hidden?: boolean;
  groupId?: string; // For grouped elements

  // Text Properties
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: "normal" | "600" | "bold" | "800" | "900";
  fontStyle?: "normal" | "italic";
  textDecoration?: "none" | "underline" | "line-through";
  textTransform?: "none" | "uppercase";
  textEffect?: "none" | "shadow" | "lift" | "hollow" | "neon" | "pill" | "curved";
  color?: string;
  textAlign?: "left" | "center" | "right";
  letterSpacing?: number;
  lineHeight?: number;
  textShadow?: boolean;
  textBgColor?: string;

  // Shape Properties
  shapeType?: "rectangle" | "rounded" | "circle" | "pill" | "line" | "starburst" | "wave" | "splatter";
  fillColor?: string;
  gradientFill?: string;
  strokeColor?: string;
  strokeWidth?: number;
  borderRadius?: number;
  shadow?: "none" | "soft" | "elevated" | "glow" | "deep";

  // Image Properties
  src?: string;
  filter?: "none" | "warm" | "contrast" | "grayscale" | "sepia";
  imageMask?: "none" | "circle" | "arch" | "rounded" | "hexagon" | "star";
  brightness?: number;
  contrast?: number;
  saturate?: number;
  objectFit?: "cover" | "contain";
  flipH?: boolean;
  flipV?: boolean;

  // Badge / Stamp / QR Properties
  badgeLabel?: string;
  badgeIcon?: string;
  qrData?: string;

  // Interactive Button Properties
  buttonLabel?: string;
  buttonIcon?: "whatsapp" | "instagram" | "facebook" | "youtube" | "twitter" | "linkedin" | "telegram" | "phone" | "cart" | "globe" | "arrow" | "map" | "none";
  buttonBg?: string;
  buttonColor?: string;
  buttonAction?: ButtonActionConfig;
}

export interface BackgroundStyle {
  type: "color" | "gradient" | "image";
  value: string; // color, CSS gradient, or image URL
  name: string;
  imageFit?: "cover" | "contain";
  imageOpacity?: number; // 0 to 1
  imageBlur?: number; // 0 to 20
  tintColor?: string;
  tintOpacity?: number; // 0 to 1
  animation?: "none" | "mesh" | "pulse" | "shimmer";
}

export interface DesignPage {
  id: string;
  title: string;
  layers: CanvasLayer[];
  bg: BackgroundStyle;
}

const BG_PRESETS: BackgroundStyle[] = [
  { type: "gradient", value: "linear-gradient(135deg, #E23744 0%, #EA580C 52%, #D97706 100%)", name: "Gate Flame", animation: "none" },
  { type: "gradient", value: "linear-gradient(135deg, #8B0000 0%, #CB202D 50%, #E23744 100%)", name: "Crimson Velvet", animation: "none" },
  { type: "gradient", value: "linear-gradient(135deg, #FCF7EF 0%, #FFF7ED 55%, #FEF3C7 100%)", name: "Warm Bazaar Cream", animation: "none" },
  { type: "gradient", value: "linear-gradient(135deg, #092618 0%, #0D3B26 50%, #175E3C 100%)", name: "Royal Emerald", animation: "none" },
  { type: "gradient", value: "linear-gradient(135deg, #451A03 0%, #78350F 50%, #D97706 100%)", name: "Artisan Ochre", animation: "none" },
  { type: "color", value: "#FFFFFF", name: "Pure White", animation: "none" },
  { type: "color", value: "#FCF7EF", name: "Bazaar Ivory", animation: "none" },
  { type: "color", value: "#FEF2F2", name: "Blush Crimson", animation: "none" },
];

const CANVA_STYLE_THEMES = [
  {
    id: "gate_flame",
    name: "Gate Flame",
    bg: BG_PRESETS[0],
    headingFont: "'Playfair Display', serif",
    bodyFont: "'Montserrat', sans-serif",
    primaryText: "#FFFFFF",
    secondaryText: "#FEF3C7",
    accentFill: "#FFFFFF",
    accentText: "#C81E2B",
  },
  {
    id: "bazaar_cream",
    name: "Bazaar Cream",
    bg: BG_PRESETS[2],
    headingFont: "var(--font-outfit), sans-serif",
    bodyFont: "'Montserrat', sans-serif",
    primaryText: "#0F172A",
    secondaryText: "#57534E",
    accentFill: "#E23744",
    accentText: "#FFFFFF",
  },
  {
    id: "jaipur_saffron",
    name: "Jaipur Saffron",
    bg: { type: "gradient", value: "linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 50%, #FDE68A 100%)", name: "Jaipur Saffron", animation: "none" } as BackgroundStyle,
    headingFont: "'Bebas Neue', sans-serif",
    bodyFont: "'Montserrat', sans-serif",
    primaryText: "#7C2D12",
    secondaryText: "#9A3412",
    accentFill: "#EA580C",
    accentText: "#FFFFFF",
  },
  {
    id: "royal_emerald",
    name: "Emerald Night",
    bg: BG_PRESETS[3],
    headingFont: "'Playfair Display', serif",
    bodyFont: "var(--font-outfit), sans-serif",
    primaryText: "#FFFFFF",
    secondaryText: "#D1FAE5",
    accentFill: "#F59E0B",
    accentText: "#0F172A",
  },
  {
    id: "clean_studio",
    name: "Minimal White",
    bg: BG_PRESETS[5],
    headingFont: "'Oswald', sans-serif",
    bodyFont: "var(--font-outfit), sans-serif",
    primaryText: "#0F172A",
    secondaryText: "#475569",
    accentFill: "#E23744",
    accentText: "#FFFFFF",
  },
];

const STOCK_BACKGROUNDS = [
  { name: "Luxury Dark Marble", src: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80" },
  { name: "Artisan Workshop Wood", src: "https://images.unsplash.com/photo-1546484396-fb3fc6f95f98?auto=format&fit=crop&w=1200&q=80" },
  { name: "Golden Bokeh Lights", src: "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=1200&q=80" },
  { name: "Modern Minimal Texture", src: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80" },
  { name: "Night Flea Market Ambient", src: "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1200&q=80" },
];

const FONTS = [
  { id: "var(--font-outfit), sans-serif", label: "Outfit (Modern Sans)" },
  { id: "'Playfair Display', serif", label: "Playfair Display (Luxury Serif)" },
  { id: "'Montserrat', sans-serif", label: "Montserrat (Clean Geometric)" },
  { id: "'Bebas Neue', sans-serif", label: "Bebas Neue (Heavy Headline)" },
  { id: "'Oswald', sans-serif", label: "Oswald (Condensed Bold)" },
  { id: "'Caveat', cursive", label: "Caveat (Handcrafted Script)" },
  { id: "var(--font-devanagari), 'Noto Sans Devanagari', sans-serif", label: "Noto Sans Devanagari (मराठी / हिंदी)" },
];

const STICKER_PRESETS = [
  { id: "handcrafted", label: "100% Handcrafted", icon: "★" },
  { id: "hallmarked", label: "BIS Hallmarked Purity", icon: "✓" },
  { id: "pure_silver", label: "Pure 925 Silver", icon: "✨" },
  { id: "pay_arrival", label: "Pay on Arrival · Cash/UPI", icon: "💵" },
  { id: "freshly_made", label: "Freshly Made Today", icon: "🌿" },
  { id: "limited_batch", label: "Limited Edition Batch", icon: "🏷" },
  { id: "doorstep", label: "45-Min Gate Delivery", icon: "⚡" },
  { id: "pune_flea", label: "Live at Amanora Flea", icon: "🎪" },
  { id: "bestseller", label: "Customer Favorite", icon: "❤️" },
  { id: "stall_10x10", label: "Stall 10×10 ft", icon: "📐" },
  { id: "food_court", label: "Food Court Pavilion", icon: "🍔" },
  { id: "live_stage", label: "Live Stage 🎸", icon: "🎤" },
  { id: "entry_gate", label: "Entry Gate 🚪", icon: "🎫" },
  { id: "restrooms", label: "Restrooms 🚻", icon: "🚾" },
];

// Helper to render standard SVG brand icons
function renderButtonSvgIcon(icon?: string, className = "w-4 h-4") {
  switch (icon) {
    case "whatsapp":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
        </svg>
      );
    case "instagram":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
        </svg>
      );
    case "facebook":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      );
    case "youtube":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case "twitter":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
        </svg>
      );
    case "telegram":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.18-.357.295-.6.295-.002 0-.003 0-.005 0l.213-3.054 5.56-5.022c.24-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.643-.204-.657-.643.136-.953l11.57-4.458c.538-.196 1.006.128.832.941z" />
        </svg>
      );
    case "phone":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
        </svg>
      );
    case "cart":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      );
    case "globe":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
        </svg>
      );
    case "arrow":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
        </svg>
      );
    case "map":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    default:
      return null;
  }
}

// Initial starter template layers
function getTemplateLayers(
  templateName: string,
  shopName: string,
  _shopCategory: string,
  eventContext?: { title?: string; venueName?: string; date?: string; stallCode?: string }
): CanvasLayer[] {
  const evTitle = eventContext?.title || "Amanora Sunset Flea Festival";
  const evVenue = eventContext?.venueName || "Amanora Town Center";
  const evDate = eventContext?.date || "Saturday, 28 Nov";
  const stallCode = eventContext?.stallCode || "A-02";

  // 1. STALL TEMPLATE: NEW PRODUCT LAUNCH
  if (templateName === "product_launch") {
    return [
      {
        id: "launch-badge",
        type: "badge",
        name: "Launch Badge",
        x: 50,
        y: 8,
        badgeLabel: "NEW PRODUCT LAUNCH · 100% ARTISANAL",
        fillColor: "#059669",
        color: "#FFFFFF",
        zIndex: 2,
      },
      {
        id: "launch-brand",
        type: "text",
        name: "Brand Title",
        x: 50,
        y: 17,
        text: shopName || "ROYAL HANDCRAFTED",
        fontSize: 30,
        fontFamily: "'Playfair Display', serif",
        fontWeight: "900",
        color: "#FFFFFF",
        textAlign: "center",
        zIndex: 3,
      },
      {
        id: "launch-img",
        type: "image",
        name: "Product Drop Hero",
        x: 50,
        y: 44,
        width: 68,
        height: 38,
        src: "/media/jewellery.jpg",
        borderRadius: 20,
        shadow: "elevated",
        zIndex: 4,
      },
      {
        id: "launch-title",
        type: "text",
        name: "Product Name & Price",
        x: 50,
        y: 70,
        text: "Signature Kundan Choker Drop · Special Price ₹1,899",
        fontSize: 14,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "bold",
        color: "#FFFFFF",
        textAlign: "center",
        zIndex: 5,
      },
      {
        id: "launch-btn",
        type: "button",
        name: "Instant Order Button",
        x: 50,
        y: 84,
        width: 56,
        height: 9,
        buttonLabel: "Buy Online · Stall Pickup or Delivery",
        buttonIcon: "cart",
        buttonBg: "#E23744",
        buttonColor: "#FFFFFF",
        borderRadius: 14,
        shadow: "glow",
        zIndex: 6,
      },
    ];
  }

  // 2. STALL TEMPLATE: FLEA LOCATION ANNOUNCEMENT
  if (templateName === "flea_location") {
    return [
      {
        id: "loc-badge",
        type: "badge",
        name: "Flea Marker Badge",
        x: 50,
        y: 8,
        badgeLabel: `VISIT OUR STALL AT ${evTitle.toUpperCase()}`,
        fillColor: "#D97706",
        color: "#FFFFFF",
        zIndex: 2,
      },
      {
        id: "loc-brand",
        type: "text",
        name: "Brand Name",
        x: 50,
        y: 18,
        text: shopName || "ARTISAN POP-UP",
        fontSize: 32,
        fontFamily: "'Playfair Display', serif",
        fontWeight: "900",
        color: "#FFFFFF",
        textAlign: "center",
        zIndex: 3,
      },
      {
        id: "loc-card",
        type: "shape",
        name: "Stall Location Box",
        x: 50,
        y: 45,
        width: 74,
        height: 28,
        shapeType: "rounded",
        fillColor: "#FFFFFF",
        borderRadius: 20,
        shadow: "elevated",
        zIndex: 4,
      },
      {
        id: "loc-booth-txt",
        type: "text",
        name: "Booth Code",
        x: 50,
        y: 40,
        text: `BOOTH ${stallCode} · CENTRAL AVENUE`,
        fontSize: 22,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "900",
        color: "#E23744",
        textAlign: "center",
        zIndex: 5,
      },
      {
        id: "loc-venue-txt",
        type: "text",
        name: "Venue & Date",
        x: 50,
        y: 50,
        text: `${evVenue} · ${evDate} · 3 PM to 10 PM`,
        fontSize: 12,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "bold",
        color: "#0F172A",
        textAlign: "center",
        zIndex: 5,
      },
      {
        id: "loc-callout",
        type: "text",
        name: "Exhibition Highlight",
        x: 50,
        y: 72,
        text: "Special Flea Discounts · Live Custom Fitting · Free Gifts",
        fontSize: 13,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "600",
        color: "#FFFFFF",
        textAlign: "center",
        zIndex: 5,
      },
      {
        id: "loc-btn",
        type: "button",
        name: "Directions CTA",
        x: 50,
        y: 84,
        width: 52,
        height: 9,
        buttonLabel: "Get Venue Directions on Map",
        buttonIcon: "map",
        buttonBg: "#059669",
        buttonColor: "#FFFFFF",
        borderRadius: 14,
        shadow: "glow",
        zIndex: 6,
      },
    ];
  }

  // 3. STALL TEMPLATE: COUNTERTOP UPI & INSTAGRAM STANDEE
  if (templateName === "counter_qr_standee") {
    return [
      {
        id: "stand-bg",
        type: "shape",
        name: "Standee Background Card",
        x: 50,
        y: 50,
        width: 86,
        height: 90,
        shapeType: "rounded",
        fillColor: "#FFFFFF",
        borderRadius: 24,
        shadow: "elevated",
        zIndex: 1,
      },
      {
        id: "stand-brand",
        type: "text",
        name: "Shop Name",
        x: 50,
        y: 15,
        text: shopName || "ARTISAN BOUTIQUE",
        fontSize: 26,
        fontFamily: "'Playfair Display', serif",
        fontWeight: "900",
        color: "#0F172A",
        textAlign: "center",
        zIndex: 2,
      },
      {
        id: "stand-sub",
        type: "text",
        name: "Pay or Follow Sub",
        x: 50,
        y: 23,
        text: "SCAN TO PAY VIA UPI OR BROWSE ONLINE CATALOGUE",
        fontSize: 10,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "bold",
        color: "#64748B",
        textAlign: "center",
        zIndex: 2,
      },
      {
        id: "stand-qr",
        type: "qr",
        name: "Dynamic UPI & Store QR",
        x: 50,
        y: 48,
        width: 44,
        height: 38,
        qrData: `upi://pay?pa=merchant@upi&pn=${encodeURIComponent(shopName)}`,
        zIndex: 3,
      },
      {
        id: "stand-upi-pill",
        type: "badge",
        name: "Accepted UPIs",
        x: 50,
        y: 72,
        badgeLabel: "GPAY · PHONEPE · PAYTM · BHIM UPI",
        fillColor: "#F1F5F9",
        color: "#0F172A",
        zIndex: 4,
      },
      {
        id: "stand-insta",
        type: "text",
        name: "Instagram Tag",
        x: 50,
        y: 84,
        text: "Tag us in your stories: @gate.market",
        fontSize: 12,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "bold",
        color: "#E23744",
        textAlign: "center",
        zIndex: 4,
      },
    ];
  }

  // 4. EVENT TEMPLATE: OFFICIAL EVENT LAUNCH POSTER
  if (templateName === "event_launch") {
    return [
      {
        id: "ev-badge",
        type: "badge",
        name: "Event Banner Badge",
        x: 50,
        y: 8,
        badgeLabel: "WEEKEND FLEA FESTIVAL · FREE ENTRY PASSES",
        fillColor: "#E23744",
        color: "#FFFFFF",
        zIndex: 2,
      },
      {
        id: "ev-title",
        type: "text",
        name: "Event Main Title",
        x: 50,
        y: 18,
        text: evTitle.toUpperCase(),
        fontSize: 30,
        fontFamily: "'Playfair Display', serif",
        fontWeight: "900",
        color: "#FFFFFF",
        textAlign: "center",
        textShadow: true,
        zIndex: 3,
      },
      {
        id: "ev-hero",
        type: "image",
        name: "Festival Venue Lawn",
        x: 50,
        y: 44,
        width: 72,
        height: 36,
        src: "/media/lawn.jpg",
        borderRadius: 20,
        shadow: "elevated",
        zIndex: 4,
      },
      {
        id: "ev-details",
        type: "text",
        name: "Event Features",
        x: 50,
        y: 69,
        text: `📍 ${evVenue} · 🗓 ${evDate} · 🛍 50+ Artisan Stalls & Gourmet Food`,
        fontSize: 12,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "bold",
        color: "#FFFFFF",
        textAlign: "center",
        zIndex: 5,
      },
      {
        id: "ev-btn",
        type: "button",
        name: "Get Free Pass Button",
        x: 50,
        y: 84,
        width: 58,
        height: 9,
        buttonLabel: "Get Free Instant QR Gate Pass (10s RSVP)",
        buttonIcon: "cart",
        buttonBg: "#059669",
        buttonColor: "#FFFFFF",
        borderRadius: 14,
        shadow: "glow",
        zIndex: 6,
      },
    ];
  }

  // 5. EVENT TEMPLATE: VENDOR CALLING & STALL BOOKING FLYER
  if (templateName === "vendor_calling") {
    return [
      {
        id: "vend-badge",
        type: "badge",
        name: "Stall Registration Badge",
        x: 50,
        y: 8,
        badgeLabel: "STALL REGISTRATION OPEN · FCFS LOCK",
        fillColor: "#2563EB",
        color: "#FFFFFF",
        zIndex: 2,
      },
      {
        id: "vend-title",
        type: "text",
        name: "Headline Callout",
        x: 50,
        y: 18,
        text: "CALLING ARTISANS & MAKERS",
        fontSize: 28,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "900",
        color: "#FFFFFF",
        textAlign: "center",
        zIndex: 3,
      },
      {
        id: "vend-card",
        type: "shape",
        name: "Highlight Box",
        x: 50,
        y: 46,
        width: 76,
        height: 32,
        shapeType: "rounded",
        fillColor: "#FFFFFF",
        borderRadius: 20,
        shadow: "elevated",
        zIndex: 4,
      },
      {
        id: "vend-text-event",
        type: "text",
        name: "Event Subheading",
        x: 50,
        y: 38,
        text: `Exhibit at ${evTitle}`,
        fontSize: 15,
        fontFamily: "'Playfair Display', serif",
        fontWeight: "bold",
        color: "#0F172A",
        textAlign: "center",
        zIndex: 5,
      },
      {
        id: "vend-features",
        type: "text",
        name: "Stall Perks",
        x: 50,
        y: 47,
        text: "✔ 3,500+ Township Buyers Expected\n✔ 10×10 & 6×6 ft Canopy Stalls\n✔ Dedicated Power Points & Prep Counters\n✔ Digital Boutique Storefront on Gate Included",
        fontSize: 11,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "600",
        color: "#334155",
        textAlign: "center",
        zIndex: 5,
      },
      {
        id: "vend-pricing",
        type: "text",
        name: "Stall Pricing",
        x: 50,
        y: 70,
        text: "Stalls From ₹1,500 · Instant Online Confirmation",
        fontSize: 14,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "900",
        color: "#FFFFFF",
        textAlign: "center",
        zIndex: 5,
      },
      {
        id: "vend-btn",
        type: "button",
        name: "Reserve Stall CTA",
        x: 50,
        y: 84,
        width: 54,
        height: 9,
        buttonLabel: "Select Slot on 2D Floor Plan →",
        buttonIcon: "map",
        buttonBg: "#E23744",
        buttonColor: "#FFFFFF",
        borderRadius: 14,
        shadow: "glow",
        zIndex: 6,
      },
    ];
  }

  // 6. EVENT TEMPLATE: LIVE STAGE & ARTIST LINEUP
  if (templateName === "artist_lineup") {
    return [
      {
        id: "art-badge",
        type: "badge",
        name: "Music Lineup Badge",
        x: 50,
        y: 8,
        badgeLabel: "MAIN STAGE · LIVE MUSIC & ENTERTAINMENT",
        fillColor: "#7C3AED",
        color: "#FFFFFF",
        zIndex: 2,
      },
      {
        id: "art-title",
        type: "text",
        name: "Lineup Title",
        x: 50,
        y: 17,
        text: "FESTIVAL LINE-UP",
        fontSize: 34,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "900",
        color: "#FFFFFF",
        textAlign: "center",
        zIndex: 3,
      },
      {
        id: "art-schedule-box",
        type: "shape",
        name: "Schedule Container",
        x: 50,
        y: 48,
        width: 76,
        height: 38,
        shapeType: "rounded",
        fillColor: "#0F172A",
        strokeColor: "#334155",
        strokeWidth: 2,
        borderRadius: 20,
        zIndex: 4,
      },
      {
        id: "art-schedule-txt",
        type: "text",
        name: "Timings & Artists",
        x: 50,
        y: 48,
        text: "5:00 PM · Acoustic Indie Sunset (The Strings Duo)\n6:30 PM · Live Pottery Masterclass\n8:00 PM · Neon Retro DJ Rig & Electronic Beats\n9:30 PM · Acoustic Firefly Finale",
        fontSize: 12,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "bold",
        color: "#F8FAFC",
        textAlign: "center",
        lineHeight: 1.6,
        zIndex: 5,
      },
      {
        id: "art-footer",
        type: "text",
        name: "Festival Venue Sub",
        x: 50,
        y: 73,
        text: `${evVenue} · Free Entry for All Residents`,
        fontSize: 12,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "bold",
        color: "#E2E8F0",
        textAlign: "center",
        zIndex: 5,
      },
      {
        id: "art-btn",
        type: "button",
        name: "Schedule CTA",
        x: 50,
        y: 85,
        width: 52,
        height: 8,
        buttonLabel: "View Full Event Schedule",
        buttonIcon: "arrow",
        buttonBg: "#E23744",
        buttonColor: "#FFFFFF",
        borderRadius: 14,
        zIndex: 6,
      },
    ];
  }

  // 7. EVENT TEMPLATE: DIRECTIONAL & GATE SIGNAGE
  if (templateName === "gate_signage") {
    return [
      {
        id: "sign-bg",
        type: "shape",
        name: "Signage Base",
        x: 50,
        y: 50,
        width: 88,
        height: 88,
        shapeType: "rounded",
        fillColor: "#FFFFFF",
        borderRadius: 24,
        shadow: "elevated",
        zIndex: 1,
      },
      {
        id: "sign-badge",
        type: "badge",
        name: "Gate Marker",
        x: 50,
        y: 15,
        badgeLabel: "GATE 01 · FAST-TRACK ENTRY",
        fillColor: "#059669",
        color: "#FFFFFF",
        zIndex: 2,
      },
      {
        id: "sign-title",
        type: "text",
        name: "Main Welcome Sign",
        x: 50,
        y: 28,
        text: "WELCOME TO THE FLEA",
        fontSize: 26,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "900",
        color: "#0F172A",
        textAlign: "center",
        zIndex: 3,
      },
      {
        id: "sign-body",
        type: "text",
        name: "Instructions",
        x: 50,
        y: 45,
        text: "Please have your Digital QR Gate Pass ready on your screen for fast scanning.\n\nWalk-ins may scan the QR below to register in 10 seconds.",
        fontSize: 13,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "600",
        color: "#475569",
        textAlign: "center",
        zIndex: 3,
      },
      {
        id: "sign-qr",
        type: "qr",
        name: "Gate Registration QR",
        x: 50,
        y: 67,
        width: 30,
        height: 24,
        qrData: `https://gate.market/events/${eventContext?.title || "flea"}/checkin`,
        zIndex: 4,
      },
      {
        id: "sign-dir",
        type: "text",
        name: "Promenade Direction",
        x: 50,
        y: 84,
        text: "Artisan Promenade & Food Court Ahead →",
        fontSize: 13,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "900",
        color: "#E23744",
        textAlign: "center",
        zIndex: 5,
      },
    ];
  }

  // 8. BLUEPRINT
  if (templateName === "floor_plan_blueprint" || templateName === "floor_plan") {
    return [
      {
        id: "fp-bg-grid",
        type: "shape",
        name: "Floor Layout Blueprint Base",
        x: 50,
        y: 50,
        width: 94,
        height: 90,
        shapeType: "rectangle",
        fillColor: "#0F172A",
        strokeColor: "#334155",
        strokeWidth: 2,
        borderRadius: 16,
        zIndex: 1,
      },
      {
        id: "fp-walkway",
        type: "shape",
        name: "Central Visitor Promenade",
        x: 50,
        y: 48,
        width: 86,
        height: 14,
        shapeType: "pill",
        fillColor: "#1E293B",
        strokeColor: "#475569",
        strokeWidth: 1,
        zIndex: 2,
      },
      {
        id: "fp-walkway-txt",
        type: "text",
        name: "Promenade Label",
        x: 50,
        y: 48,
        text: "CENTRAL VISITOR WALKWAY · MAIN PROMENADE",
        fontSize: 12,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "bold",
        color: "#94A3B8",
        textAlign: "center",
        zIndex: 3,
      },
      {
        id: "fp-stall-a1",
        type: "shape",
        name: "Stall A1 (10×10)",
        x: 20,
        y: 26,
        width: 18,
        height: 20,
        shapeType: "rounded",
        fillColor: "#E23744",
        borderRadius: 8,
        zIndex: 4,
      },
      {
        id: "fp-stall-a1-txt",
        type: "text",
        name: "Stall A1 Label",
        x: 20,
        y: 26,
        text: "STALL A1\n10×10 ft · Artisan",
        fontSize: 11,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "bold",
        color: "#FFFFFF",
        textAlign: "center",
        zIndex: 5,
      },
      {
        id: "fp-stall-a2",
        type: "shape",
        name: "Stall A2 (10×10)",
        x: 42,
        y: 26,
        width: 18,
        height: 20,
        shapeType: "rounded",
        fillColor: "#E23744",
        borderRadius: 8,
        zIndex: 4,
      },
      {
        id: "fp-stall-a2-txt",
        type: "text",
        name: "Stall A2 Label",
        x: 42,
        y: 26,
        text: "STALL A2\n10×10 ft · Gems",
        fontSize: 11,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "bold",
        color: "#FFFFFF",
        textAlign: "center",
        zIndex: 5,
      },
      {
        id: "fp-food-court",
        type: "shape",
        name: "Food Court Pavilion",
        x: 75,
        y: 26,
        width: 32,
        height: 20,
        shapeType: "rounded",
        fillColor: "#D97706",
        borderRadius: 10,
        zIndex: 4,
      },
      {
        id: "fp-food-txt",
        type: "text",
        name: "Food Court Label",
        x: 75,
        y: 26,
        text: "FOOD COURT & CAFE\n20×15 ft · Power & Water",
        fontSize: 11,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "bold",
        color: "#FFFFFF",
        textAlign: "center",
        zIndex: 5,
      },
      {
        id: "fp-stage",
        type: "shape",
        name: "Live Stage",
        x: 25,
        y: 74,
        width: 28,
        height: 18,
        shapeType: "rounded",
        fillColor: "#EA580C",
        borderRadius: 8,
        zIndex: 4,
      },
      {
        id: "fp-stage-txt",
        type: "text",
        name: "Stage Label",
        x: 25,
        y: 74,
        text: "LIVE MUSIC STAGE 🎸\nAcoustic & DJ Deck",
        fontSize: 11,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "bold",
        color: "#FFFFFF",
        textAlign: "center",
        zIndex: 5,
      },
      {
        id: "fp-entry",
        type: "badge",
        name: "Main Entry Gate",
        x: 75,
        y: 74,
        badgeLabel: "MAIN ENTRY GATE & QR CHECK-IN 🚪",
        fillColor: "#059669",
        color: "#FFFFFF",
        zIndex: 6,
      },
      {
        id: "fp-title",
        type: "text",
        name: "Blueprint Title Header",
        x: 50,
        y: 9,
        text: `${evTitle.toUpperCase()} · MASTER FLEA MARKET FLOOR BLUEPRINT`,
        fontSize: 13,
        fontFamily: "'Montserrat', sans-serif",
        fontWeight: "900",
        color: "#F8FAFC",
        textAlign: "center",
        zIndex: 7,
      },
    ];
  }

  return [
    {
      id: "rect-accent",
      type: "shape",
      name: "Top Accent Ribbon",
      x: 50,
      y: 6,
      width: 80,
      height: 6,
      shapeType: "pill",
      fillColor: "#FFFFFF",
      opacity: 0.2,
      zIndex: 1,
    },
    {
      id: "badge-top",
      type: "badge",
      name: "Offer Badge",
      x: 50,
      y: 8,
      badgeLabel: "FESTIVE MEGA SALE · UP TO 50% OFF",
      zIndex: 2,
      fillColor: "#FFFFFF",
      color: "#CB202D",
    },
    {
      id: "txt-brand",
      type: "text",
      name: "Brand Title",
      x: 50,
      y: 18,
      text: shopName || "ROYAL HANDCRAFTED",
      fontSize: 34,
      fontFamily: "'Playfair Display', serif",
      fontWeight: "900",
      color: "#FFFFFF",
      textAlign: "center",
      textShadow: true,
      zIndex: 3,
    },
    {
      id: "img-product",
      type: "image",
      name: "Product Hero Image",
      x: 50,
      y: 46,
      width: 65,
      height: 38,
      src: "/media/jewellery.jpg",
      borderRadius: 20,
      shadow: "elevated",
      zIndex: 4,
    },
    {
      id: "txt-sub",
      type: "text",
      name: "Callout Text",
      x: 50,
      y: 72,
      text: "Exquisite Generational Craftsmanship · Pune Flea Showcase",
      fontSize: 14,
      fontFamily: "'Montserrat', sans-serif",
      fontWeight: "600",
      color: "#FFFFFF",
      opacity: 0.9,
      textAlign: "center",
      zIndex: 5,
    },
    {
      id: "btn-order",
      type: "button",
      name: "WhatsApp Order Button",
      x: 50,
      y: 84,
      width: 52,
      height: 9,
      buttonLabel: "Chat & Order on WhatsApp",
      buttonIcon: "whatsapp",
      buttonBg: "#25D366",
      buttonColor: "#FFFFFF",
      borderRadius: 14,
      shadow: "glow",
      buttonAction: {
        type: "whatsapp",
        phone: "+919876543210",
        whatsappMessage: `Hi, I saw your ${shopName} creative and want to place an order!`,
        openInNewTab: true,
      },
      zIndex: 6,
    },
  ];
}

import { CanvaLeftPanel, type CanvaToolTab, type SavedStudioProjectMeta } from "./canva-left-panel";

type StoredStudioProject = SavedStudioProjectMeta & {
  pages: DesignPage[];
  customDims?: { width: number; height: number } | null;
};

const STUDIO_PROJECTS_KEY = "gate_canva_projects_v1";

function getClipPathForMask(mask?: CanvasLayer["imageMask"]): string | undefined {
  switch (mask) {
    case "circle":
      return "circle(50% at 50% 50%)";
    case "arch":
      return "inset(0 0 0 0 round 50% 50% 0 0)";
    case "hexagon":
      return "polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)";
    case "star":
      return "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)";
    default:
      return undefined;
  }
}

function getCssFilterForLayer(layer: CanvasLayer): string | undefined {
  const parts: string[] = [];
  if (layer.filter === "warm") parts.push("sepia(0.28) saturate(1.25)");
  if (layer.filter === "contrast") parts.push("contrast(1.25) saturate(1.1)");
  if (layer.filter === "grayscale") parts.push("grayscale(1)");
  if (layer.filter === "sepia") parts.push("sepia(0.85)");
  if (layer.brightness && layer.brightness !== 100) parts.push(`brightness(${layer.brightness}%)`);
  if (layer.contrast && layer.contrast !== 100) parts.push(`contrast(${layer.contrast}%)`);
  if (layer.saturate && layer.saturate !== 100) parts.push(`saturate(${layer.saturate}%)`);
  return parts.length ? parts.join(" ") : undefined;
}

// -------------------------------------------------------------
// MAIN COMPONENT: CANVA PRO CREATIVE STUDIO (STALL + EVENT)
// -------------------------------------------------------------
export function BannerStudio({
  initialScope,
  eventSlug,
}: {
  initialScope?: "stall" | "event";
  eventSlug?: string;
} = {}) {
  const { state, events, saveWebsiteConfig } = useMarket();
  const shop = state.shop;
  const savedBrandKit = shop?.brandKit || state.account?.brandKit || null;
  const stallProducts = state.products.filter((p) => p.shopId === shop?.id);
  const allEvents = [...events, ...state.customEvents];

  const [studioScope, setStudioScope] = useState<"stall" | "event">(
    initialScope || (state.role === "host" ? "event" : "stall")
  );
  const [selectedEventSlug, setSelectedEventSlug] = useState<string>(eventSlug || allEvents[0]?.slug || "");
  const [selectedProductId, setSelectedProductId] = useState<string>("");

  const activeEvent = allEvents.find((e) => e.slug === selectedEventSlug) || allEvents[0];
  const featuredProduct = stallProducts.find((p) => p.id === selectedProductId) || stallProducts[0];

  // Tool Rail & Panels
  const [activeTab, setActiveTab] = useState<CanvaToolTab>("templates");
  const [leftCollapsed, setLeftCollapsed] = useState(false);

  // Format & Magic Resize
  const [currentFormat, setCurrentFormat] = useState<CanvasFormat>("instagram_post");
  const [customDims, setCustomDims] = useState<{ width: number; height: number } | null>(null);
  const [customWInput, setCustomWInput] = useState("600");
  const [customHInput, setCustomHInput] = useState("450");
  const [showFormatMenu, setShowFormatMenu] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showMobileInspector, setShowMobileInspector] = useState(false);
  const [savedProjects, setSavedProjects] = useState<StoredStudioProject[]>([]);
  const baseFormatConfig = FORMATS.find((f) => f.id === currentFormat) || FORMATS[0];
  const activeFormatConfig = customDims
    ? {
      ...baseFormatConfig,
      width: customDims.width,
      height: customDims.height,
      label: "Custom Canvas",
      desc: `${customDims.width} × ${customDims.height} px`,
      aspect: "",
    }
    : baseFormatConfig;

  useEffect(() => {
    const localList: StoredStudioProject[] = [];
    try {
      const raw = localStorage.getItem(STUDIO_PROJECTS_KEY);
      if (raw) {
        localList.push(...(JSON.parse(raw) as StoredStudioProject[]));
      }
    } catch {
      /* ignore corrupt storage */
    }
    const serverProjects: StoredStudioProject[] = (state.designProjects ?? []).map((dp) => {
      const cs = (dp.canvasState || {}) as {
        scope?: "stall" | "event";
        pages?: DesignPage[];
        customDims?: { width: number; height: number } | null;
      };
      return {
        id: dp.id,
        title: dp.title,
        scope: cs.scope || "stall",
        format: (dp.presetId as CanvasFormat) || "instagram_post",
        pageCount: Array.isArray(cs.pages) ? cs.pages.length : 1,
        updatedAt: dp.updatedAt,
        pages: Array.isArray(cs.pages) ? cs.pages : [],
        customDims: cs.customDims || null,
      };
    });
    if (serverProjects.length > 0) {
      const serverIds = new Set(serverProjects.map((s) => s.id));
      setSavedProjects([...serverProjects, ...localList.filter((l) => !serverIds.has(l.id))].slice(0, 20));
    } else if (localList.length > 0) {
      setSavedProjects(localList);
    }
  }, [state.designProjects]);

  const eventCtx = {
    title: activeEvent?.title,
    venueName: activeEvent?.venue?.name,
    date: activeEvent?.date,
    stallCode: "A-02",
  };

  // Multi-Page Design State
  const [pages, setPages] = useState<DesignPage[]>(() => [
    {
      id: "page-1",
      title: "Page 1",
      bg: studioScope === "event" ? BG_PRESETS[0] : BG_PRESETS[0],
      layers: getTemplateLayers(
        studioScope === "event" ? "event_launch" : "festive_sale",
        shop?.name || "Kaju Katli Co",
        shop?.category || "Chocolates",
        eventCtx
      ),
    },
  ]);
  const [activePageId, setActivePageId] = useState<string>("page-1");
  const activePage = pages.find((p) => p.id === activePageId) || pages[0];
  const layers = activePage.layers;
  const canvasBg = activePage.bg;

  const [history, setHistory] = useState<DesignPage[][]>([pages]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [projectName, setProjectName] = useState(`${shop?.name || "Gate"}_${studioScope === "event" ? "Event" : "Stall"}_Design`);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const draftRestoredScopeRef = useRef<string | null>(null);

  useEffect(() => {
    if (draftRestoredScopeRef.current === studioScope) return;
    draftRestoredScopeRef.current = studioScope;
    try {
      const raw = localStorage.getItem(`gate_canva_draft_${studioScope}`);
      if (!raw) return;
      const draft = JSON.parse(raw) as {
        projectName?: string;
        format?: CanvasFormat;
        pages?: DesignPage[];
      };
      if (Array.isArray(draft.pages) && draft.pages.length > 0) {
        setPages(draft.pages);
        setActivePageId(draft.pages[0].id);
        setHistory([draft.pages]);
        setHistoryIndex(0);
        if (draft.projectName) setProjectName(draft.projectName);
        if (draft.format) setCurrentFormat(draft.format);
        setSavedNotice("Restored saved draft");
        setTimeout(() => setSavedNotice(null), 2200);
      }
    } catch {
      /* ignore corrupted draft */
    }
  }, [studioScope]);

  // Selection, Inline Text Edit & Clipboard
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const clipboardRef = useRef<CanvasLayer[]>([]);

  const selectedLayers = layers.filter((l) => selectedIds.includes(l.id));
  const primaryLayer = selectedLayers.length > 0 ? selectedLayers[selectedLayers.length - 1] : null;
  const selectedId = primaryLayer?.id || null;

  // Guides, Snapping & Zoom
  const [zoom, setZoom] = useState<number>(0.92);
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [showSafeMargin, setShowSafeMargin] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [snapLines, setSnapLines] = useState<{ x?: number; y?: number }>({});
  const [marqueeBox, setMarqueeBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [rotatingAngle, setRotatingAngle] = useState<number | null>(null);

  // Modals & Inputs
  const [showBrandKit, setShowBrandKit] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const [customPhotoInput, setCustomPhotoInput] = useState("");

  const canvasRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bgImageInputRef = useRef<HTMLInputElement>(null);

  // Interaction Refs
  const interactionModeRef = useRef<"none" | "drag" | "resize" | "rotate" | "marquee">("none");
  const resizeHandleRef = useRef<string | null>(null);
  const dragStartRef = useRef({
    mouseX: 0,
    mouseY: 0,
    canvasRelX: 0,
    canvasRelY: 0,
    centerClientX: 0,
    centerClientY: 0,
    layerWidth: 30,
    layerHeight: 20,
    layerFontSize: 16,
    initialPositions: new Map<string, { x: number; y: number }>(),
  });

  // Load saved local draft once if matching scope
  const commitPages = useCallback(
    (nextPages: DesignPage[], recordHistory = true) => {
      setPages(nextPages);
      if (recordHistory) {
        setHistory((prev) => [...prev.slice(0, historyIndex + 1), nextPages]);
        setHistoryIndex((prev) => prev + 1);
      }
    },
    [historyIndex]
  );

  const setActivePageLayers = useCallback(
    (updater: CanvasLayer[] | ((prev: CanvasLayer[]) => CanvasLayer[]), recordHistory = true) => {
      const nextPages = pages.map((p) => {
        if (p.id !== activePage.id) return p;
        const nextL = typeof updater === "function" ? updater(p.layers) : updater;
        return { ...p, layers: nextL };
      });
      commitPages(nextPages, recordHistory);
    },
    [pages, activePage.id, commitPages]
  );

  const setCanvasBg = useCallback(
    (bgUpdater: BackgroundStyle | ((prev: BackgroundStyle) => BackgroundStyle)) => {
      const nextPages = pages.map((p) => {
        if (p.id !== activePage.id) return p;
        const nextBg = typeof bgUpdater === "function" ? bgUpdater(p.bg) : bgUpdater;
        return { ...p, bg: nextBg };
      });
      commitPages(nextPages, true);
    },
    [pages, activePage.id, commitPages]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex > 0) {
      const idx = historyIndex - 1;
      setHistoryIndex(idx);
      setPages(history[idx]);
      setSelectedIds([]);
      setEditingLayerId(null);
    }
  }, [historyIndex, history]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const idx = historyIndex + 1;
      setHistoryIndex(idx);
      setPages(history[idx]);
      setSelectedIds([]);
      setEditingLayerId(null);
    }
  }, [historyIndex, history]);

  const updateLayerById = (id: string, updates: Partial<CanvasLayer>) => {
    setActivePageLayers((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)));
  };

  const updateSelectedLayers = (updates: Partial<CanvasLayer>) => {
    if (selectedIds.length === 0) return;
    setActivePageLayers((prev) => prev.map((l) => (selectedIds.includes(l.id) ? { ...l, ...updates } : l)));
  };

  const addLayer = (layer: Omit<CanvasLayer, "id" | "zIndex">) => {
    const id = `layer-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 0);
    const newLayer: CanvasLayer = { ...layer, id, zIndex: maxZ + 1 };
    setActivePageLayers([...layers, newLayer]);
    setSelectedIds([id]);
  };

  const deleteSelectedLayers = useCallback(
    (targetIds?: string[]) => {
      const idsToDel = targetIds || selectedIds;
      if (idsToDel.length === 0) return;
      setActivePageLayers(layers.filter((l) => !idsToDel.includes(l.id)));
      setSelectedIds([]);
      setEditingLayerId(null);
    },
    [selectedIds, layers, setActivePageLayers]
  );

  const duplicateSelectedLayers = useCallback(() => {
    if (selectedLayers.length === 0) return;
    let maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 0);
    const clones: CanvasLayer[] = selectedLayers.map((l, idx) => ({
      ...l,
      id: `layer-${Date.now()}-${idx}`,
      name: `${l.name} Copy`,
      x: Math.min(92, l.x + 4),
      y: Math.min(92, l.y + 4),
      zIndex: ++maxZ,
    }));
    setActivePageLayers([...layers, ...clones]);
    setSelectedIds(clones.map((c) => c.id));
  }, [selectedLayers, layers, setActivePageLayers]);

  const toggleGroupSelected = useCallback(() => {
    if (selectedLayers.length === 0) return;
    const allGrouped = selectedLayers.every((l) => l.groupId && l.groupId === selectedLayers[0].groupId);
    if (allGrouped && selectedLayers[0].groupId) {
      const gid = selectedLayers[0].groupId;
      setActivePageLayers(layers.map((l) => (l.groupId === gid ? { ...l, groupId: undefined } : l)));
    } else {
      const gid = `group-${Date.now()}`;
      setActivePageLayers(layers.map((l) => (selectedIds.includes(l.id) ? { ...l, groupId: gid } : l)));
    }
  }, [selectedLayers, selectedIds, layers, setActivePageLayers]);

  const handleMoveZ = (dir: "front" | "forward" | "backward" | "back") => {
    if (!primaryLayer) return;
    const maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 0);
    const minZ = layers.reduce((m, l) => Math.min(m, l.zIndex), 0);
    const zMap = {
      front: maxZ + 1,
      forward: primaryLayer.zIndex + 1,
      backward: Math.max(0, primaryLayer.zIndex - 1),
      back: Math.max(0, minZ - 1),
    };
    updateLayerById(primaryLayer.id, { zIndex: zMap[dir] });
  };

  const handleAlignLayers = (alignment: "left" | "center" | "right" | "top" | "middle" | "bottom") => {
    if (selectedIds.length === 0) return;
    setActivePageLayers(
      layers.map((l) => {
        if (!selectedIds.includes(l.id)) return l;
        const hw = (l.width || 30) / 2;
        const hh = (l.height || 10) / 2;
        if (alignment === "left") return { ...l, x: Math.max(5, Math.round(5 + hw)) };
        if (alignment === "center") return { ...l, x: 50 };
        if (alignment === "right") return { ...l, x: Math.min(95, Math.round(95 - hw)) };
        if (alignment === "top") return { ...l, y: Math.max(6, Math.round(6 + hh)) };
        if (alignment === "middle") return { ...l, y: 50 };
        return { ...l, y: Math.min(94, Math.round(94 - hh)) };
      })
    );
  };

  const handleDistributeLayers = (axis: "h" | "v") => {
    if (selectedLayers.length < 3) return;
    const sorted = [...selectedLayers].sort((a, b) => (axis === "h" ? a.x - b.x : a.y - b.y));
    const min = axis === "h" ? sorted[0].x : sorted[0].y;
    const max = axis === "h" ? sorted[sorted.length - 1].x : sorted[sorted.length - 1].y;
    const step = (max - min) / (sorted.length - 1);
    const posMap = new Map<string, number>();
    sorted.forEach((l, i) => posMap.set(l.id, Math.round(min + step * i)));
    setActivePageLayers(
      layers.map((l) => (posMap.has(l.id) ? (axis === "h" ? { ...l, x: posMap.get(l.id)! } : { ...l, y: posMap.get(l.id)! }) : l))
    );
  };

  const handleMagicResize = (fmt: CanvasFormat, scaleLayers: boolean) => {
    const oldCfg = activeFormatConfig;
    const newCfg = FORMATS.find((f) => f.id === fmt) || FORMATS[0];
    setCurrentFormat(fmt);
    setCustomDims(null);
    setShowFormatMenu(false);
    if (!scaleLayers) return;
    const ratio = Math.min(newCfg.width / oldCfg.width, newCfg.height / oldCfg.height);
    if (Math.abs(ratio - 1) > 0.04) {
      setActivePageLayers(
        layers.map((l) =>
          l.type === "text" && l.fontSize
            ? { ...l, fontSize: Math.max(10, Math.min(64, Math.round(l.fontSize * Math.sqrt(ratio)))) }
            : l
        )
      );
    }
  };

  const handleApplyTemplate = (templateId: string, format?: CanvasFormat) => {
    if (format) setCurrentFormat(format);
    let newLayers = getTemplateLayers(templateId, shop?.name || "Gate Boutique", shop?.category || "Curated", eventCtx);
    // Hydrate selected product into Stall Studio product templates
    if (studioScope === "stall" && featuredProduct) {
      newLayers = newLayers.map((l) => {
        if (l.type === "image" && featuredProduct.image) return { ...l, src: featuredProduct.image, name: featuredProduct.name };
        if (l.id === "launch-title") return { ...l, text: `${featuredProduct.name} · ${inr(featuredProduct.price)}` };
        return l;
      });
    }
    setActivePageLayers(newLayers);
    setSelectedIds([]);
    setEditingLayerId(null);
  };

  const handleApplyStyleTheme = (th: typeof CANVA_STYLE_THEMES[number]) => {
    const nextPages = pages.map((p) => {
      if (p.id !== activePage.id) return p;
      const styled = p.layers.map((l) => {
        if (l.type === "text") {
          const isHeading = (l.fontSize || 16) >= 22;
          return {
            ...l,
            fontFamily: isHeading ? th.headingFont : th.bodyFont,
            color: isHeading ? th.primaryText : th.secondaryText,
          };
        }
        if (l.type === "badge") return { ...l, fillColor: th.accentFill, color: th.accentText };
        if (l.type === "button" && !l.buttonBg?.includes("25D366")) return { ...l, buttonBg: th.accentFill, buttonColor: th.accentText };
        return l;
      });
      return { ...p, bg: th.bg, layers: styled };
    });
    commitPages(nextPages, true);
  };

  // Phase 2: Brand Kit Apply, Magic Write Copy, Bulk Create Deck, Project Gallery
  const showToast = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2400);
  };

  const handleApplyBrandKit = () => {
    if (!savedBrandKit) {
      setShowBrandKit(true);
      return;
    }
    const primary = savedBrandKit.primaryColor || "#E23744";
    const secondary = savedBrandKit.secondaryColor || "#FFF7ED";
    const accent = savedBrandKit.accentColor || "#F59E0B";
    const font = savedBrandKit.fontFamily || "var(--font-outfit), sans-serif";
    const nextPages = pages.map((p) => {
      if (p.id !== activePage.id) return p;
      return {
        ...p,
        bg: {
          type: "gradient" as const,
          name: `${savedBrandKit.businessName || "Brand"} Gradient`,
          value: `linear-gradient(135deg, ${primary} 0%, ${accent} 100%)`,
        },
        layers: p.layers.map((l) => {
          if (l.type === "text") {
            return { ...l, fontFamily: font, color: (l.fontSize || 16) >= 22 ? "#FFFFFF" : secondary };
          }
          if (l.type === "badge") return { ...l, fillColor: secondary, color: primary };
          if (l.type === "button" && !l.buttonBg?.includes("25D366")) {
            return { ...l, buttonBg: primary, buttonColor: "#FFFFFF" };
          }
          return l;
        }),
      };
    });
    commitPages(nextPages, true);
    showToast(`Applied ${savedBrandKit.businessName || "Brand Kit"}`);
  };

  const handleMagicWrite = (tone: "urgent" | "warm" | "hinglish" | "marathi") => {
    const brand = shop?.name || activeEvent?.title || "Gate Studio";
    const item = featuredProduct ? `${featuredProduct.name} · ${inr(featuredProduct.price)}` : "Weekend Collection";
    const copyMap: Record<typeof tone, string> = {
      urgent: studioScope === "event" ? `FINAL CALL · ${brand} Passes Closing Tonight!` : `FLASH DROP · Flat 25% OFF on ${item}`,
      warm: studioScope === "event" ? `Join neighbors at ${brand} · Live Music & Makers` : `Handcrafted with love by ${brand} · Fresh Stock In`,
      hinglish: studioScope === "event" ? `Chalo ${brand}! Best stalls, food & live vibe!` : `${brand} Special! Limited stock hai — abhi book karo`,
      marathi: studioScope === "event" ? `${brand} · पुणेकरांसाठी खास प्रदर्शन आणि शॉपिंग!` : `${brand} खास ऑफर · शुद्ध आणि दर्जेदार कलेक्शन!`,
    };
    const nextCopy = copyMap[tone];
    const nextFont = tone === "marathi" ? "var(--font-devanagari), 'Noto Sans Devanagari', sans-serif" : undefined;

    if (primaryLayer?.type === "text") {
      updateSelectedLayers({
        text: nextCopy,
        ...(nextFont ? { fontFamily: nextFont } : {}),
      });
    } else {
      addLayer({
        type: "text",
        name: `Magic Write (${tone})`,
        x: 50,
        y: 35,
        width: 80,
        height: 14,
        text: nextCopy,
        fontSize: tone === "marathi" ? 26 : 28,
        fontFamily: nextFont || "var(--font-outfit), sans-serif",
        fontWeight: "bold",
        color: "#FFFFFF",
        textAlign: "center",
        textEffect: "shadow",
      });
    }
    showToast("Magic Write copy updated");
  };

  const handleBulkCreate = async (mode: "stall_products" | "event_promos") => {
    const newPages: DesignPage[] = [];
    if (mode === "stall_products") {
      const source = stallProducts.slice(0, 6);
      const items =
        source.length > 0
          ? source
          : [
            { id: "sample-1", name: "Festive Hamper Box", price: 650, detail: "Handpacked", image: STOCK_BACKGROUNDS[0].src },
            { id: "sample-2", name: "Artisan Signature Drop", price: 890, detail: "Flea Special", image: STOCK_BACKGROUNDS[1].src },
            { id: "sample-3", name: "Weekend Combo Offer", price: 1199, detail: "Save 20%", image: STOCK_BACKGROUNDS[2].src },
          ];
      items.forEach((prod, i) => {
        const bg = BG_PRESETS[i % BG_PRESETS.length];
        const baseLayers = getTemplateLayers("product_launch", shop?.name || "Gate Stall", shop?.category || "Flea", eventCtx).map(
          (l, li) => ({
            ...l,
            id: `bulk-${Date.now()}-${i}-${li}`,
            ...(l.id === "launch-title" ? { text: `${prod.name} · ${inr(prod.price)}` } : {}),
            ...(l.type === "image" && prod.image ? { src: prod.image, name: prod.name } : {}),
          })
        );
        newPages.push({ id: `page-bulk-${Date.now()}-${i}`, title: prod.name.slice(0, 14), bg, layers: baseLayers });
      });
    } else {
      let bookedStalls: { number?: string; category?: string }[] = [];
      try {
        if (selectedEventSlug) {
          const res = await fetch(`/api/event-planner?eventSlug=${encodeURIComponent(selectedEventSlug)}`);
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data?.stalls)) bookedStalls = data.stalls.slice(0, 3);
          }
        }
      } catch {
        /* fallback cleanly to default slides */
      }
      const eventSlides = [
        { tpl: "event_launch", title: "Launch Poster" },
        { tpl: "vendor_calling", title: bookedStalls[0] ? `Stall ${bookedStalls[0].number || "A-01"}` : "Vendor Call" },
        { tpl: "artist_lineup", title: "Live Lineup" },
        { tpl: "gate_signage", title: "Entry QR" },
      ];
      eventSlides.forEach((s, i) => {
        const bg = BG_PRESETS[i % BG_PRESETS.length];
        const evLayers = getTemplateLayers(s.tpl, shop?.name || "Gate Host", shop?.category || "Events", {
          ...eventCtx,
          stallCode: bookedStalls[i]?.number || eventCtx.stallCode,
        }).map((l, li) => ({ ...l, id: `ebulk-${Date.now()}-${i}-${li}` }));
        newPages.push({ id: `page-ev-${Date.now()}-${i}`, title: s.title, bg, layers: evLayers });
      });
    }
    if (newPages.length > 0) {
      commitPages(newPages, true);
      setActivePageId(newPages[0].id);
      setSelectedIds([]);
      showToast(`Generated ${newPages.length}-page carousel deck`);
    }
  };

  const handleSaveProject = (customTitle?: string) => {
    const title = customTitle || projectName || "Untitled Gate Design";
    const projectId = `proj-${Date.now()}`;
    const entry: StoredStudioProject = {
      id: projectId,
      title,
      scope: studioScope,
      format: currentFormat,
      pageCount: pages.length,
      updatedAt: new Date().toISOString(),
      pages,
      customDims,
    };
    const next = [entry, ...savedProjects.slice(0, 14)];
    setSavedProjects(next);
    setProjectName(title);
    try {
      localStorage.setItem(STUDIO_PROJECTS_KEY, JSON.stringify(next));
      showToast(`Saved "${title}"`);
    } catch {
      showToast("Storage full — keep fewer heavy images");
    }
    if (state.activeOrganization) {
      void postJson("/api/act", {
        type: "saveDesignProject",
        id: projectId,
        title,
        presetId: currentFormat,
        width: activeFormatConfig.width,
        height: activeFormatConfig.height,
        canvasState: {
          scope: studioScope,
          pages,
          customDims,
        },
      });
    }
  };

  const handleLoadProject = (id: string) => {
    const found = savedProjects.find((p) => p.id === id);
    if (!found) return;
    setStudioScope(found.scope);
    setCurrentFormat(found.format);
    setCustomDims(found.customDims || null);
    setProjectName(found.title);
    commitPages(found.pages, true);
    setActivePageId(found.pages[0]?.id || "page-1");
    setSelectedIds([]);
    showToast(`Opened "${found.title}"`);
  };

  const handleDeleteProject = (id: string) => {
    const next = savedProjects.filter((p) => p.id !== id);
    setSavedProjects(next);
    try {
      localStorage.setItem(STUDIO_PROJECTS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    if (state.activeOrganization) {
      void postJson("/api/act", { type: "deleteDesignProject", projectId: id });
    }
  };

  // Multi-page operations
  const handleAddPage = () => {
    const num = pages.length + 1;
    const newPage: DesignPage = {
      id: `page-${Date.now()}`,
      title: `Page ${num}`,
      bg: canvasBg,
      layers: getTemplateLayers(studioScope === "event" ? "vendor_calling" : "product_launch", shop?.name || "Gate Studio", shop?.category || "Retail", eventCtx),
    };
    commitPages([...pages, newPage]);
    setActivePageId(newPage.id);
    setSelectedIds([]);
  };

  const handleDuplicatePage = () => {
    const copy: DesignPage = {
      id: `page-${Date.now()}`,
      title: `${activePage.title} Copy`,
      bg: { ...activePage.bg },
      layers: activePage.layers.map((l, idx) => ({ ...l, id: `layer-${Date.now()}-${idx}` })),
    };
    const idx = pages.findIndex((p) => p.id === activePage.id);
    const next = [...pages.slice(0, idx + 1), copy, ...pages.slice(idx + 1)];
    commitPages(next);
    setActivePageId(copy.id);
  };

  const handleDeletePage = (id: string) => {
    if (pages.length <= 1) return;
    const next = pages.filter((p) => p.id !== id);
    commitPages(next);
    if (activePageId === id) setActivePageId(next[0].id);
  };

  // Layer unified pointer interactions (mouse + touch drag, marquee, resize, rotate)
  const handleLayerPointerDown = (e: React.PointerEvent, layer: CanvasLayer) => {
    if (editingLayerId === layer.id) return;
    e.stopPropagation();

    let nextSelection = selectedIds;
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      nextSelection = selectedIds.includes(layer.id) ? selectedIds.filter((id) => id !== layer.id) : [...selectedIds, layer.id];
      setSelectedIds(nextSelection);
    } else if (!selectedIds.includes(layer.id)) {
      if (layer.groupId) {
        nextSelection = layers.filter((l) => l.groupId === layer.groupId).map((l) => l.id);
      } else {
        nextSelection = [layer.id];
      }
      setSelectedIds(nextSelection);
    }

    if (layer.locked) return;
    interactionModeRef.current = "drag";

    const initialPositions = new Map<string, { x: number; y: number }>();
    layers.filter((l) => nextSelection.includes(l.id) && !l.locked).forEach((sl) => {
      initialPositions.set(sl.id, { x: sl.x, y: sl.y });
    });

    dragStartRef.current = {
      ...dragStartRef.current,
      mouseX: e.clientX,
      mouseY: e.clientY,
      initialPositions,
    };
  };

  const handleResizePointerDown = (e: React.PointerEvent, handle: string, layer: CanvasLayer) => {
    if (layer.locked) return;
    e.stopPropagation();
    interactionModeRef.current = "resize";
    resizeHandleRef.current = handle;
    dragStartRef.current = {
      ...dragStartRef.current,
      mouseX: e.clientX,
      mouseY: e.clientY,
      layerWidth: layer.width || 30,
      layerHeight: layer.height || 16,
      layerFontSize: layer.fontSize || 16,
    };
  };

  const handleRotatePointerDown = (e: React.PointerEvent, layer: CanvasLayer, el: HTMLElement | null) => {
    if (layer.locked || !el) return;
    e.stopPropagation();
    const rect = el.getBoundingClientRect();
    interactionModeRef.current = "rotate";
    dragStartRef.current = {
      ...dragStartRef.current,
      centerClientX: rect.left + rect.width / 2,
      centerClientY: rect.top + rect.height / 2,
    };
  };

  const handleStagePointerDown = (e: React.PointerEvent) => {
    if (editingLayerId) setEditingLayerId(null);
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * 100;
    const relY = ((e.clientY - rect.top) / rect.height) * 100;
    setSelectedIds([]);
    interactionModeRef.current = "marquee";
    dragStartRef.current = { ...dragStartRef.current, canvasRelX: relX, canvasRelY: relY };
  };

  const handleStagePointerMove = (e: React.PointerEvent) => {
    if (interactionModeRef.current === "none" || !canvasRef.current) return;
    const canvasRect = canvasRef.current.getBoundingClientRect();

    // MARQUEE MULTI-SELECT
    if (interactionModeRef.current === "marquee") {
      const curX = ((e.clientX - canvasRect.left) / canvasRect.width) * 100;
      const curY = ((e.clientY - canvasRect.top) / canvasRect.height) * 100;
      const x = Math.min(dragStartRef.current.canvasRelX, curX);
      const y = Math.min(dragStartRef.current.canvasRelY, curY);
      const w = Math.abs(curX - dragStartRef.current.canvasRelX);
      const h = Math.abs(curY - dragStartRef.current.canvasRelY);
      setMarqueeBox({ x, y, w, h });
      const hits = layers.filter((l) => !l.hidden && l.x >= x && l.x <= x + w && l.y >= y && l.y <= y + h).map((l) => l.id);
      setSelectedIds(hits);
      return;
    }

    if (!primaryLayer || primaryLayer.locked) return;

    // ROTATE
    if (interactionModeRef.current === "rotate") {
      const dx = e.clientX - dragStartRef.current.centerClientX;
      const dy = e.clientY - dragStartRef.current.centerClientY;
      let deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI - 90);
      if (deg < -180) deg += 360;
      if (deg > 180) deg -= 360;
      // Snap near 0, 90, -90, 180
      for (const snapDeg of [0, 45, 90, -45, -90, 180, -180]) {
        if (Math.abs(deg - snapDeg) <= 4) {
          deg = snapDeg;
          break;
        }
      }
      setRotatingAngle(deg);
      setActivePageLayers((prev) => prev.map((l) => (l.id === primaryLayer.id ? { ...l, rotation: deg } : l)), false);
      return;
    }

    const deltaXPct = ((e.clientX - dragStartRef.current.mouseX) / canvasRect.width) * 100;
    const deltaYPct = ((e.clientY - dragStartRef.current.mouseY) / canvasRect.height) * 100;

    // RESIZE
    if (interactionModeRef.current === "resize" && resizeHandleRef.current) {
      const h = resizeHandleRef.current;
      const initW = dragStartRef.current.layerWidth;
      const initH = dragStartRef.current.layerHeight;
      const initFont = dragStartRef.current.layerFontSize;

      let newW = initW;
      let newH = initH;
      if (h.includes("e")) newW = Math.max(5, Math.min(100, Math.round(initW + deltaXPct * 2)));
      else if (h.includes("w")) newW = Math.max(5, Math.min(100, Math.round(initW - deltaXPct * 2)));
      if (h.includes("s")) newH = Math.max(3, Math.min(100, Math.round(initH + deltaYPct * 2)));
      else if (h.includes("n")) newH = Math.max(3, Math.min(100, Math.round(initH - deltaYPct * 2)));

      const newFont = primaryLayer.type === "text" && initW > 0 ? Math.max(8, Math.round(initFont * (newW / initW))) : primaryLayer.fontSize;
      setActivePageLayers(
        (prev) => prev.map((l) => (l.id === primaryLayer.id ? { ...l, width: newW, height: newH, fontSize: newFont } : l)),
        false
      );
      return;
    }

    // DRAG WITH MAGNETIC SMART SNAP LINES
    if (interactionModeRef.current === "drag") {
      const leadStart = dragStartRef.current.initialPositions.get(primaryLayer.id);
      if (!leadStart) return;
      let targetX = Math.max(0, Math.min(100, leadStart.x + deltaXPct));
      let targetY = Math.max(0, Math.min(100, leadStart.y + deltaYPct));
      let snapX: number | undefined;
      let snapY: number | undefined;

      if (snapEnabled) {
        const candidateX = [5, 50, 95, ...layers.filter((l) => !selectedIds.includes(l.id)).map((l) => l.x)];
        const candidateY = [5, 50, 95, ...layers.filter((l) => !selectedIds.includes(l.id)).map((l) => l.y)];
        for (const cx of candidateX) {
          if (Math.abs(targetX - cx) <= 1.4) {
            targetX = cx;
            snapX = cx;
            break;
          }
        }
        for (const cy of candidateY) {
          if (Math.abs(targetY - cy) <= 1.4) {
            targetY = cy;
            snapY = cy;
            break;
          }
        }
      }
      setSnapLines({ x: snapX, y: snapY });
      const appliedDx = targetX - leadStart.x;
      const appliedDy = targetY - leadStart.y;

      setActivePageLayers(
        (prev) =>
          prev.map((l) => {
            const st = dragStartRef.current.initialPositions.get(l.id);
            if (!st) return l;
            return {
              ...l,
              x: Math.round((st.x + appliedDx) * 10) / 10,
              y: Math.round((st.y + appliedDy) * 10) / 10,
            };
          }),
        false
      );
    }
  };

  const handleStagePointerUp = () => {
    const mode = interactionModeRef.current;
    interactionModeRef.current = "none";
    resizeHandleRef.current = null;
    setSnapLines({});
    setMarqueeBox(null);
    setRotatingAngle(null);
    if (mode === "drag" || mode === "resize" || mode === "rotate") {
      commitPages(pages, true);
    }
  };

  // Canva Pro Keyboard Shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || editingLayerId) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateSelectedLayers();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
        if (selectedLayers.length > 0) clipboardRef.current = selectedLayers.map((l) => ({ ...l }));
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
        if (clipboardRef.current.length > 0) {
          e.preventDefault();
          let maxZ = layers.reduce((m, l) => Math.max(m, l.zIndex), 0);
          const pasted = clipboardRef.current.map((l, idx) => ({
            ...l,
            id: `layer-${Date.now()}-${idx}`,
            x: Math.min(92, l.x + 5),
            y: Math.min(92, l.y + 5),
            zIndex: ++maxZ,
          }));
          setActivePageLayers([...layers, ...pasted]);
          setSelectedIds(pasted.map((p) => p.id));
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "g") {
        e.preventDefault();
        toggleGroupSelected();
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedIds.length > 0) {
        e.preventDefault();
        deleteSelectedLayers();
      } else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key) && selectedIds.length > 0) {
        e.preventDefault();
        const step = e.shiftKey ? 3 : 0.5;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        setActivePageLayers(
          layers.map((l) =>
            selectedIds.includes(l.id) && !l.locked
              ? { ...l, x: Math.max(0, Math.min(100, l.x + dx)), y: Math.max(0, Math.min(100, l.y + dy)) }
              : l
          )
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    editingLayerId,
    selectedIds,
    selectedLayers,
    layers,
    handleUndo,
    handleRedo,
    duplicateSelectedLayers,
    toggleGroupSelected,
    deleteSelectedLayers,
    setActivePageLayers,
  ]);

  // File Uploads & Draft Saving
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      addLayer({
        type: "image",
        name: file.name.slice(0, 18) || "Uploaded Photo",
        x: 50,
        y: 50,
        width: 56,
        height: 38,
        src: ev.target?.result as string,
        borderRadius: 16,
        shadow: "elevated",
      });
    };
    reader.readAsDataURL(file);
  };

  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCanvasBg({
        type: "image",
        value: ev.target?.result as string,
        name: file.name.slice(0, 18) || "Custom Background",
        imageFit: "cover",
        imageOpacity: 1,
        imageBlur: 0,
        tintColor: "#000000",
        tintOpacity: 0.2,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDraft = () => {
    void handleSaveProject();
  };

  async function handleDownload(exportFormat: "png" | "jpeg" | "svg" | "pdf") {
    setShowExportMenu(false);
    setSelectedIds([]);
    setEditingLayerId(null);
    if (exportFormat === "pdf") {
      setTimeout(() => window.print(), 80);
      return;
    }
    if (!canvasRef.current) return;
    setExporting(exportFormat);
    try {
      if (exportFormat === "svg") exportElementAsSvg(canvasRef.current, projectName || "gate-design");
      else await exportElementAsImage(canvasRef.current, exportFormat, projectName || "gate-design");
    } finally {
      setExporting(null);
    }
  }

  async function handleDownloadAllPages() {
    setShowExportMenu(false);
    setSelectedIds([]);
    setEditingLayerId(null);
    if (!canvasRef.current) return;
    const prevPageId = activePageId;
    setExporting("all-png");
    try {
      for (let idx = 0; idx < pages.length; idx++) {
        setActivePageId(pages[idx].id);
        await new Promise((r) => setTimeout(r, 140));
        if (canvasRef.current) {
          await exportElementAsImage(canvasRef.current, "png", `${projectName || "gate-design"}-page-${idx + 1}`);
        }
      }
      showToast(`Exported ${pages.length} slide PNGs`);
    } finally {
      setActivePageId(prevPageId);
      setExporting(null);
    }
  }

  async function handlePushToWebsiteStudio() {
    setShowExportMenu(false);
    setSelectedIds([]);
    setEditingLayerId(null);
    if (!canvasRef.current) return;
    setExporting("studio");
    try {
      const dataUrl = await renderElementToDataUrl(canvasRef.current, "png");
      if (dataUrl) {
        try {
          localStorage.setItem("gate_studio_hero_asset_v1", JSON.stringify({ url: dataUrl, name: projectName, updatedAt: new Date().toISOString() }));
        } catch {
          /* ignore storage quota */
        }
        const targetConfig =
          studioScope === "event" ? activeEvent?.websiteConfig || shop?.websiteConfig : shop?.websiteConfig;
        if (targetConfig) {
          const prevAssets = targetConfig.assets || [];
          const syncRes = await saveWebsiteConfig(
            {
              ...targetConfig,
              assets: [
                {
                  id: `canva-hero-${Date.now()}`,
                  name: projectName || "Creative Hero Banner",
                  type: "image",
                  url: dataUrl,
                  createdAt: new Date().toISOString(),
                },
                ...prevAssets.slice(0, 19),
              ],
            },
            studioScope === "event" ? undefined : shop?.id,
            studioScope === "event" ? selectedEventSlug : undefined
          );
          if (syncRes?.ok) {
            showToast("Synced banner to Website Studio Assets");
          } else {
            showToast(syncRes?.message || "Saved locally; sign in to sync with Website Studio");
          }
          return;
        }
        showToast("Open Website Studio once to initialize your site before syncing banners");
        return;
      }
      showToast("Could not render banner asset");
    } finally {
      setExporting(null);
    }
  }

  const handleButtonActionClick = (layer: CanvasLayer) => {
    if (!layer.buttonAction) return;
    const { type, url, phone, whatsappMessage, openInNewTab } = layer.buttonAction;
    const target = openInNewTab ? "_blank" : "_self";
    if (type === "whatsapp") {
      const cleanPhone = (phone || "").replace(/[^0-9]/g, "");
      window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappMessage || "Hello!")}`, target);
    } else if (type === "call") {
      window.location.href = `tel:${phone || ""}`;
    } else if (type === "store") {
      window.open(`/store/${shop?.slug || "stall"}`, target);
    } else if (type === "catalogue") {
      window.open(`/catalogue/${shop?.slug || "stall"}`, target);
    } else if (type === "url" && url) {
      window.open(url.startsWith("http") ? url : `https://${url}`, target);
    }
  };

  const fitZoom = () => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const zW = (rect.width - 64) / activeFormatConfig.width;
    const zH = (rect.height - 96) / activeFormatConfig.height;
    setZoom(Math.max(0.35, Math.min(1.25, Number(Math.min(zW, zH).toFixed(2)))));
  };

  return (
    <div className="flex h-[calc(100vh-140px)] min-h-[680px] flex-col rounded-2xl border border-[#ECE5D8] bg-[#FCF7EF] text-slate-900 select-none overflow-hidden font-sans shadow-xs">
      {/* PRINT ONLY ISOLATED CANVAS STYLE */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #canva-print-artboard,
          #canva-print-artboard * {
            visibility: visible !important;
          }
          #canva-print-artboard {
            position: fixed !important;
            left: 50% !important;
            top: 50% !important;
            transform: translate(-50%, -50%) scale(1.25) !important;
            box-shadow: none !important;
            border: none !important;
          }
        }
      `}</style>

      {/* Hidden file inputs */}
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
      <input ref={bgImageInputRef} type="file" accept="image/*" onChange={handleBgImageUpload} className="hidden" />

      {/* ----------------------------------------------------------- */}
      {/* 1. CLEAN LIGHT CANVA PRO TOP HEADER BAR */}
      {/* ----------------------------------------------------------- */}
      <header className="h-14 border-b border-[#ECE5D8] bg-white px-3 sm:px-4 flex items-center justify-between gap-2 z-30 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            href={studioScope === "event" ? "/host/new" : "/sell"}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] hover:bg-[#FFF0F1] text-xs font-bold text-slate-800 transition shrink-0"
            title="Return to Hub"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span className="hidden sm:inline">{studioScope === "event" ? "Host Studio" : "Stall Hub"}</span>
          </Link>

          <DoorwayGMark className="w-7 h-7 hidden sm:block" />

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-[11px] tracking-wider uppercase text-slate-900 whitespace-nowrap">
                CANVA PRO STUDIO
              </span>
              <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-gradient-to-r from-[#FFF1F2] to-[#FEF3C7] text-[#9A3412] border border-[#FDBA74]/60 uppercase shrink-0">
                {studioScope === "event" ? "Event Studio" : "Stall Studio"}
              </span>
              {savedNotice && (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 hidden md:inline">
                  ✓ {savedNotice}
                </span>
              )}
            </div>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="text-xs font-semibold text-slate-500 bg-transparent hover:bg-[#FCF7EF] rounded px-1 -ml-1 outline-none focus:text-slate-900 truncate max-w-[190px]"
            />
          </div>
        </div>

        {/* Center: Magic Resize Dropdown + Undo / Redo */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowFormatMenu(!showFormatMenu);
                setShowExportMenu(false);
              }}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FFF1F2] via-[#FFF7ED] to-[#FEF3C7]/80 hover:from-[#FFE4E6] hover:to-[#FDE68A]/80 border border-[#FDBA74]/60 text-[#9A3412] text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer whitespace-nowrap"
            >
              <span>Resize · {activeFormatConfig.label}</span>
              <span className="text-[10px] opacity-75 hidden md:inline">({activeFormatConfig.width}×{activeFormatConfig.height})</span>
              <span>▾</span>
            </button>

            {showFormatMenu && (
              <div className="absolute left-0 top-full mt-1.5 w-72 rounded-2xl bg-white border border-[#ECE5D8] shadow-xl p-2 z-50 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-2 py-1">
                  Magic Resize Canvas Format
                </p>
                {FORMATS.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => handleMagicResize(fmt.id, true)}
                    className={`w-full text-left px-2.5 py-2 rounded-xl text-xs transition flex items-center justify-between cursor-pointer ${!customDims && currentFormat === fmt.id
                      ? "bg-gradient-to-r from-[#FFF1F2] to-[#FFF7ED] text-[#9A3412] font-bold border border-[#FDBA74]/60"
                      : "hover:bg-[#FCF7EF] text-slate-800"
                      }`}
                  >
                    <div>
                      <p className="font-bold">{fmt.label}</p>
                      <p className="text-[10px] text-slate-500">{fmt.desc}</p>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">
                      {fmt.width}×{fmt.height}
                    </span>
                  </button>
                ))}
                <div className="pt-2 mt-1 border-t border-[#ECE5D8] px-2 pb-1 space-y-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Custom Size (px)</p>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={200}
                      max={1600}
                      value={customWInput}
                      onChange={(e) => setCustomWInput(e.target.value)}
                      className="w-20 rounded-lg border border-[#ECE5D8] bg-[#FCF7EF] px-2 py-1 text-xs font-mono text-slate-900"
                      placeholder="Width"
                    />
                    <span className="text-slate-400 text-xs">×</span>
                    <input
                      type="number"
                      min={200}
                      max={1600}
                      value={customHInput}
                      onChange={(e) => setCustomHInput(e.target.value)}
                      className="w-20 rounded-lg border border-[#ECE5D8] bg-[#FCF7EF] px-2 py-1 text-xs font-mono text-slate-900"
                      placeholder="Height"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const w = Math.max(200, Math.min(1600, Number(customWInput) || 600));
                        const h = Math.max(200, Math.min(1600, Number(customHInput) || 450));
                        setCustomDims({ width: w, height: h });
                        setShowFormatMenu(false);
                        showToast(`Resized to ${w}×${h}px`);
                      }}
                      className="flex-1 py-1 rounded-lg bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] text-white text-[10px] font-bold cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center bg-[#FCF7EF] rounded-xl p-0.5 border border-[#ECE5D8]">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white disabled:opacity-35 cursor-pointer"
              title="Undo (Ctrl+Z)"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              className="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white disabled:opacity-35 cursor-pointer"
              title="Redo (Ctrl+Shift+Z)"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" />
              </svg>
            </button>
          </div>
        </div>

        {/* Right: Guides, Save, Brand Kit, Export Menu */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleSaveDraft}
            className="hidden md:inline-flex px-2.5 py-1.5 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] hover:bg-white text-xs font-semibold text-slate-800 cursor-pointer"
          >
            Save Draft
          </button>

          <button
            type="button"
            onClick={() => setShowMobileInspector(!showMobileInspector)}
            className="lg:hidden inline-flex px-2.5 py-1.5 rounded-xl border border-[#ECE5D8] bg-[#FCF7EF] text-xs font-bold text-slate-800 cursor-pointer"
          >
            Edit Layer
          </button>

          <button
            type="button"
            onClick={() => setShowBrandKit(true)}
            className="hidden sm:inline-flex px-2.5 py-1.5 rounded-xl border border-[#ECE5D8] bg-white hover:bg-[#FCF7EF] text-xs font-bold text-slate-800 cursor-pointer"
          >
            Brand Kit
          </button>

          <div className="relative">
            <button
              type="button"
              disabled={Boolean(exporting)}
              onClick={() => {
                setShowExportMenu(!showExportMenu);
                setShowFormatMenu(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E23744] via-[#EA580C] to-[#D97706] hover:from-[#CB202D] hover:via-[#C2410C] hover:to-[#B45309] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm shadow-orange-500/20 transition cursor-pointer whitespace-nowrap"
            >
              <span>{exporting ? `Exporting ${exporting.toUpperCase()}…` : "Share / Export ▾"}</span>
            </button>

            {showExportMenu && (
              <div className="absolute right-0 top-full mt-1.5 w-60 rounded-2xl bg-white border border-[#ECE5D8] shadow-xl p-1.5 z-50 space-y-1 text-xs">
                <button
                  type="button"
                  onClick={() => handleDownload("png")}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FFF0F1] font-bold text-slate-900 flex justify-between cursor-pointer"
                >
                  <span>Download 2x PNG</span>
                  <span className="text-[10px] text-[#E23744]">HD</span>
                </button>
                {pages.length > 1 && (
                  <button
                    type="button"
                    onClick={handleDownloadAllPages}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FFF0F1] font-bold text-[#9A3412] flex justify-between cursor-pointer"
                  >
                    <span>Export All {pages.length} Slides</span>
                    <span className="text-[10px] text-[#EA580C]">Carousel</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDownload("jpeg")}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FCF7EF] font-semibold text-slate-800 flex justify-between cursor-pointer"
                >
                  <span>Download JPG</span>
                  <span className="text-[10px] text-slate-400">Social</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload("svg")}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FCF7EF] font-semibold text-slate-800 flex justify-between cursor-pointer"
                >
                  <span>Export Vector SVG</span>
                  <span className="text-[10px] text-slate-400">Vector</span>
                </button>
                <button
                  type="button"
                  onClick={handlePushToWebsiteStudio}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-gradient-to-r hover:from-[#FFF1F2] hover:to-[#FEF3C7] font-bold text-[#C81E2B] flex justify-between cursor-pointer border-t border-[#ECE5D8] pt-2 mt-1"
                >
                  <span>Push to Website Studio</span>
                  <span className="text-[10px] text-[#D97706]">Sync</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload("pdf")}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#FCF7EF] font-semibold text-slate-800 flex justify-between cursor-pointer"
                >
                  <span>Print / Save PDF Standee</span>
                  <span className="text-[10px] text-slate-400">A4/A5</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ----------------------------------------------------------- */}
      {/* 2. DOCK WORKSPACE: LEFT CANVA RAIL + CENTER STAGE + INSPECTOR */}
      {/* ----------------------------------------------------------- */}
      <div className="flex flex-1 overflow-hidden relative">
        <CanvaLeftPanel
          activeTab={activeTab}
          collapsed={leftCollapsed}
          onSelectTab={setActiveTab}
          onToggleCollapse={() => setLeftCollapsed(!leftCollapsed)}
          studioScope={studioScope}
          onChangeScope={(sc) => {
            setStudioScope(sc);
            handleApplyTemplate(sc === "event" ? "event_launch" : "festive_sale", sc === "event" ? "story_status" : "instagram_post");
          }}
          shop={shop}
          stallProducts={stallProducts}
          allEvents={allEvents}
          selectedEventSlug={selectedEventSlug}
          onSelectEventSlug={(slug) => {
            setSelectedEventSlug(slug);
            setSavedNotice("Synced event details");
            setTimeout(() => setSavedNotice(null), 1800);
          }}
          selectedProductId={selectedProductId}
          onSelectProductId={(pid) => setSelectedProductId(pid)}
          onApplyTemplate={handleApplyTemplate}
          onAddLayer={addLayer}
          onApplyStyleTheme={handleApplyStyleTheme}
          styleThemes={CANVA_STYLE_THEMES}
          bgPresets={BG_PRESETS}
          stockBackgrounds={STOCK_BACKGROUNDS}
          canvasBg={canvasBg}
          onSetCanvasBg={(bg) => setCanvasBg(bg)}
          onTriggerUpload={() => fileInputRef.current?.click()}
          onTriggerBgUpload={() => bgImageInputRef.current?.click()}
          customPhotoInput={customPhotoInput}
          onChangeCustomPhotoInput={setCustomPhotoInput}
          layers={layers}
          selectedIds={selectedIds}
          onSelectLayer={(id, additive) => {
            if (additive) {
              setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
            } else {
              setSelectedIds([id]);
            }
          }}
          onUpdateLayerById={updateLayerById}
          onMoveLayerStep={(id, dir) => {
            const idxLayer = layers.find((l) => l.id === id);
            if (!idxLayer) return;
            updateLayerById(id, { zIndex: dir === "up" ? idxLayer.zIndex + 1 : Math.max(0, idxLayer.zIndex - 1) });
          }}
          onDeleteLayerById={(id) => deleteSelectedLayers([id])}
          onToggleGroup={toggleGroupSelected}
          stickerPresets={STICKER_PRESETS}
          renderButtonSvgIcon={renderButtonSvgIcon}
          savedBrandKit={savedBrandKit}
          onApplyBrandKit={handleApplyBrandKit}
          onOpenBrandKitModal={() => setShowBrandKit(true)}
          onBulkCreate={handleBulkCreate}
          onMagicWrite={handleMagicWrite}
          savedProjects={savedProjects}
          onSaveProject={handleSaveProject}
          onLoadProject={handleLoadProject}
          onDeleteProject={handleDeleteProject}
        />

        {/* ----------------------------------------------------------- */}
        {/* 3. CENTER INTERACTIVE CANVAS STAGE + MULTI-PAGE BAR */}
        {/* ----------------------------------------------------------- */}
        <div className="flex-1 flex flex-col overflow-hidden bg-[#F3EFE8]">
          <main
            ref={stageRef}
            className="flex-1 flex flex-col items-center justify-center p-6 overflow-auto relative touch-none"
            style={{
              backgroundImage: "radial-gradient(#D6CFC2 1px, transparent 1px)",
              backgroundSize: "18px 18px",
            }}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerUp}
          >
            {/* FLOATING QUICK ACTION BAR ABOVE CANVAS */}
            {selectedLayers.length > 0 && !editingLayerId && (
              <div
                className="sticky top-2 z-30 mb-3 flex flex-wrap items-center gap-1.5 rounded-full border border-[#ECE5D8] bg-white/95 px-3 py-1.5 text-xs shadow-md backdrop-blur-md"
                onPointerDown={(e) => e.stopPropagation()}
              >
                <span className="font-bold text-[11px] text-slate-900 truncate max-w-[130px] px-1">
                  {selectedLayers.length > 1 ? `${selectedLayers.length} selected` : primaryLayer?.name}
                </span>
                {primaryLayer?.type === "text" && (
                  <button
                    type="button"
                    onClick={() => setEditingLayerId(primaryLayer.id)}
                    className="px-2 py-0.5 rounded-full bg-gradient-to-r from-[#FFF1F2] to-[#FFF7ED] border border-[#FDBA74]/60 text-[#9A3412] font-bold text-[10px] cursor-pointer"
                  >
                    Edit Text
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleGroupSelected}
                  className="px-2 py-0.5 rounded-full bg-[#FCF7EF] hover:bg-slate-100 border border-[#ECE5D8] text-[10px] font-bold text-slate-700 cursor-pointer"
                >
                  {primaryLayer?.groupId ? "Ungroup" : "Group"}
                </button>
                <button
                  type="button"
                  onClick={() => duplicateSelectedLayers()}
                  className="px-2 py-0.5 rounded-full bg-[#FCF7EF] hover:bg-slate-100 border border-[#ECE5D8] text-[10px] font-bold text-slate-700 cursor-pointer"
                >
                  Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveZ("front")}
                  className="px-2 py-0.5 rounded-full bg-[#FCF7EF] hover:bg-slate-100 border border-[#ECE5D8] text-[10px] font-bold text-slate-700 cursor-pointer"
                >
                  To Front
                </button>
                <button
                  type="button"
                  onClick={() => deleteSelectedLayers()}
                  className="px-2 py-0.5 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[10px] font-bold text-rose-700 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            )}

            {/* ARTBOARD */}
            <div
              id="canva-print-artboard"
              ref={canvasRef}
              className={`relative overflow-hidden shadow-xl transition-shadow border border-black/10 rounded-2xl shrink-0 ${activeFormatConfig.aspect}`}
              style={{
                width: `${activeFormatConfig.width * zoom}px`,
                height: `${activeFormatConfig.height * zoom}px`,
                background: canvasBg.type === "image" ? "#FFFFFF" : canvasBg.value,
              }}
            >
              {/* Background Image */}
              {canvasBg.type === "image" && (
                <div className="absolute inset-0 pointer-events-none">
                  <img
                    src={canvasBg.value}
                    alt="Backdrop"
                    crossOrigin="anonymous"
                    className={`w-full h-full ${canvasBg.imageFit === "contain" ? "object-contain" : "object-cover"}`}
                    style={{
                      opacity: canvasBg.imageOpacity ?? 0.9,
                      filter: canvasBg.imageBlur ? `blur(${canvasBg.imageBlur}px)` : undefined,
                    }}
                  />
                  {canvasBg.tintColor && (
                    <div
                      className="absolute inset-0"
                      style={{ backgroundColor: canvasBg.tintColor, opacity: canvasBg.tintOpacity ?? 0.25 }}
                    />
                  )}
                </div>
              )}

              {/* Subtle 3x3 Alignment Grid Overlay */}
              {showGrid && (
                <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 z-40">
                  {Array.from({ length: 9 }).map((_, idx) => (
                    <div key={idx} className="border border-white/25" />
                  ))}
                </div>
              )}

              {/* 5% Safe Print Margin Overlay */}
              {showSafeMargin && (
                <div className="absolute inset-[5%] border border-dashed border-[#E23744]/70 pointer-events-none z-40 rounded-lg" />
              )}

              {/* Live Magnetic Smart Snap Guides */}
              {snapLines.x !== undefined && (
                <div
                  className="absolute inset-y-0 w-px border-l-2 border-dashed border-[#E23744] pointer-events-none z-50"
                  style={{ left: `${snapLines.x}%` }}
                />
              )}
              {snapLines.y !== undefined && (
                <div
                  className="absolute inset-x-0 h-px border-t-2 border-dashed border-[#E23744] pointer-events-none z-50"
                  style={{ top: `${snapLines.y}%` }}
                />
              )}

              {/* Rubber-Band Marquee Box */}
              {marqueeBox && (
                <div
                  className="absolute border border-[#E23744] bg-[#E23744]/15 pointer-events-none z-50"
                  style={{ left: `${marqueeBox.x}%`, top: `${marqueeBox.y}%`, width: `${marqueeBox.w}%`, height: `${marqueeBox.h}%` }}
                />
              )}

              {/* RENDER CANVAS LAYERS */}
              {layers
                .filter((l) => !l.hidden)
                .sort((a, b) => a.zIndex - b.zIndex)
                .map((layer) => {
                  const isSelected = selectedIds.includes(layer.id);
                  const isPrimary = selectedId === layer.id;
                  const isEditing = editingLayerId === layer.id;
                  const textEffect = layer.textEffect || (layer.textShadow ? "shadow" : "none");

                  return (
                    <div
                      key={layer.id}
                      onPointerDown={(e) => handleLayerPointerDown(e, layer)}
                      onDoubleClick={(e) => {
                        if (layer.type === "text" && !layer.locked) {
                          e.stopPropagation();
                          setEditingLayerId(layer.id);
                          setSelectedIds([layer.id]);
                        }
                      }}
                      className={`group/layer absolute transition-shadow touch-none ${isSelected
                        ? "ring-2 ring-[#E23744] ring-offset-1 cursor-move"
                        : "hover:ring-1 hover:ring-[#E23744]/50 cursor-pointer"
                        }`}
                      style={{
                        left: `${layer.x}%`,
                        top: `${layer.y}%`,
                        transform: `translate(-50%, -50%) rotate(${layer.rotation || 0}deg)`,
                        width: layer.width ? `${layer.width}%` : undefined,
                        height: layer.height ? `${layer.height}%` : undefined,
                        zIndex: layer.zIndex,
                        opacity: layer.opacity ?? 1,
                      }}
                    >
                      {/* 1. TEXT LAYER (With Double-Click Inline Editing + Curved SVG Arch) */}
                      {layer.type === "text" && (
                        isEditing ? (
                          <textarea
                            autoFocus
                            value={layer.text || ""}
                            onChange={(e) => updateLayerById(layer.id, { text: e.target.value })}
                            onBlur={() => setEditingLayerId(null)}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") setEditingLayerId(null);
                            }}
                            onPointerDown={(e) => e.stopPropagation()}
                            className="w-full h-full min-w-[160px] bg-black/25 rounded-lg px-2 py-1 outline-none resize-none"
                            style={{
                              fontSize: `${(layer.fontSize || 16) * zoom}px`,
                              fontFamily: layer.fontFamily || "inherit",
                              fontWeight: layer.fontWeight || "normal",
                              fontStyle: layer.fontStyle || "normal",
                              color: layer.color || "#FFFFFF",
                              textAlign: layer.textAlign || "center",
                              lineHeight: layer.lineHeight || 1.2,
                            }}
                          />
                        ) : textEffect === "curved" ? (
                          <svg viewBox="0 0 320 96" className="w-full h-full overflow-visible select-none">
                            <defs>
                              <path id={`arc-${layer.id}`} d="M 16,80 Q 160,8 304,80" fill="none" />
                            </defs>
                            <text
                              fill={layer.color || "#FFFFFF"}
                              fontSize={(layer.fontSize || 24) * 1.05}
                              fontFamily={layer.fontFamily || "inherit"}
                              fontWeight={layer.fontWeight || "bold"}
                              textAnchor="middle"
                            >
                              <textPath href={`#arc-${layer.id}`} startOffset="50%">
                                {layer.textTransform === "uppercase" ? (layer.text || "").toUpperCase() : layer.text}
                              </textPath>
                            </text>
                          </svg>
                        ) : (
                          <div
                            className="whitespace-pre-wrap select-none w-full h-full flex items-center justify-center px-1"
                            style={{
                              fontSize: `${(layer.fontSize || 16) * zoom}px`,
                              fontFamily: layer.fontFamily || "inherit",
                              fontWeight: layer.fontWeight || "normal",
                              fontStyle: layer.fontStyle || "normal",
                              textDecoration: layer.textDecoration || "none",
                              textTransform: layer.textTransform || "none",
                              color: textEffect === "hollow" ? "transparent" : layer.color || "#FFFFFF",
                              WebkitTextStroke: textEffect === "hollow" ? `1.5px ${layer.color || "#FFFFFF"}` : undefined,
                              backgroundColor: textEffect === "pill" ? "rgba(15,23,42,0.55)" : undefined,
                              borderRadius: textEffect === "pill" ? "10px" : undefined,
                              textAlign: layer.textAlign || "center",
                              letterSpacing: layer.letterSpacing ? `${layer.letterSpacing}px` : undefined,
                              lineHeight: layer.lineHeight || 1.2,
                              textShadow:
                                textEffect === "shadow"
                                  ? "0 2px 10px rgba(0,0,0,0.6)"
                                  : textEffect === "lift"
                                    ? "0 8px 20px rgba(0,0,0,0.45)"
                                    : textEffect === "neon"
                                      ? `0 0 12px ${layer.color || "#F59E0B"}`
                                      : undefined,
                            }}
                          >
                            {layer.text}
                          </div>
                        )
                      )}

                      {/* 2. SHAPE LAYER */}
                      {layer.type === "shape" && (
                        <div
                          className="w-full h-full"
                          style={{
                            background: layer.gradientFill || layer.fillColor || "#FFFFFF",
                            border: layer.strokeWidth ? `${layer.strokeWidth}px solid ${layer.strokeColor || "#0F172A"}` : undefined,
                            borderRadius:
                              layer.shapeType === "circle" || layer.shapeType === "pill"
                                ? "9999px"
                                : `${(layer.borderRadius || 12) * zoom}px`,
                            clipPath:
                              layer.shapeType === "wave"
                                ? "polygon(0 25%, 25% 5%, 55% 25%, 80% 8%, 100% 22%, 100% 100%, 0 100%)"
                                : layer.shapeType === "splatter"
                                  ? "polygon(50% 0%, 63% 14%, 82% 8%, 83% 27%, 100% 35%, 88% 52%, 96% 72%, 77% 79%, 74% 98%, 54% 89%, 36% 99%, 28% 81%, 8% 82%, 14% 62%, 0% 45%, 16% 32%, 11% 12%, 32% 16%)"
                                  : undefined,
                            boxShadow:
                              layer.shadow === "elevated"
                                ? "0 10px 25px -5px rgba(0, 0, 0, 0.3)"
                                : layer.shadow === "glow"
                                  ? "0 0 20px rgba(226, 55, 68, 0.5)"
                                  : undefined,
                          }}
                        />
                      )}

                      {/* 3. IMAGE LAYER WITH CUTOUT MASKS & FILTERS */}
                      {layer.type === "image" && (
                        <div
                          className="w-full h-full overflow-hidden"
                          style={{
                            borderRadius:
                              layer.imageMask === "circle"
                                ? "9999px"
                                : `${(layer.borderRadius || 12) * zoom}px`,
                            clipPath: getClipPathForMask(layer.imageMask),
                            boxShadow:
                              layer.shadow === "elevated"
                                ? "0 10px 30px -5px rgba(0, 0, 0, 0.35)"
                                : undefined,
                          }}
                        >
                          <img
                            src={layer.src || "/media/jewellery.jpg"}
                            alt={layer.name}
                            crossOrigin="anonymous"
                            className={`w-full h-full pointer-events-none ${layer.objectFit === "contain" ? "object-contain" : "object-cover"}`}
                            style={{
                              filter: getCssFilterForLayer(layer),
                              transform: `${layer.flipH ? "scaleX(-1)" : ""} ${layer.flipV ? "scaleY(-1)" : ""}`.trim() || undefined,
                            }}
                          />
                        </div>
                      )}

                      {/* 4. BUTTON & CTA LAYER */}
                      {layer.type === "button" && (
                        <div
                          onClick={(e) => {
                            if (e.altKey) handleButtonActionClick(layer);
                          }}
                          className="w-full h-full flex items-center justify-center gap-2 px-3 py-1 font-bold text-center shadow-md"
                          style={{
                            background: layer.gradientFill || layer.buttonBg || "#E23744",
                            color: layer.buttonColor || "#FFFFFF",
                            borderRadius: `${(layer.borderRadius || 12) * zoom}px`,
                            fontSize: `${13 * zoom}px`,
                          }}
                        >
                          {renderButtonSvgIcon(layer.buttonIcon, "w-4 h-4 shrink-0")}
                          <span className="truncate">{layer.buttonLabel || "Click Here"}</span>
                        </div>
                      )}

                      {/* 5. BADGE LAYER */}
                      {layer.type === "badge" && (
                        <div
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-md whitespace-nowrap"
                          style={{
                            background: layer.gradientFill || layer.fillColor || "#FFFFFF",
                            color: layer.color || "#0F172A",
                            fontSize: `${11 * zoom}px`,
                          }}
                        >
                          <span>{layer.badgeLabel}</span>
                        </div>
                      )}

                      {/* 6. OFFLINE VECTOR QR CODE LAYER */}
                      {layer.type === "qr" && (
                        <div className="w-full h-full flex flex-col items-center justify-center p-2 rounded-2xl bg-white shadow-lg border border-slate-200">
                          <QrCodeSvg
                            value={layer.qrData || `https://gate.market/store/${shop?.slug || "stall"}`}
                            size={Math.max(72, Math.round((layer.width || 24) * activeFormatConfig.width * zoom * 0.0085))}
                          />
                        </div>
                      )}

                      {/* 8 INTERACTIVE RESIZE HANDLES + ROTATE HANDLE */}
                      {isPrimary && !layer.locked && !isEditing && (
                        <>
                          {(["nw", "ne", "sw", "se"] as const).map((corner) => {
                            const pos =
                              corner === "nw"
                                ? "-top-1.5 -left-1.5 cursor-nwse-resize"
                                : corner === "ne"
                                  ? "-top-1.5 -right-1.5 cursor-nesw-resize"
                                  : corner === "sw"
                                    ? "-bottom-1.5 -left-1.5 cursor-nesw-resize"
                                    : "-bottom-1.5 -right-1.5 cursor-nwse-resize";
                            return (
                              <div
                                key={corner}
                                onPointerDown={(e) => handleResizePointerDown(e, corner, layer)}
                                className={`print:hidden absolute ${pos} w-3 h-3 rounded-full bg-white border-2 border-[#E23744] shadow-xs z-50 hover:scale-125 transition-transform touch-none`}
                              />
                            );
                          })}
                          <div
                            onPointerDown={(e) => handleResizePointerDown(e, "e", layer)}
                            className="print:hidden absolute top-1/2 -right-1.5 -translate-y-1/2 w-2 h-4 rounded-full bg-white border border-[#E23744] shadow-xs cursor-ew-resize z-50 touch-none"
                          />
                          <div
                            onPointerDown={(e) => handleResizePointerDown(e, "w", layer)}
                            className="print:hidden absolute top-1/2 -left-1.5 -translate-y-1/2 w-2 h-4 rounded-full bg-white border border-[#E23744] shadow-xs cursor-ew-resize z-50 touch-none"
                          />
                          <div
                            onPointerDown={(e) => handleResizePointerDown(e, "s", layer)}
                            className="print:hidden absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-2 rounded-full bg-white border border-[#E23744] shadow-xs cursor-ns-resize z-50 touch-none"
                          />
                          <div
                            onPointerDown={(e) => handleResizePointerDown(e, "n", layer)}
                            className="print:hidden absolute -top-1.5 left-1/2 -translate-x-1/2 w-4 h-2 rounded-full bg-white border border-[#E23744] shadow-xs cursor-ns-resize z-50 touch-none"
                          />

                          {/* Drag-to-Rotate Handle */}
                          <button
                            type="button"
                            onPointerDown={(e) => handleRotatePointerDown(e, layer, e.currentTarget.parentElement)}
                            className="print:hidden absolute -bottom-8 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-white border border-[#ECE5D8] shadow-md flex items-center justify-center text-[11px] font-bold text-slate-800 hover:border-[#E23744] hover:text-[#E23744] cursor-grab z-50 touch-none"
                            title="Drag to rotate"
                          >
                            ↻
                          </button>

                          {rotatingAngle !== null && (
                            <span className="print:hidden absolute -bottom-14 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-white border border-[#ECE5D8] shadow-xs font-mono text-[10px] font-bold text-slate-900 z-50">
                              {rotatingAngle}°
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
            </div>
          </main>

          {/* CANVA MULTI-PAGE CAROUSEL + ZOOM BAR */}
          <footer className="h-12 border-t border-[#ECE5D8] bg-white px-4 flex items-center justify-between gap-3 shrink-0 text-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {pages.map((p, idx) => {
                const isAct = p.id === activePage.id;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border transition shrink-0 ${isAct
                      ? "bg-gradient-to-r from-[#FFF1F2] to-[#FFF7ED] border-[#FDBA74]/70 text-[#9A3412] font-bold"
                      : "bg-[#FCF7EF] border-[#ECE5D8] text-slate-700 hover:bg-white"
                      }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActivePageId(p.id);
                        setSelectedIds([]);
                      }}
                      className="cursor-pointer"
                    >
                      Page {idx + 1}
                    </button>
                    {pages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeletePage(p.id)}
                        className="text-[10px] text-slate-400 hover:text-rose-600 ml-1 cursor-pointer"
                        title="Delete page"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={handleAddPage}
                className="px-2.5 py-1 rounded-lg border border-dashed border-[#ECE5D8] hover:border-[#E23744] text-slate-700 hover:text-[#E23744] font-bold cursor-pointer shrink-0"
              >
                + Add Page
              </button>
              <button
                type="button"
                onClick={handleDuplicatePage}
                className="px-2 py-1 rounded-lg bg-[#FCF7EF] border border-[#ECE5D8] text-slate-600 hover:text-slate-900 font-semibold cursor-pointer shrink-0"
                title="Duplicate current page"
              >
                Clone Page
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={fitZoom}
                className="px-2 py-1 rounded-lg bg-[#FCF7EF] border border-[#ECE5D8] text-[11px] font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                Fit
              </button>
              <input
                type="range"
                min={0.4}
                max={1.5}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-20 accent-[#E23744] hidden sm:block"
              />
              <span className="font-mono text-[11px] font-bold text-slate-700 w-10 text-right">
                {Math.round(zoom * 100)}%
              </span>
            </div>
          </footer>
        </div>

        {/* CONTEXTUAL CANVA RIGHT PROPERTY INSPECTOR (Desktop Dock + Mobile Overlay Drawer) */}
        <div
          className={
            showMobileInspector
              ? "fixed inset-y-0 right-0 z-50 flex shadow-2xl lg:static lg:z-auto lg:shadow-none"
              : "hidden lg:flex"
          }
        >
          <CanvaRightInspector
            selectedLayers={selectedLayers}
            primaryLayer={primaryLayer}
            canvasBg={canvasBg}
            formats={FORMATS}
            currentFormat={currentFormat}
            fonts={FONTS}
            showSafeMargin={showSafeMargin}
            showGrid={showGrid}
            snapEnabled={snapEnabled}
            onToggleSafeMargin={() => setShowSafeMargin(!showSafeMargin)}
            onToggleGrid={() => setShowGrid(!showGrid)}
            onToggleSnap={() => setSnapEnabled(!snapEnabled)}
            onMagicResize={handleMagicResize}
            onUpdateLayer={updateSelectedLayers}
            onUpdateBg={(u) => setCanvasBg((prev) => ({ ...prev, ...u }))}
            onAlignLayers={handleAlignLayers}
            onDistributeLayers={handleDistributeLayers}
            onMoveZ={handleMoveZ}
            onToggleGroup={toggleGroupSelected}
            onDuplicate={() => duplicateSelectedLayers()}
            onDelete={() => deleteSelectedLayers()}
            onTestButton={handleButtonActionClick}
            onMagicWrite={handleMagicWrite}
            onCloseMobile={() => setShowMobileInspector(false)}
          />
        </div>
      </div>

      {/* BRAND KIT MODAL */}
      <BrandKitModal isOpen={showBrandKit} onClose={() => setShowBrandKit(false)} />
    </div>
  );
}
