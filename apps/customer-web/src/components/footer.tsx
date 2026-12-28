import React from 'react';
import Link from 'next/link';
import { MapPin, ShieldCheck, Truck } from 'lucide-react';
import { FreshBasketLogo } from '@freshbasket/ui/brand';

export function Footer() {
  return (
    <footer className="mt-16 bg-[#173021] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-4">
          <FreshBasketLogo inverted showTagline />
          <p className="text-xs leading-relaxed text-white/75">
            Direct-inventory fresh fruits and vegetables quick-commerce platform built for Andhra
            Pradesh households. Freshness inspected at our own local fulfilment hubs.
          </p>
          <div className="flex items-center gap-2 text-xs text-[#B8EA77] font-semibold">
            <MapPin className="h-4 w-4 shrink-0" />
            <span>Guntur &amp; Vijayawada, Andhra Pradesh</span>
          </div>
        </div>

        <div className="space-y-2.5 text-sm">
          <h4 className="font-bold text-white mb-3">Shop Fresh</h4>
          <ul className="space-y-2 text-xs text-white/75">
            <li><Link href="/products?category=fresh-fruits" className="hover:text-white">Fresh Fruits</Link></li>
            <li><Link href="/products?category=fresh-vegetables" className="hover:text-white">Fresh Vegetables</Link></li>
            <li><Link href="/products?category=leafy-vegetables" className="hover:text-white">Leafy Vegetables</Link></li>
            <li><Link href="/products?category=seasonal-fruits" className="hover:text-white">Seasonal Mangoes &amp; Fruits</Link></li>
            <li><Link href="/subscriptions" className="hover:text-white">Subscription Baskets</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <h4 className="font-bold text-white mb-3">Account &amp; Ops</h4>
          <ul className="space-y-2 text-xs text-white/75">
            <li><Link href="/account" className="hover:text-white">My Orders &amp; Tracking</Link></li>
            <li><Link href="/assistant" className="hover:text-white">AI Basket Helper</Link></li>
            <li><Link href="/account?tab=support" className="hover:text-white">Customer Support</Link></li>
            <li><a href="http://localhost:3001" className="hover:text-white">Admin Console</a></li>
            <li><a href="http://localhost:3002" className="hover:text-white">Warehouse Hub</a></li>
            <li><a href="http://localhost:3003" className="hover:text-white">Rider PWA</a></li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-bold text-white text-sm">Our Promise</h4>
          <div className="rounded-2xl bg-white/10 p-3.5 text-xs text-white/85 flex gap-2.5">
            <Truck className="h-4 w-4 text-[#8BC34A] shrink-0 mt-0.5" />
            <span>Target 10–30 minute delivery depending on hub distance, stock, and rider availability.</span>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5 text-xs text-white/85 flex gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[#FF9F43] shrink-0 mt-0.5" />
            <span>Freshness Passport displays verified batch &amp; receiving details only.</span>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-white/60">
          <span>© {new Date().getFullYear()} FreshBasket. All rights reserved.</span>
          <span>Privacy · Terms · Refund Policy · Food Handling Standards</span>
        </div>
      </div>
    </footer>
  );
}
