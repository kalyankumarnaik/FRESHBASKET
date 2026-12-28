'use client';

import React, { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import type { ProductCardDTO } from '@freshbasket/types';
import { formatINR } from '@freshbasket/ui/utils';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/components/providers';
import { ProductCard } from '@/components/product-card';

interface AssistantResult {
  reply: string;
  totalEstimatedPrice: number;
  groundedInLiveInventory: boolean;
  suggestions: ProductCardDTO[];
}

export default function AssistantPage() {
  const { selectedCity } = useApp();
  const [prompt, setPrompt] = useState('');
  const [budget, setBudget] = useState('350');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AssistantResult | null>(null);

  const ask = async (customPrompt?: string) => {
    const text = (customPrompt ?? prompt).trim();
    if (!text) return;
    setLoading(true);
    try {
      const res = await apiFetch<AssistantResult>('/assistant/suggest', {
        method: 'POST',
        body: JSON.stringify({
          prompt: text,
          budget: budget ? Number(budget) : undefined,
          citySlug: selectedCity?.slug,
        }),
      });
      setResult(res.data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div className="rounded-[2rem] bg-gradient-to-br from-[#174A2D] to-[#218C4B] p-8 text-white space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
          <Sparkles className="h-3.5 w-3.5 text-[#D4F596]" /> Grounded in Live Hub Inventory
        </span>
        <h1 className="text-3xl font-extrabold">FreshBasket AI Basket Helper</h1>
        <p className="text-sm text-white/85 max-w-2xl">
          Ask for salad ingredients, South Indian curry staples, breakfast fruits, or best-value
          picks within a budget. Every suggestion uses real prices &amp; stock from your hub.
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          {[
            'Healthy salad ingredients',
            'South Indian curry staples',
            'Breakfast fruits for the week',
            'Biggest deals right now',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setPrompt(preset);
                ask(preset);
              }}
              className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold hover:bg-white/25 transition"
            >
              {preset}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask();
          }}
          className="flex flex-col sm:flex-row gap-3 pt-2"
        >
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Build a vegetable list for 3 days of sambar & stir fry"
            className="flex-1 rounded-2xl bg-white px-4 py-3 text-sm text-[#202820] placeholder:text-[#788878] focus:outline-none"
          />
          <input
            type="number"
            min={50}
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="Budget ₹"
            className="sm:w-32 rounded-2xl bg-white px-4 py-3 text-sm text-[#202820] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FF9F43] px-6 py-3 text-sm font-extrabold text-[#202820] hover:bg-[#ffae5e] transition"
          >
            <Send className="h-4 w-4" />
            {loading ? 'Thinking...' : 'Suggest'}
          </button>
        </form>
      </div>

      {result && (
        <div className="space-y-4">
          <div className="fb-card p-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-[#202820]">{result.reply}</p>
            <span className="rounded-full bg-[#E9F5EC] px-3 py-1 text-xs font-extrabold text-[#218C4B]">
              Est. Total: {formatINR(result.totalEstimatedPrice)}
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {result.suggestions.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
