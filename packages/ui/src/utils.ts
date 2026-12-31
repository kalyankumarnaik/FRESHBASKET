import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Merges Tailwind class names safely, resolving utility conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Formats a numeric price in Indian Rupees using en-IN grouping rules. */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

/** Formats gram weights as compact `g` or `kg` labels for produce variants. */
export function formatWeight(grams: number): string {
  if (grams >= 1000) {
    const kg = grams / 1000;
    return `${kg % 1 === 0 ? kg.toFixed(0) : kg.toFixed(2)} kg`;
  }
  return `${grams} g`;
}

/** Returns integer discount percentage rounded to the nearest whole number. */
export function calcDiscountPercent(price: number, originalPrice: number): number {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

/** Formats an ISO timestamp as a concise Indian short date (e.g. `28 Dec 2026`). */
export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Formats an ISO timestamp as a localized 2-digit hour/minute string. */
export function formatTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const BRAND_COLORS = {
  primary: '#218C4B',
  primaryDark: '#176937',
  secondary: '#8BC34A',
  accent: '#FF9F43',
  background: '#F8FBF6',
  text: '#202820',
  white: '#FFFFFF',
} as const;
