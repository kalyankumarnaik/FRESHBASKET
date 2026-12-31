'use client';

import React from 'react';
import { cn } from './utils';

interface FreshBasketLogoProps {
  className?: string;
  compact?: boolean;
  showTagline?: boolean;
  inverted?: boolean;
}

/** Renders the FreshBasket brand emblem and wordmark across light and dark surfaces. */
export function FreshBasketLogo({
  className,
  compact = false,
  showTagline = false,
  inverted = false,
}: FreshBasketLogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'relative flex h-10 w-10 items-center justify-center rounded-2xl shadow-sm transition-transform duration-300 hover:scale-105',
          inverted ? 'bg-white/15 ring-1 ring-white/25' : 'bg-[#218C4B]',
        )}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M8.5 11.5C8.5 7.91015 11.1863 5 14.5 5C17.8137 5 20.5 7.91015 20.5 11.5"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M5 12H23L20.8 21.6C20.46 23.02 19.2 24 17.74 24H10.26C8.8 24 7.54 23.02 7.2 21.6L5 12Z"
            fill="#FFFFFF"
          />
          <path
            d="M14 15.2C14 15.2 17.3 15 17.6 18.2C17.6 18.2 14.5 18.6 14 15.2Z"
            fill="#8BC34A"
          />
          <path
            d="M14 15.2C14 15.2 10.7 15 10.4 18.2C10.4 18.2 13.5 18.6 14 15.2Z"
            fill="#218C4B"
          />
          <circle cx="14" cy="19.8" r="1.4" fill="#FF9F43" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-tight">
          <span
            className={cn(
              'text-[19px] font-extrabold tracking-tight',
              inverted ? 'text-white' : 'text-[#202820]',
            )}
          >
            Fresh<span className={inverted ? 'text-[#B8EA77]' : 'text-[#218C4B]'}>Basket</span>
          </span>
          {showTagline && (
            <span
              className={cn(
                'text-[10px] font-medium tracking-wide',
                inverted ? 'text-white/75' : 'text-[#5C6B5C]',
              )}
            >
              Fresh from Farm. Fast to Home.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
