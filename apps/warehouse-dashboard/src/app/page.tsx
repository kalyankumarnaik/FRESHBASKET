'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { CheckCircle2, LogOut, PackageCheck, Play, Scale, Truck, Warehouse } from 'lucide-react';
import { FreshBasketLogo } from '@freshbasket/ui/brand';
import { ORDER_STATUS_LABELS, OrderStatus } from '@freshbasket/types';
import { formatINR } from '@freshbasket/ui/utils';
import { StockReceivingPanel } from '@/components/stock-receiving-panel';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';

export default function WarehouseDashboardPage() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [queue, setQueue] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [tab, setTab] = useState<'queue' | 'batches'>('queue');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('fb_wh_token') : null;
    if (saved) setToken(saved);
  }, []);

  const authFetch = useCallback(
    async (path: string, opts: RequestInit = {}) => {
      const res = await fetch(`${API_URL}${path}`, {
        ...opts,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || 'Request failed');
      return json.data;
    },
    [token],
  );

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [q, b] = await Promise.all([authFetch('/warehouse/queue'), authFetch('/inventory/batches')]);
      setQueue(q);
      setBatches(b);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Load failed');
    }
  }, [token, authFetch]);

  useEffect(() => {
    if (!token) return;
    load();
    const socket = io(`${SOCKET_URL}/realtime`, { transports: ['websocket', 'polling'] });
    socket.on('warehouse:new-order', () => {
      setMsg('New order arrived in hub queue!');
      load();
    });
    return () => {
      socket.disconnect();
    };
  }, [token, load]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || 'Login failed');
      if (!['WAREHOUSE_MANAGER', 'PICKER', 'ADMIN', 'SUPER_ADMIN'].includes(json.data.user.role)) {
        throw new Error('This account does not have Warehouse Hub access.');
      }
      window.localStorage.setItem('fb_wh_token', json.data.tokens.accessToken);
      setToken(json.data.tokens.accessToken);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  const action = async (label: string, path: string, body?: object, method = 'POST') => {
    try {
      await authFetch(path, { method, body: body ? JSON.stringify(body) : undefined });
      setMsg(label);
      load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Action failed');
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="hub-card w-full max-w-md p-8 space-y-5 shadow-md">
          <FreshBasketLogo showTagline />
          <div>
            <h1 className="text-xl font-extrabold">Warehouse Fulfilment Hub Sign In</h1>
            <p className="text-xs text-[#5C6B5C] mt-1">
              Manage picking, weighing, quality inspection, packing &amp; dispatch.
            </p>
          </div>
          {authError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-semibold">
              {authError}
            </div>
          )}
          <input
            type="email"
            required
            placeholder="Warehouse staff email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-[#218C4B] py-3 text-sm font-extrabold text-white hover:bg-[#176937]"
          >
            Enter Hub Console
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-[#173021] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FreshBasketLogo inverted />
          <span className="rounded-full bg-[#218C4B] px-2.5 py-1 text-[11px] font-bold">
            Warehouse Hub
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('queue')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
              tab === 'queue' ? 'bg-white text-[#173021]' : 'bg-white/10 text-white'
            }`}
          >
            Fulfilment Queue ({queue.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('batches')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
              tab === 'batches' ? 'bg-white text-[#173021]' : 'bg-white/10 text-white'
            }`}
          >
            FEFO Batches
          </button>
          <button
            type="button"
            onClick={() => {
              window.localStorage.removeItem('fb_wh_token');
              setToken(null);
            }}
            className="rounded-xl bg-white/10 p-2 hover:bg-white/20"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl p-5 space-y-5">
        {msg && (
          <div className="rounded-xl bg-[#E9F5EC] border border-[#CBE6D2] px-4 py-2.5 text-xs font-bold text-[#176937]">
            {msg}
          </div>
        )}

        {tab === 'queue' && (
          <div className="space-y-4">
            {queue.length === 0 ? (
              <div className="hub-card p-10 text-center text-sm text-[#5C6B5C]">
                <Warehouse className="mx-auto h-8 w-8 text-[#8BC34A] mb-2" />
                No active orders awaiting picking right now.
              </div>
            ) : (
              queue.map((order) => (
                <div key={order.id} className="hub-card p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-base font-extrabold">{order.orderNumber}</span>
                        <span className="rounded-full bg-[#E9F5EC] px-2.5 py-0.5 text-[11px] font-bold text-[#218C4B]">
                          {ORDER_STATUS_LABELS[order.status as OrderStatus]}
                        </span>
                      </div>
                      <p className="text-xs text-[#5C6B5C]">
                        {order.warehouse?.name} · {order.user?.fullName} · {formatINR(order.grandTotal)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {order.status === 'ORDER_ACCEPTED' && (
                        <button
                          type="button"
                          onClick={() => action('Picking started', `/warehouse/orders/${order.id}/start-picking`)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#218C4B] px-3.5 py-2 text-xs font-bold text-white"
                        >
                          <Play className="h-3.5 w-3.5" /> Start Picking
                        </button>
                      )}
                      {['PICKING_IN_PROGRESS', 'QUALITY_CHECK', 'ORDER_ACCEPTED'].includes(order.status) && (
                        <button
                          type="button"
                          onClick={() => action('Order packed & ready for rider', `/warehouse/orders/${order.id}/pack`)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF9F43] px-3.5 py-2 text-xs font-extrabold text-[#202820]"
                        >
                          <PackageCheck className="h-3.5 w-3.5" /> Seal &amp; Mark Packed
                        </button>
                      )}
                      {order.status === 'PACKED' && (
                        <button
                          type="button"
                          onClick={() => action('Rider assigned!', `/warehouse/orders/${order.id}/assign-rider`, {})}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#173021] px-3.5 py-2 text-xs font-bold text-white"
                        >
                          <Truck className="h-3.5 w-3.5" /> Assign Online Rider
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {order.items.map((item: any) => (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between rounded-xl border p-3 text-xs ${
                          item.isPicked ? 'bg-[#F1FAF3] border-[#CBE6D2]' : 'bg-[#F8FBF6] border-[#E2EBE0]'
                        }`}
                      >
                        <div>
                          <div className="font-bold">{item.productName}</div>
                          <div className="text-[#5C6B5C] flex items-center gap-1">
                            <Scale className="h-3 w-3" /> Req: {item.requestedWeightGrams} g · Qty: {item.quantity}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            action(
                              `Confirmed ${item.productName}`,
                              `/warehouse/order-items/${item.id}/pick`,
                              { isPicked: true, qualityChecked: true, actualWeightGrams: item.requestedWeightGrams },
                              'PATCH',
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold ${
                            item.isPicked ? 'bg-[#218C4B] text-white' : 'bg-white border border-[#DCE6D9]'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {item.isPicked ? 'Verified' : 'Pick & QC'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'batches' && (
          <StockReceivingPanel
            batches={batches}
            onAdjust={async (payload) => {
              await action('Stock ledger updated!', '/inventory/adjust', payload, 'POST');
            }}
          />
        )}
      </main>
    </div>
  );
}
