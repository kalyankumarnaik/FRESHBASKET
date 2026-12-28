'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { AuthUser, CartSummaryDTO, CitySummary } from '@freshbasket/types';
import { apiFetch, clearStoredTokens, getStoredToken, setStoredTokens } from '@/lib/api';

interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  cities: CitySummary[];
  selectedCity: CitySummary | null;
  setSelectedCity: (city: CitySummary) => void;
  cart: CartSummaryDTO | null;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  addToCart: (productId: string, variantId: string, quantity?: number) => Promise<boolean>;
  updateCartItem: (itemId: string, quantity: number) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (input: { fullName: string; email: string; phone?: string; password: string }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  toast: (message: string, tone?: ToastMessage['tone']) => void;
  wishlistIds: Set<string>;
  toggleWishlist: (productId: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }),
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cities, setCities] = useState<CitySummary[]>([]);
  const [selectedCity, setSelectedCityState] = useState<CitySummary | null>(null);
  const [cart, setCart] = useState<CartSummaryDTO | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback((message: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const refreshCart = useCallback(async () => {
    if (!getStoredToken()) {
      setCart(null);
      return;
    }
    try {
      const cityParam = selectedCity ? `?city=${selectedCity.slug}` : '';
      const res = await apiFetch<CartSummaryDTO>(`/cart${cityParam}`);
      setCart(res.data);
    } catch {
      setCart(null);
    }
  }, [selectedCity]);

  const refreshWishlist = useCallback(async () => {
    if (!getStoredToken()) {
      setWishlistIds(new Set());
      return;
    }
    try {
      const res = await apiFetch<Array<{ productId: string }>>('/wishlist');
      setWishlistIds(new Set(res.data.map((r) => r.productId)));
    } catch {
      setWishlistIds(new Set());
    }
  }, []);

  useEffect(() => {
    apiFetch<CitySummary[]>('/cities')
      .then((res) => {
        setCities(res.data);
        const savedSlug =
          typeof window !== 'undefined' ? window.localStorage.getItem('fb_city_slug') : null;
        const found = res.data.find((c) => c.slug === savedSlug) ?? res.data[0] ?? null;
        setSelectedCityState(found);
      })
      .catch(() => {
        setCities([]);
      });
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }
    apiFetch<AuthUser>('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => {
        clearStoredTokens();
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    if (user) {
      refreshCart();
      refreshWishlist();
    } else {
      setCart(null);
      setWishlistIds(new Set());
    }
  }, [user, selectedCity, refreshCart, refreshWishlist]);

  const setSelectedCity = useCallback((city: CitySummary) => {
    setSelectedCityState(city);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('fb_city_slug', city.slug);
    }
    toast(`Delivering to ${city.name}, ${city.state}`, 'info');
  }, [toast]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiFetch<{ user: AuthUser; tokens: { accessToken: string; refreshToken: string } }>(
      '/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
    );
    setStoredTokens(res.data.tokens.accessToken, res.data.tokens.refreshToken);
    setUser(res.data.user);
    toast(`Welcome back, ${res.data.user.fullName.split(' ')[0]}!`);
    return res.data.user;
  }, [toast]);

  const register = useCallback(
    async (input: { fullName: string; email: string; phone?: string; password: string }) => {
      const res = await apiFetch<{
        user: AuthUser;
        tokens: { accessToken: string; refreshToken: string };
      }>('/auth/register', { method: 'POST', body: JSON.stringify(input) });
      setStoredTokens(res.data.tokens.accessToken, res.data.tokens.refreshToken);
      setUser(res.data.user);
      toast('Account created! Start filling your basket.');
      return res.data.user;
    },
    [toast],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore network logout failure
    }
    clearStoredTokens();
    setUser(null);
    setCart(null);
    setWishlistIds(new Set());
    toast('Signed out safely', 'info');
  }, [toast]);

  const addToCart = useCallback(
    async (productId: string, variantId: string, quantity = 1) => {
      if (!user) {
        toast('Please sign in to add items to your cart', 'info');
        return false;
      }
      try {
        const cityParam = selectedCity ? `?city=${selectedCity.slug}` : '';
        const res = await apiFetch<CartSummaryDTO>(`/cart/items${cityParam}`, {
          method: 'POST',
          body: JSON.stringify({ productId, variantId, quantity }),
        });
        setCart(res.data);
        toast('Added fresh item to your basket');
        return true;
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Unable to add item', 'error');
        return false;
      }
    },
    [user, selectedCity, toast],
  );

  const updateCartItem = useCallback(
    async (itemId: string, quantity: number) => {
      try {
        const cityParam = selectedCity ? `?city=${selectedCity.slug}` : '';
        const res = await apiFetch<CartSummaryDTO>(`/cart/items/${itemId}${cityParam}`, {
          method: 'PATCH',
          body: JSON.stringify({ quantity }),
        });
        setCart(res.data);
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Could not update quantity', 'error');
      }
    },
    [selectedCity, toast],
  );

  const applyCoupon = useCallback(
    async (code: string) => {
      const cityParam = selectedCity ? `?city=${selectedCity.slug}` : '';
      const res = await apiFetch<CartSummaryDTO>(`/cart/coupon${cityParam}`, {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      setCart(res.data);
      toast(`Coupon ${code.toUpperCase()} applied!`);
    },
    [selectedCity, toast],
  );

  const removeCoupon = useCallback(async () => {
    const cityParam = selectedCity ? `?city=${selectedCity.slug}` : '';
    const res = await apiFetch<CartSummaryDTO>(`/cart/coupon${cityParam}`, { method: 'DELETE' });
    setCart(res.data);
    toast('Coupon removed', 'info');
  }, [selectedCity, toast]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        toast('Sign in to save favourites', 'info');
        return;
      }
      try {
        const res = await apiFetch<{ wishlisted: boolean }>(`/wishlist/toggle/${productId}`, {
          method: 'POST',
        });
        setWishlistIds((prev) => {
          const next = new Set(prev);
          if (res.data.wishlisted) next.add(productId);
          else next.delete(productId);
          return next;
        });
        toast(res.data.wishlisted ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
      } catch {
        toast('Could not update wishlist', 'error');
      }
    },
    [user, toast],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AppContext.Provider
        value={{
          user,
          authLoading,
          cities,
          selectedCity,
          setSelectedCity,
          cart,
          cartOpen,
          setCartOpen,
          refreshCart,
          addToCart,
          updateCartItem,
          applyCoupon,
          removeCoupon,
          login,
          register,
          logout,
          toast,
          wishlistIds,
          toggleWishlist,
        }}
      >
        {children}
        {/* Toast Stack */}
        <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto rounded-2xl px-4 py-3 text-sm font-medium shadow-lg border backdrop-blur-md transition-all ${
                t.tone === 'error'
                  ? 'bg-red-600 text-white border-red-700'
                  : t.tone === 'info'
                    ? 'bg-[#202820] text-white border-[#344034]'
                    : 'bg-[#218C4B] text-white border-[#1b733d]'
              }`}
            >
              {t.message}
            </div>
          ))}
        </div>
      </AppContext.Provider>
    </QueryClientProvider>
  );
}
