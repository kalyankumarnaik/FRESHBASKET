# Image & Visual Asset Management Guide

## Directory Layout
Static local storefront assets live under `apps/customer-web/public/images/`:
```
images/
├── hero/         # Hero harvest & farm story editorial imagery
├── banners/      # Promotional mid-page banners (mango, leafy greens)
├── baskets/      # Curated subscription basket photography
├── categories/   # 10 category tile images
└── products/     # Individual produce studio shots (1:1 aspect ratio)
```

## Current Asset Inventory
- **13 unique original studio photographs** generated with consistent pale `#F8FBF6` backgrounds, natural contact shadows, and zero watermarks/text:
  - Hero/Editorial: `hero-harvest.jpg`, `farm-story.jpg`
  - Baskets: `daily-fruit-basket.jpg`, `weekly-veg-basket.jpg`, `salad-basket.jpg`
  - Individual Produce: `apples.jpg`, `oranges.jpg`, `pomegranate.jpg`, `grapes.jpg`, `mangoes.jpg`, `avocado.jpg`, `tomatoes.jpg`, `chillies.jpg`
- Secondary SKUs currently map in `prisma/seed.ts` to the closest verified local basket or category photo so **zero URLs return 404**.

## Before Production Launch
1. Replace shared fallback photos on secondary SKUs (bananas, okra, broccoli, spinach, onions, potatoes, carrots, coriander, mint, cucumber, cauliflower, brinjal, beans, papaya, guava, dragon fruit, kiwi, strawberries, watermelon, beetroot, lemons, ginger, garlic) with unique licensed Unsplash/Pexels or original studio photos.
2. Upload production images to **Cloudinary** (configured via `CLOUDINARY_*` env vars) and store CDN URLs inside the `ProductImage`, `ProductCategory`, `PromotionalBanner`, and `SubscriptionPlan` tables rather than hardcoding URLs in components.
3. Keep product images at `1:1` square (`800×800` recommended, WebP/AVIF delivered via Cloudinary auto-format) and provide descriptive `altText`.
4. Honor Unsplash/Pexels/original asset licensing and attribution requirements where applicable.
