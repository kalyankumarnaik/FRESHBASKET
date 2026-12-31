import React from 'react';

/**
 * Route-level loading skeleton rendered during Next.js App Router transitions.
 */
export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 space-y-6" aria-busy="true" aria-label="Loading">
      <div className="h-10 w-64 rounded-2xl bg-[#E9F0E7] animate-pulse" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((slot) => (
          <div key={slot} className="fb-card h-72 animate-pulse bg-white/80" />
        ))}
      </div>
    </div>
  );
}
