'use client';

import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { InventoryBatchRow } from '@/lib/ops-api';

/** Displays active FEFO warehouse batches with an optional low-stock filter. */
export function InventoryTable({ batches }: { batches: InventoryBatchRow[] }) {
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const rows = lowStockOnly ? batches.filter((b) => b.isLowStock) : batches;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#5C6B5C]">
          Showing {rows.length} FEFO inventory batch{rows.length === 1 ? '' : 'es'}
        </span>
        <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
            className="accent-[#218C4B]"
          />
          Low-stock alerts only
        </label>
      </div>

      <div className="ops-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E1E9DF] bg-[#F8FBF6] text-[#5C6B5C]">
            <tr>
              <th className="p-3.5">Batch</th>
              <th className="p-3.5">Product</th>
              <th className="p-3.5">Hub</th>
              <th className="p-3.5">Available</th>
              <th className="p-3.5">Reserved</th>
              <th className="p-3.5">Quality</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDF3EA]">
            {rows.map((b) => (
              <tr key={b.id}>
                <td className="p-3.5 font-mono font-bold">{b.batchNumber}</td>
                <td className="p-3.5 font-semibold">
                  {b.variant?.product?.name} ({b.variant?.label})
                </td>
                <td className="p-3.5">{b.warehouse?.code}</td>
                <td className="p-3.5 font-bold">
                  {b.availableQty}
                  {b.isLowStock && (
                    <span className="ml-2 inline-flex items-center gap-0.5 text-amber-600">
                      <AlertTriangle className="h-3 w-3" /> Low
                    </span>
                  )}
                </td>
                <td className="p-3.5">{b.reservedQty}</td>
                <td className="p-3.5 font-bold text-[#218C4B]">{b.qualityStatus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
