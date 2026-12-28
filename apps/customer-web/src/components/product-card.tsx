'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Check, Heart, Plus, Star } from 'lucide-react';
import type { ProductCardDTO } from '@freshbasket/types';
import { CartButtonMotion, ProductCardMotion } from '@freshbasket/ui/motion';
import { formatINR } from '@freshbasket/ui/utils';
import { useApp } from './providers';

export function ProductCard({ product }: { product: ProductCardDTO }) {
  const { addToCart, wishlistIds, toggleWishlist } = useApp();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const variant = product.variants[selectedIdx] ?? product.variants[0];
  const discount =
    variant && variant.originalPrice > variant.price
      ? Math.round(((variant.originalPrice - variant.price) / variant.originalPrice) * 100)
      : product.discountPercent;
  const wishlisted = wishlistIds.has(product.id);

  const handleAdd = async () => {
    if (!variant || adding || !variant.inStock) return;
    setAdding(true);
    const ok = await addToCart(product.id, variant.id, 1);
    setAdding(false);
    if (ok) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1200);
    }
  };

  return (
    <ProductCardMotion className="fb-card fb-card-hover flex flex-col overflow-hidden h-full">
      <div className="relative aspect-square overflow-hidden bg-[#F8FBF6]">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <img
            src={product.primaryImage}
            alt={product.primaryImageAlt || product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out hover:scale-105"
          />
        </Link>

        {discount > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-[#FF9F43] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-xs">
            {discount}% OFF
          </span>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.78 }}
          onClick={() => toggleWishlist(product.id)}
          aria-label="Toggle wishlist"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#4A594A] shadow-sm backdrop-blur-xs hover:text-red-500 transition"
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-red-500 text-red-500' : ''}`} />
        </motion.button>

        {product.isOrganic && (
          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-[#218C4B]/90 px-2 py-0.5 text-[10px] font-bold text-white">
            Low-Residue Lot
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3.5 gap-2">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#5C6B5C]">
          <span className="font-semibold text-[#218C4B] truncate">{product.categoryName}</span>
          <span className="inline-flex items-center gap-0.5 font-bold text-[#202820] shrink-0">
            <Star className="h-3 w-3 fill-[#FF9F43] text-[#FF9F43]" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="text-sm font-extrabold text-[#202820] leading-snug hover:text-[#218C4B] line-clamp-1"
        >
          {product.name}
        </Link>

        {product.freshnessLabel && (
          <p className="text-[11px] text-[#5C6B5C] line-clamp-1">{product.freshnessLabel}</p>
        )}

        {/* Weight variant selector */}
        {product.variants.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {product.variants.slice(0, 2).map((v, idx) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold border transition ${
                  idx === selectedIdx
                    ? 'border-[#218C4B] bg-[#E9F5EC] text-[#218C4B]'
                    : 'border-[#E2EBE0] bg-[#F8FBF6] text-[#4A594A] hover:border-[#218C4B]/40'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}

        {/* Price + Add CTA */}
        <div className="mt-auto pt-2 flex items-center justify-between gap-2">
          <div>
            <div className="text-base font-extrabold text-[#202820]">
              {formatINR(variant?.price ?? product.minPrice)}
            </div>
            {(variant?.originalPrice ?? product.originalPrice) >
              (variant?.price ?? product.minPrice) && (
              <div className="text-[11px] text-[#7F8E7F] line-through">
                {formatINR(variant?.originalPrice ?? product.originalPrice)}
              </div>
            )}
          </div>

          <CartButtonMotion
            onClick={handleAdd}
            disabled={!variant?.inStock || adding}
            ariaLabel={`Add ${product.name} to cart`}
            className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-extrabold transition shadow-xs ${
              !variant?.inStock
                ? 'bg-[#EAEFEA] text-[#889688] cursor-not-allowed'
                : justAdded
                  ? 'bg-[#8BC34A] text-white'
                  : 'bg-[#218C4B] text-white hover:bg-[#176937]'
            }`}
          >
            {!variant?.inStock ? (
              'Out'
            ) : justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" /> Added
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" /> Add
              </>
            )}
          </CartButtonMotion>
        </div>
      </div>
    </ProductCardMotion>
  );
}
