'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR } from '@freshbasket/ui/utils';

export interface OverviewData {
  kpis: {
    totalSales: number;
    todayRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    activeCustomers: number;
    inventoryValue: number;
    lowStockCount: number;
  };
  revenueTrend: Array<{ date: string; revenue: number; orders: number }>;
  topProducts: Array<{ name: string; unitsSold: number; revenue: number }>;
  categoryBreakdown: Array<{ name: string; productCount: number }>;
  forecastNote: string;
}

export function KpiOverview({ overview }: { overview: OverviewData }) {
  const cards = [
    { label: 'Total Sales', value: formatINR(overview.kpis.totalSales) },
    { label: "Today's Revenue", value: formatINR(overview.kpis.todayRevenue) },
    { label: 'Total Orders', value: overview.kpis.totalOrders },
    { label: 'Pending Fulfilment', value: overview.kpis.pendingOrders },
    { label: 'Completed Orders', value: overview.kpis.completedOrders },
    { label: 'Active Customers', value: overview.kpis.activeCustomers },
    { label: 'Inventory Value', value: formatINR(overview.kpis.inventoryValue) },
    { label: 'Low-Stock Batches', value: overview.kpis.lowStockCount },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((kpi) => (
          <div key={kpi.label} className="ops-card p-5">
            <div className="text-xs font-semibold text-[#5C6B5C]">{kpi.label}</div>
            <div className="mt-1.5 text-2xl font-extrabold text-[#202820]">{kpi.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="ops-card p-5 space-y-4">
          <h2 className="text-sm font-extrabold">7-Day Revenue Trend (₹)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={overview.revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE3" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#218C4B"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#218C4B' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="ops-card p-5 space-y-4">
          <h2 className="text-sm font-extrabold">Top Products by Units Sold</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.topProducts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE3" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="unitsSold" fill="#8BC34A" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
