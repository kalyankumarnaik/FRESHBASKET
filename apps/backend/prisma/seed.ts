import {
  DiscountType,
  InventoryMovementType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PrismaClient,
  PurchaseOrderStatus,
  QualityInspectionStatus,
  SubscriptionFrequency,
  UserRole,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

/**
 * Resolves the password applied to development seed accounts.
 * Requires SEED_DEFAULT_PASSWORD when supplied, otherwise generates a one-time
 * random value printed to stdout so no static credential exists in source code.
 */
const GENERATED_SEED_PASSWORD = !process.env.SEED_DEFAULT_PASSWORD;
const SEED_DEV_PASSWORD =
  process.env.SEED_DEFAULT_PASSWORD || crypto.randomBytes(12).toString('base64url');

interface SeedProductDef {
  slug: string;
  name: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  originInfo: string;
  freshnessLabel: string;
  storageInstructions: string;
  image: string;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isSeasonal?: boolean;
  isDealOfDay?: boolean;
  isOrganic?: boolean;
  variants: Array<{
    sku: string;
    label: string;
    weightGrams: number;
    price: number;
    originalPrice: number;
    isWeightedProduce?: boolean;
    stockGuntur: number;
    stockVijayawada: number;
  }>;
}

const CATEGORIES = [
  {
    name: 'Fresh Fruits',
    slug: 'fresh-fruits',
    description: 'Daily picked orchard fruits graded for crispness and sweetness.',
    imageUrl: '/images/categories/fresh-fruits.jpg',
    iconName: 'Apple',
    sortOrder: 1,
  },
  {
    name: 'Fresh Vegetables',
    slug: 'fresh-vegetables',
    description: 'Farm-sourced everyday vegetables inspected every morning.',
    imageUrl: '/images/categories/fresh-vegetables.jpg',
    iconName: 'Carrot',
    sortOrder: 2,
  },
  {
    name: 'Leafy Vegetables',
    slug: 'leafy-vegetables',
    description: 'Hydro-cooled greens trimmed and packed for kitchen readiness.',
    imageUrl: '/images/categories/leafy-vegetables.jpg',
    iconName: 'Leaf',
    sortOrder: 3,
  },
  {
    name: 'Exotic Fruits',
    slug: 'exotic-fruits',
    description: 'Specialty imports and regional gourmet fruits carefully stored.',
    imageUrl: '/images/categories/exotic-fruits.jpg',
    iconName: 'Sparkles',
    sortOrder: 4,
  },
  {
    name: 'Organic Produce',
    slug: 'organic-produce',
    description: 'Produce from verified partner farms using reduced-chemical practices.',
    imageUrl: '/images/categories/organic-produce.jpg',
    iconName: 'Sprout',
    sortOrder: 5,
  },
  {
    name: 'Seasonal Fruits',
    slug: 'seasonal-fruits',
    description: 'Peak-season Andhra and Indian harvests at their natural best.',
    imageUrl: '/images/categories/seasonal-fruits.jpg',
    iconName: 'Sun',
    sortOrder: 6,
  },
  {
    name: 'Root Vegetables',
    slug: 'root-vegetables',
    description: 'Firm, soil-fresh potatoes, onions, carrots, beets, and ginger.',
    imageUrl: '/images/categories/root-vegetables.jpg',
    iconName: 'Wheat',
    sortOrder: 7,
  },
  {
    name: 'Daily Essentials',
    slug: 'daily-essentials',
    description: 'Kitchen staples like curry leaves, lemons, green chillies, and garlic.',
    imageUrl: '/images/categories/daily-essentials.jpg',
    iconName: 'ShoppingBag',
    sortOrder: 8,
  },
  {
    name: 'Fruit Combos',
    slug: 'fruit-combos',
    description: 'Curated fruit packs priced for value and everyday nutrition.',
    imageUrl: '/images/categories/fruit-combos.jpg',
    iconName: 'Package',
    sortOrder: 9,
  },
  {
    name: 'Vegetable Combos',
    slug: 'vegetable-combos',
    description: 'Balanced cooking bundles built for South Indian and daily meals.',
    imageUrl: '/images/categories/vegetable-combos.jpg',
    iconName: 'Boxes',
    sortOrder: 10,
  },
];

const PRODUCTS: SeedProductDef[] = [
  // Fresh Fruits
  {
    slug: 'shimla-royal-apples',
    name: 'Shimla Royal Apples',
    categorySlug: 'fresh-fruits',
    shortDescription: 'Crisp, sweet red apples kept cold from orchard dispatch to packing.',
    description:
      'Selected medium-to-large Shimla Royal Delicious apples inspected at our local fulfilment centre for firm skin, natural sheen, and balanced crunch.',
    originInfo: 'Sourced via Shimla regional mandi partners',
    freshnessLabel: 'Cold-chain stored · Inspected today',
    storageInstructions: 'Store in the refrigerator crisper drawer to maintain crunch for up to 7 days.',
    image: '/images/products/apples.jpg',
    isFeatured: true,
    isBestSeller: true,
    variants: [
      { sku: 'FB-APP-500', label: '500 g', weightGrams: 500, price: 89, originalPrice: 115, isWeightedProduce: true, stockGuntur: 48, stockVijayawada: 56 },
      { sku: 'FB-APP-1K', label: '1 kg', weightGrams: 1000, price: 169, originalPrice: 220, isWeightedProduce: true, stockGuntur: 35, stockVijayawada: 40 },
    ],
  },
  {
    slug: 'yelakki-bananas',
    name: 'Yelakki Bananas',
    categorySlug: 'fresh-fruits',
    shortDescription: 'Aromatic small bananas with rich sweetness and creamy texture.',
    description:
      'Hand-selected Yelakki banana bunches graded for uniform ripening so you can enjoy them straight out of the basket or in smoothies.',
    originInfo: 'Partner farms across Andhra & Karnataka belt',
    freshnessLabel: 'Naturally ripened · Same-day grading',
    storageInstructions: 'Keep at cool room temperature away from direct sunlight.',
    image: '/images/baskets/daily-fruit-basket.jpg',
    isBestSeller: true,
    isDealOfDay: true,
    variants: [
      { sku: 'FB-BAN-500', label: '500 g', weightGrams: 500, price: 42, originalPrice: 54, isWeightedProduce: true, stockGuntur: 72, stockVijayawada: 84 },
      { sku: 'FB-BAN-1K', label: '1 kg', weightGrams: 1000, price: 79, originalPrice: 102, isWeightedProduce: true, stockGuntur: 44, stockVijayawada: 50 },
    ],
  },
  {
    slug: 'nagpur-oranges',
    name: 'Nagpur Oranges',
    categorySlug: 'fresh-fruits',
    shortDescription: 'Juicy easy-peel citrus bursting with bright tangy-sweet flavor.',
    description:
      'Graded Nagpur mandarin oranges packed gently to protect their soft peel and preserve natural juice content.',
    originInfo: 'Nagpur wholesale citrus belt',
    freshnessLabel: 'Morning graded · Juicy lot',
    storageInstructions: 'Refrigerate inside a breathable mesh bag for longer freshness.',
    image: '/images/products/oranges.jpg',
    isFeatured: true,
    variants: [
      { sku: 'FB-ORG-500', label: '500 g', weightGrams: 500, price: 58, originalPrice: 75, isWeightedProduce: true, stockGuntur: 40, stockVijayawada: 36 },
      { sku: 'FB-ORG-1K', label: '1 kg', weightGrams: 1000, price: 109, originalPrice: 140, isWeightedProduce: true, stockGuntur: 25, stockVijayawada: 32 },
    ],
  },
  {
    slug: 'red-pomegranate',
    name: 'Bhagwa Pomegranate',
    categorySlug: 'fresh-fruits',
    shortDescription: 'Ruby-red arils with soft edible seeds and rich natural sweetness.',
    description:
      'Thick-skinned Bhagwa pomegranates hand-checked for weight density so every fruit yields generous juice and crisp arils.',
    originInfo: 'Direct lot from Rayalaseema & Maharashtra growers',
    freshnessLabel: 'Hand-graded · High juice yield',
    storageInstructions: 'Keep in a cool dry spot for 4 days or refrigerate up to 2 weeks.',
    image: '/images/products/pomegranate.jpg',
    isBestSeller: true,
    variants: [
      { sku: 'FB-POM-500', label: '500 g (2–3 pcs)', weightGrams: 500, price: 92, originalPrice: 118, isWeightedProduce: true, stockGuntur: 38, stockVijayawada: 42 },
      { sku: 'FB-POM-1K', label: '1 kg', weightGrams: 1000, price: 175, originalPrice: 225, isWeightedProduce: true, stockGuntur: 20, stockVijayawada: 28 },
    ],
  },
  {
    slug: 'green-seedless-grapes',
    name: 'Green Seedless Grapes',
    categorySlug: 'fresh-fruits',
    shortDescription: 'Snap-crisp seedless clusters washed and chilled before dispatch.',
    description:
      'Sweet Thompson seedless grapes trimmed into neat bunches and packed in ventilated punnets to prevent bruising.',
    originInfo: 'Nashik vineyard supply partners',
    freshnessLabel: 'Cold-packed · Ventilated punnet',
    storageInstructions: 'Refrigerate unwashed and rinse lightly just before eating.',
    image: '/images/products/grapes.jpg',
    isSeasonal: true,
    isDealOfDay: true,
    variants: [
      { sku: 'FB-GRP-500', label: '500 g pack', weightGrams: 500, price: 64, originalPrice: 85, stockGuntur: 46, stockVijayawada: 38 },
      { sku: 'FB-GRP-1K', label: '1 kg pack', weightGrams: 1000, price: 119, originalPrice: 160, stockGuntur: 24, stockVijayawada: 30 },
    ],
  },
  {
    slug: 'red-lady-papaya',
    name: 'Red Lady Papaya',
    categorySlug: 'fresh-fruits',
    shortDescription: 'Firm, vibrant orange flesh ideal for breakfast bowls and juices.',
    description:
      'Single-fruit Red Lady papaya picked at turning maturity for sweet flavour and minimal seed cavity.',
    originInfo: 'Prakasam & Guntur regional growers',
    freshnessLabel: 'Farm lot · Ready in 1–2 days',
    storageInstructions: 'Ripen at room temperature; once cut, wrap tightly and refrigerate.',
    image: '/images/baskets/daily-fruit-basket.jpg',
    variants: [
      { sku: 'FB-PAP-1PC', label: '1 pc (approx 1 kg)', weightGrams: 1000, price: 54, originalPrice: 68, isWeightedProduce: true, stockGuntur: 32, stockVijayawada: 29 },
    ],
  },
  {
    slug: 'fresh-guava',
    name: 'Allahabad Crisp Guava',
    categorySlug: 'fresh-fruits',
    shortDescription: 'Fragrant green guavas with crunchy bite and mild honeyed finish.',
    description:
      'Freshly harvested guavas inspected for firm texture and spotless skin.',
    originInfo: 'Local Andhra agricultural market',
    freshnessLabel: 'Harvested within 24 hrs',
    storageInstructions: 'Store cool; chill for a firmer crunch.',
    image: '/images/products/apples.jpg',
    variants: [
      { sku: 'FB-GUA-500', label: '500 g', weightGrams: 500, price: 44, originalPrice: 58, isWeightedProduce: true, stockGuntur: 30, stockVijayawada: 35 },
    ],
  },

  // Fresh Vegetables
  {
    slug: 'farm-red-tomatoes',
    name: 'Desi Red Tomatoes',
    categorySlug: 'fresh-vegetables',
    shortDescription: 'Juicy, tangy vine-ripened tomatoes perfect for curries and rasam.',
    description:
      'Sorted daily to remove soft or bruised fruits. Balanced acidity and rich natural colour for everyday South Indian cooking.',
    originInfo: 'Madanapalle & Guntur local markets',
    freshnessLabel: 'Morning arrival · Firm sorted',
    storageInstructions: 'Store stem-side up at cool room temperature for best flavour.',
    image: '/images/products/tomatoes.jpg',
    isBestSeller: true,
    isDealOfDay: true,
    variants: [
      { sku: 'FB-TOM-500', label: '500 g', weightGrams: 500, price: 22, originalPrice: 30, isWeightedProduce: true, stockGuntur: 95, stockVijayawada: 110 },
      { sku: 'FB-TOM-1K', label: '1 kg', weightGrams: 1000, price: 39, originalPrice: 55, isWeightedProduce: true, stockGuntur: 78, stockVijayawada: 88 },
    ],
  },
  {
    slug: 'tender-okra-bhindi',
    name: 'Tender Okra (Bhindi)',
    categorySlug: 'fresh-vegetables',
    shortDescription: 'Slender, snap-fresh green lady fingers with soft seeds.',
    description:
      'Snap-tested young okra pods sourced early morning so they stay crisp for stir-fries and sambar.',
    originInfo: 'Tenali & Mangalagiri vegetable farms',
    freshnessLabel: 'Snap-fresh · Morning lot',
    storageInstructions: 'Keep dry in a perforated paper bag inside the fridge.',
    image: '/images/baskets/weekly-veg-basket.jpg',
    isBestSeller: true,
    variants: [
      { sku: 'FB-OKR-250', label: '250 g', weightGrams: 250, price: 19, originalPrice: 25, isWeightedProduce: true, stockGuntur: 60, stockVijayawada: 62 },
      { sku: 'FB-OKR-500', label: '500 g', weightGrams: 500, price: 36, originalPrice: 48, isWeightedProduce: true, stockGuntur: 42, stockVijayawada: 48 },
    ],
  },
  {
    slug: 'fresh-broccoli',
    name: 'Crisp Green Broccoli',
    categorySlug: 'fresh-vegetables',
    shortDescription: 'Tight emerald florets stored chilled to retain crisp texture.',
    description:
      'Compact broccoli heads hand-trimmed and inspected for deep green colour and zero yellowing.',
    originInfo: 'Highland cold-chain produce partners',
    freshnessLabel: 'Cold-chain packed',
    storageInstructions: 'Wrap loosely in damp cloth inside a crisper bag.',
    image: '/images/baskets/salad-basket.jpg',
    isFeatured: true,
    variants: [
      { sku: 'FB-BRC-300', label: '1 pc (300–400 g)', weightGrams: 350, price: 59, originalPrice: 78, isWeightedProduce: true, stockGuntur: 26, stockVijayawada: 34 },
    ],
  },
  {
    slug: 'green-capsicum',
    name: 'Green Capsicum',
    categorySlug: 'fresh-vegetables',
    shortDescription: 'Glossy, crunchy bell peppers ideal for curries and stir-fries.',
    description:
      'Firm thick-walled green capsicum sorted for even size and vivid natural sheen.',
    originInfo: 'Regional wholesale market lot',
    freshnessLabel: 'Glossy firm grade',
    storageInstructions: 'Refrigerate unwashed in the vegetable tray for up to 6 days.',
    image: '/images/baskets/salad-basket.jpg',
    variants: [
      { sku: 'FB-CAP-500', label: '500 g', weightGrams: 500, price: 38, originalPrice: 52, isWeightedProduce: true, stockGuntur: 44, stockVijayawada: 41 },
    ],
  },
  {
    slug: 'purple-brinjal',
    name: 'Shiny Purple Brinjal',
    categorySlug: 'fresh-vegetables',
    shortDescription: 'Glossy tender eggplants picked young for creamy curries.',
    description:
      'Soft-seeded purple brinjals great for gutti vankaya, roasted bharta, and everyday curries.',
    originInfo: 'Guntur district partner growers',
    freshnessLabel: 'Local harvest · Tender seeds',
    storageInstructions: 'Store in a cool dry spot and use within 3–4 days.',
    image: '/images/baskets/weekly-veg-basket.jpg',
    variants: [
      { sku: 'FB-BRN-500', label: '500 g', weightGrams: 500, price: 34, originalPrice: 44, isWeightedProduce: true, stockGuntur: 40, stockVijayawada: 36 },
    ],
  },
  {
    slug: 'english-cucumber',
    name: 'Hybrid Green Cucumber',
    categorySlug: 'fresh-vegetables',
    shortDescription: 'Cool, crunchy cucumbers perfect for salads, raita, and snacking.',
    description:
      'Crisp thin-skinned cucumbers with low bitterness and refreshing hydration.',
    originInfo: 'Krishna river belt farms',
    freshnessLabel: 'Hydrating crisp lot',
    storageInstructions: 'Refrigerate dry; slice fresh before serving.',
    image: '/images/baskets/salad-basket.jpg',
    variants: [
      { sku: 'FB-CUC-500', label: '500 g', weightGrams: 500, price: 28, originalPrice: 36, isWeightedProduce: true, stockGuntur: 52, stockVijayawada: 60 },
    ],
  },
  {
    slug: 'fresh-cauliflower',
    name: 'Snow White Cauliflower',
    categorySlug: 'fresh-vegetables',
    shortDescription: 'Tight, clean white curds trimmed with protective green leaves.',
    description:
      'Fresh cauliflower inspected closely for compact florets and clean ivory colour.',
    originInfo: 'Regional farm aggregate',
    freshnessLabel: 'Trimmed & checked',
    storageInstructions: 'Keep in a breathable bag in the refrigerator.',
    image: '/images/baskets/weekly-veg-basket.jpg',
    variants: [
      { sku: 'FB-CAU-1PC', label: '1 pc (600–800 g)', weightGrams: 700, price: 42, originalPrice: 58, isWeightedProduce: true, stockGuntur: 29, stockVijayawada: 33 },
    ],
  },
  {
    slug: 'french-beans',
    name: 'Tender French Beans',
    categorySlug: 'fresh-vegetables',
    shortDescription: 'Crisp stringless green beans ideal for poriyal and fried rice.',
    description:
      'Carefully sorted bright-green beans that snap cleanly and cook evenly.',
    originInfo: 'Andhra market morning procurement',
    freshnessLabel: 'Crisp morning batch',
    storageInstructions: 'Keep dry in the crisper drawer.',
    image: '/images/baskets/weekly-veg-basket.jpg',
    variants: [
      { sku: 'FB-BNS-250', label: '250 g', weightGrams: 250, price: 26, originalPrice: 35, isWeightedProduce: true, stockGuntur: 35, stockVijayawada: 39 },
    ],
  },

  // Leafy Vegetables
  {
    slug: 'fresh-spinach-palak',
    name: 'Baby Spinach (Palak)',
    categorySlug: 'leafy-vegetables',
    shortDescription: 'Vibrant tender spinach leaves cooled rapidly after harvest.',
    description:
      'Cleanly bundled fresh palak inspected for crisp leaves and minimal mud residue.',
    originInfo: 'Mangalagiri & Tenali leafy farms',
    freshnessLabel: 'Harvested today · Pre-sorted',
    storageInstructions: 'Wrap loosely in kitchen towel inside an airtight box.',
    image: '/images/baskets/salad-basket.jpg',
    isBestSeller: true,
    variants: [
      { sku: 'FB-SPN-250', label: '1 bunch (~250 g)', weightGrams: 250, price: 24, originalPrice: 32, stockGuntur: 58, stockVijayawada: 64 },
    ],
  },
  {
    slug: 'fresh-coriander-leaves',
    name: 'Fresh Coriander (Kothimeera)',
    categorySlug: 'leafy-vegetables',
    shortDescription: 'Fragrant green coriander bunches to brighten chutneys and curries.',
    description:
      'Aromatic local coriander packed upright so leaves stay fresh and vibrant longer.',
    originInfo: 'Local Guntur & Vijayawada growers',
    freshnessLabel: 'Morning aroma lot',
    storageInstructions: 'Trim roots lightly, wrap in damp paper towel, refrigerate.',
    image: '/images/baskets/salad-basket.jpg',
    variants: [
      { sku: 'FB-COR-100', label: '1 bunch (~100 g)', weightGrams: 100, price: 15, originalPrice: 22, stockGuntur: 80, stockVijayawada: 90 },
    ],
  },
  {
    slug: 'fresh-mint-leaves',
    name: 'Garden Mint (Pudina)',
    categorySlug: 'leafy-vegetables',
    shortDescription: 'Cooling aromatic mint bunches for biryanis, chutneys, and drinks.',
    description:
      'Hand-picked mint sprigs with bright leaves and refreshing essential oil aroma.',
    originInfo: 'Krishna delta farm partners',
    freshnessLabel: 'Crisp hydro-cooled bunch',
    storageInstructions: 'Wrap in slightly damp cloth inside fridge container.',
    image: '/images/baskets/salad-basket.jpg',
    variants: [
      { sku: 'FB-MNT-100', label: '1 bunch (~100 g)', weightGrams: 100, price: 14, originalPrice: 20, stockGuntur: 55, stockVijayawada: 60 },
    ],
  },

  // Exotic Fruits
  {
    slug: 'imported-avocado',
    name: 'Hass Avocado',
    categorySlug: 'exotic-fruits',
    shortDescription: 'Creamy, buttery Hass avocado ideal for toast, dips, and salads.',
    description:
      'Hand-checked avocados sorted by firmness stage so you know when they are ready to slice.',
    originInfo: 'Cold-chain specialty produce partner',
    freshnessLabel: 'Firmness checked',
    storageInstructions: 'Ripen at room temperature; refrigerate once gently soft.',
    image: '/images/products/avocado.jpg',
    isFeatured: true,
    variants: [
      { sku: 'FB-AVO-1PC', label: '1 pc (180–220 g)', weightGrams: 200, price: 119, originalPrice: 149, stockGuntur: 14, stockVijayawada: 18 },
      { sku: 'FB-AVO-2PC', label: 'Pack of 2', weightGrams: 400, price: 225, originalPrice: 289, stockGuntur: 9, stockVijayawada: 12 },
    ],
  },
  {
    slug: 'fresh-dragon-fruit',
    name: 'Pink Dragon Fruit',
    categorySlug: 'exotic-fruits',
    shortDescription: 'Mildly sweet speckled flesh with vivid magenta outer skin.',
    description:
      'Crisp dragon fruit packed in protective sleeves to avoid transit marks.',
    originInfo: 'Domestic specialty orchard partner',
    freshnessLabel: 'Hand-sleeved · Fresh lot',
    storageInstructions: 'Keep chilled for refreshing cold slices.',
    image: '/images/products/pomegranate.jpg',
    isFeatured: true,
    variants: [
      { sku: 'FB-DRG-1PC', label: '1 pc (350–450 g)', weightGrams: 400, price: 98, originalPrice: 129, stockGuntur: 18, stockVijayawada: 22 },
    ],
  },
  {
    slug: 'green-kiwi-pack',
    name: 'Green Kiwi Pack',
    categorySlug: 'exotic-fruits',
    shortDescription: 'Tangy-sweet bright green kiwis packed gently in a 3-piece tray.',
    description:
      'Graded kiwifruits inspected for firm-give ripeness and uniform sizing.',
    originInfo: 'Cold-chain import distribution',
    freshnessLabel: 'Chilled tray pack',
    storageInstructions: 'Store in the fridge for up to 10 days.',
    image: '/images/products/avocado.jpg',
    variants: [
      { sku: 'FB-KIW-3PC', label: '3 pcs pack', weightGrams: 300, price: 105, originalPrice: 135, stockGuntur: 21, stockVijayawada: 24 },
    ],
  },
  {
    slug: 'fresh-strawberries',
    name: 'Fresh Strawberries',
    categorySlug: 'exotic-fruits',
    shortDescription: 'Bright ruby berries packed in cushioned punnets for zero bruising.',
    description:
      'Sweet-tart strawberries carefully chilled from farm collection to local dark store.',
    originInfo: 'Mahabaleshwar seasonal partner',
    freshnessLabel: 'Chilled punnet · Delicate handle',
    storageInstructions: 'Refrigerate immediately and rinse right before enjoying.',
    image: '/images/products/pomegranate.jpg',
    isSeasonal: true,
    variants: [
      { sku: 'FB-STR-200', label: '200 g punnet', weightGrams: 200, price: 129, originalPrice: 165, stockGuntur: 12, stockVijayawada: 16 },
    ],
  },

  // Seasonal Fruits
  {
    slug: 'banganapalli-mangoes',
    name: 'Banganapalli Mangoes',
    categorySlug: 'seasonal-fruits',
    shortDescription: 'Andhra’s iconic golden mangoes with rich fibreless sweetness.',
    description:
      'Direct-procured Banganapalli mangoes checked for natural aroma and smooth golden peel.',
    originInfo: 'Nuzvid & Krishna district orchards',
    freshnessLabel: 'Peak season · Natural aroma',
    storageInstructions: 'Store in a ventilated basket at room temperature.',
    image: '/images/products/mangoes.jpg',
    isFeatured: true,
    isBestSeller: true,
    isSeasonal: true,
    isDealOfDay: true,
    variants: [
      { sku: 'FB-MNG-1K', label: '1 kg (3–4 pcs)', weightGrams: 1000, price: 139, originalPrice: 185, isWeightedProduce: true, stockGuntur: 60, stockVijayawada: 75 },
      { sku: 'FB-MNG-2K', label: '2 kg Family Box', weightGrams: 2000, price: 259, originalPrice: 350, isWeightedProduce: true, stockGuntur: 28, stockVijayawada: 34 },
    ],
  },
  {
    slug: 'juicy-watermelon',
    name: 'Kiran Watermelon',
    categorySlug: 'seasonal-fruits',
    shortDescription: 'Deep red, crisp, super-hydrating striped watermelon.',
    description:
      'Sun-ripened Kiran watermelons selected for hollow thump maturity and bright red interior.',
    originInfo: 'Guntur & Nellore summer farms',
    freshnessLabel: 'Field-checked sweetness',
    storageInstructions: 'Chill whole before slicing; refrigerate cut pieces covered.',
    image: '/images/products/pomegranate.jpg',
    isSeasonal: true,
    variants: [
      { sku: 'FB-WTM-1PC', label: '1 pc (2–2.5 kg)', weightGrams: 2250, price: 69, originalPrice: 95, isWeightedProduce: true, stockGuntur: 22, stockVijayawada: 28 },
    ],
  },

  // Root Vegetables
  {
    slug: 'red-onions',
    name: 'Nashik Red Onions',
    categorySlug: 'root-vegetables',
    shortDescription: 'Dry-cured firm onions with crisp papery skins and sharp aroma.',
    description:
      'Sorted everyday onions free from sprouting or moisture, great for tadkas, curries, and salads.',
    originInfo: 'Kurnool & Nashik mandi supply',
    freshnessLabel: 'Dry-cured · Long shelf life',
    storageInstructions: 'Store in a cool, airy basket away from potatoes.',
    image: '/images/baskets/weekly-veg-basket.jpg',
    isBestSeller: true,
    variants: [
      { sku: 'FB-ONI-1K', label: '1 kg', weightGrams: 1000, price: 36, originalPrice: 46, isWeightedProduce: true, stockGuntur: 120, stockVijayawada: 140 },
      { sku: 'FB-ONI-2K', label: '2 kg', weightGrams: 2000, price: 68, originalPrice: 90, isWeightedProduce: true, stockGuntur: 65, stockVijayawada: 72 },
    ],
  },
  {
    slug: 'farm-potatoes',
    name: 'Jyoti Potatoes',
    categorySlug: 'root-vegetables',
    shortDescription: 'Smooth-skinned versatile potatoes ideal for fries, curries, and mash.',
    description:
      'Brushed clean farm potatoes graded for uniform size and minimal greening.',
    originInfo: 'Regional cold-storage supply',
    freshnessLabel: 'Dry brushed · Graded lot',
    storageInstructions: 'Keep in a dark, ventilated pantry basket.',
    image: '/images/baskets/weekly-veg-basket.jpg',
    isBestSeller: true,
    variants: [
      { sku: 'FB-POT-1K', label: '1 kg', weightGrams: 1000, price: 32, originalPrice: 42, isWeightedProduce: true, stockGuntur: 115, stockVijayawada: 125 },
      { sku: 'FB-POT-2K', label: '2 kg', weightGrams: 2000, price: 59, originalPrice: 80, isWeightedProduce: true, stockGuntur: 60, stockVijayawada: 68 },
    ],
  },
  {
    slug: 'ooty-carrots',
    name: 'Sweet Orange Carrots',
    categorySlug: 'root-vegetables',
    shortDescription: 'Crunchy, bright orange carrots ideal for salads, sambar, and juice.',
    description:
      'Freshly trimmed carrots with crisp snap and natural sweetness.',
    originInfo: 'Chittoor & Ooty highland supply',
    freshnessLabel: 'Crisp trimmed lot',
    storageInstructions: 'Refrigerate inside a zip or cloth bag.',
    image: '/images/baskets/salad-basket.jpg',
    variants: [
      { sku: 'FB-CAR-500', label: '500 g', weightGrams: 500, price: 34, originalPrice: 45, isWeightedProduce: true, stockGuntur: 55, stockVijayawada: 62 },
    ],
  },
  {
    slug: 'fresh-beetroot',
    name: 'Fresh Red Beetroot',
    categorySlug: 'root-vegetables',
    shortDescription: 'Earthy deep-crimson beets rich in colour for juices and stir-fries.',
    description:
      'Solid, smooth-skinned beetroots graded for firmness and fresh green tops removed cleanly.',
    originInfo: 'Andhra market partner farms',
    freshnessLabel: 'Firm soil-fresh grade',
    storageInstructions: 'Keep cool in the vegetable drawer for up to 10 days.',
    image: '/images/products/pomegranate.jpg',
    variants: [
      { sku: 'FB-BET-500', label: '500 g', weightGrams: 500, price: 31, originalPrice: 42, isWeightedProduce: true, stockGuntur: 42, stockVijayawada: 44 },
    ],
  },

  // Organic Produce (honest wording, no fake certs)
  {
    slug: 'natural-farm-carrots',
    name: 'Natural Farm Baby Carrots',
    categorySlug: 'organic-produce',
    shortDescription: 'Small-batch sweet carrots grown with reduced-input farm methods.',
    description:
      'Procured from partner growers practising low-residue cultivation. Note: supplier documentation is verified per batch in Freshness Passport.',
    originInfo: 'Verified partner farm cluster, Guntur district',
    freshnessLabel: 'Low-residue batch · Passport available',
    storageInstructions: 'Refrigerate unwashed in a breathable bag.',
    image: '/images/baskets/salad-basket.jpg',
    isOrganic: true,
    variants: [
      { sku: 'FB-ORG-CAR-500', label: '500 g pack', weightGrams: 500, price: 54, originalPrice: 68, stockGuntur: 20, stockVijayawada: 24 },
    ],
  },
  {
    slug: 'natural-farm-spinach',
    name: 'Natural Farm Palak',
    categorySlug: 'organic-produce',
    shortDescription: 'Tender small-batch spinach leaves harvested early before sunrise.',
    description:
      'Cultivated without synthetic growth boosters at our local partner polyhouses. Batch inspection details appear on the Freshness Passport.',
    originInfo: 'Mangalagiri partner grower collective',
    freshnessLabel: 'Same-morning harvest',
    storageInstructions: 'Wash thoroughly before cooking; store dry and chilled.',
    image: '/images/baskets/salad-basket.jpg',
    isOrganic: true,
    variants: [
      { sku: 'FB-ORG-SPN-250', label: '250 g bunch', weightGrams: 250, price: 36, originalPrice: 46, stockGuntur: 18, stockVijayawada: 21 },
    ],
  },

  // Daily Essentials
  {
    slug: 'guntur-green-chillies',
    name: 'Guntur Green Chillies',
    categorySlug: 'daily-essentials',
    shortDescription: 'Fiery, aromatic fresh green chillies straight from Guntur belt.',
    description:
      'Crisp bright-green chillies renowned for authentic Andhra spice and aroma.',
    originInfo: 'Guntur regional spice farms',
    freshnessLabel: 'Fresh stem-on lot',
    storageInstructions: 'Remove stems and refrigerate in a paper-lined box.',
    image: '/images/products/chillies.jpg',
    isBestSeller: true,
    variants: [
      { sku: 'FB-CHL-100', label: '100 g', weightGrams: 100, price: 14, originalPrice: 20, stockGuntur: 90, stockVijayawada: 85 },
      { sku: 'FB-CHL-250', label: '250 g', weightGrams: 250, price: 29, originalPrice: 38, stockGuntur: 60, stockVijayawada: 58 },
    ],
  },
  {
    slug: 'juicy-lemons',
    name: 'Fresh Juicy Lemons',
    categorySlug: 'daily-essentials',
    shortDescription: 'Thin-skinned yellow lemons brimming with tangy natural juice.',
    description:
      'Hand-selected lemons ideal for lemon rice, chutneys, rasam, and daily hydration.',
    originInfo: 'Tenali & Nellore citrus markets',
    freshnessLabel: 'Thin-skinned · High juice',
    storageInstructions: 'Refrigerate inside a sealed container for 2 weeks.',
    image: '/images/products/oranges.jpg',
    variants: [
      { sku: 'FB-LEM-6PC', label: '6 pcs', weightGrams: 250, price: 24, originalPrice: 32, stockGuntur: 75, stockVijayawada: 82 },
    ],
  },
  {
    slug: 'fresh-ginger-garlic-pair',
    name: 'Fresh Ginger',
    categorySlug: 'daily-essentials',
    shortDescription: 'Plump aromatic ginger rhizomes for tea, tadka, and pastes.',
    description:
      'Cleaned fresh ginger roots with thin peel and warm bright spice.',
    originInfo: 'Andhra & Telangana wholesale market',
    freshnessLabel: 'Aromatic fresh harvest',
    storageInstructions: 'Keep in a dry cool spot or refrigerate in paper bag.',
    image: '/images/baskets/weekly-veg-basket.jpg',
    variants: [
      { sku: 'FB-GIN-250', label: '250 g', weightGrams: 250, price: 32, originalPrice: 44, stockGuntur: 65, stockVijayawada: 70 },
    ],
  },
  {
    slug: 'desi-garlic',
    name: 'Fresh Desi Garlic',
    categorySlug: 'daily-essentials',
    shortDescription: 'Tight dry-cured garlic bulbs packed with bold flavour.',
    description:
      'Full-bodied cloves that peel cleanly and elevate every everyday recipe.',
    originInfo: 'Regional agricultural market',
    freshnessLabel: 'Dry-cured firm bulbs',
    storageInstructions: 'Store in a cool airy mesh basket.',
    image: '/images/baskets/weekly-veg-basket.jpg',
    variants: [
      { sku: 'FB-GAR-250', label: '250 g', weightGrams: 250, price: 49, originalPrice: 64, stockGuntur: 58, stockVijayawada: 61 },
    ],
  },

  // Combos
  {
    slug: 'daily-fruit-starter-combo',
    name: 'Daily Fruit Starter Combo',
    categorySlug: 'fruit-combos',
    shortDescription: 'Apples, bananas, pomegranate, and oranges bundled for savings.',
    description:
      'A ready 2 kg assorted fruit pack designed for quick healthy breakfasts and snacks.',
    originInfo: 'Packed fresh at your local FreshBasket hub',
    freshnessLabel: 'Inspected today · Value bundle',
    storageInstructions: 'Separate bananas outside fridge; chill remaining fruits.',
    image: '/images/baskets/daily-fruit-basket.jpg',
    isFeatured: true,
    isDealOfDay: true,
    variants: [
      { sku: 'FB-CMB-FR1', label: '2 kg Assorted', weightGrams: 2000, price: 249, originalPrice: 315, stockGuntur: 22, stockVijayawada: 26 },
    ],
  },
  {
    slug: 'south-indian-cooking-combo',
    name: 'Everyday Curry Veg Combo',
    categorySlug: 'vegetable-combos',
    shortDescription: 'Tomatoes, onions, potatoes, chillies, coriander & lemons.',
    description:
      'All core kitchen essentials sorted, weighed, and packed together so you skip multi-item searching.',
    originInfo: 'Packed fresh at your local FreshBasket hub',
    freshnessLabel: 'Morning graded bundle',
    storageInstructions: 'Store onions & potatoes dry; refrigerate greens and tomatoes.',
    image: '/images/baskets/weekly-veg-basket.jpg',
    isFeatured: true,
    isBestSeller: true,
    variants: [
      { sku: 'FB-CMB-VG1', label: '3.5 kg Essentials', weightGrams: 3500, price: 159, originalPrice: 215, stockGuntur: 30, stockVijayawada: 34 },
    ],
  },
];

async function main() {
  console.log('🌱 Seeding FreshBasket database...');
  const passwordHash = await bcrypt.hash(SEED_DEV_PASSWORD, 10);

  // 1. Cities
  const guntur = await prisma.city.upsert({
    where: { slug: 'guntur' },
    update: {},
    create: {
      name: 'Guntur',
      slug: 'guntur',
      state: 'Andhra Pradesh',
      latitude: 16.3067,
      longitude: 80.4365,
      minOrderValue: 99,
      baseDeliveryFee: 25,
      freeDeliveryAbove: 299,
      estimatedMinMinutes: 12,
      estimatedMaxMinutes: 26,
    },
  });

  const vijayawada = await prisma.city.upsert({
    where: { slug: 'vijayawada' },
    update: {},
    create: {
      name: 'Vijayawada',
      slug: 'vijayawada',
      state: 'Andhra Pradesh',
      latitude: 16.5062,
      longitude: 80.648,
      minOrderValue: 99,
      baseDeliveryFee: 29,
      freeDeliveryAbove: 349,
      estimatedMinMinutes: 14,
      estimatedMaxMinutes: 30,
    },
  });

  // 2. Warehouses
  const gntWh = await prisma.warehouse.upsert({
    where: { code: 'FB-GNT-01' },
    update: {},
    create: {
      code: 'FB-GNT-01',
      name: 'Guntur Brodipet Fulfilment Hub',
      cityId: guntur.id,
      addressLine: '4th Line, Brodipet Main Road, Guntur',
      pincode: '522002',
      latitude: 16.3055,
      longitude: 80.4342,
      contactPhone: '9000001001',
      maxHourlyOrders: 80,
    },
  });

  const vjaWh = await prisma.warehouse.upsert({
    where: { code: 'FB-VJA-01' },
    update: {},
    create: {
      code: 'FB-VJA-01',
      name: 'Vijayawada Benz Circle Hub',
      cityId: vijayawada.id,
      addressLine: 'Near Benz Circle, Moghalrajpuram, Vijayawada',
      pincode: '520010',
      latitude: 16.5005,
      longitude: 80.6512,
      contactPhone: '9000002001',
      maxHourlyOrders: 95,
    },
  });

  // 3. Delivery Zones
  const zones = [
    { cityId: guntur.id, warehouseId: gntWh.id, name: 'Brodipet & Arundalpet', pincode: '522002', radiusKm: 5 },
    { cityId: guntur.id, warehouseId: gntWh.id, name: 'Lakshmipuram', pincode: '522007', radiusKm: 6 },
    { cityId: guntur.id, warehouseId: gntWh.id, name: 'Pattabhipuram', pincode: '522006', radiusKm: 5.5 },
    { cityId: vijayawada.id, warehouseId: vjaWh.id, name: 'Benz Circle & Moghalrajpuram', pincode: '520010', radiusKm: 5 },
    { cityId: vijayawada.id, warehouseId: vjaWh.id, name: 'Governorpet & Labbipet', pincode: '520002', radiusKm: 5 },
    { cityId: vijayawada.id, warehouseId: vjaWh.id, name: 'Patamata & Autonagar', pincode: '520007', radiusKm: 6 },
  ];
  for (const z of zones) {
    await prisma.deliveryZone.upsert({
      where: { cityId_pincode: { cityId: z.cityId, pincode: z.pincode } },
      update: {},
      create: z,
    });
  }

  // 4. Users (Development Seed Accounts)
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@freshbasket.dev' },
    update: {},
    create: {
      email: 'admin@freshbasket.dev',
      phone: '9800000001',
      passwordHash,
      fullName: 'Ananya Rao (Ops Admin)',
      role: UserRole.SUPER_ADMIN,
      isVerified: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'warehouse@freshbasket.dev' },
    update: {},
    create: {
      email: 'warehouse@freshbasket.dev',
      phone: '9800000002',
      passwordHash,
      fullName: 'Ramesh Babu (Hub Manager)',
      role: UserRole.WAREHOUSE_MANAGER,
      isVerified: true,
    },
  });

  const riderUser = await prisma.user.upsert({
    where: { email: 'rider@freshbasket.dev' },
    update: {},
    create: {
      email: 'rider@freshbasket.dev',
      phone: '9800000003',
      passwordHash,
      fullName: 'Karthik Reddy (Rider)',
      role: UserRole.RIDER,
      isVerified: true,
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { email: 'customer@freshbasket.dev' },
    update: {},
    create: {
      email: 'customer@freshbasket.dev',
      phone: '9800000004',
      passwordHash,
      fullName: 'Priya Sharma',
      role: UserRole.CUSTOMER,
      isVerified: true,
      customerProfile: {
        create: {
          preferredCityId: guntur.id,
          loyaltyPoints: 240,
        },
      },
    },
  });

  await prisma.rider.upsert({
    where: { userId: riderUser.id },
    update: {},
    create: {
      userId: riderUser.id,
      cityId: guntur.id,
      warehouseId: gntWh.id,
      vehicleType: 'E-BIKE',
      vehicleNumber: 'AP07 FB 2048',
      isOnline: true,
      isAvailable: true,
      totalDeliveries: 42,
      totalEarnings: 1890,
    },
  });

  // 5. Customer Address
  const existingAddr = await prisma.address.findFirst({
    where: { userId: customerUser.id },
  });
  const customerAddress =
    existingAddr ??
    (await prisma.address.create({
      data: {
        userId: customerUser.id,
        cityId: guntur.id,
        label: 'Home',
        recipientName: 'Priya Sharma',
        phone: '9800000004',
        line1: 'Flat 302, Green Park Residency, Brodipet',
        landmark: 'Near Vignan School',
        pincode: '522002',
        latitude: 16.308,
        longitude: 80.439,
        isDefault: true,
      },
    }));

  // 6. Suppliers
  const supFarmer = await prisma.supplier.upsert({
    where: { code: 'SUP-TEN-01' },
    update: {},
    create: {
      code: 'SUP-TEN-01',
      name: 'Tenali Delta Growers Collective',
      contactPerson: 'Srinivasulu N.',
      phone: '9440001122',
      email: 'dispatch@tenaligrowers.example',
      supplierType: 'FARMER',
      location: 'Tenali, Guntur District',
      rating: 4.8,
    },
  });

  const supMandi = await prisma.supplier.upsert({
    where: { code: 'SUP-VJA-02' },
    update: {},
    create: {
      code: 'SUP-VJA-02',
      name: 'Vijayawada Agricultural Market Lot',
      contactPerson: 'Venkateswara Rao',
      phone: '9440003344',
      supplierType: 'MARKET',
      location: 'Gollapudi Market Yard, Vijayawada',
      rating: 4.6,
    },
  });

  // 7. Categories
  const categoryMap = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const created = await prisma.productCategory.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        imageUrl: cat.imageUrl,
        iconName: cat.iconName,
        sortOrder: cat.sortOrder,
      },
      create: cat,
    });
    categoryMap.set(cat.slug, created.id);
  }

  // 8. Products, Variants, Images, Batches & Ledger Movements
  const now = new Date();
  const inThreeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  const inFiveDays = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
  const procuredDate = new Date(now.getTime() - 10 * 60 * 60 * 1000);

  const variantIdBySku = new Map<string, { id: string; productId: string; price: number; originalPrice: number; name: string; label: string; image: string; weightGrams: number }>();

  for (const def of PRODUCTS) {
    const categoryId = categoryMap.get(def.categorySlug);
    if (!categoryId) continue;

    const product = await prisma.product.upsert({
      where: { slug: def.slug },
      update: {
        name: def.name,
        shortDescription: def.shortDescription,
        description: def.description,
        originInfo: def.originInfo,
        freshnessLabel: def.freshnessLabel,
        storageInstructions: def.storageInstructions,
        isFeatured: Boolean(def.isFeatured),
        isBestSeller: Boolean(def.isBestSeller),
        isSeasonal: Boolean(def.isSeasonal),
        isDealOfDay: Boolean(def.isDealOfDay),
        isOrganic: Boolean(def.isOrganic),
        averageRating: 4.5 + (def.name.length % 5) * 0.1,
        reviewCount: 18 + (def.name.length * 3) % 42,
      },
      create: {
        categoryId,
        name: def.name,
        slug: def.slug,
        shortDescription: def.shortDescription,
        description: def.description,
        originInfo: def.originInfo,
        freshnessLabel: def.freshnessLabel,
        storageInstructions: def.storageInstructions,
        isFeatured: Boolean(def.isFeatured),
        isBestSeller: Boolean(def.isBestSeller),
        isSeasonal: Boolean(def.isSeasonal),
        isDealOfDay: Boolean(def.isDealOfDay),
        isOrganic: Boolean(def.isOrganic),
        averageRating: 4.5 + (def.name.length % 5) * 0.1,
        reviewCount: 18 + (def.name.length * 3) % 42,
      },
    });

    const existingImg = await prisma.productImage.findFirst({ where: { productId: product.id } });
    if (!existingImg) {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: def.image,
          altText: `${def.name} — fresh produce at FreshBasket`,
          isPrimary: true,
          sortOrder: 0,
        },
      });
    }

    for (let i = 0; i < def.variants.length; i++) {
      const v = def.variants[i];
      const variant = await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: {
          label: v.label,
          price: v.price,
          originalPrice: v.originalPrice,
        },
        create: {
          productId: product.id,
          sku: v.sku,
          label: v.label,
          weightGrams: v.weightGrams,
          price: v.price,
          originalPrice: v.originalPrice,
          isWeightedProduce: Boolean(v.isWeightedProduce),
          reorderLevel: 12,
          sortOrder: i,
        },
      });

      variantIdBySku.set(v.sku, {
        id: variant.id,
        productId: product.id,
        price: v.price,
        originalPrice: v.originalPrice,
        name: def.name,
        label: v.label,
        image: def.image,
        weightGrams: v.weightGrams,
      });

      // Seed Guntur & Vijayawada batches idempotently
      for (const [wh, sup, qty, exp] of [
        [gntWh, supFarmer, v.stockGuntur, inThreeDays],
        [vjaWh, supMandi, v.stockVijayawada, inFiveDays],
      ] as const) {
        const batchNumber = `B-${wh.code.slice(3, 6)}-${v.sku}`;
        const existingBatch = await prisma.inventoryBatch.findUnique({ where: { batchNumber } });
        if (!existingBatch) {
          const batch = await prisma.inventoryBatch.create({
            data: {
              batchNumber,
              warehouseId: wh.id,
              variantId: variant.id,
              supplierId: sup.id,
              procuredAt: procuredDate,
              receivedAt: now,
              inspectedAt: now,
              expiryDate: exp,
              qualityStatus: QualityInspectionStatus.GRADE_A,
              freshnessNotes: 'Passed visual, firmness, and weight grading at fulfilment hub.',
              unitCost: Math.max(8, Math.round(v.price * 0.68)),
              initialQty: qty,
              availableQty: qty,
            },
          });

          await prisma.inventoryMovement.create({
            data: {
              warehouseId: wh.id,
              variantId: variant.id,
              batchId: batch.id,
              type: InventoryMovementType.PURCHASE_RECEIVE,
              quantityDelta: qty,
              balanceAfter: qty,
              reason: 'Initial morning procurement receiving (seed data)',
              referenceType: 'SEED_BATCH',
              referenceCode: batchNumber,
              actorId: adminUser.id,
            },
          });
        }
      }
    }
  }

  // 9. Coupons
  const nextMonth = new Date(now.getTime() + 45 * 24 * 60 * 60 * 1000);
  const coupons = [
    {
      code: 'FRESH50',
      title: '₹50 off your first basket',
      description: 'Valid on orders above ₹249 across Guntur & Vijayawada.',
      discountType: DiscountType.FIXED,
      discountValue: 50,
      minOrderValue: 249,
      maxDiscount: 50,
      perUserLimit: 3,
      validUntil: nextMonth,
    },
    {
      code: 'FARM10',
      title: '10% off fresh produce',
      description: 'Save up to ₹100 on seasonal fruits and veggies.',
      discountType: DiscountType.PERCENTAGE,
      discountValue: 10,
      minOrderValue: 199,
      maxDiscount: 100,
      perUserLimit: 5,
      validUntil: nextMonth,
    },
    {
      code: 'FREEDEL',
      title: 'Free express delivery',
      description: 'Zero delivery fee on orders above ₹149.',
      discountType: DiscountType.FREE_DELIVERY,
      discountValue: 0,
      minOrderValue: 149,
      perUserLimit: 5,
      validUntil: nextMonth,
    },
  ];
  for (const c of coupons) {
    await prisma.coupon.upsert({ where: { code: c.code }, update: {}, create: c });
  }

  // 10. Promotional Banners
  const bannerCount = await prisma.promotionalBanner.count();
  if (bannerCount === 0) {
    await prisma.promotionalBanner.createMany({
      data: [
        {
          title: 'Farm-fresh produce, at your doorstep in 10–30 minutes.',
          subtitle: 'Hand-graded fruits & vegetables from Guntur & Vijayawada hubs — never a marketplace.',
          imageUrl: '/images/hero/hero-harvest.jpg',
          ctaText: 'Shop Fresh Now',
          ctaLink: '/products',
          placement: 'HOME_HERO',
          badgeText: 'Direct from Farms',
          sortOrder: 1,
        },
        {
          title: 'Summer Mango Season is Here',
          subtitle: 'Golden Banganapalli lots picked and graded every morning.',
          imageUrl: '/images/banners/mango-banner.jpg',
          ctaText: 'Explore Seasonal',
          ctaLink: '/products?category=seasonal-fruits',
          placement: 'MID_PROMO',
          badgeText: 'Seasonal Special',
          sortOrder: 2,
        },
        {
          title: 'Crisp Morning Greens',
          subtitle: 'Hydro-cooled spinach, coriander, and mint ready for your kitchen.',
          imageUrl: '/images/banners/leafy-banner.jpg',
          ctaText: 'Shop Leafy Greens',
          ctaLink: '/products?category=leafy-vegetables',
          placement: 'MID_PROMO',
          badgeText: 'Harvested Today',
          sortOrder: 3,
        },
      ],
    });
  }

  // 11. Subscription Plans
  const plans = [
    {
      name: 'Daily Fruit Basket',
      slug: 'daily-fruit-basket',
      description: 'Fresh seasonal mix of apples, bananas, citrus, and juicy bites for everyday energy.',
      imageUrl: '/images/baskets/daily-fruit-basket.jpg',
      frequency: SubscriptionFrequency.DAILY,
      price: 189,
      originalPrice: 235,
      itemsSummary: ['Apples (500 g)', 'Yelakki Bananas (500 g)', 'Seasonal Fruit (500 g)'],
    },
    {
      name: 'Weekly Vegetable Basket',
      slug: 'weekly-vegetable-basket',
      description: 'Balanced assortment of daily cooking vegetables sorted every morning for your family.',
      imageUrl: '/images/baskets/weekly-veg-basket.jpg',
      frequency: SubscriptionFrequency.WEEKLY,
      price: 399,
      originalPrice: 495,
      itemsSummary: ['Tomatoes (1 kg)', 'Onions (1 kg)', 'Potatoes (1 kg)', 'Okra & Beans', 'Leafy Greens'],
    },
    {
      name: 'Family Fresh Basket',
      slug: 'family-fresh-basket',
      description: 'Complete weekly produce bundle combining fruits, veggies, roots, and kitchen herbs.',
      imageUrl: '/images/baskets/family-basket.jpg',
      frequency: SubscriptionFrequency.WEEKLY,
      price: 649,
      originalPrice: 799,
      itemsSummary: ['2 kg Mixed Fruits', '3.5 kg Daily Veggies', 'Herbs & Chillies Pack'],
    },
    {
      name: 'Green Bowl Salad Box',
      slug: 'green-bowl-salad-box',
      description: 'Crunchy salad staples like cucumber, broccoli, carrots, capsicum, and baby spinach.',
      imageUrl: '/images/baskets/salad-basket.jpg',
      frequency: SubscriptionFrequency.ALTERNATE_DAYS,
      price: 229,
      originalPrice: 289,
      itemsSummary: ['Broccoli', 'Cucumber', 'Carrots', 'Baby Spinach', 'Lemons'],
    },
  ];
  for (const p of plans) {
    await prisma.subscriptionPlan.upsert({ where: { slug: p.slug }, update: {}, create: p });
  }

  // 12. Sample Purchase Order & Orders (seed analytics)
  const existingPo = await prisma.purchaseOrder.findUnique({ where: { poNumber: 'PO-2026-0001' } });
  const tomatoVar = variantIdBySku.get('FB-TOM-1K');
  const appleVar = variantIdBySku.get('FB-APP-1K');
  if (!existingPo && tomatoVar && appleVar) {
    await prisma.purchaseOrder.create({
      data: {
        poNumber: 'PO-2026-0001',
        supplierId: supFarmer.id,
        warehouseId: gntWh.id,
        status: PurchaseOrderStatus.RECEIVED,
        invoiceNumber: 'INV-TEN-8812',
        totalAmount: 14800,
        receivedAt: now,
        notes: 'Morning harvest delivery — Grade A pass',
        items: {
          create: [
            {
              variantId: tomatoVar.id,
              orderedQuantity: 100,
              receivedQuantity: 100,
              unitCost: 28,
              lineTotal: 2800,
            },
            {
              variantId: appleVar.id,
              orderedQuantity: 100,
              receivedQuantity: 100,
              unitCost: 120,
              lineTotal: 12000,
            },
          ],
        },
      },
    });
  }

  const existingOrder = await prisma.order.findUnique({ where: { orderNumber: 'FB-2026-1001' } });
  if (!existingOrder && tomatoVar && appleVar) {
    const order = await prisma.order.create({
      data: {
        orderNumber: 'FB-2026-1001',
        userId: customerUser.id,
        cityId: guntur.id,
        warehouseId: gntWh.id,
        addressId: customerAddress.id,
        status: OrderStatus.DELIVERED,
        paymentMethod: PaymentMethod.UPI,
        paymentStatus: PaymentStatus.CAPTURED,
        subtotal: 208,
        productDiscount: 67,
        deliveryFee: 25,
        grandTotal: 233,
        deliveryOtp: '4821',
        deliveredAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
        items: {
          create: [
            {
              productId: appleVar.productId,
              variantId: appleVar.id,
              productName: appleVar.name,
              variantLabel: appleVar.label,
              imageUrl: appleVar.image,
              quantity: 1,
              unitPrice: appleVar.price,
              originalUnitPrice: appleVar.originalPrice,
              requestedWeightGrams: appleVar.weightGrams,
              actualWeightGrams: appleVar.weightGrams,
              lineTotal: appleVar.price,
              isPicked: true,
              qualityChecked: true,
            },
            {
              productId: tomatoVar.productId,
              variantId: tomatoVar.id,
              productName: tomatoVar.name,
              variantLabel: tomatoVar.label,
              imageUrl: tomatoVar.image,
              quantity: 1,
              unitPrice: tomatoVar.price,
              originalUnitPrice: tomatoVar.originalPrice,
              requestedWeightGrams: tomatoVar.weightGrams,
              actualWeightGrams: tomatoVar.weightGrams,
              lineTotal: tomatoVar.price,
              isPicked: true,
              qualityChecked: true,
            },
          ],
        },
        statusHistory: {
          create: [
            { status: OrderStatus.ORDER_PLACED, note: 'Order received online', actorRole: 'CUSTOMER' },
            { status: OrderStatus.PAYMENT_CONFIRMED, note: 'UPI payment confirmed', actorRole: 'SYSTEM' },
            { status: OrderStatus.PACKED, note: 'Quality graded and sealed', actorRole: 'WAREHOUSE_MANAGER' },
            { status: OrderStatus.DELIVERED, note: 'Delivered with OTP confirmation', actorRole: 'RIDER' },
          ],
        },
      },
    });

    await prisma.payment.create({
      data: {
        orderId: order.id,
        method: PaymentMethod.UPI,
        status: PaymentStatus.CAPTURED,
        amount: 233,
        capturedAt: order.deliveredAt,
      },
    });

    // Active sample order awaiting warehouse picking
    await prisma.order.create({
      data: {
        orderNumber: 'FB-2026-1002',
        userId: customerUser.id,
        cityId: guntur.id,
        warehouseId: gntWh.id,
        addressId: customerAddress.id,
        status: OrderStatus.ORDER_ACCEPTED,
        paymentMethod: PaymentMethod.COD,
        paymentStatus: PaymentStatus.PENDING,
        subtotal: 208,
        productDiscount: 67,
        deliveryFee: 25,
        grandTotal: 233,
        deliveryOtp: '7394',
        items: {
          create: [
            {
              productId: appleVar.productId,
              variantId: appleVar.id,
              productName: appleVar.name,
              variantLabel: appleVar.label,
              imageUrl: appleVar.image,
              quantity: 1,
              unitPrice: appleVar.price,
              originalUnitPrice: appleVar.originalPrice,
              requestedWeightGrams: appleVar.weightGrams,
              lineTotal: appleVar.price,
            },
            {
              productId: tomatoVar.productId,
              variantId: tomatoVar.id,
              productName: tomatoVar.name,
              variantLabel: tomatoVar.label,
              imageUrl: tomatoVar.image,
              quantity: 1,
              unitPrice: tomatoVar.price,
              originalUnitPrice: tomatoVar.originalPrice,
              requestedWeightGrams: tomatoVar.weightGrams,
              lineTotal: tomatoVar.price,
            },
          ],
        },
        statusHistory: {
          create: [
            { status: OrderStatus.ORDER_PLACED, note: 'Order placed with COD', actorRole: 'CUSTOMER' },
            { status: OrderStatus.ORDER_ACCEPTED, note: 'Assigned to Guntur Brodipet Hub', actorRole: 'SYSTEM' },
          ],
        },
      },
    });

    // Seed verified review
    await prisma.review.upsert({
      where: { userId_productId: { userId: customerUser.id, productId: appleVar.productId } },
      update: {},
      create: {
        userId: customerUser.id,
        productId: appleVar.productId,
        rating: 5,
        title: 'Crisp & genuinely fresh',
        comment: 'Arrived in 21 minutes in Brodipet and every apple was firm and sweet.',
        isVerifiedPurchase: true,
      },
    });
  }

  console.log('✅ Seed complete.');
  if (GENERATED_SEED_PASSWORD) {
    console.log(`   Generated one-time dev password: ${SEED_DEV_PASSWORD}`);
    console.log('   (Set SEED_DEFAULT_PASSWORD in .env to reuse a chosen local password.)');
  } else {
    console.log('   Dev accounts use SEED_DEFAULT_PASSWORD from your environment.');
  }
  console.log('   - Admin:     admin@freshbasket.dev');
  console.log('   - Warehouse: warehouse@freshbasket.dev');
  console.log('   - Rider:     rider@freshbasket.dev');
  console.log('   - Customer:  customer@freshbasket.dev');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
