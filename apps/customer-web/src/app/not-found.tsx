import React from 'react';
import Link from 'next/link';
import { ArrowLeft, SearchX } from 'lucide-react';

/**
 * Custom 404 page matching the FreshBasket brand identity.
 */
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center space-y-4">
      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#E9F5EC] text-[#218C4B]">
        <SearchX className="h-8 w-8" />
      </div>
      <h1 className="text-3xl font-extrabold tracking-tight text-[#202820]">Page not found</h1>
      <p className="text-sm text-[#5C6B5C]">
        The produce page or order link you requested is unavailable or may have moved.
      </p>
      <Link
        href="/products"
        className="inline-flex items-center gap-2 rounded-2xl bg-[#218C4B] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#176937] transition"
      >
        <ArrowLeft className="h-4 w-4" /> Browse fresh produce
      </Link>
    </div>
  );
}
