'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { io } from 'socket.io-client';
import { CheckCircle2, Clock, KeyRound, MapPin, Package, Warehouse } from 'lucide-react';
import { ORDER_STATUS_LABELS, ORDER_STATUS_SEQUENCE, OrderStatus } from '@freshbasket/types';
import { formatINR, formatRelativeDate, formatTime } from '@freshbasket/ui/utils';
import { apiFetch, SOCKET_URL } from '@/lib/api';
import { useApp } from '@/components/providers';

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  deliveryOtp?: string | null;
  grandTotal: number;
  deliveryFee: number;
  subtotal: number;
  estimatedMinutes: number;
  createdAt: string;
  warehouse: { name: string; code: string };
  address: { line1: string; pincode: string; recipientName: string };
  city: { name: string };
  items: Array<{
    id: string;
    productName: string;
    variantLabel: string;
    quantity: number;
    lineTotal: number;
    imageUrl: string;
  }>;
  statusHistory: Array<{
    id: string;
    status: OrderStatus;
    note?: string | null;
    createdAt: string;
  }>;
}

export default function OrderTrackingPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useApp();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOrder = () => {
    apiFetch<OrderDetail>(`/orders/${id}`)
      .then((res) => setOrder(res.data))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!id) return;
    loadOrder();

    const socket = io(`${SOCKET_URL}/realtime`, { transports: ['websocket', 'polling'] });
    socket.emit('join:order', { orderId: id });
    socket.on('order:updated', () => {
      loadOrder();
      toast('Order status updated live!');
    });

    return () => {
      socket.disconnect();
    };
  }, [id]);

  const handleCancel = async () => {
    if (!order) return;
    try {
      await apiFetch(`/orders/${order.id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Cancelled from customer tracking page' }),
      });
      toast('Order cancelled and reserved stock released.');
      loadOrder();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to cancel order', 'error');
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-[#5C6B5C]">Loading order...</div>;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-3">
        <h1 className="text-2xl font-extrabold">Order not found</h1>
        <Link href="/account" className="text-sm font-bold text-[#218C4B] hover:underline">
          View my orders
        </Link>
      </div>
    );
  }

  const currentIdx = ORDER_STATUS_SEQUENCE.indexOf(order.status);
  const canCancel = [
    OrderStatus.ORDER_PLACED,
    OrderStatus.PAYMENT_CONFIRMED,
    OrderStatus.ORDER_ACCEPTED,
  ].includes(order.status);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      <div className="fb-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-[#218C4B] uppercase tracking-wider">
            Live Order Tracking
          </span>
          <h1 className="text-2xl font-extrabold text-[#202820]">{order.orderNumber}</h1>
          <p className="text-xs text-[#5C6B5C] mt-0.5">
            Placed on {formatRelativeDate(order.createdAt)} · {order.city.name}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {order.deliveryOtp && order.status !== OrderStatus.DELIVERED && order.status !== OrderStatus.CANCELLED && (
            <div className="rounded-2xl bg-[#FFF3E3] border border-[#F5D2A4] px-4 py-2 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-[#B45309] uppercase">
                <KeyRound className="h-3 w-3" /> Delivery OTP
              </div>
              <div className="font-mono text-xl font-extrabold tracking-widest text-[#202820]">
                {order.deliveryOtp}
              </div>
            </div>
          )}
          <div className="rounded-2xl bg-[#E9F5EC] px-4 py-2 text-right">
            <div className="text-[10px] font-bold uppercase text-[#218C4B]">Status</div>
            <div className="text-sm font-extrabold text-[#176937]">
              {ORDER_STATUS_LABELS[order.status]}
            </div>
          </div>
        </div>
      </div>

      {/* Honest Stage Timeline (No fake rider GPS!) */}
      <div className="fb-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#202820]">Fulfilment Progress</h2>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C6B5C]">
            <Clock className="h-3.5 w-3.5 text-[#218C4B]" />
            Est. {order.estimatedMinutes} min window
          </span>
        </div>

        {order.status === OrderStatus.CANCELLED ? (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm font-semibold text-red-700">
            This order has been cancelled and reserved inventory has been returned to the warehouse.
          </div>
        ) : (
          <div className="space-y-3">
            {ORDER_STATUS_SEQUENCE.map((stage, idx) => {
              const completed = idx <= currentIdx;
              const event = order.statusHistory.find((h) => h.status === stage);
              return (
                <div key={stage} className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                      completed
                        ? 'bg-[#218C4B] border-[#218C4B] text-white'
                        : 'bg-[#F8FBF6] border-[#DCE6D9] text-[#9BA99B]'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <div className="flex-1 pb-2 border-b border-[#F1F5F0] last:border-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-bold ${
                          completed ? 'text-[#202820]' : 'text-[#899789]'
                        }`}
                      >
                        {ORDER_STATUS_LABELS[stage]}
                      </span>
                      {event && (
                        <span className="text-[11px] text-[#6B7A6B]">
                          {formatTime(event.createdAt)}
                        </span>
                      )}
                    </div>
                    {event?.note && <p className="text-xs text-[#5C6B5C] mt-0.5">{event.note}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Hub & Address */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="fb-card p-5 space-y-2 text-xs">
          <div className="font-extrabold text-sm text-[#202820] flex items-center gap-2">
            <Warehouse className="h-4 w-4 text-[#218C4B]" /> Fulfilment Hub
          </div>
          <div className="font-bold text-[#202820]">{order.warehouse.name}</div>
          <div className="text-[#5C6B5C]">Code: {order.warehouse.code}</div>
        </div>
        <div className="fb-card p-5 space-y-2 text-xs">
          <div className="font-extrabold text-sm text-[#202820] flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#218C4B]" /> Delivery Address
          </div>
          <div className="font-bold text-[#202820]">{order.address.recipientName}</div>
          <div className="text-[#5C6B5C]">
            {order.address.line1}, {order.city.name} — {order.address.pincode}
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="fb-card p-5 space-y-3">
        <h2 className="text-base font-extrabold text-[#202820] flex items-center gap-2">
          <Package className="h-4 w-4 text-[#218C4B]" /> Items ({order.items.length})
        </h2>
        <div className="divide-y divide-[#EDF3EA]">
          {order.items.map((item) => (
            <div key={item.id} className="py-3 flex items-center gap-3 text-xs">
              <img
                src={item.imageUrl}
                alt={item.productName}
                className="h-12 w-12 rounded-xl object-cover bg-[#F8FBF6]"
              />
              <div className="flex-1">
                <div className="font-bold text-[#202820]">{item.productName}</div>
                <div className="text-[#5C6B5C]">
                  {item.variantLabel} × {item.quantity}
                </div>
              </div>
              <div className="font-extrabold text-[#202820]">{formatINR(Number(item.lineTotal))}</div>
            </div>
          ))}
        </div>
        <div className="border-t border-[#E2EBE0] pt-3 flex items-center justify-between text-sm font-extrabold">
          <span>Total ({order.paymentMethod})</span>
          <span>{formatINR(order.grandTotal)}</span>
        </div>
      </div>

      {canCancel && (
        <button
          type="button"
          onClick={handleCancel}
          className="rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-xs font-extrabold text-red-700 hover:bg-red-100 transition"
        >
          Cancel Order
        </button>
      )}
    </div>
  );
}
