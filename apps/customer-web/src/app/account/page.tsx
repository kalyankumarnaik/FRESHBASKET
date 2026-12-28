'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  Heart,
  LifeBuoy,
  LogOut,
  MapPin,
  Package,
  RefreshCw,
} from 'lucide-react';
import { ORDER_STATUS_LABELS, OrderStatus } from '@freshbasket/types';
import { formatINR, formatRelativeDate } from '@freshbasket/ui/utils';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/components/providers';

interface OrderSummary {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  grandTotal: number;
  createdAt: string;
  warehouse: { name: string };
}

interface WishlistEntry {
  id: string;
  productId: string;
  slug: string;
  name: string;
  imageUrl: string;
  price: number;
  variantId: string;
}

interface SubscriptionRow {
  id: string;
  name: string;
  frequency: string;
  status: 'ACTIVE' | 'PAUSED' | 'CANCELLED';
  pricePerDelivery: number;
  nextDeliveryDate: string;
}

interface TicketRow {
  id: string;
  ticketCode: string;
  subject: string;
  status: string;
  createdAt: string;
}

export default function AccountPage() {
  const { user, logout, addToCart, toast } = useApp();
  const [tab, setTab] = useState<'orders' | 'wishlist' | 'subscriptions' | 'support' | 'notifications'>('orders');
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [wishlist, setWishlist] = useState<WishlistEntry[]>([]);
  const [subs, setSubs] = useState<SubscriptionRow[]>([]);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [notifs, setNotifs] = useState<Array<{ id: string; title: string; message: string; createdAt: string }>>([]);
  const [ticketForm, setTicketForm] = useState({ subject: '', message: '' });

  useEffect(() => {
    if (!user) return;
    apiFetch<OrderSummary[]>('/orders/my').then((r) => setOrders(r.data)).catch(() => {});
    apiFetch<WishlistEntry[]>('/wishlist').then((r) => setWishlist(r.data)).catch(() => {});
    apiFetch<SubscriptionRow[]>('/subscriptions/my').then((r) => setSubs(r.data)).catch(() => {});
    apiFetch<TicketRow[]>('/support/tickets').then((r) => setTickets(r.data)).catch(() => {});
    apiFetch<typeof notifs>('/notifications').then((r) => setNotifs(r.data)).catch(() => {});
  }, [user]);

  const changeSubStatus = async (id: string, status: SubscriptionRow['status']) => {
    await apiFetch(`/subscriptions/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setSubs((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
    toast(`Subscription updated to ${status}`);
  };

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<TicketRow>('/support/tickets', {
        method: 'POST',
        body: JSON.stringify(ticketForm),
      });
      setTickets((prev) => [res.data, ...prev]);
      setTicketForm({ subject: '', message: '' });
      toast('Support ticket created!');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to create ticket', 'error');
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-[#202820]">My FreshBasket Account</h1>
        <p className="text-sm text-[#5C6B5C]">Sign in to manage orders, addresses, and subscriptions.</p>
        <Link href="/auth" className="inline-flex rounded-2xl bg-[#218C4B] px-6 py-3 text-sm font-extrabold text-white">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="fb-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#202820]">{user.fullName}</h1>
          <p className="text-xs text-[#5C6B5C]">{user.email} · Role: {user.role}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 rounded-xl border border-[#DCE6D9] px-4 py-2 text-xs font-bold text-[#3C4A3C] hover:bg-[#F8FBF6]"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: 'orders', label: 'Orders', icon: Package },
          { key: 'wishlist', label: 'Wishlist', icon: Heart },
          { key: 'subscriptions', label: 'Subscriptions', icon: RefreshCw },
          { key: 'notifications', label: 'Notifications', icon: Bell },
          { key: 'support', label: 'Support', icon: LifeBuoy },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold transition ${
                tab === item.key
                  ? 'bg-[#218C4B] text-white'
                  : 'bg-white border border-[#DCE6D9] text-[#3C4A3C]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'orders' && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <div className="fb-card p-8 text-center text-sm text-[#5C6B5C]">
              No orders yet. Explore today&apos;s fresh deals!
            </div>
          ) : (
            orders.map((o) => (
              <Link
                key={o.id}
                href={`/orders/${o.id}`}
                className="fb-card fb-card-hover p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="text-sm font-extrabold text-[#202820]">{o.orderNumber}</div>
                  <div className="text-xs text-[#5C6B5C]">
                    {formatRelativeDate(o.createdAt)} · {o.warehouse.name}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-[#E9F5EC] px-3 py-1 text-xs font-bold text-[#218C4B]">
                    {ORDER_STATUS_LABELS[o.status]}
                  </span>
                  <span className="text-sm font-extrabold text-[#202820]">
                    {formatINR(o.grandTotal)}
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      )}

      {tab === 'wishlist' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {wishlist.length === 0 ? (
            <div className="col-span-full fb-card p-8 text-center text-sm text-[#5C6B5C]">
              Your wishlist is empty. Tap the heart icon on any product to save it.
            </div>
          ) : (
            wishlist.map((w) => (
              <div key={w.id} className="fb-card p-3 space-y-2">
                <img src={w.imageUrl} alt={w.name} className="aspect-square w-full rounded-xl object-cover" />
                <Link href={`/products/${w.slug}`} className="text-sm font-bold text-[#202820] block truncate">
                  {w.name}
                </Link>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold">{formatINR(w.price)}</span>
                  <button
                    type="button"
                    onClick={() => w.variantId && addToCart(w.productId, w.variantId, 1)}
                    className="rounded-lg bg-[#218C4B] px-3 py-1.5 text-[11px] font-bold text-white"
                  >
                    Add
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'subscriptions' && (
        <div className="space-y-3">
          {subs.length === 0 ? (
            <div className="fb-card p-8 text-center space-y-3">
              <p className="text-sm text-[#5C6B5C]">You have no active subscription baskets.</p>
              <Link href="/subscriptions" className="inline-flex rounded-xl bg-[#218C4B] px-4 py-2 text-xs font-bold text-white">
                Browse Baskets
              </Link>
            </div>
          ) : (
            subs.map((s) => (
              <div key={s.id} className="fb-card p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-extrabold text-[#202820]">{s.name}</div>
                  <div className="text-xs text-[#5C6B5C]">
                    {s.frequency} · {formatINR(s.pricePerDelivery)} · Next:{' '}
                    {formatRelativeDate(s.nextDeliveryDate)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#E9F5EC] px-3 py-1 text-xs font-bold text-[#218C4B]">
                    {s.status}
                  </span>
                  {s.status === 'ACTIVE' && (
                    <button
                      type="button"
                      onClick={() => changeSubStatus(s.id, 'PAUSED')}
                      className="rounded-xl border border-[#DCE6D9] px-3 py-1.5 text-xs font-bold"
                    >
                      Pause
                    </button>
                  )}
                  {s.status === 'PAUSED' && (
                    <button
                      type="button"
                      onClick={() => changeSubStatus(s.id, 'ACTIVE')}
                      className="rounded-xl bg-[#218C4B] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Resume
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'notifications' && (
        <div className="space-y-2.5">
          {notifs.length === 0 ? (
            <div className="fb-card p-8 text-center text-sm text-[#5C6B5C]">No notifications yet.</div>
          ) : (
            notifs.map((n) => (
              <div key={n.id} className="fb-card p-4">
                <div className="text-sm font-bold text-[#202820]">{n.title}</div>
                <div className="text-xs text-[#5C6B5C] mt-0.5">{n.message}</div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'support' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form onSubmit={createTicket} className="fb-card p-5 space-y-3">
            <h2 className="text-base font-extrabold text-[#202820]">Raise Support Ticket</h2>
            <input
              required
              placeholder="Subject"
              value={ticketForm.subject}
              onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
              className="w-full rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3 py-2 text-xs"
            />
            <textarea
              required
              rows={4}
              placeholder="Describe your issue or delivery question..."
              value={ticketForm.message}
              onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })}
              className="w-full rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3 py-2 text-xs"
            />
            <button type="submit" className="rounded-xl bg-[#218C4B] px-5 py-2.5 text-xs font-extrabold text-white">
              Submit Ticket
            </button>
          </form>

          <div className="space-y-3">
            {tickets.map((t) => (
              <div key={t.id} className="fb-card p-4 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-mono font-bold text-[#218C4B]">{t.ticketCode}</span>
                  <span className="font-bold">{t.status}</span>
                </div>
                <div className="text-sm font-bold text-[#202820]">{t.subject}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
