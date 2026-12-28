'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  Store,
  Warehouse,
} from 'lucide-react';
import type { FreshnessPassportDTO, ProductCardDTO, ProductVariantDTO } from '@freshbasket/types';
import { formatINR, formatRelativeDate } from '@freshbasket/ui/utils';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/components/providers';
import { ProductCard } from '@/components/product-card';

interface ProductDetailData {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  category: { name: string; slug: string };
  originInfo?: string | null;
  freshnessLabel?: string | null;
  storageInstructions?: string | null;
  rating: number;
  reviewCount: number;
  images: Array<{ id: string; url: string; altText: string }>;
  variants: ProductVariantDTO[];
  freshnessPassport?: FreshnessPassportDTO | null;
  reviews: Array<{
    id: string;
    rating: number;
    title?: string | null;
    comment: string;
    isVerifiedPurchase: boolean;
    authorName: string;
    createdAt: string;
  }>;
  relatedProducts: ProductCardDTO[];
}

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { selectedCity, addToCart, wishlistIds, toggleWishlist, user, toast } = useApp();
  const [data, setData] = useState<ProductDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);

  const load = () => {
    const cityQ = selectedCity ? `?city=${selectedCity.slug}` : '';
    setLoading(true);
    apiFetch<ProductDetailData>(`/products/${slug}${cityQ}`)
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (slug) load();
  }, [slug, selectedCity]);

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !user) {
      toast('Sign in to post a review', 'info');
      return;
    }
    try {
      await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          productId: data.id,
          rating: reviewRating,
          comment: reviewText,
        }),
      });
      setReviewText('');
      toast('Thank you for your honest review!');
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not submit review', 'error');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="fb-card h-96 animate-pulse bg-white/70" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-[#202820]">Product not found</h1>
        <Link href="/products" className="inline-flex items-center gap-2 text-sm font-bold text-[#218C4B]">
          <ArrowLeft className="h-4 w-4" /> Back to catalogue
        </Link>
      </div>
    );
  }

  const variant = data.variants[selectedVariantIdx] ?? data.variants[0];
  const discount =
    variant && variant.originalPrice > variant.price
      ? Math.round(((variant.originalPrice - variant.price) / variant.originalPrice) * 100)
      : 0;
  const wishlisted = wishlistIds.has(data.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-12">
      <Link
        href={`/products?category=${data.category.slug}`}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#218C4B] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> {data.category.name}
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Image Gallery */}
        <div className="lg:col-span-6">
          <div className="fb-card overflow-hidden aspect-square bg-white p-4">
            <img
              src={data.images[0]?.url || '/images/categories/fresh-vegetables.jpg'}
              alt={data.images[0]?.altText || data.name}
              className="h-full w-full object-cover rounded-2xl"
            />
          </div>
        </div>

        {/* Info */}
        <div className="lg:col-span-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-[#E9F5EC] px-3 py-1 text-xs font-bold text-[#218C4B]">
                {data.category.name}
              </span>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#202820]">
                {data.name}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => toggleWishlist(data.id)}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#DCE6D9] bg-white hover:text-red-500 transition"
              aria-label="Save to wishlist"
            >
              <Heart className={`h-5 w-5 ${wishlisted ? 'fill-red-500 text-red-500' : ''}`} />
            </button>
          </div>

          <div className="flex items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3E3] px-2.5 py-1 text-xs font-extrabold text-[#B45309]">
              <Star className="h-3.5 w-3.5 fill-[#FF9F43] text-[#FF9F43]" />
              {data.rating.toFixed(1)}
            </span>
            <span className="text-xs text-[#5C6B5C]">{data.reviewCount} reviews</span>
            {data.freshnessLabel && (
              <span className="text-xs font-semibold text-[#218C4B]">· {data.freshnessLabel}</span>
            )}
          </div>

          <p className="text-sm text-[#4A594A] leading-relaxed">{data.description}</p>

          {/* Price */}
          {variant && (
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-[#202820]">
                {formatINR(variant.price)}
              </span>
              {variant.originalPrice > variant.price && (
                <>
                  <span className="text-lg text-[#7E8E7E] line-through">
                    {formatINR(variant.originalPrice)}
                  </span>
                  <span className="rounded-full bg-[#FF9F43] px-2.5 py-0.5 text-xs font-extrabold text-white">
                    {discount}% OFF
                  </span>
                </>
              )}
              <span className="ml-auto text-xs font-bold text-[#218C4B]">
                {variant.inStock ? `${variant.availableStock} available` : 'Out of stock'}
              </span>
            </div>
          )}

          {/* Variants */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#5C6B5C]">
              Choose pack weight
            </div>
            <div className="flex flex-wrap gap-2">
              {data.variants.map((v, idx) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantIdx(idx)}
                  className={`rounded-2xl border px-4 py-2.5 text-xs font-bold transition ${
                    idx === selectedVariantIdx
                      ? 'border-[#218C4B] bg-[#E9F5EC] text-[#218C4B]'
                      : 'border-[#DCE6D9] bg-white text-[#3C4A3C]'
                  }`}
                >
                  <div>{v.label}</div>
                  <div className="text-[11px] font-extrabold mt-0.5">{formatINR(v.price)}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Quantity + Add */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center rounded-2xl border border-[#DCE6D9] bg-white">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-3 hover:bg-[#F8FBF6] rounded-l-2xl"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-10 text-center text-sm font-extrabold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(variant?.availableStock || 10, q + 1))}
                className="p-3 hover:bg-[#F8FBF6] rounded-r-2xl"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!variant?.inStock}
              onClick={() => variant && addToCart(data.id, variant.id, qty)}
              className="flex-1 rounded-2xl bg-[#218C4B] py-3.5 px-6 text-sm font-extrabold text-white shadow-sm hover:bg-[#176937] disabled:bg-[#D5DDD4] transition"
            >
              {variant?.inStock
                ? `Add to FreshBasket · ${formatINR(variant.price * qty)}`
                : 'Currently Out of Stock'}
            </button>
          </div>

          {/* Verified Freshness Passport */}
          {data.freshnessPassport && (
            <div className="rounded-2xl border border-[#CBE6D2] bg-[#F1FAF3] p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#176937]">
                <ShieldCheck className="h-5 w-5" />
                Verified Freshness Passport
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="flex items-start gap-2">
                  <Store className="h-4 w-4 text-[#218C4B] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[#5C6B5C]">Supplier</div>
                    <div className="font-bold text-[#202820]">{data.freshnessPassport.supplierName}</div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Warehouse className="h-4 w-4 text-[#218C4B] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-[#5C6B5C]">Fulfilment Hub</div>
                    <div className="font-bold text-[#202820]">{data.freshnessPassport.warehouseName}</div>
                  </div>
                </div>
                <div>
                  <div className="text-[#5C6B5C]">Batch Number</div>
                  <div className="font-mono font-bold text-[#202820]">
                    {data.freshnessPassport.batchNumber}
                  </div>
                </div>
                <div>
                  <div className="text-[#5C6B5C]">Inspection Grade</div>
                  <div className="inline-flex items-center gap-1 font-bold text-[#218C4B]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {data.freshnessPassport.qualityStatus}
                  </div>
                </div>
                <div>
                  <div className="text-[#5C6B5C]">Received At Hub</div>
                  <div className="font-bold text-[#202820]">
                    {formatRelativeDate(data.freshnessPassport.receivedAt)}
                  </div>
                </div>
                {data.freshnessPassport.bestBefore && (
                  <div>
                    <div className="text-[#5C6B5C]">Best Before</div>
                    <div className="font-bold text-[#202820]">
                      {formatRelativeDate(data.freshnessPassport.bestBefore)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Storage & Origin */}
          {(data.originInfo || data.storageInstructions) && (
            <div className="fb-card p-4 space-y-2 text-xs text-[#4A594A]">
              {data.originInfo && (
                <div>
                  <strong className="text-[#202820]">Sourcing: </strong>
                  {data.originInfo}
                </div>
              )}
              {data.storageInstructions && (
                <div>
                  <strong className="text-[#202820]">Storage tip: </strong>
                  {data.storageInstructions}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Reviews */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 fb-card p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[#202820]">Write a Review</h2>
          <form onSubmit={submitReview} className="space-y-3">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={`h-6 w-6 ${
                      star <= reviewRating ? 'fill-[#FF9F43] text-[#FF9F43]' : 'text-[#CBD5CB]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              required
              minLength={6}
              rows={3}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="How was the freshness, packing, and delivery?"
              className="w-full rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] p-3 text-sm focus:border-[#218C4B] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#218C4B] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#176937]"
            >
              Submit Review
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-lg font-extrabold text-[#202820]">
            Customer Reviews ({data.reviews.length})
          </h2>
          {data.reviews.length === 0 ? (
            <div className="fb-card p-6 text-sm text-[#5C6B5C]">
              No reviews yet — be the first to share your experience.
            </div>
          ) : (
            data.reviews.map((rev) => (
              <div key={rev.id} className="fb-card p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#202820]">{rev.authorName}</span>
                  <span className="text-[11px] text-[#6B7A6B]">
                    {formatRelativeDate(rev.createdAt)}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-[#FF9F43] text-[#FF9F43]" />
                  ))}
                  {rev.isVerifiedPurchase && (
                    <span className="ml-2 text-[10px] font-bold text-[#218C4B]">
                      Verified Order
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#4A594A] leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related */}
      {data.relatedProducts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-[#202820]">You May Also Like</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {data.relatedProducts.map((rp) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
