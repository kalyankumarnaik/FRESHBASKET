'use client';

import React, { useState } from 'react';
import { ORDER_STATUS_LABELS, OrderStatus } from '@freshbasket/types';
import { formatINR } from '@freshbasket/ui/utils';
import type { AdminOrderRow } from '@/lib/ops-api';

interface OrdersTableProps {
  orders: AdminOrderRow[];
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
}

export function OrdersTable({ orders, onUpdateStatus }: OrdersTableProps) {
  const [filter, setFilter] = useState<string>('ALL');
  const filtered = filter === 'ALL' ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {['ALL', OrderStatus.ORDER_ACCEPTED, OrderStatus.PICKING_IN_PROGRESS, OrderStatus.PACKED, OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DELIVERED, OrderStatus.CANCELLED].map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                filter === st
                  ? 'bg-[#218C4B] text-white'
                  : 'bg-white border border-[#DCE6D9] text-[#3C4A3C]'
              }`}
            >
              {st === 'ALL' ? 'All Orders' : ORDER_STATUS_LABELS[st as OrderStatus]}
            </button>
          ),
        )}
      </div>

      <div className="ops-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E1E9DF] bg-[#F8FBF6] text-[#5C6B5C]">
            <tr>
              <th className="p-3.5">Order #</th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Hub</th>
              <th className="p-3.5">Total</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDF3EA]">
            {filtered.map((o) => (
              <tr key={o.id}>
                <td className="p-3.5 font-mono font-bold">{o.orderNumber}</td>
                <td className="p-3.5">{o.user?.fullName}</td>
                <td className="p-3.5">{o.warehouse?.code}</td>
                <td className="p-3.5 font-bold">{formatINR(o.grandTotal)}</td>
                <td className="p-3.5">
                  <span className="rounded-full bg-[#E9F5EC] px-2.5 py-1 font-bold text-[#218C4B]">
                    {ORDER_STATUS_LABELS[o.status as OrderStatus]}
                  </span>
                </td>
                <td className="p-3.5">
                  <select
                    value={o.status}
                    onChange={(e) => onUpdateStatus(o.id, e.target.value as OrderStatus)}
                    className="rounded-lg border border-[#DCE6D9] px-2 py-1 text-xs"
                  >
                    {Object.values(OrderStatus).map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
