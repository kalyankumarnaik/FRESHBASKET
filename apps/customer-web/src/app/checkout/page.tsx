'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MapPin, Plus, ShieldCheck, Wallet } from 'lucide-react';
import { formatINR } from '@freshbasket/ui/utils';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/components/providers';

interface Address {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  landmark?: string | null;
  pincode: string;
  city: { id: string; name: string; slug: string };
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, cart, cities, selectedCity, refreshCart, toast } = useApp();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'RAZORPAY'>('COD');
  const [instructions, setInstructions] = useState('');
  const [slotLabel, setSlotLabel] = useState('Express (10–30 mins)');
  const [placing, setPlacing] = useState(false);

  // New address inline form
  const [showNewAddr, setShowNewAddr] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    recipientName: '',
    phone: '',
    line1: '',
    landmark: '',
    cityId: '',
    pincode: '522002',
  });

  useEffect(() => {
    if (!user) return;
    apiFetch<Address[]>('/addresses')
      .then((res) => {
        setAddresses(res.data);
        if (res.data[0]) setSelectedAddressId(res.data[0].id);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!newAddr.cityId && (selectedCity?.id || cities[0]?.id)) {
      setNewAddr((prev) => ({ ...prev, cityId: selectedCity?.id || cities[0].id }));
    }
  }, [selectedCity, cities, newAddr.cityId]);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<Address>('/addresses', {
        method: 'POST',
        body: JSON.stringify({ ...newAddr, isDefault: addresses.length === 0 }),
      });
      setAddresses((prev) => [res.data, ...prev]);
      setSelectedAddressId(res.data.id);
      setShowNewAddr(false);
      toast('Address saved!');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Invalid address', 'error');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast('Please select or add a delivery address', 'error');
      return;
    }
    setPlacing(true);
    try {
      const orderRes = await apiFetch<{ id: string; orderNumber: string }>('/orders/checkout', {
        method: 'POST',
        body: JSON.stringify({
          addressId: selectedAddressId,
          paymentMethod,
          deliveryInstructions: instructions || undefined,
          slotLabel,
        }),
      });

      if (paymentMethod === 'RAZORPAY') {
        const payRes = await apiFetch<{ mode: string; message: string }>(
          `/payments/razorpay/${orderRes.data.id}/create`,
          { method: 'POST' },
        );
        if (payRes.data.mode === 'awaiting_credentials') {
          toast('Order created! Razorpay keys not yet set in .env — payment pending.', 'info');
        }
      } else {
        toast(`Order ${orderRes.data.orderNumber} placed!`);
      }

      await refreshCart();
      router.push(`/orders/${orderRes.data.id}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Checkout failed', 'error');
    } finally {
      setPlacing(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-[#202820]">Sign in to checkout</h1>
        <Link
          href="/auth"
          className="inline-flex rounded-2xl bg-[#218C4B] px-6 py-3 text-sm font-extrabold text-white"
        >
          Sign In / Register
        </Link>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-[#202820]">Your cart is empty</h1>
        <Link
          href="/products"
          className="inline-flex rounded-2xl bg-[#218C4B] px-6 py-3 text-sm font-extrabold text-white"
        >
          Shop Fresh Produce
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 space-y-5">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#202820]">Checkout</h1>

        {/* Delivery Address */}
        <div className="fb-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#202820] flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#218C4B]" /> Delivery Address
            </h2>
            <button
              type="button"
              onClick={() => setShowNewAddr((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#218C4B] hover:underline"
            >
              <Plus className="h-3.5 w-3.5" /> Add new
            </button>
          </div>

          <div className="grid gap-3">
            {addresses.map((addr) => (
              <label
                key={addr.id}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                  selectedAddressId === addr.id
                    ? 'border-[#218C4B] bg-[#E9F5EC]/60'
                    : 'border-[#E2EBE0] bg-[#F8FBF6]'
                }`}
              >
                <input
                  type="radio"
                  name="address"
                  checked={selectedAddressId === addr.id}
                  onChange={() => setSelectedAddressId(addr.id)}
                  className="mt-1 accent-[#218C4B]"
                />
                <div className="text-xs space-y-0.5">
                  <div className="font-extrabold text-[#202820]">
                    {addr.label} · {addr.recipientName}
                  </div>
                  <div className="text-[#4A594A]">{addr.line1}</div>
                  <div className="text-[#5C6B5C]">
                    {addr.city.name} — {addr.pincode} · {addr.phone}
                  </div>
                </div>
              </label>
            ))}
          </div>

          {showNewAddr && (
            <form onSubmit={handleSaveAddress} className="rounded-2xl bg-[#F8FBF6] border border-[#DCE6D9] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                required
                placeholder="Full name"
                value={newAddr.recipientName}
                onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })}
                className="rounded-xl border border-[#DCE6D9] bg-white px-3 py-2"
              />
              <input
                required
                placeholder="10-digit mobile"
                value={newAddr.phone}
                onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                className="rounded-xl border border-[#DCE6D9] bg-white px-3 py-2"
              />
              <input
                required
                placeholder="House/Flat, Street, Area"
                value={newAddr.line1}
                onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })}
                className="sm:col-span-2 rounded-xl border border-[#DCE6D9] bg-white px-3 py-2"
              />
              <select
                value={newAddr.cityId}
                onChange={(e) => setNewAddr({ ...newAddr, cityId: e.target.value })}
                className="rounded-xl border border-[#DCE6D9] bg-white px-3 py-2"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="6-digit pincode (e.g. 522002)"
                value={newAddr.pincode}
                onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                className="rounded-xl border border-[#DCE6D9] bg-white px-3 py-2"
              />
              <button
                type="submit"
                className="sm:col-span-2 rounded-xl bg-[#218C4B] py-2.5 text-xs font-extrabold text-white"
              >
                Save Address
              </button>
            </form>
          )}
        </div>

        {/* Slot & Instructions */}
        <div className="fb-card p-5 space-y-3">
          <h2 className="text-base font-extrabold text-[#202820]">Delivery Preference</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {[
              'Express (10–30 mins)',
              'Evening Slot (5 PM – 7 PM)',
              'Morning Slot (7 AM – 9 AM)',
            ].map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setSlotLabel(slot)}
                className={`rounded-xl border px-3 py-2.5 font-bold text-left transition ${
                  slotLabel === slot
                    ? 'border-[#218C4B] bg-[#E9F5EC] text-[#218C4B]'
                    : 'border-[#E2EBE0] bg-[#F8FBF6] text-[#4A594A]'
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
          <input
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Delivery instructions (e.g. ring bell, leave with security)"
            className="w-full rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3 py-2.5 text-xs"
          />
        </div>

        {/* Payment Method */}
        <div className="fb-card p-5 space-y-3">
          <h2 className="text-base font-extrabold text-[#202820] flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#218C4B]" /> Payment Method
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <button
              type="button"
              onClick={() => setPaymentMethod('COD')}
              className={`rounded-2xl border p-4 text-left transition ${
                paymentMethod === 'COD'
                  ? 'border-[#218C4B] bg-[#E9F5EC]'
                  : 'border-[#E2EBE0] bg-[#F8FBF6]'
              }`}
            >
              <div className="font-extrabold text-[#202820]">Cash on Delivery</div>
              <div className="text-[#5C6B5C] mt-0.5">Pay cash or UPI on arrival</div>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('RAZORPAY')}
              className={`rounded-2xl border p-4 text-left transition ${
                paymentMethod === 'RAZORPAY'
                  ? 'border-[#218C4B] bg-[#E9F5EC]'
                  : 'border-[#E2EBE0] bg-[#F8FBF6]'
              }`}
            >
              <div className="font-extrabold text-[#202820]">Online (Razorpay)</div>
              <div className="text-[#5C6B5C] mt-0.5">UPI, Cards, Net Banking · Server-verified</div>
            </button>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="lg:col-span-5">
        <div className="fb-card p-5 space-y-4 sticky top-28">
          <h2 className="text-base font-extrabold text-[#202820]">Order Summary</h2>
          <div className="divide-y divide-[#EDF3EA] max-h-64 overflow-y-auto">
            {cart.items.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-[#202820] truncate">{item.productName}</div>
                  <div className="text-[#5C6B5C]">
                    {item.variantLabel} × {item.quantity}
                  </div>
                </div>
                <div className="font-bold text-[#202820]">{formatINR(item.lineTotal)}</div>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 border-t border-[#E2EBE0] pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[#5C6B5C]">Subtotal</span>
              <span className="font-semibold">{formatINR(cart.subtotal)}</span>
            </div>
            {cart.couponDiscount > 0 && (
              <div className="flex justify-between text-[#218C4B]">
                <span>Coupon ({cart.couponCode})</span>
                <span className="font-bold">−{formatINR(cart.couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#5C6B5C]">Delivery Fee</span>
              <span className="font-semibold">
                {cart.deliveryFee === 0 ? 'FREE' : formatINR(cart.deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#E2EBE0] pt-2 text-base font-extrabold text-[#202820]">
              <span>Grand Total</span>
              <span>{formatINR(cart.grandTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={placing}
            onClick={handlePlaceOrder}
            className="w-full rounded-2xl bg-[#218C4B] py-3.5 text-sm font-extrabold text-white shadow-sm hover:bg-[#176937] disabled:bg-[#C6D5C6] transition"
          >
            {placing ? 'Reserving Fresh Stock...' : `Place Order · ${formatINR(cart.grandTotal)}`}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#5C6B5C]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#218C4B]" />
            Atomic FEFO inventory reservation prevents overselling
          </p>
        </div>
      </div>
    </div>
  );
}
