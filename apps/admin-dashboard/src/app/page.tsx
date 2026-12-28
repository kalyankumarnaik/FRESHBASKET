'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Boxes,
  ClipboardList,
  LogOut,
  ShieldCheck,
  Tag,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import { FreshBasketLogo } from '@freshbasket/ui/brand';
import { formatRelativeDate } from '@freshbasket/ui/utils';
import { ORDER_STATUS_LABELS, OrderStatus } from '@freshbasket/types';
import { AdminLogin } from '@/components/admin-login';
import { KpiOverview, type OverviewData } from '@/components/kpi-overview';
import { OrdersTable } from '@/components/orders-table';
import { InventoryTable } from '@/components/inventory-table';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

type Tab = 'overview' | 'orders' | 'inventory' | 'suppliers' | 'coupons' | 'customers' | 'forecast' | 'audit';

export default function AdminDashboardPage() {
  const [token, setToken] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('overview');
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [forecast, setForecast] = useState<any | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('fb_admin_token') : null;
    if (saved) setToken(saved);
  }, []);

  const authFetch = useCallback(
    async (path: string, opts: RequestInit = {}) => {
      const res = await fetch(`${API_URL}${path}`, {
        ...opts,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(opts.headers as Record<string, string>),
        },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || 'Request failed');
      return json.data;
    },
    [token],
  );

  const loadAll = useCallback(async () => {
    if (!token) return;
    try {
      const [ov, ord, bth, sup, cpn, cst, frc, aud] = await Promise.all([
        authFetch('/admin/overview'),
        authFetch('/orders'),
        authFetch('/inventory/batches'),
        authFetch('/inventory/suppliers'),
        authFetch('/admin/coupons'),
        authFetch('/admin/customers'),
        authFetch('/admin/forecast'),
        authFetch('/admin/audit-logs'),
      ]);
      setOverview(ov);
      setOrders(ord);
      setBatches(bth);
      setSuppliers(sup);
      setCoupons(cpn);
      setCustomers(cst);
      setForecast(frc);
      setAuditLogs(aud);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Unable to load dashboard data');
    }
  }, [token, authFetch]);

  useEffect(() => {
    if (token) loadAll();
  }, [token, loadAll]);

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await authFetch(`/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setStatusMessage(`Order updated to ${ORDER_STATUS_LABELS[status]}`);
      loadAll();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  if (!token) {
    return <AdminLogin apiUrl={API_URL} onSuccess={setToken} />;
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <aside className="lg:w-64 shrink-0 bg-[#173021] text-white p-5 flex flex-col gap-6">
        <FreshBasketLogo inverted />
        <nav className="flex lg:flex-col gap-1 overflow-x-auto">
          {[
            { key: 'overview', label: 'Overview', icon: BarChart3 },
            { key: 'orders', label: 'Orders', icon: ClipboardList },
            { key: 'inventory', label: 'Inventory', icon: Boxes },
            { key: 'suppliers', label: 'Suppliers', icon: Truck },
            { key: 'coupons', label: 'Coupons', icon: Tag },
            { key: 'customers', label: 'Customers', icon: Users },
            { key: 'forecast', label: 'Demand Forecast', icon: TrendingUp },
            { key: 'audit', label: 'Audit Logs', icon: ShieldCheck },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key as Tab)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold whitespace-nowrap transition ${
                  tab === item.key
                    ? 'bg-[#218C4B] text-white'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" /> {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => {
            window.localStorage.removeItem('fb_admin_token');
            setToken(null);
          }}
          className="mt-auto hidden lg:inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-bold text-white/85 hover:bg-white/20"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </aside>

      <main className="flex-1 p-5 lg:p-8 space-y-6 overflow-x-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight capitalize">{tab}</h1>
            <p className="text-xs text-[#5C6B5C]">
              Live PostgreSQL-backed FreshBasket Operations Data
            </p>
          </div>
          <div className="flex items-center gap-2">
            {statusMessage && (
              <span className="rounded-xl bg-[#E9F5EC] px-3 py-1.5 text-xs font-bold text-[#218C4B]">
                {statusMessage}
              </span>
            )}
            <button
              type="button"
              onClick={loadAll}
              className="rounded-xl border border-[#DCE6D9] bg-white px-4 py-2 text-xs font-bold hover:bg-[#F8FBF6]"
            >
              Refresh
            </button>
          </div>
        </div>

        {tab === 'overview' && overview && <KpiOverview overview={overview} />}
        {tab === 'orders' && <OrdersTable orders={orders} onUpdateStatus={updateOrderStatus} />}
        {tab === 'inventory' && <InventoryTable batches={batches} />}

        {tab === 'suppliers' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {suppliers.map((s) => (
              <div key={s.id} className="ops-card p-5 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="font-mono font-bold text-[#218C4B]">{s.code}</span>
                  <span className="rounded-full bg-[#E9F5EC] px-2.5 py-0.5 font-bold">{s.supplierType}</span>
                </div>
                <div className="text-base font-extrabold text-[#202820]">{s.name}</div>
                <div className="text-[#5C6B5C]">{s.location} · Contact: {s.contactPerson} ({s.phone})</div>
                <div className="text-[#4A594A] pt-1">
                  Batches supplied: <strong>{s._count?.inventoryBatches ?? 0}</strong>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'coupons' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {coupons.map((c) => (
              <div key={c.id} className="ops-card p-5 space-y-1.5 text-xs">
                <div className="font-mono text-base font-extrabold text-[#218C4B]">{c.code}</div>
                <div className="font-bold text-[#202820]">{c.title}</div>
                <div className="text-[#5C6B5C]">{c.description}</div>
                <div className="pt-1 text-[#3C4A3C]">
                  Used: <strong>{c.usedCount}</strong> · Valid until {formatRelativeDate(c.validUntil)}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'customers' && (
          <div className="ops-card overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E1E9DF] bg-[#F8FBF6] text-[#5C6B5C]">
                <tr>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Phone</th>
                  <th className="p-3.5">Orders</th>
                  <th className="p-3.5">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF3EA]">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3.5 font-bold">{c.fullName}</td>
                    <td className="p-3.5">{c.email}</td>
                    <td className="p-3.5">{c.phone || '—'}</td>
                    <td className="p-3.5 font-bold">{c._count?.orders ?? 0}</td>
                    <td className="p-3.5">{formatRelativeDate(c.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'forecast' && forecast && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#FFF7E8] border border-[#F5D2A4] p-4 text-xs text-[#92400E]">
              <strong>Confidence: {forecast.confidence}</strong> ({forecast.sampleSizeOrders} recorded orders).{' '}
              {forecast.disclaimer}
            </div>
            <div className="ops-card overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E1E9DF] bg-[#F8FBF6] text-[#5C6B5C]">
                  <tr>
                    <th className="p-3.5">Product</th>
                    <th className="p-3.5">Recorded Units</th>
                    <th className="p-3.5">Est. Next 7 Days</th>
                    <th className="p-3.5">Suggested Reorder</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF3EA]">
                  {forecast.items.map((item: any) => (
                    <tr key={item.productId}>
                      <td className="p-3.5 font-bold">{item.productName}</td>
                      <td className="p-3.5">{item.recordedUnits}</td>
                      <td className="p-3.5 font-bold text-[#218C4B]">{item.estimatedNext7Days}</td>
                      <td className="p-3.5 font-bold">{item.recommendedReorderUnits}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="ops-card p-5 space-y-2 text-xs">
            {auditLogs.length === 0 ? (
              <p className="text-[#5C6B5C]">No audit log entries recorded yet.</p>
            ) : (
              auditLogs.map((l) => (
                <div key={l.id} className="flex justify-between border-b border-[#EDF3EA] pb-2">
                  <span>
                    <strong>{l.action}</strong> on {l.entity} by {l.actorEmail || 'system'}
                  </span>
                  <span className="text-[#6B7A6B]">{formatRelativeDate(l.createdAt)}</span>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
