'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  Leaf,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import type { ProductCardDTO } from '@freshbasket/types';
import {
  AnimatedCounter,
  FadeIn,
  FloatingElement,
  SlideUp,
  StaggerContainer,
  StaggerItem,
} from '@freshbasket/ui/motion';
import { formatINR } from '@freshbasket/ui/utils';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/components/providers';
import { ProductCard } from '@/components/product-card';
import { FarmJourney } from '@/components/farm-journey';

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  description?: string | null;
  _count?: { products: number };
}

interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  frequency: string;
  price: number;
  originalPrice: number;
  itemsSummary: string[];
}

const CUSTOMER_REVIEWS = [
  {
    name: 'Lakshmi Prasad',
    city: 'Brodipet, Guntur',
    quote:
      'Morning palak and coriander arrive genuinely crisp without soggy leaves. The Freshness Passport lot date gives real peace of mind.',
    rating: 5,
  },
  {
    name: 'Sai Kiran M.',
    city: 'Benz Circle, Vijayawada',
    quote:
      'Ordered tomatoes, onions, okra, and Banganapalli mangoes at 7 PM and had the sealed crate at our door in 19 minutes.',
    rating: 5,
  },
  {
    name: 'Deepthi Reddy',
    city: 'Lakshmipuram, Guntur',
    quote:
      'The weekly vegetable basket saves me planning every Sunday. Quality feels hand-picked rather than rushed off a supermarket shelf.',
    rating: 5,
  },
];

export default function HomePage() {
  const { selectedCity } = useApp();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [deals, setDeals] = useState<ProductCardDTO[]>([]);
  const [fruits, setFruits] = useState<ProductCardDTO[]>([]);
  const [veggies, setVeggies] = useState<ProductCardDTO[]>([]);
  const [seasonal, setSeasonal] = useState<ProductCardDTO[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cityQ = selectedCity ? `&city=${selectedCity.slug}` : '';
    Promise.allSettled([
      apiFetch<CategoryItem[]>('/categories'),
      apiFetch<ProductCardDTO[]>(`/products?dealOfDay=true&limit=8${cityQ}`),
      apiFetch<ProductCardDTO[]>(`/products?category=fresh-fruits&limit=8${cityQ}`),
      apiFetch<ProductCardDTO[]>(`/products?category=fresh-vegetables&limit=8${cityQ}`),
      apiFetch<ProductCardDTO[]>(`/products?seasonal=true&limit=4${cityQ}`),
      apiFetch<SubscriptionPlan[]>('/subscriptions/plans'),
    ])
      .then(([catRes, dealRes, fruitRes, vegRes, seaRes, planRes]) => {
        if (catRes.status === 'fulfilled') setCategories(catRes.value.data);
        if (dealRes.status === 'fulfilled') setDeals(dealRes.value.data);
        if (fruitRes.status === 'fulfilled') setFruits(fruitRes.value.data);
        if (vegRes.status === 'fulfilled') setVeggies(vegRes.value.data);
        if (seaRes.status === 'fulfilled') setSeasonal(seaRes.value.data);
        if (planRes.status === 'fulfilled') setPlans(planRes.value.data);
      })
      .finally(() => setLoading(false));
  }, [selectedCity]);

  return (
    <div className="overflow-x-hidden">
      {/* HERO SECTION */}
      <section className="relative mx-auto max-w-7xl px-4 pt-6 pb-12">
        <div className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-[#174A2D] via-[#218C4B] to-[#3AA35A] text-white shadow-xl">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#8BC34A]/25 blur-3xl pointer-events-none" />
          <div className="absolute -left-16 -bottom-16 h-64 w-64 rounded-full bg-[#FF9F43]/20 blur-3xl pointer-events-none" />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-7 md:p-12 lg:p-14">
            <div className="lg:col-span-6 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold backdrop-blur-md ring-1 ring-white/25"
              >
                <Zap className="h-3.5 w-3.5 text-[#FFD28A]" />
                <span>
                  Serving {selectedCity?.name ?? 'Guntur & Vijayawada'} · Target 10–30 min delivery
                </span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08 }}
                className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.07]"
              >
                Fresh from Farm.
                <br />
                <span className="text-[#D4F596]">Fast to Home.</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.16 }}
                className="max-w-lg text-sm sm:text-base text-white/88 leading-relaxed"
              >
                Hand-graded fruits, crisp leafy greens, and daily essentials owned and inspected at
                our local fulfilment hubs — delivered straight to your kitchen.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.24 }}
                className="flex flex-wrap items-center gap-3 pt-1"
              >
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#FF9F43] px-6 py-3.5 text-sm font-extrabold text-[#1E241E] shadow-lg shadow-black/15 hover:bg-[#ffae5e] active:scale-95 transition"
                >
                  Shop Fresh Produce
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/assistant"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white/15 px-5 py-3.5 text-sm font-bold text-white ring-1 ring-white/30 hover:bg-white/25 transition"
                >
                  <Sparkles className="h-4 w-4 text-[#D4F596]" />
                  Plan with AI Helper
                </Link>
              </motion.div>

              <div className="flex flex-wrap items-center gap-6 pt-3 text-xs font-semibold text-white/85">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#D4F596]" />
                  Freshness Passport
                </div>
                <div className="flex items-center gap-1.5">
                  <PackageCheck className="h-4 w-4 text-[#D4F596]" />
                  Zero External Sellers
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#D4F596]" />
                  Morning Graded Lots
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="relative aspect-[16/11] w-full overflow-hidden rounded-[1.75rem] shadow-2xl ring-1 ring-white/25"
              >
                <img
                  src="/images/hero/hero-harvest.jpg"
                  alt="Abundant basket of freshly harvested fruits and vegetables from FreshBasket"
                  className="h-full w-full object-cover"
                />
              </motion.div>

              <FloatingElement
                distance={10}
                duration={4.5}
                className="hidden sm:flex absolute -left-5 bottom-6 items-center gap-2.5 rounded-2xl bg-white px-4 py-3 text-[#202820] shadow-xl border border-[#E2EBE0]"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E9F5EC] text-[#218C4B]">
                  <Leaf className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-extrabold">Grade-A Checked</div>
                  <div className="text-[11px] text-[#5C6B5C]">Every morning lot</div>
                </div>
              </FloatingElement>

              <FloatingElement
                distance={8}
                duration={5.2}
                delay={0.6}
                className="hidden sm:flex absolute -right-3 top-6 items-center gap-2.5 rounded-2xl bg-white px-4 py-3 text-[#202820] shadow-xl border border-[#E2EBE0]"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF3E3] text-[#D97706]">
                  <Truck className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-extrabold">10–30 min ETA</div>
                  <div className="text-[11px] text-[#5C6B5C]">Guntur &amp; Vijayawada</div>
                </div>
              </FloatingElement>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST STATS STRIP */}
      <FadeIn className="mx-auto max-w-7xl px-4 pb-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { value: 2, suffix: ' Cities', label: 'Guntur & Vijayawada Launch Hubs' },
            { value: 36, suffix: '+', label: 'Curated Fresh Produce SKUs' },
            { value: 100, suffix: '%', label: 'Owned & Inspected Inventory' },
            { value: 30, prefix: '10–', suffix: ' min', label: 'Target Express Delivery Window' },
          ].map((stat) => (
            <div key={stat.label} className="fb-card px-5 py-4 text-center">
              <div className="text-2xl font-extrabold text-[#218C4B]">
                <AnimatedCounter
                  value={stat.value}
                  prefix={stat.prefix}
                  suffix={stat.suffix}
                />
              </div>
              <div className="mt-1 text-xs font-medium text-[#5C6B5C]">{stat.label}</div>
            </div>
          ))}
        </div>
      </FadeIn>

      {/* CATEGORIES GRID */}
      <section className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#202820]">
              Shop by Category
            </h2>
            <p className="text-sm text-[#5C6B5C]">
              Direct farm produce neatly sorted for daily cooking and healthy snacking.
            </p>
          </div>
          <Link
            href="/products"
            className="text-sm font-bold text-[#218C4B] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <StaggerContainer className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
          {categories.map((cat) => (
            <StaggerItem key={cat.id}>
              <Link
                href={`/products?category=${cat.slug}`}
                className="group fb-card fb-card-hover flex flex-col items-center p-4 text-center gap-3 h-full"
              >
                <div className="h-20 w-20 overflow-hidden rounded-2xl bg-[#F2F8F0] ring-1 ring-[#E2EBE0]">
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-extrabold text-[#202820] group-hover:text-[#218C4B] transition">
                    {cat.name}
                  </div>
                  {cat._count && (
                    <div className="text-[11px] text-[#6B7A6B]">
                      {cat._count.products} items
                    </div>
                  )}
                </div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </section>

      {/* TODAY'S DEALS */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF3E3] px-3 py-1 text-xs font-bold text-[#D97706]">
              Today&apos;s Value Picks
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#202820]">
              Fresh Deals of the Day
            </h2>
          </div>
          <Link
            href="/products?dealOfDay=true"
            className="text-sm font-bold text-[#218C4B] hover:underline inline-flex items-center gap-1"
          >
            All deals <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((k) => (
              <div key={k} className="fb-card h-80 animate-pulse bg-white/70" />
            ))}
          </div>
        ) : deals.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {deals.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="fb-card p-8 text-center text-sm text-[#5C6B5C]">
            Start the FreshBasket API server &amp; PostgreSQL database to load live inventory deals.
          </div>
        )}
      </section>

      {/* PROMO BANNERS */}
      <SlideUp className="mx-auto max-w-7xl px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Link
            href="/products?category=seasonal-fruits"
            className="group relative overflow-hidden rounded-[2rem] min-h-[240px] flex items-end p-7 text-white shadow-md"
          >
            <img
              src="/images/banners/mango-banner.jpg"
              alt="Seasonal golden Banganapalli mangoes"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
            <div className="relative space-y-1.5">
              <span className="inline-block rounded-full bg-[#FF9F43] px-2.5 py-0.5 text-[11px] font-extrabold text-[#202820]">
                Seasonal Special
              </span>
              <h3 className="text-2xl font-extrabold">Andhra Mango Harvest</h3>
              <p className="text-xs text-white/85">
                Hand-graded Banganapalli lots delivered fresh from local hubs.
              </p>
            </div>
          </Link>

          <Link
            href="/products?category=leafy-vegetables"
            className="group relative overflow-hidden rounded-[2rem] min-h-[240px] flex items-end p-7 text-white shadow-md"
          >
            <img
              src="/images/banners/leafy-banner.jpg"
              alt="Crisp hydro-cooled leafy greens"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#123820]/85 via-[#123820]/35 to-transparent" />
            <div className="relative space-y-1.5">
              <span className="inline-block rounded-full bg-[#8BC34A] px-2.5 py-0.5 text-[11px] font-extrabold text-[#16301D]">
                Morning Harvest
              </span>
              <h3 className="text-2xl font-extrabold">Crisp Leafy Greens</h3>
              <p className="text-xs text-white/85">
                Hydro-cooled spinach, coriander, and pudina trimmed daily.
              </p>
            </div>
          </Link>
        </div>
      </SlideUp>

      {/* BEST-SELLING FRUITS */}
      {fruits.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#202820]">
                Best-Selling Fruits
              </h2>
              <p className="text-sm text-[#5C6B5C]">
                Sweet, juicy favourites kept cold until your order is packed.
              </p>
            </div>
            <Link
              href="/products?category=fresh-fruits"
              className="text-sm font-bold text-[#218C4B] hover:underline inline-flex items-center gap-1"
            >
              See all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {fruits.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* FRESH VEGETABLES */}
      {veggies.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#202820]">
                Fresh Vegetables
              </h2>
              <p className="text-sm text-[#5C6B5C]">
                Daily cooking staples weighed and graded for freshness.
              </p>
            </div>
            <Link
              href="/products?category=fresh-vegetables"
              className="text-sm font-bold text-[#218C4B] hover:underline inline-flex items-center gap-1"
            >
              See all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {veggies.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* SUBSCRIPTION BASKETS */}
      {plans.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-block rounded-full bg-[#E9F5EC] px-3 py-1 text-xs font-bold text-[#218C4B]">
                Auto-Replenish Freshness
              </span>
              <h2 className="mt-2 text-2xl md:text-3xl font-extrabold tracking-tight text-[#202820]">
                Curated Subscription Baskets
              </h2>
            </div>
            <Link
              href="/subscriptions"
              className="text-sm font-bold text-[#218C4B] hover:underline inline-flex items-center gap-1"
            >
              Manage subscriptions <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {plans.map((plan) => (
              <div key={plan.id} className="fb-card fb-card-hover overflow-hidden flex flex-col">
                <div className="aspect-square overflow-hidden bg-[#F8FBF6]">
                  <img
                    src={plan.imageUrl}
                    alt={plan.name}
                    className="h-full w-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-4 flex flex-1 flex-col gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#218C4B]">
                    {plan.frequency.replace('_', ' ')}
                  </span>
                  <h3 className="text-base font-extrabold text-[#202820]">{plan.name}</h3>
                  <p className="text-xs text-[#5C6B5C] line-clamp-2">{plan.description}</p>
                  <div className="mt-auto pt-3 flex items-center justify-between">
                    <div>
                      <span className="text-lg font-extrabold text-[#202820]">
                        {formatINR(plan.price)}
                      </span>
                      <span className="ml-1.5 text-xs text-[#7E8E7E] line-through">
                        {formatINR(plan.originalPrice)}
                      </span>
                    </div>
                    <Link
                      href="/subscriptions"
                      className="rounded-xl bg-[#218C4B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#176937] transition"
                    >
                      Explore
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FARM-TO-HOME JOURNEY */}
      <FarmJourney />

      {/* FRESHNESS PASSPORT + FARM STORY */}
      <section className="mx-auto max-w-7xl px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-[2rem] border border-[#DCE6D9] bg-white p-6 md:p-10">
          <div className="lg:col-span-6 overflow-hidden rounded-[1.5rem] aspect-[4/3]">
            <img
              src="/images/hero/farm-story.jpg"
              alt="Morning harvested vegetables packed neatly in wooden crates"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F5EC] px-3 py-1 text-xs font-bold text-[#218C4B]">
              <ShieldCheck className="h-4 w-4" /> Freshness Passport
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#202820]">
              Know where your batch came from — honestly.
            </h2>
            <p className="text-sm text-[#5C6B5C] leading-relaxed">
              Every product detail page displays live verified batch details directly from our
              PostgreSQL inventory ledger: supplier name, procurement timestamp, hub inspection
              grade, and local fulfilment hub. No fabricated farm certificates or inflated claims.
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-[#F8FBF6] p-3.5 border border-[#E6EEE4]">
                <div className="font-extrabold text-[#202820]">FEFO Batch Rotation</div>
                <div className="text-[#5C6B5C] mt-0.5">
                  First-Expired-First-Out picking keeps waste low and quality crisp.
                </div>
              </div>
              <div className="rounded-2xl bg-[#F8FBF6] p-3.5 border border-[#E6EEE4]">
                <div className="font-extrabold text-[#202820]">Reusable Crates</div>
                <div className="text-[#5C6B5C] mt-0.5">
                  Transit crates reduce single-use cardboard in hub operations.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SEASONAL PICKS */}
      {seasonal.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#202820] mb-6">
            Seasonal Produce Picks
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {seasonal.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* CUSTOMER REVIEWS */}
      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="text-center max-w-xl mx-auto mb-8">
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#202820]">
            Loved by kitchens in Guntur &amp; Vijayawada
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {CUSTOMER_REVIEWS.map((rev) => (
            <div key={rev.name} className="fb-card p-6 flex flex-col gap-3">
              <div className="flex gap-1">
                {Array.from({ length: rev.rating }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-[#FF9F43] text-[#FF9F43]" />
                ))}
              </div>
              <p className="text-sm text-[#354235] leading-relaxed">&ldquo;{rev.quote}&rdquo;</p>
              <div className="mt-auto pt-2 border-t border-[#EDF3EA]">
                <div className="text-xs font-extrabold text-[#202820]">{rev.name}</div>
                <div className="text-[11px] text-[#6B7A6B]">{rev.city}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
