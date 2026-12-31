import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface ProductQueryParams {
  search?: string;
  category?: string;
  citySlug?: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  featured?: boolean;
  bestSeller?: boolean;
  seasonal?: boolean;
  dealOfDay?: boolean;
  organic?: boolean;
  sort?: 'popular' | 'price_asc' | 'price_desc' | 'discount' | 'newest';
  page?: number;
  limit?: number;
}

/**
 * Read-only storefront catalogue service aggregating city-scoped warehouse
 * batch stock, discount calculations, search suggestions, and verified
 * Freshness Passport batch details.
 */
@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  /** Returns active product categories in display order with active SKU counts. */
  async listCategories() {
    return this.prisma.productCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: { select: { products: { where: { isActive: true } } } },
      },
    });
  }

  async listBanners(placement?: string) {
    return this.prisma.promotionalBanner.findMany({
      where: { isActive: true, ...(placement ? { placement } : {}) },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getSuggestions(q: string) {
    if (!q || q.trim().length < 2) return [];
    const term = q.trim();
    const products = await this.prisma.product.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { shortDescription: { contains: term, mode: 'insensitive' } },
          { category: { name: { contains: term, mode: 'insensitive' } } },
        ],
      },
      take: 8,
      include: {
        category: { select: { name: true, slug: true } },
        images: { where: { isPrimary: true }, take: 1 },
        variants: { where: { isActive: true }, orderBy: { sortOrder: 'asc' }, take: 1 },
      },
    });
    return products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      categoryName: p.category.name,
      imageUrl: p.images[0]?.url ?? '/images/categories/fresh-vegetables.jpg',
      price: Number(p.variants[0]?.price ?? 0),
    }));
  }

  async listProducts(query: ProductQueryParams) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 20));
    const skip = (page - 1) * limit;

    let cityWarehouseIds: string[] | undefined;
    if (query.citySlug) {
      const city = await this.prisma.city.findUnique({
        where: { slug: query.citySlug },
        include: { warehouses: { where: { isActive: true }, select: { id: true } } },
      });
      if (city) {
        cityWarehouseIds = city.warehouses.map((w) => w.id);
      }
    }

    const where: Prisma.ProductWhereInput = { isActive: true };
    if (query.search) {
      const term = query.search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { shortDescription: { contains: term, mode: 'insensitive' } },
        { category: { name: { contains: term, mode: 'insensitive' } } },
      ];
    }
    if (query.category) {
      where.category = { slug: query.category };
    }
    if (query.featured) where.isFeatured = true;
    if (query.bestSeller) where.isBestSeller = true;
    if (query.seasonal) where.isSeasonal = true;
    if (query.dealOfDay) where.isDealOfDay = true;
    if (query.organic) where.isOrganic = true;

    const products = await this.prisma.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        variants: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          include: {
            inventoryBatches: {
              where: {
                isActive: true,
                ...(cityWarehouseIds ? { warehouseId: { in: cityWarehouseIds } } : {}),
              },
              select: { availableQty: true },
            },
          },
        },
      },
      orderBy:
        query.sort === 'newest'
          ? { createdAt: 'desc' }
          : { reviewCount: 'desc' },
    });

    let mapped = products.map((p) => {
      const variants = p.variants.map((v) => {
        const availableStock = v.inventoryBatches.reduce((sum, b) => sum + b.availableQty, 0);
        return {
          id: v.id,
          label: v.label,
          weightGrams: v.weightGrams,
          price: Number(v.price),
          originalPrice: Number(v.originalPrice),
          sku: v.sku,
          isWeightedProduce: v.isWeightedProduce,
          availableStock,
          inStock: availableStock > 0,
        };
      });

      const primaryVar = variants[0];
      const minPrice = primaryVar?.price ?? 0;
      const originalPrice = primaryVar?.originalPrice ?? minPrice;
      const discountPercent =
        originalPrice > minPrice ? Math.round(((originalPrice - minPrice) / originalPrice) * 100) : 0;

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        shortDescription: p.shortDescription,
        categoryId: p.category.id,
        categoryName: p.category.name,
        categorySlug: p.category.slug,
        primaryImage: p.images[0]?.url ?? '/images/categories/fresh-vegetables.jpg',
        primaryImageAlt: p.images[0]?.altText ?? p.name,
        minPrice,
        originalPrice,
        discountPercent,
        rating: Number(p.averageRating),
        reviewCount: p.reviewCount,
        isFeatured: p.isFeatured,
        isBestSeller: p.isBestSeller,
        isSeasonal: p.isSeasonal,
        isDealOfDay: p.isDealOfDay,
        isOrganic: p.isOrganic,
        freshnessLabel: p.freshnessLabel,
        originInfo: p.originInfo,
        inStock: variants.some((v) => v.inStock),
        variants,
      };
    });

    if (query.minPrice !== undefined) {
      mapped = mapped.filter((p) => p.minPrice >= query.minPrice!);
    }
    if (query.maxPrice !== undefined) {
      mapped = mapped.filter((p) => p.minPrice <= query.maxPrice!);
    }
    if (query.inStockOnly) {
      mapped = mapped.filter((p) => p.inStock);
    }

    if (query.sort === 'price_asc') mapped.sort((a, b) => a.minPrice - b.minPrice);
    if (query.sort === 'price_desc') mapped.sort((a, b) => b.minPrice - a.minPrice);
    if (query.sort === 'discount') mapped.sort((a, b) => b.discountPercent - a.discountPercent);
    if (query.sort === 'popular') mapped.sort((a, b) => b.reviewCount - a.reviewCount);

    const total = mapped.length;
    const paged = mapped.slice(skip, skip + limit);

    return {
      success: true,
      data: paged,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getProductBySlug(slug: string, citySlug?: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        reviews: {
          orderBy: { createdAt: 'desc' },
          take: 15,
          include: { user: { select: { fullName: true } } },
        },
        variants: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          include: {
            inventoryBatches: {
              where: {
                isActive: true,
                availableQty: { gt: 0 },
                ...(citySlug ? { warehouse: { city: { slug: citySlug } } } : {}),
              },
              orderBy: [{ expiryDate: 'asc' }, { receivedAt: 'asc' }],
              include: {
                supplier: { select: { name: true, location: true } },
                warehouse: { include: { city: { select: { name: true } } } },
              },
            },
          },
        },
      },
    });

    if (!product || !product.isActive) {
      throw new NotFoundException('Product not found');
    }

    const firstBatch = product.variants.flatMap((v) => v.inventoryBatches)[0];
    const freshnessPassport = firstBatch
      ? {
          batchNumber: firstBatch.batchNumber,
          supplierName: firstBatch.supplier?.name ?? 'Direct FreshBasket Procurement',
          procuredAt: firstBatch.procuredAt.toISOString(),
          receivedAt: firstBatch.receivedAt.toISOString(),
          inspectedAt: firstBatch.inspectedAt?.toISOString() ?? null,
          qualityStatus: firstBatch.qualityStatus,
          warehouseName: firstBatch.warehouse.name,
          cityName: firstBatch.warehouse.city.name,
          freshnessNotes: firstBatch.freshnessNotes,
          bestBefore: firstBatch.expiryDate?.toISOString() ?? null,
        }
      : null;

    const related = await this.listProducts({
      category: product.category.slug,
      citySlug,
      limit: 5,
    });

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      shortDescription: product.shortDescription,
      description: product.description,
      category: product.category,
      originInfo: product.originInfo,
      freshnessLabel: product.freshnessLabel,
      storageInstructions: product.storageInstructions,
      nutritionInfo: product.nutritionInfo,
      isOrganic: product.isOrganic,
      isSeasonal: product.isSeasonal,
      isDealOfDay: product.isDealOfDay,
      rating: Number(product.averageRating),
      reviewCount: product.reviewCount,
      images: product.images,
      variants: product.variants.map((v) => {
        const availableStock = v.inventoryBatches.reduce((sum, b) => sum + b.availableQty, 0);
        return {
          id: v.id,
          sku: v.sku,
          label: v.label,
          weightGrams: v.weightGrams,
          price: Number(v.price),
          originalPrice: Number(v.originalPrice),
          isWeightedProduce: v.isWeightedProduce,
          availableStock,
          inStock: availableStock > 0,
        };
      }),
      freshnessPassport,
      reviews: product.reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        isVerifiedPurchase: r.isVerifiedPurchase,
        authorName: r.user.fullName,
        createdAt: r.createdAt.toISOString(),
      })),
      relatedProducts: related.data.filter((rp) => rp.id !== product.id).slice(0, 4),
    };
  }
}
