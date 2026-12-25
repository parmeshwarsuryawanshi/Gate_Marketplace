"use client";

import React, { useState, useEffect } from "react";
import { inr } from "@/lib/format";
import { productImage } from "@/lib/media";
import type { Product, Shelf } from "@/lib/types";

export type ProductType = "food" | "apparel" | "electronics" | "crafts" | "beauty" | "general";

interface AdvancedCatalogModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  shelves: Shelf[];
  customCategories: string[];
  shopCategory?: string;
  onClose: () => void;
  onSubmit: (data: {
    productId?: string;
    name: string;
    price: number;
    discountPrice?: number;
    category: string;
    shelfId?: string;
    stock: number;
    sku?: string;
    detail: string;
    image?: string;
    attributes: Record<string, string | number | boolean>;
  }) => Promise<void>;
  onOpenNewCategory: () => void;
  onOpenNewShelf: () => void;
}

const PRODUCT_TYPE_PRESETS: Array<{
  id: ProductType;
  label: string;
  icon: string;
  defaultCat: string;
  desc: string;
  sampleImages: string[];
}> = [
  {
    id: "food",
    label: "Food & Confections",
    icon: "🍲",
    defaultCat: "Chocolates",
    desc: "Sweets, artisan bakes, roasted savouries, farm honey, organic pantry",
    sampleImages: [
      "/media/product-kaju-katli.jpg",
      "/media/product-cocoa-bark.jpg",
      "/media/product-assorted-box.jpg",
      "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=600&auto=format&fit=crop&q=80",
    ],
  },
  {
    id: "apparel",
    label: "Apparel & Handloom",
    icon: "👗",
    defaultCat: "Clothing",
    desc: "Kurtas, sarees, dress sets, organic linens, footwear, artisan weaves",
    sampleImages: [
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&auto=format&fit=crop&q=80",
      "/media/product-cotton-kurta.jpg",
      "/media/product-dress-set.jpg",
      "/media/product-woven-scarf.jpg",
    ],
  },
  {
    id: "electronics",
    label: "Tech & Appliances",
    icon: "📱",
    defaultCat: "Electronics",
    desc: "Smartphones, earbuds, smart gadgets, kitchen appliances, fast chargers",
    sampleImages: [
      "https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&auto=format&fit=crop&q=80",
    ],
  },
  {
    id: "crafts",
    label: "Handicrafts & Decor",
    icon: "🏺",
    defaultCat: "Handmade",
    desc: "Brass diyas, glazed pottery, terracotta planters, wall hangings, decor",
    sampleImages: [
      "/media/product-herb-pot.jpg",
      "/media/flea-brass-lanterns.jpg",
      "/media/product-succulent-trio.jpg",
      "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=600&auto=format&fit=crop&q=80",
    ],
  },
  {
    id: "beauty",
    label: "Beauty & Wellness",
    icon: "🌿",
    defaultCat: "Beauty and Personal Care",
    desc: "Natural soaps, botanical serums, essential oils, organic skincare",
    sampleImages: [
      "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&auto=format&fit=crop&q=80",
    ],
  },
  {
    id: "general",
    label: "General / Other",
    icon: "📦",
    defaultCat: "Other Products",
    desc: "General products, books, stationery, bespoke gift hampers",
    sampleImages: [
      "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600&auto=format&fit=crop&q=80",
    ],
  },
];

export function AdvancedCatalogModal({
  isOpen,
  editingProduct,
  shelves,
  customCategories,
  shopCategory,
  onClose,
  onSubmit,
  onOpenNewCategory,
  onOpenNewShelf,
}: AdvancedCatalogModalProps) {
  // Detect initial product type from category or existing attributes
  const detectType = (prod: Product | null): ProductType => {
    if (!prod) {
      const c = (shopCategory || "").toLowerCase();
      if (c.includes("choc") || c.includes("food") || c.includes("groc")) return "food";
      if (c.includes("cloth") || c.includes("fash")) return "apparel";
      if (c.includes("elec") || c.includes("appli")) return "electronics";
      if (c.includes("hand") || c.includes("jewel") || c.includes("plant")) return "crafts";
      if (c.includes("beauty")) return "beauty";
      return "general";
    }
    const attrs = prod.attributes || {};
    if (attrs.productType && typeof attrs.productType === "string") {
      return attrs.productType as ProductType;
    }
    const c = (prod.category || "").toLowerCase();
    if (c.includes("choc") || c.includes("food") || c.includes("groc")) return "food";
    if (c.includes("cloth") || c.includes("fash")) return "apparel";
    if (c.includes("elec") || c.includes("appli")) return "electronics";
    if (c.includes("hand") || c.includes("jewel") || c.includes("plant")) return "crafts";
    if (c.includes("beauty")) return "beauty";
    return "general";
  };

  const [productType, setProductType] = useState<ProductType>(detectType(editingProduct));
  const [activeTab, setActiveTab] = useState<"general" | "functionality" | "preview">("general");

  // Core fields
  const [name, setName] = useState(editingProduct?.name || "");
  const [price, setPrice] = useState(editingProduct ? String(editingProduct.price) : "");
  const [discountPrice, setDiscountPrice] = useState(
    editingProduct?.discountPrice ? String(editingProduct.discountPrice) : ""
  );
  const [category, setCategory] = useState(
    editingProduct?.category || shopCategory || "Handmade"
  );
  const [shelfId, setShelfId] = useState(editingProduct?.shelfId || "");
  const [stock, setStock] = useState(String(editingProduct?.stock ?? 15));
  const [sku, setSku] = useState(editingProduct?.sku || "");
  const [detail, setDetail] = useState(editingProduct?.detail || "");
  const [imageUrl, setImageUrl] = useState(editingProduct?.image || "");

  // Township Functionality Tags
  const [openBoxVerify, setOpenBoxVerify] = useState(
    editingProduct ? String(editingProduct.attributes?.openBoxVerify) !== "false" : true
  );
  const [expressDelivery, setExpressDelivery] = useState(
    editingProduct ? String(editingProduct.attributes?.expressDelivery) !== "false" : true
  );
  const [giftWrapping, setGiftWrapping] = useState(
    Boolean(editingProduct?.attributes?.giftWrapping)
  );

  // Type-specific Functionalities: Food
  const [foodDietary, setFoodDietary] = useState<string[]>(
    editingProduct?.attributes?.dietary
      ? String(editingProduct.attributes.dietary).split(",").map((s) => s.trim())
      : ["Pure Ghee", "100% Vegetarian", "FSSAI Certified"]
  );
  const [packWeight, setPackWeight] = useState(
    String(editingProduct?.attributes?.packSize || "250g")
  );
  const [shelfLife, setShelfLife] = useState(
    String(editingProduct?.attributes?.shelfLife || "15 Days")
  );
  const [storageInst, setStorageInst] = useState(
    String(editingProduct?.attributes?.storage || "Store in cool & dry place")
  );
  const [ingredients, setIngredients] = useState(
    String(editingProduct?.attributes?.ingredients || "Pure Cashews, Cow Ghee, Saffron, Sugar")
  );

  // Type-specific: Apparel
  const [fabric, setFabric] = useState(
    String(editingProduct?.attributes?.fabric || "100% Pure Handloom Cotton")
  );
  const [selectedSizes, setSelectedSizes] = useState<string[]>(
    editingProduct?.attributes?.sizes
      ? String(editingProduct.attributes.sizes).split(",").map((s) => s.trim())
      : ["S", "M", "L", "XL"]
  );
  const [fitType, setFitType] = useState(
    String(editingProduct?.attributes?.fit || "Relaxed Fit")
  );
  const [washCare, setWashCare] = useState(
    String(editingProduct?.attributes?.washCare || "Hand wash separately in cold water")
  );

  // Type-specific: Electronics
  const [warranty, setWarranty] = useState(
    String(editingProduct?.attributes?.warranty || "1 Year Brand Warranty")
  );
  const [techSpecs, setTechSpecs] = useState(
    String(editingProduct?.attributes?.techSpecs || "Bespoke Inverter / Bluetooth 5.3")
  );
  const [inBoxItems, setInBoxItems] = useState(
    String(editingProduct?.attributes?.inBox || "Main Unit, Power Cable, User Manual")
  );
  const [gateDemo, setGateDemo] = useState(
    Boolean(editingProduct?.attributes?.gateDemo ?? true)
  );

  // Type-specific: Crafts
  const [material, setMaterial] = useState(
    String(editingProduct?.attributes?.material || "Solid Brass with Antique Finish")
  );
  const [dimensions, setDimensions] = useState(
    String(editingProduct?.attributes?.dimensions || "18cm x 12cm x 8cm")
  );
  const [originHeritage, setOriginHeritage] = useState(
    String(editingProduct?.attributes?.origin || "Moradabad Artisan Cluster")
  );

  // Type-specific: Beauty
  const [skinType, setSkinType] = useState(
    String(editingProduct?.attributes?.skinType || "All Skin Types")
  );
  const [botanicals, setBotanicals] = useState(
    String(editingProduct?.attributes?.botanicals || "Kumkumadi & Aloe Vera extracts")
  );
  const [beautyBadges, setBeautyBadges] = useState<string[]>(
    editingProduct?.attributes?.cleanBadges
      ? String(editingProduct.attributes.cleanBadges).split(",").map((s) => s.trim())
      : ["Cruelty-Free", "Paraben-Free", "100% Ayurvedic"]
  );

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setProductType(detectType(editingProduct));
    setActiveTab("general");
    setName(editingProduct?.name || "");
    setPrice(editingProduct ? String(editingProduct.price) : "");
    setDiscountPrice(editingProduct?.discountPrice ? String(editingProduct.discountPrice) : "");
    setCategory(editingProduct?.category || shopCategory || "Handmade");
    setShelfId(editingProduct?.shelfId || "");
    setStock(String(editingProduct?.stock ?? 15));
    setSku(editingProduct?.sku || "");
    setDetail(editingProduct?.detail || "");
    setImageUrl(editingProduct?.image || "");
    setOpenBoxVerify(editingProduct ? String(editingProduct.attributes?.openBoxVerify) !== "false" : true);
    setExpressDelivery(editingProduct ? String(editingProduct.attributes?.expressDelivery) !== "false" : true);
    setGiftWrapping(Boolean(editingProduct?.attributes?.giftWrapping));
    setFoodDietary(
      editingProduct?.attributes?.dietary
        ? String(editingProduct.attributes.dietary).split(",").map((s) => s.trim())
        : ["Pure Ghee", "100% Vegetarian", "FSSAI Certified"]
    );
    setPackWeight(String(editingProduct?.attributes?.packSize || "250g"));
    setShelfLife(String(editingProduct?.attributes?.shelfLife || "15 Days"));
    setStorageInst(String(editingProduct?.attributes?.storage || "Store in cool & dry place"));
    setIngredients(String(editingProduct?.attributes?.ingredients || "Pure Cashews, Cow Ghee, Saffron, Sugar"));
    setFabric(String(editingProduct?.attributes?.fabric || "100% Pure Handloom Cotton"));
    setSelectedSizes(
      editingProduct?.attributes?.sizes
        ? String(editingProduct.attributes.sizes).split(",").map((s) => s.trim())
        : ["S", "M", "L", "XL"]
    );
    setFitType(String(editingProduct?.attributes?.fit || "Relaxed Fit"));
    setWashCare(String(editingProduct?.attributes?.washCare || "Hand wash separately in cold water"));
    setWarranty(String(editingProduct?.attributes?.warranty || "1 Year Brand Warranty"));
    setTechSpecs(String(editingProduct?.attributes?.techSpecs || "Bespoke Inverter / Bluetooth 5.3"));
    setInBoxItems(String(editingProduct?.attributes?.inBox || "Main Unit, Power Cable, User Manual"));
    setGateDemo(Boolean(editingProduct?.attributes?.gateDemo ?? true));
    setMaterial(String(editingProduct?.attributes?.material || "Solid Brass with Antique Finish"));
    setDimensions(String(editingProduct?.attributes?.dimensions || "18cm x 12cm x 8cm"));
    setOriginHeritage(String(editingProduct?.attributes?.origin || "Moradabad Artisan Cluster"));
    setSkinType(String(editingProduct?.attributes?.skinType || "All Skin Types"));
    setBotanicals(String(editingProduct?.attributes?.botanicals || "Kumkumadi & Aloe Vera extracts"));
    setBeautyBadges(
      editingProduct?.attributes?.cleanBadges
        ? String(editingProduct.attributes.cleanBadges).split(",").map((s) => s.trim())
        : ["Cruelty-Free", "Paraben-Free", "100% Ayurvedic"]
    );
    setErrorMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingProduct?.id, shopCategory]);

  // Calculate pricing
  const numPrice = Number(price);
  const numDiscountPrice = discountPrice ? Number(discountPrice) : 0;
  const savings = numDiscountPrice > numPrice ? numDiscountPrice - numPrice : 0;
  const savingsPercent = numDiscountPrice > numPrice ? Math.round((savings / numDiscountPrice) * 100) : 0;

  const currentPreset = PRODUCT_TYPE_PRESETS.find((p) => p.id === productType) || PRODUCT_TYPE_PRESETS[0];

  const handleSelectProductType = (t: ProductType) => {
    setProductType(t);
    const preset = PRODUCT_TYPE_PRESETS.find((p) => p.id === t);
    if (preset) {
      if (!editingProduct) {
        setCategory(preset.defaultCat);
        if (preset.sampleImages.length > 0) {
          setImageUrl(preset.sampleImages[0]);
        }
      }
    }
  };

  const toggleArrayItem = (list: string[], item: string, setter: (val: string[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((x) => x !== item));
    } else {
      setter([...list, item]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg("Please enter a product title.");
      return;
    }
    if (isNaN(numPrice) || numPrice <= 0) {
      setErrorMsg("Please enter a valid selling price.");
      return;
    }

    setSaving(true);
    try {
      // Assemble attributes based on type
      const attributes: Record<string, string | number | boolean> = {
        productType,
        openBoxVerify,
        expressDelivery,
        giftWrapping,
      };

      if (productType === "food") {
        attributes.dietary = foodDietary.join(", ");
        attributes.packSize = packWeight;
        attributes.shelfLife = shelfLife;
        attributes.storage = storageInst;
        attributes.ingredients = ingredients;
        attributes.guarantee = foodDietary.includes("FSSAI Certified") ? "FSSAI Certified" : "Pure Quality";
      } else if (productType === "apparel") {
        attributes.fabric = fabric;
        attributes.sizes = selectedSizes.join(", ");
        attributes.fit = fitType;
        attributes.washCare = washCare;
        attributes.guarantee = "Pure Handloom";
      } else if (productType === "electronics") {
        attributes.warranty = warranty;
        attributes.techSpecs = techSpecs;
        attributes.inBox = inBoxItems;
        attributes.gateDemo = gateDemo;
        attributes.guarantee = warranty;
      } else if (productType === "crafts") {
        attributes.material = material;
        attributes.dimensions = dimensions;
        attributes.origin = originHeritage;
        attributes.guarantee = "Artisan Certified";
      } else if (productType === "beauty") {
        attributes.skinType = skinType;
        attributes.botanicals = botanicals;
        attributes.cleanBadges = beautyBadges.join(", ");
        attributes.guarantee = "100% Ayurvedic";
      }

      await onSubmit({
        productId: editingProduct?.id,
        name: name.trim(),
        price: numPrice,
        discountPrice: numDiscountPrice > 0 ? numDiscountPrice : undefined,
        category: category.trim(),
        shelfId: shelfId || undefined,
        stock: Number(stock) || 10,
        sku: sku.trim() || undefined,
        detail: detail.trim(),
        image: imageUrl.trim() || undefined,
        attributes,
      });

      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save product.");
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header Strip */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Catalog &amp; Product Architect
              </span>
              <span className="text-[10px] font-bold bg-white/10 text-slate-300 px-2 py-0.5 rounded-full">
                {editingProduct ? "Edit Product" : "New Catalog Item"}
              </span>
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              {editingProduct ? `Edit ${editingProduct.name}` : "Create Catalog Product with Type-Specific Functionalities"}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 pt-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("general")}
              className={`px-4 py-2 text-xs font-bold border-b-2 transition ${
                activeTab === "general"
                  ? "border-[#E23744] text-[#E23744]"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              1. General &amp; Pricing
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("functionality")}
              className={`px-4 py-2 text-xs font-bold border-b-2 transition flex items-center gap-1.5 ${
                activeTab === "functionality"
                  ? "border-[#E23744] text-[#E23744]"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>2. Product Type Functionalities</span>
              <span className="px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px]">
                {currentPreset.icon} {currentPreset.label}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("preview")}
              className={`px-4 py-2 text-xs font-bold border-b-2 transition ${
                activeTab === "preview"
                  ? "border-[#E23744] text-[#E23744]"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              3. Live Card Preview
            </button>
          </div>
        </div>

        {/* Main Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {/* TAB 1: GENERAL & PRICING */}
          {activeTab === "general" && (
            <div className="space-y-6">
              
              {/* Product Type Selector Pills */}
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                  Select Product Domain &amp; Type
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {PRODUCT_TYPE_PRESETS.map((preset) => {
                    const active = productType === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectProductType(preset.id)}
                        className={`p-3 rounded-2xl border text-left transition flex items-start gap-2.5 ${
                          active
                            ? "bg-slate-900 text-white border-slate-900 shadow-sm ring-2 ring-slate-900/10"
                            : "bg-white text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <span className="text-xl shrink-0 mt-0.5">{preset.icon}</span>
                        <div className="min-w-0">
                          <p className="font-bold text-xs">{preset.label}</p>
                          <p className={`text-[10px] line-clamp-1 mt-0.5 ${active ? "text-slate-300" : "text-slate-500"}`}>
                            {preset.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Title & Description */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Product Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pure Cashew Kaju Katli (250g) or Handloom Chanderi Kurta"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Short Description &amp; Customer Pitch
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Authentic local preparation, pure cow ghee, delivered to township gate in 35 mins with open-box verification..."
                    value={detail}
                    onChange={(e) => setDetail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900"
                  />
                </div>
              </div>

              {/* Commercial Pricing Block */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Pricing, Discount &amp; Inventory
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Selling Price (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      placeholder="450"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900 outline-none focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      MRP / Strikeout Price (₹)
                    </label>
                    <input
                      type="number"
                      placeholder="550"
                      value={discountPrice}
                      onChange={(e) => setDiscountPrice(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 outline-none focus:border-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Initial Ready Stock (Units)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 outline-none focus:border-slate-900"
                    />
                  </div>
                </div>

                {savings > 0 && (
                  <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold bg-emerald-50 p-2 rounded-xl border border-emerald-200">
                    <span>✓ Shoppers will see a discount tag of:</span>
                    <strong className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[11px]">
                      {savingsPercent}% OFF
                    </strong>
                    <span>(Saving {inr(savings)} per unit)</span>
                  </div>
                )}
              </div>

              {/* Taxonomy: Category, Shelf & SKU */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">Category</label>
                    <button
                      type="button"
                      onClick={onOpenNewCategory}
                      className="text-[10px] font-bold text-[#E23744] hover:underline"
                    >
                      + New
                    </button>
                  </div>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 outline-none"
                  >
                    {customCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">Stall Shelf</label>
                    <button
                      type="button"
                      onClick={onOpenNewShelf}
                      className="text-[10px] font-bold text-[#E23744] hover:underline"
                    >
                      + New
                    </button>
                  </div>
                  <select
                    value={shelfId}
                    onChange={(e) => setShelfId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 outline-none"
                  >
                    <option value="">None (Standard Grid)</option>
                    {shelves.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    SKU / Item Code
                  </label>
                  <input
                    type="text"
                    placeholder="KJ-001"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono text-slate-800 outline-none"
                  />
                </div>
              </div>

              {/* Product Photography Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Product Photography / Image Source
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Enter image URL or select from presets below..."
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 outline-none focus:border-slate-900"
                  />
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl("")}
                      className="text-xs text-slate-500 hover:text-slate-800 underline"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {/* Preset image thumbnails for the chosen type */}
                <div className="flex items-center gap-2 overflow-x-auto pt-1">
                  <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                    Domain Presets:
                  </span>
                  {currentPreset.sampleImages.map((src, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setImageUrl(src)}
                      className={`w-12 h-12 rounded-xl border-2 overflow-hidden shrink-0 transition ${
                        imageUrl === src ? "border-slate-900 scale-105 shadow-xs" : "border-slate-200 opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img src={src} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Township Gate Delivery Perks */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Township Delivery Badges
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label className="flex items-center gap-2 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={openBoxVerify}
                      onChange={(e) => setOpenBoxVerify(e.target.checked)}
                      className="rounded text-slate-900"
                    />
                    <span className="text-xs font-semibold text-slate-800">Open-Box Gate Verify</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={expressDelivery}
                      onChange={(e) => setExpressDelivery(e.target.checked)}
                      className="rounded text-slate-900"
                    />
                    <span className="text-xs font-semibold text-slate-800">⚡ 35 Mins at Gate</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 bg-white rounded-xl border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={giftWrapping}
                      onChange={(e) => setGiftWrapping(e.target.checked)}
                      className="rounded text-slate-900"
                    />
                    <span className="text-xs font-semibold text-slate-800">Gift Packaging Available</span>
                  </label>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: PRODUCT TYPE FUNCTIONALITIES */}
          {activeTab === "functionality" && (
            <div className="space-y-6">
              
              <div className="p-3 bg-slate-900 text-white rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{currentPreset.icon}</span>
                  <div>
                    <h4 className="font-bold text-xs">{currentPreset.label} Functionality Suite</h4>
                    <p className="text-[11px] text-slate-400">
                      Configuring customer-facing functional attributes for {currentPreset.label.toLowerCase()}.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("general")}
                  className="text-xs text-slate-300 underline"
                >
                  Change Domain Type
                </button>
              </div>

              {/* 1. Food & Confections Options */}
              {productType === "food" && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Dietary &amp; Food Quality Badges (Select All That Apply)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        "Pure Ghee",
                        "100% Vegetarian",
                        "FSSAI Certified",
                        "Vegan",
                        "Gluten-Free",
                        "Organic",
                        "Sugar-Free",
                        "No Added Preservatives",
                      ].map((item) => {
                        const active = foodDietary.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => toggleArrayItem(foodDietary, item, setFoodDietary)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                              active
                                ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                                : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                            }`}
                          >
                            {active ? "✓ " : "+ "}
                            {item}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Pack Size / Net Weight
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 250g, 500g, 1kg or Box of 12"
                        value={packWeight}
                        onChange={(e) => setPackWeight(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Shelf Life / Best Before
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 15 Days from packing"
                        value={shelfLife}
                        onChange={(e) => setShelfLife(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Key Ingredients List
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Pure Cashews, Ghee, Saffron, Organic Sugar"
                      value={ingredients}
                      onChange={(e) => setIngredients(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Storage &amp; Handling Instructions
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Keep refrigerated after opening or store in cool dry place"
                      value={storageInst}
                      onChange={(e) => setStorageInst(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 outline-none"
                    />
                  </div>
                </div>
              )}

              {/* 2. Apparel & Handloom Options */}
              {productType === "apparel" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Fabric &amp; Weave Type
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 100% Chanderi Cotton or Pure Handloom Silk"
                        value={fabric}
                        onChange={(e) => setFabric(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Fit &amp; Cut Type
                      </label>
                      <select
                        value={fitType}
                        onChange={(e) => setFitType(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 outline-none"
                      >
                        <option value="Relaxed Fit">Relaxed Fit</option>
                        <option value="Regular Fit">Regular Fit</option>
                        <option value="Slim Fit">Slim Fit</option>
                        <option value="Free Size (Unstitched / Semi)">Free Size</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Available Size Variants
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {["XS", "S", "M", "L", "XL", "XXL", "3XL"].map((sz) => {
                        const active = selectedSizes.includes(sz);
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => toggleArrayItem(selectedSizes, sz, setSelectedSizes)}
                            className={`w-11 h-9 rounded-xl text-xs font-bold border transition flex items-center justify-center ${
                              active
                                ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                                : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Wash Care &amp; Maintenance
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Gentle hand wash in cold water or Dry clean only"
                      value={washCare}
                      onChange={(e) => setWashCare(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 outline-none"
                    />
                  </div>
                </div>
              )}

              {/* 3. Tech & Appliances Options */}
              {productType === "electronics" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Warranty Period &amp; Coverage
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 1 Year Brand Warranty or 10-Yr Motor"
                        value={warranty}
                        onChange={(e) => setWarranty(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Technical Highlights / Power / Connectivity
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 65W GaN Fast Charging / Bluetooth 5.3"
                        value={techSpecs}
                        onChange={(e) => setTechSpecs(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      In-Box Contents
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Smartphone, 65W Charger, USB-C Cable, SIM Ejector, Warranty Card"
                      value={inBoxItems}
                      onChange={(e) => setInBoxItems(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 outline-none"
                    />
                  </div>

                  <label className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={gateDemo}
                      onChange={(e) => setGateDemo(e.target.checked)}
                      className="rounded text-slate-900"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900">
                        Free Gate Demo &amp; Unboxing Verification
                      </span>
                      <p className="text-[11px] text-slate-500">
                        Delivery partner powers on device at the security gate to confirm functionality before handoff.
                      </p>
                    </div>
                  </label>
                </div>
              )}

              {/* 4. Handicrafts & Decor */}
              {productType === "crafts" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Base Material &amp; Finish
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Pure Virgin Brass, Terracotta, Rosewood"
                        value={material}
                        onChange={(e) => setMaterial(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Dimensions (L × W × H)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 15cm x 10cm x 8cm"
                        value={dimensions}
                        onChange={(e) => setDimensions(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Artisan Cluster &amp; Heritage Origin
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Moradabad Brass Cluster, Jaipur Blue Pottery"
                      value={originHeritage}
                      onChange={(e) => setOriginHeritage(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 outline-none"
                    />
                  </div>
                </div>
              )}

              {/* 5. Beauty & Wellness */}
              {productType === "beauty" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Skin / Hair Suitability
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. All Skin Types, Sensitive Skin"
                        value={skinType}
                        onChange={(e) => setSkinType(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Active Botanicals &amp; Key Extracts
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Kumkumadi Tailam, Aloe Vera, Sandalwood"
                        value={botanicals}
                        onChange={(e) => setBotanicals(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Clean Beauty Certifications
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        "Cruelty-Free",
                        "Paraben-Free",
                        "Sulfate-Free",
                        "100% Ayurvedic",
                        "Dermatologist Tested",
                      ].map((item) => {
                        const active = beautyBadges.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => toggleArrayItem(beautyBadges, item, setBeautyBadges)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                              active
                                ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                                : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                            }`}
                          >
                            {active ? "✓ " : "+ "}
                            {item}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* 6. General Product Attributes */}
              {productType === "general" && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
                  <p className="font-semibold text-slate-800 mb-1">Standard Catalog Attributes</p>
                  <p>
                    General products leverage standard catalog metadata, township open-box verification, and direct-from-stall gate fulfillment.
                  </p>
                </div>
              )}

            </div>
          )}

          {/* TAB 3: LIVE CARD PREVIEW */}
          {activeTab === "preview" && (
            <div className="space-y-4">
              <div className="p-3 bg-slate-100 rounded-2xl text-xs text-slate-600">
                This is a real-time miniature preview of how your product card renders across search results, collection shelves, and the digital storefront:
              </div>

              {/* Realistic Spotlight Card Preview */}
              <div className="max-w-sm mx-auto rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-md">
                <div className="relative h-44 w-full bg-slate-900 overflow-hidden">
                  <img
                    src={imageUrl || productImage(category, editingProduct?.id)}
                    alt={name || "Product"}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/30" />

                  <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between z-10">
                    <span className="px-2.5 py-1 rounded-full bg-white/95 text-slate-800 text-[10px] font-bold shadow-xs">
                      {category}
                    </span>
                    {expressDelivery && (
                      <span className="px-2.5 py-1 rounded-full bg-black/60 text-white text-[10px] font-medium border border-white/10 shadow-xs flex items-center gap-1">
                        <span className="text-amber-400">⚡</span>
                        <span>35 mins</span>
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-white text-xs z-10">
                    <div className="flex items-center gap-1 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/10">
                      <span className="text-amber-400">★</span>
                      <span className="font-semibold text-[11px]">4.9</span>
                    </div>
                    {openBoxVerify && (
                      <span className="text-[10px] font-medium bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/10">
                        Open-Box Verify
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-900">Your Stall</span>
                    <span>·</span>
                    <span>Hadapsar</span>
                    <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded text-[10px] font-bold ml-auto">
                      {stock} in stock
                    </span>
                  </div>

                  <h4 className="font-bold text-sm text-slate-900 line-clamp-1">
                    {name || "Untitled Product"}
                  </h4>
                  <p className="text-xs text-slate-500 line-clamp-1 font-normal">
                    {detail || "Fresh local preparation with open-box verification"}
                  </p>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-extrabold text-base text-slate-900">
                        {inr(numPrice || 450)}
                      </span>
                      {savings > 0 && (
                        <span className="text-xs text-slate-400 line-through">
                          {inr(numDiscountPrice)}
                        </span>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white font-medium text-xs">
                      Order Now →
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Action Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Cancel
            </button>

            <div className="flex items-center gap-2">
              {activeTab === "general" ? (
                <button
                  type="button"
                  onClick={() => setActiveTab("functionality")}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition flex items-center gap-1"
                >
                  <span>Configure Functionalities</span>
                  <span>→</span>
                </button>
              ) : activeTab === "functionality" ? (
                <button
                  type="button"
                  onClick={() => setActiveTab("preview")}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition flex items-center gap-1"
                >
                  <span>View Card Preview</span>
                  <span>→</span>
                </button>
              ) : null}

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs disabled:opacity-50"
              >
                {saving ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <span>{editingProduct ? "Save Catalog Product" : "Publish to Catalog"}</span>
                    <span>✓</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  );
}
