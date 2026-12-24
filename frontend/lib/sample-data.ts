export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: "all" | "audio" | "wearables" | "workspace" | "lifestyle";
}

export interface ProductSpecs {
  brand: string;
  warranty: string;
  weight: string;
  highlight: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviews: number;
  stock: number;
  lowStockThreshold: number;
  badge?: string;
  description: string;
  visual:
    | "headphones"
    | "watch"
    | "keyboard"
    | "lamp"
    | "backpack"
    | "stand"
    | "speaker"
    | "mug";
  accent: string;
  specs: ProductSpecs;
}

export const CATEGORIES: Category[] = [
  {
    id: "cat-all",
    name: "All Products",
    slug: "all",
    description: "Explore everything",
    icon: "all",
  },
  {
    id: "cat-audio",
    name: "Audio",
    slug: "Audio",
    description: "Headphones & speakers",
    icon: "audio",
  },
  {
    id: "cat-wearables",
    name: "Wearables",
    slug: "Wearables",
    description: "Smart watches & trackers",
    icon: "wearables",
  },
  {
    id: "cat-workspace",
    name: "Workspace",
    slug: "Workspace",
    description: "Keyboards, stands & lamps",
    icon: "workspace",
  },
  {
    id: "cat-lifestyle",
    name: "Lifestyle",
    slug: "Lifestyle",
    description: "Everyday smart essentials",
    icon: "lifestyle",
  },
];

export const SAMPLE_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    name: "Aura Pro Noise-Canceling Headphones",
    category: "Audio",
    price: 129,
    originalPrice: 179,
    rating: 4.9,
    reviews: 342,
    stock: 3,
    lowStockThreshold: 5,
    badge: "Best Seller",
    description:
      "Studio-grade wireless sound with adaptive active noise cancellation and 40-hour battery life.",
    visual: "headphones",
    accent: "from-violet-100 via-purple-50 to-indigo-100",
    specs: {
      brand: "Aura Sound",
      warranty: "2 Years",
      weight: "250 g",
      highlight: "40h Battery + ANC",
    },
  },
  {
    id: "prod-2",
    name: "PulseFit Smart Watch S4",
    category: "Wearables",
    price: 149,
    originalPrice: 199,
    rating: 4.8,
    reviews: 218,
    stock: 12,
    lowStockThreshold: 5,
    badge: "Popular",
    description:
      "AMOLED display smartwatch with heart-rate tracking, sleep coaching, and 7-day battery.",
    visual: "watch",
    accent: "from-purple-100 via-fuchsia-50 to-violet-100",
    specs: {
      brand: "PulseFit",
      warranty: "1 Year",
      weight: "42 g",
      highlight: "7-Day Battery + GPS",
    },
  },
  {
    id: "prod-3",
    name: "Nova Mechanical Keyboard 75%",
    category: "Workspace",
    price: 89,
    originalPrice: 115,
    rating: 4.7,
    reviews: 189,
    stock: 2,
    lowStockThreshold: 5,
    badge: "Top Rated",
    description:
      "Compact tactile wireless keyboard with hot-swappable switches and subtle lavender backlight.",
    visual: "keyboard",
    accent: "from-indigo-100 via-purple-50 to-white",
    specs: {
      brand: "NovaTech",
      warranty: "2 Years",
      weight: "680 g",
      highlight: "Hot-Swap + Tri-Mode",
    },
  },
  {
    id: "prod-4",
    name: "Luma Minimal LED Desk Lamp",
    category: "Workspace",
    price: 49,
    rating: 4.6,
    reviews: 124,
    stock: 18,
    lowStockThreshold: 5,
    badge: "Budget Pick",
    description:
      "Eye-care desk lamp with warm-to-cool dimming, touch controls, and built-in USB-C charging.",
    visual: "lamp",
    accent: "from-purple-50 via-white to-violet-100",
    specs: {
      brand: "Luma Home",
      warranty: "1 Year",
      weight: "540 g",
      highlight: "5 Color Modes + USB-C",
    },
  },
  {
    id: "prod-5",
    name: "UrbanTech Commuter Backpack",
    category: "Lifestyle",
    price: 69,
    originalPrice: 95,
    rating: 4.8,
    reviews: 276,
    stock: 9,
    lowStockThreshold: 5,
    badge: "New Arrival",
    description:
      "Water-resistant 22L backpack with padded 16-inch laptop sleeve and hidden passport pocket.",
    visual: "backpack",
    accent: "from-violet-100 via-white to-purple-100",
    specs: {
      brand: "UrbanTech",
      warranty: "3 Years",
      weight: "820 g",
      highlight: "Water-Resistant 22L",
    },
  },
  {
    id: "prod-6",
    name: "AeroRise Aluminum Laptop Stand",
    category: "Workspace",
    price: 39,
    rating: 4.7,
    reviews: 165,
    stock: 24,
    lowStockThreshold: 5,
    badge: "Best Value",
    description:
      "Ergonomic foldable aluminum stand that lifts your screen to eye level and improves airflow.",
    visual: "stand",
    accent: "from-purple-100 via-white to-indigo-50",
    specs: {
      brand: "AeroRise",
      warranty: "2 Years",
      weight: "310 g",
      highlight: "6 Height Levels",
    },
  },
  {
    id: "prod-7",
    name: "EchoMini Portable Bluetooth Speaker",
    category: "Audio",
    price: 59,
    originalPrice: 79,
    rating: 4.5,
    reviews: 148,
    stock: 4,
    lowStockThreshold: 5,
    badge: "Limited Stock",
    description:
      "360-degree crisp audio in a compact splash-proof body designed for travel and desk setups.",
    visual: "speaker",
    accent: "from-fuchsia-100 via-purple-50 to-indigo-100",
    specs: {
      brand: "Aura Sound",
      warranty: "1 Year",
      weight: "390 g",
      highlight: "IPX6 + 16h Playtime",
    },
  },
  {
    id: "prod-8",
    name: "ThermoFlow Smart Insulated Mug",
    category: "Lifestyle",
    price: 34,
    rating: 4.6,
    reviews: 92,
    stock: 15,
    lowStockThreshold: 5,
    badge: "Smart Deal",
    description:
      "Double-wall stainless mug that keeps coffee warm for 6 hours with spill-proof lid.",
    visual: "mug",
    accent: "from-purple-50 via-fuchsia-50 to-white",
    specs: {
      brand: "Luma Home",
      warranty: "1 Year",
      weight: "290 g",
      highlight: "6h Hot / 12h Cold",
    },
  },
];
