'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { SlidersHorizontal, Search } from 'lucide-react';
import type { ProductCardDTO } from '@freshbasket/types';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/components/providers';
import { ProductCard } from '@/components/product-card';

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
}

function ProductsContent() {
  const params = useSearchParams();
  const router = useRouter();
  const { selectedCity } = useApp();

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductCardDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(params.get('search') || '');
  const [category, setCategory] = useState(params.get('category') || '');
  const [sort, setSort] = useState(params.get('sort') || 'popular');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(400);

  useEffect(() => {
    setCategory(params.get('category') || '');
    setSearch(params.get('search') || '');
  }, [params]);

  useEffect(() => {
    apiFetch<CategoryItem[]>('/categories')
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (search.trim()) qs.set('search', search.trim());
    if (category) qs.set('category', category);
    if (selectedCity) qs.set('city', selectedCity.slug);
    if (sort) qs.set('sort', sort);
    if (inStockOnly) qs.set('inStock', 'true');
    if (maxPrice < 400) qs.set('maxPrice', String(maxPrice));
    if (params.get('dealOfDay') === 'true') qs.set('dealOfDay', 'true');
    qs.set('limit', '50');

    apiFetch<ProductCardDTO[]>(`/products?${qs.toString()}`)
      .then((res) => setProducts(res.data))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [search, category, selectedCity, sort, inStockOnly, maxPrice, params]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#202820]">
            {category
              ? categories.find((c) => c.slug === category)?.name || 'Fresh Produce'
              : search
                ? `Results for "${search}"`
                : 'All Fresh Produce'}
          </h1>
          <p className="text-sm text-[#5C6B5C]">
            {products.length} fresh items available{' '}
            {selectedCity ? `in ${selectedCity.name}` : 'at FreshBasket'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7A6B]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name..."
              className="rounded-xl border border-[#DCE6D9] bg-white py-2 pl-9 pr-3 text-sm focus:border-[#218C4B] focus:outline-none"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-[#DCE6D9] bg-white px-3 py-2 text-sm font-semibold text-[#202820]"
          >
            <option value="popular">Sort: Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Biggest Discount</option>
            <option value="newest">Newest Arrival</option>
          </select>
        </div>
      </div>

      {/* Filters bar */}
      <div className="fb-card p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setCategory('');
              router.push('/products');
            }}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              !category
                ? 'bg-[#218C4B] text-white'
                : 'bg-[#F8FBF6] text-[#3C4A3C] border border-[#E2EBE0]'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.slug);
                router.push(`/products?category=${cat.slug}`);
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                category === cat.slug
                  ? 'bg-[#218C4B] text-white'
                  : 'bg-[#F8FBF6] text-[#3C4A3C] border border-[#E2EBE0] hover:border-[#218C4B]/40'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold text-[#3C4A3C]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#218C4B]"
            />
            In Stock Only
          </label>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#218C4B]" />
            <span>Max ₹{maxPrice}</span>
            <input
              type="range"
              min={30}
              max={400}
              step={10}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-24 accent-[#218C4B]"
            />
          </div>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((k) => (
            <div key={k} className="fb-card h-80 animate-pulse bg-white/70" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="fb-card p-12 text-center space-y-2">
          <h3 className="text-lg font-extrabold text-[#202820]">No matching produce found</h3>
          <p className="text-sm text-[#5C6B5C]">
            Try clearing filters or searching for another fruit or vegetable.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#5C6B5C]">Loading catalogue...</div>}>
      <ProductsContent />
    </Suspense>
  );
}
