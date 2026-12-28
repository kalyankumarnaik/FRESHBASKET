'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  Heart,
  MapPin,
  Menu,
  Search,
  ShoppingBasket,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { FreshBasketLogo } from '@freshbasket/ui/brand';
import { formatINR } from '@freshbasket/ui/utils';
import { apiFetch } from '@/lib/api';
import { useApp } from './providers';

interface Suggestion {
  id: string;
  name: string;
  slug: string;
  categoryName: string;
  imageUrl: string;
  price: number;
}

export function Navbar() {
  const router = useRouter();
  const { user, cities, selectedCity, setSelectedCity, cart, setCartOpen, wishlistIds } = useApp();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const itemCount = cart?.itemCount ?? 0;

  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      apiFetch<Suggestion[]>(`/products/suggestions?q=${encodeURIComponent(query.trim())}`)
        .then((res) => setSuggestions(res.data))
        .catch(() => setSuggestions([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    const trimmed = query.trim();
    router.push(trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : '/products');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2EBE0] bg-white/90 backdrop-blur-lg">
      {/* Top slim bar */}
      <div className="bg-[#218C4B] text-white text-xs py-1.5 px-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <p className="font-medium truncate">
            Direct from partner farms &amp; local markets · Target delivery{' '}
            <span className="font-bold text-[#FFE3B5]">10–30 min</span> in serviceable zones
          </p>
          <div className="hidden sm:flex items-center gap-4 text-white/90 shrink-0">
            <Link href="/subscriptions" className="hover:text-white transition">
              Subscription Baskets
            </Link>
            <Link href="/assistant" className="inline-flex items-center gap-1 hover:text-white transition">
              <Sparkles className="h-3.5 w-3.5" /> AI Basket Helper
            </Link>
          </div>
        </div>
      </div>

      {/* Main Nav */}
      <div className="mx-auto flex max-w-7xl items-center gap-3 md:gap-5 px-4 py-3">
        <button
          type="button"
          className="md:hidden rounded-xl p-2 text-[#202820] hover:bg-[#F1F6EE]"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <Link href="/" className="shrink-0" aria-label="FreshBasket home">
          <FreshBasketLogo showTagline />
        </Link>

        {/* City / Location Selector */}
        <div className="relative hidden lg:block">
          <button
            type="button"
            onClick={() => setCityDropdownOpen((v) => !v)}
            className="flex items-center gap-2 rounded-2xl border border-[#DCE6D9] bg-[#F8FBF6] px-3 py-2 text-left hover:border-[#218C4B]/40 transition"
          >
            <MapPin className="h-4 w-4 text-[#218C4B] shrink-0" />
            <div className="leading-tight">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5C6B5C]">
                Delivering to
              </div>
              <div className="text-xs font-bold text-[#202820] flex items-center gap-1">
                {selectedCity ? selectedCity.name : 'Guntur'}
                <ChevronDown className="h-3.5 w-3.5 text-[#5C6B5C]" />
              </div>
            </div>
          </button>

          <AnimatePresence>
            {cityDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                transition={{ duration: 0.16 }}
                className="absolute left-0 mt-2 w-64 rounded-2xl border border-[#E2EBE0] bg-white p-2 shadow-xl z-50"
              >
                <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C6B5C]">
                  Select Service City
                </div>
                {(cities.length > 0
                  ? cities
                  : [
                      {
                        id: 'gnt',
                        name: 'Guntur',
                        slug: 'guntur',
                        state: 'Andhra Pradesh',
                        isActive: true,
                        minOrderValue: 99,
                        baseDeliveryFee: 25,
                        freeDeliveryAbove: 299,
                        estimatedMinMinutes: 12,
                        estimatedMaxMinutes: 26,
                      },
                      {
                        id: 'vja',
                        name: 'Vijayawada',
                        slug: 'vijayawada',
                        state: 'Andhra Pradesh',
                        isActive: true,
                        minOrderValue: 99,
                        baseDeliveryFee: 29,
                        freeDeliveryAbove: 349,
                        estimatedMinMinutes: 14,
                        estimatedMaxMinutes: 30,
                      },
                    ]
                ).map((city) => (
                  <button
                    key={city.slug}
                    type="button"
                    onClick={() => {
                      setSelectedCity(city);
                      setCityDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                      selectedCity?.slug === city.slug
                        ? 'bg-[#E9F5EC] text-[#218C4B]'
                        : 'hover:bg-[#F8FBF6] text-[#202820]'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold">{city.name}</div>
                      <div className="text-[11px] text-[#5C6B5C]">{city.state}</div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#218C4B]">
                      {city.estimatedMinMinutes}–{city.estimatedMaxMinutes} min
                    </span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Search */}
        <div ref={searchWrapRef} className="relative flex-1 max-w-xl hidden md:block">
          <form onSubmit={submitSearch} className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7A6B]" />
            <input
              type="text"
              value={query}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder="Search apples, Banganapalli mango, spinach, tomatoes..."
              className="w-full rounded-2xl border border-[#DCE6D9] bg-[#F8FBF6] py-2.5 pl-10 pr-4 text-sm text-[#202820] placeholder:text-[#788878] focus:border-[#218C4B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#218C4B]/15 transition"
            />
          </form>

          <AnimatePresence>
            {showSuggestions && suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="absolute left-0 right-0 mt-2 rounded-2xl border border-[#E2EBE0] bg-white p-2 shadow-xl z-50"
              >
                {suggestions.map((item) => (
                  <Link
                    key={item.id}
                    href={`/products/${item.slug}`}
                    onClick={() => setShowSuggestions(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-[#F8FBF6] transition"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-10 w-10 rounded-xl object-cover bg-[#F8FBF6]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-[#202820] truncate">
                        {item.name}
                      </div>
                      <div className="text-xs text-[#5C6B5C]">{item.categoryName}</div>
                    </div>
                    <div className="text-sm font-bold text-[#218C4B]">
                      {formatINR(item.price)}
                    </div>
                  </Link>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Actions */}
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/account?tab=wishlist"
            className="relative hidden sm:inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-[#DCE6D9] bg-white text-[#202820] hover:border-[#218C4B]/40 hover:text-[#218C4B] transition"
            aria-label="Wishlist"
          >
            <Heart className="h-[18px] w-[18px]" />
            {wishlistIds.size > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF9F43] px-1 text-[10px] font-bold text-white">
                {wishlistIds.size}
              </span>
            )}
          </Link>

          <Link
            href={user ? '/account' : '/auth'}
            className="inline-flex h-10 items-center gap-2 rounded-2xl border border-[#DCE6D9] bg-white px-3 text-sm font-semibold text-[#202820] hover:border-[#218C4B]/40 transition"
          >
            <User className="h-4 w-4 text-[#218C4B]" />
            <span className="hidden sm:inline max-w-[96px] truncate">
              {user ? user.fullName.split(' ')[0] : 'Sign In'}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative inline-flex h-10 items-center gap-2 rounded-2xl bg-[#218C4B] px-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#176937] active:scale-95 transition"
            aria-label="Open shopping cart"
          >
            <ShoppingBasket className="h-4 w-4" />
            <span className="hidden sm:inline">
              {cart && cart.subtotal > 0 ? formatINR(cart.subtotal) : 'Cart'}
            </span>
            <motion.span
              key={itemCount}
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 20 }}
              className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF9F43] px-1.5 text-[11px] font-extrabold text-white"
            >
              {itemCount}
            </motion.span>
          </button>
        </div>
      </div>

      {/* Category strip */}
      <nav className="border-t border-[#EDF3EA] bg-[#FCFDFB]">
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto no-scrollbar px-4 py-2 text-xs font-semibold text-[#3C4A3C]">
          {[
            { label: 'All Produce', href: '/products' },
            { label: 'Fresh Fruits', href: '/products?category=fresh-fruits' },
            { label: 'Fresh Vegetables', href: '/products?category=fresh-vegetables' },
            { label: 'Leafy Greens', href: '/products?category=leafy-vegetables' },
            { label: 'Seasonal', href: '/products?category=seasonal-fruits' },
            { label: 'Exotic Fruits', href: '/products?category=exotic-fruits' },
            { label: 'Root Veggies', href: '/products?category=root-vegetables' },
            { label: 'Daily Essentials', href: '/products?category=daily-essentials' },
            { label: 'Combos', href: '/products?category=vegetable-combos' },
            { label: 'Subscriptions', href: '/subscriptions' },
          ].map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="shrink-0 rounded-full px-3 py-1.5 hover:bg-[#E9F5EC] hover:text-[#218C4B] transition"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-[#E2EBE0] bg-white md:hidden"
          >
            <div className="p-4 space-y-3">
              <form onSubmit={submitSearch} className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7A6B]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search fresh produce..."
                  className="w-full rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] py-2 pl-9 pr-3 text-sm"
                />
              </form>
              <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
                <Link
                  href="/products"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl bg-[#F8FBF6] px-3 py-2 text-[#202820]"
                >
                  Shop All
                </Link>
                <Link
                  href="/subscriptions"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl bg-[#F8FBF6] px-3 py-2 text-[#202820]"
                >
                  Subscriptions
                </Link>
                <Link
                  href="/assistant"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl bg-[#E9F5EC] px-3 py-2 text-[#218C4B]"
                >
                  AI Basket Helper
                </Link>
                <Link
                  href={user ? '/account' : '/auth'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl bg-[#F8FBF6] px-3 py-2 text-[#202820]"
                >
                  {user ? 'My Account' : 'Sign In'}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
