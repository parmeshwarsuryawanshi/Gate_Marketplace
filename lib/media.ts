import type { Category } from "./types";

const CATEGORY_IMAGE: Record<string, string> = {
  Chocolates: "/media/chocolates.jpg",
  "Home food": "/media/food.jpg",
  Clothing: "/media/category-clothing.jpg",
  Jewellery: "/media/category-jewellery.jpg",
  Plants: "/media/plants.jpg",
  Handmade: "/media/category-handmade.jpg",
  Accessories: "/media/accessories.jpg",
  Electronics: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&auto=format&fit=crop&q=80",
  Fashion: "/media/category-fashion.jpg",
  "Beauty and Personal Care": "/media/category-beauty.jpg",
  "Home and Furniture": "/media/category-home.jpg",
  Grocery: "/media/category-grocery.jpg",
  "Food and Beverages": "/media/category-food.jpg",
  "Sports and Fitness": "/media/category-sports.jpg",
  Automotive: "/media/category-automotive.jpg",
  Footwear: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80",
  "Books and Stationery": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80",
  Appliances: "https://images.unsplash.com/photo-1584992236310-6edddc08acff?w=600&auto=format&fit=crop&q=80",
};

// High-fidelity, dedicated product photographs - NO duplicate placeholder images!
const PRODUCT_IMAGES: Record<string, string> = {
  // Kaju Katli Co
  p_kaju_1: "/media/product-kaju-katli.jpg",
  p_kaju_2: "/media/product-cocoa-bark.jpg",
  p_kaju_3: "/media/product-assorted-box.jpg",

  // Aai's Kitchen
  p_aai_1: "/media/product-veg-thali.jpg",
  p_aai_2: "/media/product-puran-poli.jpg",
  p_aai_3: "/media/product-tiffin-meal.jpg",

  // Thread & Loom
  p_thread_1: "/media/product-cotton-kurta.jpg",
  p_thread_2: "/media/product-dress-set.jpg",
  p_thread_3: "/media/product-woven-scarf.jpg",

  // Little Leaf
  p_leaf_1: "/media/product-money-plant.jpg",
  p_leaf_2: "/media/product-succulent-trio.jpg",
  p_leaf_3: "/media/product-herb-pot.jpg",

  // Mobiles & Electronics — Each product has its authentic high-res image
  p_mob_1: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&auto=format&fit=crop&q=80", // Galaxy 5G Ultra Smartphone
  p_mob_2: "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600&auto=format&fit=crop&q=80", // ProTab 11-inch Slate Tablet
  p_mob_3: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&auto=format&fit=crop&q=80", // Active Noise-Cancelling Buds Pro
  p_mob_4: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=600&auto=format&fit=crop&q=80", // 65W GaN Dual Fast Charger

  // Appliances & Living — Refrigerator flagship matching user reference
  p_app_ref: "https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=600&auto=format&fit=crop&q=80", // Samsung 653 L Refrigerator
  p_app_1: "https://images.unsplash.com/photo-1585659722983-3a675dabf23d?w=600&auto=format&fit=crop&q=80", // Rapid Air Fryer 4.2L Digital
  p_app_2: "https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=600&auto=format&fit=crop&q=80", // Turbo 750W 3-Jar Mixer Grinder
  p_app_3: "https://images.unsplash.com/photo-1558317374-067fb5f30001?w=600&auto=format&fit=crop&q=80", // Cordless Stick Vacuum Cleaner
  p_app_4: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=600&auto=format&fit=crop&q=80", // Smart Touch Induction Cooktop

  // Shoes & Footwear
  p_shoe_1: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80", // AeroGlide Ultralight Running Shoes
  p_shoe_2: "https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?w=600&auto=format&fit=crop&q=80", // Classic Italian Leather Derbys
  p_shoe_3: "https://images.unsplash.com/photo-1552346154-21d32810aba3?w=600&auto=format&fit=crop&q=80", // Urban Street High-Top Sneakers
  p_shoe_4: "https://images.unsplash.com/photo-1533867617858-e7b97e060509?w=600&auto=format&fit=crop&q=80", // Soft Suede Slip-on Loafers

  // Books & Stationery
  p_book_1: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80", // Atomic Habits Hardcover
  p_book_2: "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600&auto=format&fit=crop&q=80", // The Psychology of Money Deluxe
  p_book_3: "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=600&auto=format&fit=crop&q=80", // Premium Leatherette Bullet Journal
  p_book_4: "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=600&auto=format&fit=crop&q=80", // Calligraphy Fountain Pen Set

  // Sports & Fitness
  p_sport_1: "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600&auto=format&fit=crop&q=80", // Anti-Tear Yoga Mat 8mm
  p_sport_2: "https://images.unsplash.com/photo-1586401100295-7a8096fd231a?w=600&auto=format&fit=crop&q=80", // Cast Iron Hex Dumbbells
  p_sport_3: "https://images.unsplash.com/photo-1531415074868-036b1c5f53ec?w=600&auto=format&fit=crop&q=80", // English Willow Cricket Bat
  p_sport_4: "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=600&auto=format&fit=crop&q=80", // Graphite Badminton Racquet Duo

  // Grocery & Daily Essentials
  p_groc_1: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop&q=80", // Royal Aged Basmati Rice 5kg
  p_groc_2: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600&auto=format&fit=crop&q=80", // Cold-Pressed Mustard Oil 1L
  p_groc_3: "https://images.unsplash.com/photo-1508746829417-e6f548d8d6ed?w=600&auto=format&fit=crop&q=80", // California Jumbo Almonds 500g
  p_groc_4: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=600&auto=format&fit=crop&q=80", // Organic Raw Wild Forest Honey 500g

  // Fine Jewellery
  p_jewel_1: "https://images.unsplash.com/photo-1611591475152-478d13306560?w=600&auto=format&fit=crop&q=80", // 925 Pure Silver Tennis Bracelet
  p_jewel_2: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600&auto=format&fit=crop&q=80", // Solitaire Halo Silver Pendant
  p_jewel_3: "https://images.unsplash.com/photo-1630019852942-f89202989a59?w=600&auto=format&fit=crop&q=80", // Traditional Kundan & Pearl Jhumkas

  // Beauty & Skincare
  p_beauty_1: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop&q=80", // 15% Vitamin C Glow Serum
  p_beauty_2: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&auto=format&fit=crop&q=80", // Sunscreen Gel SPF 50
  p_beauty_3: "https://images.unsplash.com/photo-1608248597359-5038ecbe546c?w=600&auto=format&fit=crop&q=80", // Scalp Revitalizing Oil
};

const SHOP_IMAGE: Record<string, string> = {
  shop_kaju: "/media/chocolates.jpg",
  shop_aai: "/media/food.jpg",
  shop_thread: "/media/clothing.jpg",
  shop_leaf: "/media/plants.jpg",
  shop_mobiles: "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&auto=format&fit=crop&q=80",
  shop_appliances: "https://images.unsplash.com/photo-1584992236310-6edddc08acff?w=600&auto=format&fit=crop&q=80",
  shop_shoes: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80",
  shop_books: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&auto=format&fit=crop&q=80",
  shop_sports: "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600&auto=format&fit=crop&q=80",
  shop_grocery: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop&q=80",
  shop_jewels: "https://images.unsplash.com/photo-1611591475152-478d13306560?w=600&auto=format&fit=crop&q=80",
  shop_beauty: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop&q=80",
};

const PLACE_IMAGE: Record<string, string> = {
  mall: "/media/flea-mall-courtyard.jpg",
  society: "/media/flea-corporate-mela.jpg",
  corporate: "/media/office.jpg",
  lawn: "/media/lawn.jpg",
};

export function categoryImage(category: string) {
  return CATEGORY_IMAGE[category as Category] ?? "/media/category-handmade.jpg";
}

export function shopImage(shopId: string, category: string) {
  return SHOP_IMAGE[shopId] ?? categoryImage(category);
}

export function placeImage(kind: string) {
  return PLACE_IMAGE[kind] ?? "/media/flea-mall-courtyard.jpg";
}

export function productImage(category: string, productId?: string, customImage?: string) {
  if (customImage && customImage.trim()) {
    return customImage.trim();
  }
  if (productId && PRODUCT_IMAGES[productId]) {
    return PRODUCT_IMAGES[productId];
  }
  return categoryImage(category);
}
