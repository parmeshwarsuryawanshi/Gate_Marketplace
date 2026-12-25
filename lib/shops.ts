import type { PreviewState, Product, Review, Shop } from "./types";
import { createFashionPreset, createRetailPreset } from "./builder/presets";

export const SAMPLE_SHOPS: Shop[] = [
  {
    id: "shop_kaju",
    slug: "kaju-katli-co",
    name: "Kaju Katli Co",
    category: "Chocolates",
    area: "Hadapsar",
    city: "Pune",
    phone: "9822001101",
    about: "A weekend chocolate stall with a fixed shop here. Boxes are packed the same day and delivered in Hadapsar and nearby.",
    sign: "tomato",
    addressMode: "subdomain",
    customDomain: "kaju.gate",
    blockOrder: ["story", "menu", "contact", "markets"],
    hiddenBlocks: ["markets"],
    websiteConfig: createRetailPreset("Kaju Katli Co · Artisanal Chocolates & Confections"),
    shelves: [
      { id: "shelf_kaju_boxes", name: "Boxes" },
      { id: "shelf_kaju_bark", name: "Bark and gifts" },
    ],
  },
  {
    id: "shop_aai",
    slug: "aais-kitchen",
    name: "Aai's Kitchen",
    category: "Home food",
    area: "Kothrud",
    city: "Pune",
    phone: "9822001102",
    about: "Home meals from a kitchen that also takes society stalls. Order a tiffin. The cook delivers in the evening round.",
    sign: "saffron",
    addressMode: "gate",
    blockOrder: ["menu", "story", "contact", "markets"],
    hiddenBlocks: [],
    websiteConfig: createRetailPreset("Aai's Kitchen · Authentic Maharashtrian Tiffins"),
    shelves: [
      { id: "shelf_aai_meals", name: "Meals" },
      { id: "shelf_aai_sweets", name: "Sweets" },
    ],
  },
  {
    id: "shop_thread",
    slug: "thread-and-loom",
    name: "Thread & Loom",
    category: "Clothing",
    area: "Viman Nagar",
    city: "Pune",
    phone: "9822001103",
    about: "Dresses and cotton sets from a stall that moves between malls. The online shop stays open when the physical row is full.",
    sign: "indigo",
    addressMode: "connect",
    customDomain: "threadandloom.com",
    blockOrder: ["story", "menu", "markets", "contact"],
    hiddenBlocks: ["contact"],
    websiteConfig: createFashionPreset("Thread & Loom · Handcrafted Cottons & Silks"),
  },
  {
    id: "shop_leaf",
    slug: "little-leaf",
    name: "Little Leaf",
    category: "Plants",
    area: "Baner",
    city: "Pune",
    phone: "9822001104",
    about: "Small plants and pots. Delivery is by the seller, usually the next morning.",
    sign: "leaf",
    addressMode: "request",
    customDomain: "littleleaf.com",
    blockOrder: ["menu", "contact", "story", "markets"],
    hiddenBlocks: ["markets"],
    websiteConfig: createRetailPreset("Little Leaf · Rare Botanical Boutique"),
  },
  {
    id: "shop_mobiles",
    slug: "nexus-mobiles",
    name: "Nexus Mobiles & Tech",
    category: "Electronics",
    area: "Amanora Town",
    city: "Pune",
    phone: "9822001105",
    about: "India's premier gadget shop. 5G Smartphones, AMOLED tablets, noise-cancelling earbuds, and wireless chargers with instant gate express delivery.",
    sign: "tomato",
    addressMode: "gate",
    websiteConfig: createRetailPreset("Nexus Mobiles · India's Tech Megastore"),
    shelves: [
      { id: "shelf_smartphones", name: "5G Smartphones" },
      { id: "shelf_accessories", name: "Audio & Power" },
    ],
  },
  {
    id: "shop_shoes",
    slug: "aerostride-footwear",
    name: "AeroStride Shoes & Kicks",
    category: "Footwear",
    area: "Magarpatta",
    city: "Pune",
    phone: "9822001106",
    about: "Breathable running shoes, genuine leather formals, orthopedic memory-foam walk shoes, and street-style sneakers.",
    sign: "indigo",
    addressMode: "subdomain",
    websiteConfig: createFashionPreset("AeroStride Footwear · Step in Comfort & Style"),
    shelves: [
      { id: "shelf_sneakers", name: "Sneakers & Running" },
      { id: "shelf_formals", name: "Formals & Loafers" },
    ],
  },
  {
    id: "shop_appliances",
    slug: "voltcraft-appliances",
    name: "VoltCraft Smart Appliances",
    category: "Home and Furniture",
    area: "Kharadi",
    city: "Pune",
    phone: "9822001107",
    about: "Digital air fryers, high-speed 750W mixer grinders, cordless vacuum cleaners, and induction cooktops.",
    sign: "saffron",
    addressMode: "gate",
    websiteConfig: createRetailPreset("VoltCraft Home Appliances · Modern Living"),
    shelves: [
      { id: "shelf_kitchen", name: "Kitchen Appliances" },
      { id: "shelf_cleaning", name: "Cleaning & Care" },
    ],
  },
  {
    id: "shop_books",
    slug: "pageturner-books",
    name: "PageTurner Book Emporium",
    category: "Books and Stationery",
    area: "Viman Nagar",
    city: "Pune",
    phone: "9822001108",
    about: "National bestsellers, manga collections, hardcover classics, UPSC/engineering references, and premium leatherette journals.",
    sign: "leaf",
    addressMode: "connect",
    websiteConfig: createRetailPreset("PageTurner Books · Read, Learn, Grow"),
    shelves: [
      { id: "shelf_bestsellers", name: "Top Bestsellers" },
      { id: "shelf_stationery", name: "Fine Journals & Pens" },
    ],
  },
  {
    id: "shop_sports",
    slug: "apex-pro-sports",
    name: "Apex Pro Sporting Goods",
    category: "Sports and Fitness",
    area: "Hadapsar",
    city: "Pune",
    phone: "9822001109",
    about: "Professional grade cricket bats, anti-burst yoga mats, rubber hex dumbbell sets, and badminton tournament kits.",
    sign: "tomato",
    addressMode: "gate",
    websiteConfig: createRetailPreset("Apex Pro Sports · Peak Fitness & Gear"),
    shelves: [
      { id: "shelf_fitness", name: "Gym & Fitness" },
      { id: "shelf_outdoor", name: "Cricket & Badminton" },
    ],
  },
  {
    id: "shop_grocery",
    slug: "dailyfresh-supermart",
    name: "DailyFresh Organic Pantry",
    category: "Grocery",
    area: "Amanora Park Town",
    city: "Pune",
    phone: "9822001110",
    about: "Cold-pressed mustard oil, Royal aged basmati rice, organic raw honey, California almonds, and daily pantry staples delivered in 25 mins.",
    sign: "leaf",
    addressMode: "gate",
    websiteConfig: createRetailPreset("DailyFresh Pantry · Pure & Organic Groceries"),
    shelves: [
      { id: "shelf_staples", name: "Organic Staples" },
      { id: "shelf_dryfruits", name: "Nuts & Dry Fruits" },
    ],
  },
  {
    id: "shop_jewels",
    slug: "aura-jewellery",
    name: "Aura Fine Jewellery & Silver",
    category: "Jewellery",
    area: "Kothrud",
    city: "Pune",
    phone: "9822001111",
    about: "BIS Hallmarked 925 Sterling Silver tennis bracelets, Swarovski crystal pendant sets, and traditional bridal jhumkas.",
    sign: "saffron",
    addressMode: "subdomain",
    websiteConfig: createFashionPreset("Aura Jewels · Pure Silver & Precious Gems"),
    shelves: [
      { id: "shelf_silver", name: "925 Silver" },
      { id: "shelf_bridal", name: "Bridal & Heritage" },
    ],
  },
  {
    id: "shop_beauty",
    slug: "luxeskin-beauty",
    name: "LuxeSkin Clean Beauty Lab",
    category: "Beauty and Personal Care",
    area: "Baner",
    city: "Pune",
    phone: "9822001112",
    about: "Dermatologist-formulated Vitamin C serums, SPF 50 ultra-light sunscreen fluid, hyaluronic face cleansers, and organic lip butter.",
    sign: "tomato",
    addressMode: "connect",
    websiteConfig: createFashionPreset("LuxeSkin Beauty · Radiant Dermat-Approved Care"),
    shelves: [
      { id: "shelf_skincare", name: "Active Skincare" },
      { id: "shelf_haircare", name: "Hair Therapy" },
    ],
  },
];

export const SAMPLE_PRODUCTS: Product[] = [
  { id: "p_kaju_1", shopId: "shop_kaju", shelfId: "shelf_kaju_boxes", name: "Kaju katli box", price: 450, detail: "250g, made this morning" },
  { id: "p_kaju_2", shopId: "shop_kaju", shelfId: "shelf_kaju_bark", name: "Cocoa bark", price: 220, detail: "Dark chocolate with almonds" },
  { id: "p_kaju_3", shopId: "shop_kaju", shelfId: "shelf_kaju_boxes", name: "Assorted box", price: 650, detail: "Eight pieces, gift wrap" },
  { id: "p_aai_1", shopId: "shop_aai", shelfId: "shelf_aai_meals", name: "Veg thali", price: 180, detail: "Two sabzi, roti, rice" },
  { id: "p_aai_2", shopId: "shop_aai", shelfId: "shelf_aai_sweets", name: "Puran poli pair", price: 120, detail: "Two polis and ghee" },
  { id: "p_aai_3", shopId: "shop_aai", shelfId: "shelf_aai_meals", name: "Weekly tiffin", price: 900, detail: "Five evening meals" },
  { id: "p_thread_1", shopId: "shop_thread", name: "Cotton kurta", price: 1290, detail: "Free size, block print" },
  { id: "p_thread_2", shopId: "shop_thread", name: "Dress set", price: 1890, detail: "Kurta and palazzo" },
  { id: "p_thread_3", shopId: "shop_thread", name: "Scarf", price: 450, detail: "Handwoven cotton" },
  { id: "p_leaf_1", shopId: "shop_leaf", name: "Money plant", price: 250, detail: "In a 5 inch pot" },
  { id: "p_leaf_2", shopId: "shop_leaf", name: "Succulent trio", price: 399, detail: "Three small pots" },
  { id: "p_leaf_3", shopId: "shop_leaf", name: "Herb pot", price: 180, detail: "Tulsi or mint" },
  // Mobiles & Electronics
  { id: "p_mob_1", shopId: "shop_mobiles", shelfId: "shelf_smartphones", name: "Galaxy 5G Ultra Smartphone", price: 28999, detail: "128GB, AMOLED 120Hz, 50MP OIS Camera" },
  { id: "p_mob_2", shopId: "shop_mobiles", shelfId: "shelf_smartphones", name: "ProTab 11-inch Slate Tablet", price: 19499, detail: "8GB RAM, Quad Stereo Speakers, Stylus Ready" },
  { id: "p_mob_3", shopId: "shop_mobiles", shelfId: "shelf_accessories", name: "Active Noise-Cancelling Buds Pro", price: 2499, detail: "36hr battery, 42dB ANC, Fast Type-C Charge" },
  { id: "p_mob_4", shopId: "shop_mobiles", shelfId: "shelf_accessories", name: "65W GaN Dual Fast Charger", price: 1199, detail: "Power Delivery for Laptop, iPhone & Android" },
  // Shoes & Footwear
  { id: "p_shoe_1", shopId: "shop_shoes", shelfId: "shelf_sneakers", name: "AeroGlide Ultralight Running Shoes", price: 1899, detail: "Breathable knit mesh with shock-absorbing foam" },
  { id: "p_shoe_2", shopId: "shop_shoes", shelfId: "shelf_formals", name: "Classic Italian Leather Derbys", price: 2699, detail: "Handcrafted full-grain leather with cushioned insole" },
  { id: "p_shoe_3", shopId: "shop_shoes", shelfId: "shelf_sneakers", name: "Urban Street High-Top Sneakers", price: 1599, detail: "Durable vulcanized rubber sole, streetwear comfort" },
  { id: "p_shoe_4", shopId: "shop_shoes", shelfId: "shelf_formals", name: "Soft Suede Slip-on Loafers", price: 1999, detail: "Anti-skid driving sole, effortless everyday wear" },
  // Home Appliances & Living
  { id: "p_app_ref", shopId: "shop_appliances", shelfId: "shelf_kitchen", name: "Samsung 653 L Frost Free Side by Side 3 Star Convertible Refrigerator", price: 82990, detail: "Convertible 5-in-1, Bespoke AI, Digital Inverter, Twin Cooling Plus" },
  { id: "p_app_1", shopId: "shop_appliances", shelfId: "shelf_kitchen", name: "Rapid Air Fryer 4.2L Digital", price: 3499, detail: "85% less oil, 8 preset touch modes, auto shutoff" },
  { id: "p_app_2", shopId: "shop_appliances", shelfId: "shelf_kitchen", name: "Turbo 750W 3-Jar Mixer Grinder", price: 2299, detail: "100% copper motor with stainless steel blitz blades" },
  { id: "p_app_3", shopId: "shop_appliances", shelfId: "shelf_cleaning", name: "Cordless Stick Vacuum Cleaner", price: 4799, detail: "18kPa cyclonic suction, HEPA filter, 40m runtime" },
  { id: "p_app_4", shopId: "shop_appliances", shelfId: "shelf_kitchen", name: "Smart Touch Induction Cooktop", price: 1899, detail: "2000W high efficiency, Indian menu presets" },
  // Books & Stationery
  { id: "p_book_1", shopId: "shop_books", shelfId: "shelf_bestsellers", name: "Atomic Habits Hardcover Edition", price: 499, detail: "Transformative national bestseller by James Clear" },
  { id: "p_book_2", shopId: "shop_books", shelfId: "shelf_bestsellers", name: "The Psychology of Money Deluxe", price: 380, detail: "Timeless lessons on wealth and greed by Morgan Housel" },
  { id: "p_book_3", shopId: "shop_books", shelfId: "shelf_stationery", name: "Premium Leatherette Bullet Journal", price: 349, detail: "160 GSM bleed-proof dotted ivory pages, ribbon" },
  { id: "p_book_4", shopId: "shop_books", shelfId: "shelf_stationery", name: "Calligraphy Fountain Pen Set", price: 650, detail: "Includes 4 nib sizes and 6 archival ink cartridges" },
  // Sports & Fitness
  { id: "p_sport_1", shopId: "shop_sports", shelfId: "shelf_fitness", name: "Anti-Tear Yoga Mat 8mm with Strap", price: 699, detail: "Eco-friendly high-density TPE with alignment guide" },
  { id: "p_sport_2", shopId: "shop_sports", shelfId: "shelf_fitness", name: "Cast Iron Hex Dumbbells (5kg Pair)", price: 1450, detail: "Rubber encased anti-roll grip for home workouts" },
  { id: "p_sport_3", shopId: "shop_sports", shelfId: "shelf_outdoor", name: "English Willow Kashmir Cricket Bat", price: 1890, detail: "Thick edges, full cane handle, stroke prepared" },
  { id: "p_sport_4", shopId: "shop_sports", shelfId: "shelf_outdoor", name: "Graphite Badminton Racquet Duo + Cover", price: 1250, detail: "Lightweight 82g frame with 24lbs string tension" },
  // Grocery & Daily Essentials
  { id: "p_groc_1", shopId: "shop_grocery", shelfId: "shelf_staples", name: "Royal Aged Basmati Rice 5kg", price: 680, detail: "Long grain aromatic rice, 2-year naturally aged" },
  { id: "p_groc_2", shopId: "shop_grocery", shelfId: "shelf_staples", name: "Cold-Pressed Wood Churned Mustard Oil 1L", price: 235, detail: "Unrefined kachi ghani with zero chemicals" },
  { id: "p_groc_3", shopId: "shop_grocery", shelfId: "shelf_dryfruits", name: "California Jumbo Almonds 500g", price: 440, detail: "Vacuum-sealed 100% natural crunchy whole badam" },
  { id: "p_groc_4", shopId: "shop_grocery", shelfId: "shelf_dryfruits", name: "Organic Raw Wild Forest Honey 500g", price: 360, detail: "Unprocessed pure nectar, certified NMR tested" },
  // Fine Jewellery
  { id: "p_jewel_1", shopId: "shop_jewels", shelfId: "shelf_silver", name: "925 Sterling Silver Sparkle Tennis Bracelet", price: 2499, detail: "Hallmarked pure silver with cubic zirconia stones" },
  { id: "p_jewel_2", shopId: "shop_jewels", shelfId: "shelf_silver", name: "Solitaire Halo Pendant with Silver Chain", price: 1699, detail: "Anti-tarnish rhodium plating with certificate" },
  { id: "p_jewel_3", shopId: "shop_jewels", shelfId: "shelf_bridal", name: "Traditional Kundan & Pearl Jhumkas", price: 1290, detail: "Handcrafted brass alloy with 24k gold plating" },
  // Beauty & Skincare
  { id: "p_beauty_1", shopId: "shop_beauty", shelfId: "shelf_skincare", name: "15% Vitamin C Glow Booster Serum 30ml", price: 549, detail: "Fades dark spots, brightens tone with ferulic acid" },
  { id: "p_beauty_2", shopId: "shop_beauty", shelfId: "shelf_skincare", name: "Ultra-Light Water Sunscreen Gel SPF 50", price: 420, detail: "Zero white cast, non-greasy PA++++ broad spectrum" },
  { id: "p_beauty_3", shopId: "shop_beauty", shelfId: "shelf_haircare", name: "Rosemary & Biotin Scalp Revitalizing Oil", price: 399, detail: "Cold-pressed hair growth blend with 12 herb extracts" },
];

export function allShops(state: PreviewState) {
  const map = new Map<string, Shop>();
  for (const shop of SAMPLE_SHOPS) map.set(shop.id, shop);
  for (const shop of state.shops) {
    const sample = map.get(shop.id);
    if (sample && !shop.sign && !shop.addressMode && !shop.blockOrder) {
      map.set(shop.id, {
        ...shop,
        sign: sample.sign,
        addressMode: sample.addressMode,
        customDomain: sample.customDomain,
        blockOrder: sample.blockOrder,
        hiddenBlocks: sample.hiddenBlocks,
        shelves: shop.shelves ?? sample.shelves,
      });
    } else {
      map.set(shop.id, sample ? { ...shop, shelves: shop.shelves ?? sample.shelves } : shop);
    }
  }
  if (state.shop) map.set(state.shop.id, state.shop);
  return [...map.values()];
}

export function findShop(state: PreviewState, slug: string) {
  return allShops(state).find((shop) => shop.slug === slug) ?? null;
}

export function productsFor(state: PreviewState, shopId: string) {
  const listed = state.products.filter((product) => product.shopId === shopId);
  const withShelves = (rows: Product[]) =>
    rows.map((product) => {
      if (product.shelfId) return product;
      const sample = SAMPLE_PRODUCTS.find((item) => item.id === product.id);
      return sample?.shelfId ? { ...product, shelfId: sample.shelfId } : product;
    });
  if (listed.length > 0 || state.shops.some((shop) => shop.id === shopId)) return withShelves(listed);
  if (state.shop?.id === shopId) return withShelves(listed);
  return SAMPLE_PRODUCTS.filter((product) => product.shopId === shopId);
}

export function fromPrice(state: PreviewState, shopId: string) {
  const prices = productsFor(state, shopId).map((product) => product.price);
  return prices.length ? Math.min(...prices) : null;
}

const FACES: Record<string, { rating: string; mins: string; wash: string }> = {
  shop_kaju: { rating: "4.4", mins: "25 min", wash: "from-[#6b2a14] via-[#c46a3a] to-[#f3c7a2]" },
  shop_aai: { rating: "4.2", mins: "35 min", wash: "from-[#7a2e1b] via-[#d4783a] to-[#f6d7a8]" },
  shop_thread: { rating: "4.1", mins: "45 min", wash: "from-[#3d2a4a] via-[#8a4d6e] to-[#e7c3cf]" },
  shop_leaf: { rating: "4.3", mins: "30 min", wash: "from-[#1d4a32] via-[#3d8f62] to-[#c7e6d2]" },
  shop_mobiles: { rating: "4.8", mins: "30 min", wash: "from-[#0f172a] via-[#1e3a8a] to-[#93c5fd]" },
  shop_shoes: { rating: "4.6", mins: "35 min", wash: "from-[#18181b] via-[#374151] to-[#e5e7eb]" },
  shop_appliances: { rating: "4.7", mins: "40 min", wash: "from-[#312e81] via-[#4338ca] to-[#c7d2fe]" },
  shop_books: { rating: "4.9", mins: "25 min", wash: "from-[#451a03] via-[#78350f] to-[#fde68a]" },
  shop_sports: { rating: "4.6", mins: "35 min", wash: "from-[#064e3b] via-[#047857] to-[#a7f3d0]" },
  shop_grocery: { rating: "4.8", mins: "20 min", wash: "from-[#14532d] via-[#16a34a] to-[#bbf7d0]" },
  shop_jewels: { rating: "4.9", mins: "45 min", wash: "from-[#581c87] via-[#7e22ce] to-[#f3e8ff]" },
  shop_beauty: { rating: "4.7", mins: "30 min", wash: "from-[#831843] via-[#be185d] to-[#fbcfe8]" },
};

export function shopFace(shopId: string) {
  return FACES[shopId] ?? { rating: "New", mins: "40 min", wash: "from-[#2b2b2b] via-[#5c5c5c] to-[#d0d0d0]" };
}

export function reviewScore(reviews: Review[], shopId: string) {
  const rows = reviews.filter((review) => review.shopId === shopId && review.kind !== "host" && review.kind !== "app");
  if (rows.length === 0) return null;
  const avg = rows.reduce((sum, review) => sum + review.rating, 0) / rows.length;
  return { label: avg.toFixed(1), count: rows.length };
}

export function ratedRows(reviews: Review[], kind: Review["kind"], id: string) {
  return reviews.filter((review) => {
    if (kind === "host") return review.kind === "host" && review.hostId === id;
    if (kind === "app") return review.kind === "app";
    if (kind === "stall") return review.kind === "stall" && review.shopId === id;
    return review.shopId === id && review.productId === id && review.kind !== "stall" && review.kind !== "host" && review.kind !== "app";
  });
}
