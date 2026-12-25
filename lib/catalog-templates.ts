import type { Category, ProductCatalogueTemplate } from "./types";

export const PREDEFINED_CATALOGUE_TEMPLATES: Record<string, ProductCatalogueTemplate> = {
  Fashion: {
    category: "Fashion",
    industry: "Apparel & Textiles",
    fields: [
      { key: "gender", label: "Gender / Audience", type: "select", options: ["Women", "Men", "Unisex", "Kids"] },
      { key: "size", label: "Size", type: "select", options: ["Free Size", "XS", "S", "M", "L", "XL", "XXL", "Custom"] },
      { key: "color", label: "Color / Shade", type: "text" },
      { key: "fabric", label: "Fabric / Material", type: "text" },
      { key: "careInstructions", label: "Care Instructions", type: "text" },
    ],
  },
  Jewellery: {
    category: "Jewellery",
    industry: "Precious Metals & Gems",
    fields: [
      { key: "jewelleryType", label: "Jewellery Type", type: "select", options: ["Ring", "Necklace", "Earrings", "Bangle", "Choker", "Pendant", "Anklet"] },
      { key: "metal", label: "Metal", type: "select", options: ["925 Sterling Silver", "18K Gold", "22K Gold", "Rose Gold", "Brass / Oxidised"] },
      { key: "purity", label: "Hallmark / Purity", type: "text" },
      { key: "weight", label: "Approx Weight (grams)", type: "number" },
      { key: "gemstone", label: "Gemstone / Stone Details", type: "text" },
      { key: "certification", label: "Certification", type: "select", options: ["BIS Hallmarked", "SGL Certified", "IGI Certified", "Artisan Verified"] },
    ],
  },
  Electronics: {
    category: "Electronics",
    industry: "Consumer Electronics",
    fields: [
      { key: "model", label: "Model Number", type: "text" },
      { key: "warranty", label: "Warranty Period", type: "select", options: ["No Warranty", "6 Months", "1 Year", "2 Years"] },
      { key: "color", label: "Color Variant", type: "text" },
      { key: "specs", label: "Technical Specifications", type: "text" },
    ],
  },
  "Home and Furniture": {
    category: "Home and Furniture",
    industry: "Furniture & Interior",
    fields: [
      { key: "material", label: "Material / Wood Type", type: "text" },
      { key: "dimensions", label: "Dimensions (L x W x H)", type: "text" },
      { key: "finish", label: "Finish / Polish", type: "text" },
      { key: "assembly", label: "Assembly Required", type: "select", options: ["Pre-assembled", "Carpenter Assembly Provided", "DIY"] },
    ],
  },
  Grocery: {
    category: "Grocery",
    industry: "FMCG & Provisions",
    fields: [
      { key: "netWeight", label: "Net Quantity / Weight", type: "text" },
      { key: "dietary", label: "Dietary Preference", type: "select", options: ["Vegetarian", "Vegan", "Jain", "Gluten-Free", "Non-Vegetarian"] },
      { key: "shelfLife", label: "Shelf Life", type: "text" },
      { key: "ingredients", label: "Key Ingredients", type: "text" },
    ],
  },
  "Food and Beverages": {
    category: "Food and Beverages",
    industry: "Bakes & Gourmet Foods",
    fields: [
      { key: "dietary", label: "Dietary Preference", type: "select", options: ["Vegetarian", "Eggless", "Vegan", "Sugar-Free"] },
      { key: "servingSize", label: "Serving Size / Pack", type: "text" },
      { key: "allergens", label: "Allergen Advisory", type: "text" },
      { key: "freshness", label: "Best Before", type: "text" },
    ],
  },
};

export function getCatalogueTemplate(category: Category | string): ProductCatalogueTemplate | null {
  return PREDEFINED_CATALOGUE_TEMPLATES[category] || null;
}

