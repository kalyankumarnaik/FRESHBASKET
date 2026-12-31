/**
 * Minimal Next.js App Router global error boundary for FreshBasket storefront.
 */
'use client';

import React from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center space-y-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-extrabold text-[#202820]">Something went wrong</h1>
      <p className="text-sm text-[#5C6B5C]">
        {error.message || 'An unexpected error occurred while loading FreshBasket.'}
      </p>
      <div className="flex items-center gap-3 pt-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#218C4B] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#176937] transition"
        >
          <RotateCcw className="h-4 w-4" /> Try again
        </button>
        <Link
          href="/"
          className="rounded-2xl border border-[#DCE6D9] bg-white px-5 py-2.5 text-sm font-bold text-[#202820] hover:bg-[#F8FBF6] transition"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
