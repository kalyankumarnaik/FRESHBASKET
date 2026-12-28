'use client';

import React from 'react';
import { CheckCircle2, Sprout, Store, Truck, Warehouse } from 'lucide-react';
import { StaggerContainer, StaggerItem } from '@freshbasket/ui/motion';

const STEPS = [
  {
    title: 'Partner Farmers',
    detail: 'Direct sourcing from Tenali, Guntur, Mangalagiri & regional markets.',
    icon: Sprout,
    color: 'bg-[#E9F5EC] text-[#218C4B]',
  },
  {
    title: 'Morning Harvest',
    detail: 'Early-day procurement lots tagged with batch & supplier records.',
    icon: Store,
    color: 'bg-[#FFF3E3] text-[#D97706]',
  },
  {
    title: 'Quality Check',
    detail: 'Graded for firmness, weight accuracy, and visual freshness.',
    icon: CheckCircle2,
    color: 'bg-[#EEF6E4] text-[#4C8A1A]',
  },
  {
    title: 'Local Hub',
    detail: 'Chilled storage in FreshBasket-owned dark stores in your city.',
    icon: Warehouse,
    color: 'bg-[#E9F5EC] text-[#176937]',
  },
  {
    title: 'Your Doorstep',
    detail: 'Packed cleanly and delivered by authorised riders in 10–30 min.',
    icon: Truck,
    color: 'bg-[#218C4B] text-white',
  },
];

export function FarmJourney() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16">
      <div className="rounded-[2rem] border border-[#DCE6D9] bg-white p-6 md:p-10 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <span className="inline-block rounded-full bg-[#E9F5EC] px-3 py-1 text-xs font-bold text-[#218C4B]">
              Inventory-Owned Fulfilment
            </span>
            <h2 className="mt-3 text-2xl md:text-3xl font-extrabold tracking-tight text-[#202820]">
              Our Farm-to-Home Journey
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#5C6B5C]">
            Unlike multi-seller marketplaces, FreshBasket inspects, stores, weighs, and delivers
            every single batch from our own fulfilment hubs.
          </p>
        </div>

        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <StaggerItem key={step.title} className="relative">
                <div className="h-full rounded-2xl border border-[#E6EEE4] bg-[#F8FBF6] p-5 flex flex-col gap-3 hover:border-[#218C4B]/40 transition">
                  <div className="flex items-center justify-between">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${step.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-extrabold text-[#93A393]">0{idx + 1}</span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#202820]">{step.title}</h3>
                  <p className="text-xs leading-relaxed text-[#5C6B5C]">{step.detail}</p>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </div>
    </section>
  );
}
