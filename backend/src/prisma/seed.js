const dotenv = require("dotenv");

// Load environment variables without printing them
dotenv.config();

const { getDb, closeDb } = require("../lib/prisma");

const CATEGORIES = [
  { name: "Electronics", slug: "electronics" },
  { name: "Fashion", slug: "fashion" },
  { name: "Accessories", slug: "accessories" },
  { name: "Home & Living", slug: "home-living" },
];

const PRODUCTS = [
  // Electronics (3)
  {
    name: "Aura Pro ANC Wireless Headphones",
    description:
      "Over-ear Bluetooth headphones with active noise cancellation, deep bass, and 40-hour battery life.",
    price: "4999.00",
    categorySlug: "electronics",
    stock: 3, // Low stock alert demo
    lowStockThreshold: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    specs: {
      brand: "Aura Sound",
      warranty: "2 Years",
      battery: "40 Hours",
      connectivity: "Bluetooth 5.3",
    },
  },
  {
    name: "PulseFit AMOLED Smart Watch",
    description:
      "Slim fitness smartwatch with AMOLED display, heart-rate & SpO2 tracking, and 7-day battery backup.",
    price: "3499.00",
    categorySlug: "electronics",
    stock: 14,
    lowStockThreshold: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
    specs: {
      brand: "PulseFit",
      warranty: "1 Year",
      battery: "7 Days",
      waterResistance: "IP68",
    },
  },
  {
    name: "EchoMini Portable Bluetooth Speaker",
    description:
      "Compact 360-degree wireless speaker with punchy sound and splash-proof fabric finish.",
    price: "1999.00",
    categorySlug: "electronics",
    stock: 4, // Low stock alert demo
    lowStockThreshold: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80",
    specs: {
      brand: "Aura Sound",
      warranty: "1 Year",
      battery: "16 Hours",
      waterResistance: "IPX6",
    },
  },

  // Fashion (3)
  {
    name: "CloudStride Running Sneakers",
    description:
      "Lightweight breathable mesh sneakers with cushioned soles built for everyday walks and workouts.",
    price: "2799.00",
    categorySlug: "fashion",
    stock: 18,
    lowStockThreshold: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
    specs: {
      brand: "CloudStride",
      material: "Breathable Mesh",
      fit: "Regular",
      care: "Wipe Clean",
    },
  },
  {
    name: "Classic Cotton Oversized Hoodie",
    description:
      "Soft 320 GSM combed cotton fleece hoodie with a relaxed modern fit for all-day comfort.",
    price: "1599.00",
    categorySlug: "fashion",
    stock: 22,
    lowStockThreshold: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80",
    specs: {
      brand: "UrbanLoom",
      material: "100% Cotton",
      fit: "Oversized",
      care: "Machine Wash",
    },
  },
  {
    name: "Essential Slim Denim Jacket",
    description:
      "Timeless mid-wash stretch denim jacket with reinforced stitching and button-flap chest pockets.",
    price: "2299.00",
    categorySlug: "fashion",
    stock: 2, // Low stock alert demo
    lowStockThreshold: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=800&q=80",
    specs: {
      brand: "UrbanLoom",
      material: "Stretch Denim",
      fit: "Slim",
      care: "Cold Wash",
    },
  },

  // Accessories (3)
  {
    name: "UrbanTech Water-Resistant Backpack",
    description:
      "Sleek 22L commuter backpack with padded 16-inch laptop compartment and hidden anti-theft pocket.",
    price: "1899.00",
    categorySlug: "accessories",
    stock: 11,
    lowStockThreshold: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
    specs: {
      brand: "UrbanTech",
      capacity: "22 Liters",
      material: "Water-Resistant Nylon",
      warranty: "2 Years",
    },
  },
  {
    name: "Polarized Retro Sunglasses",
    description:
      "UV400 polarized lenses in a featherlight matte frame that cuts harsh glare while driving or traveling.",
    price: "899.00",
    categorySlug: "accessories",
    stock: 26,
    lowStockThreshold: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80",
    specs: {
      brand: "SolVista",
      protection: "UV400 Polarized",
      frame: "Lightweight TR90",
      warranty: "6 Months",
    },
  },
  {
    name: "Minimal Leather Slim Wallet",
    description:
      "Compact RFID-blocking bi-fold wallet crafted to hold up to 8 cards and cash without pocket bulk.",
    price: "749.00",
    categorySlug: "accessories",
    stock: 19,
    lowStockThreshold: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=800&q=80",
    specs: {
      brand: "CraftHide",
      slots: "8 Card Slots",
      feature: "RFID Blocking",
      warranty: "1 Year",
    },
  },

  // Home & Living (3)
  {
    name: "Luma Minimal LED Desk Lamp",
    description:
      "Eye-care rechargeable desk lamp with 5 color modes, touch dimmer, and adjustable aluminum arm.",
    price: "1299.00",
    categorySlug: "home-living",
    stock: 16,
    lowStockThreshold: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
    specs: {
      brand: "Luma Home",
      modes: "5 Color Temperatures",
      power: "USB-C Rechargeable",
      warranty: "1 Year",
    },
  },
  {
    name: "ThermoFlow Insulated Travel Mug",
    description:
      "Double-wall stainless steel mug (450ml) that keeps coffee hot for 6 hours and cold drinks chilled for 12.",
    price: "699.00",
    categorySlug: "home-living",
    stock: 28,
    lowStockThreshold: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=80",
    specs: {
      brand: "Luma Home",
      capacity: "450 ml",
      material: "304 Stainless Steel",
      warranty: "1 Year",
    },
  },
  {
    name: "Nordic Ceramic Table Planter Set",
    description:
      "Set of 2 matte white ceramic indoor planters with bamboo trays—ideal for desks and living rooms.",
    price: "949.00",
    categorySlug: "home-living",
    stock: 5, // Low stock alert demo
    lowStockThreshold: 5,
    imageUrl:
      "https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=800&q=80",
    specs: {
      brand: "HavenSpace",
      pieces: "Set of 2",
      material: "Matte Ceramic + Bamboo",
      drainage: "Included",
    },
  },
];

async function seed() {
  const { BigNumber } = await import("@prisma/orm-postgres/runtime");
  const db = await getDb();

  console.log("Seeding SmartCart AI categories and products...");

  // 1. Ensure categories exist (never delete or duplicate)
  const categoryMap = new Map();
  let categoriesCreated = 0;

  for (const cat of CATEGORIES) {
    let existing = await db.orm.public.Category.where((c) =>
      c.slug.eq(cat.slug)
    ).first();

    if (!existing) {
      existing = await db.orm.public.Category.create({
        name: cat.name,
        slug: cat.slug,
      });
      categoriesCreated += 1;
    }

    categoryMap.set(cat.slug, existing);
  }

  // 2. Ensure products exist (skip duplicates by exact name)
  let productsCreated = 0;
  let productsSkipped = 0;

  for (const item of PRODUCTS) {
    const existingProduct = await db.orm.public.Product.where((p) =>
      p.name.eq(item.name)
    ).first();

    if (existingProduct) {
      productsSkipped += 1;
      continue;
    }

    const category = categoryMap.get(item.categorySlug);
    if (!category) {
      throw new Error(`Missing category for slug: ${item.categorySlug}`);
    }

    await db.orm.public.Product.create({
      name: item.name,
      description: item.description,
      price: new BigNumber(item.price),
      imageUrl: item.imageUrl,
      stock: item.stock,
      lowStockThreshold: item.lowStockThreshold,
      specs: item.specs,
      categoryId: category.id,
    });

    productsCreated += 1;
  }

  console.log(
    `Done! Categories created: ${categoriesCreated} (total defined: ${CATEGORIES.length})`
  );
  console.log(
    `Products created: ${productsCreated}, skipped (already existed): ${productsSkipped}`
  );
}

seed()
  .catch((error) => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
