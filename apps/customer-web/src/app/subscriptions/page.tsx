'use client';

import React, { useEffect, useState } from 'react';
import { Check, RefreshCw } from 'lucide-react';
import { formatINR } from '@freshbasket/ui/utils';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/components/providers';

interface Plan {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  frequency: string;
  price: number;
  originalPrice: number;
  itemsSummary: string[];
}

export default function SubscriptionsPage() {
  const { user, toast } = useApp();
  const [plans, setPlans] = useState<Plan[]>([]);

  useEffect(() => {
    apiFetch<Plan[]>('/subscriptions/plans')
      .then((res) => setPlans(res.data))
      .catch(() => {});
  }, []);

  const subscribe = async (planId: string) => {
    if (!user) {
      toast('Sign in first to start a subscription basket', 'info');
      return;
    }
    try {
      await apiFetch('/subscriptions', {
        method: 'POST',
        body: JSON.stringify({ planId }),
      });
      toast('Subscription basket activated! Manage it from My Account.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not subscribe', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F5EC] px-3 py-1 text-xs font-bold text-[#218C4B]">
          <RefreshCw className="h-3.5 w-3.5" /> Flexible Recurring Deliveries
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#202820]">
          FreshBasket Subscription Baskets
        </h1>
        <p className="text-sm text-[#5C6B5C]">
          Pause, resume, or cancel anytime from your account. Freshly packed from your local
          fulfilment hub.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {plans.map((plan) => (
          <div key={plan.id} className="fb-card overflow-hidden flex flex-col">
            <img src={plan.imageUrl} alt={plan.name} className="aspect-square w-full object-cover" />
            <div className="p-5 flex flex-1 flex-col gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#218C4B]">
                  {plan.frequency.replace('_', ' ')}
                </span>
                <h2 className="text-lg font-extrabold text-[#202820]">{plan.name}</h2>
                <p className="text-xs text-[#5C6B5C] mt-1">{plan.description}</p>
              </div>
              <ul className="space-y-1 text-xs text-[#3C4A3C]">
                {plan.itemsSummary.map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[#218C4B] shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-3 flex items-center justify-between border-t border-[#EDF3EA]">
                <div>
                  <span className="text-xl font-extrabold text-[#202820]">
                    {formatINR(plan.price)}
                  </span>
                  <span className="ml-1.5 text-xs text-[#7E8E7E] line-through">
                    {formatINR(plan.originalPrice)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => subscribe(plan.id)}
                  className="rounded-xl bg-[#218C4B] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#176937] transition"
                >
                  Subscribe
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
