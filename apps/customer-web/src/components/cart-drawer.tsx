'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBasket, Tag, Trash2, Truck, X } from 'lucide-react';
import { formatINR } from '@freshbasket/ui/utils';
import { useApp } from './providers';

export function CartDrawer() {
  const {
    user,
    cart,
    cartOpen,
    setCartOpen,
    updateCartItem,
    applyCoupon,
    removeCoupon,
    toast,
  } = useApp();
  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Invalid coupon', 'error');
    } finally {
      setApplying(false);
    }
  };

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 z-50 bg-[#112015]/45 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="fixed right-0 top-0 bottom-0 z-50 flex w-full max-w-md flex-col bg-[#F8FBF6] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E2EBE0] bg-white px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E9F5EC] text-[#218C4B]">
                  <ShoppingBasket className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#202820]">Your FreshBasket</h2>
                  <p className="text-xs text-[#5C6B5C]">
                    {cart?.itemCount ?? 0} item{(cart?.itemCount ?? 0) === 1 ? '' : 's'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-xl p-2 text-[#5C6B5C] hover:bg-[#F1F6EE]"
                aria-label="Close cart"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {!user ? (
                <div className="fb-card p-6 text-center space-y-3 mt-10">
                  <ShoppingBasket className="mx-auto h-10 w-10 text-[#218C4B]" />
                  <h3 className="text-base font-bold text-[#202820]">Sign in to save your basket</h3>
                  <p className="text-xs text-[#5C6B5C]">
                    Your cart syncs across devices with live warehouse stock validation.
                  </p>
                  <Link
                    href="/auth"
                    onClick={() => setCartOpen(false)}
                    className="inline-flex w-full justify-center rounded-2xl bg-[#218C4B] py-2.5 text-sm font-bold text-white hover:bg-[#176937] transition"
                  >
                    Sign In / Register
                  </Link>
                </div>
              ) : !cart || cart.items.length === 0 ? (
                <div className="fb-card p-8 text-center space-y-3 mt-10">
                  <ShoppingBasket className="mx-auto h-10 w-10 text-[#8BC34A]" />
                  <h3 className="text-base font-bold text-[#202820]">Your basket is empty</h3>
                  <p className="text-xs text-[#5C6B5C]">
                    Add farm-fresh fruits, leafy greens, and daily essentials to get started.
                  </p>
                  <Link
                    href="/products"
                    onClick={() => setCartOpen(false)}
                    className="inline-flex justify-center rounded-2xl bg-[#218C4B] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#176937] transition"
                  >
                    Browse Fresh Produce
                  </Link>
                </div>
              ) : (
                <>
                  {/* Free delivery nudge */}
                  <div className="rounded-2xl bg-[#E9F5EC] border border-[#CBE6D2] px-4 py-3 flex items-center gap-2.5 text-xs font-semibold text-[#176937]">
                    <Truck className="h-4 w-4 shrink-0" />
                    {cart.freeDeliveryRemaining > 0 ? (
                      <span>
                        Add <strong>{formatINR(cart.freeDeliveryRemaining)}</strong> more for free
                        express delivery
                      </span>
                    ) : (
                      <span>You unlocked FREE express delivery!</span>
                    )}
                  </div>

                  {/* Items */}
                  <div className="space-y-2.5">
                    {cart.items.map((item) => (
                      <div key={item.id} className="fb-card p-3 flex items-center gap-3">
                        <img
                          src={item.imageUrl}
                          alt={item.productName}
                          className="h-16 w-16 rounded-xl object-cover bg-[#F8FBF6] shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <Link
                            href={`/products/${item.productSlug}`}
                            onClick={() => setCartOpen(false)}
                            className="text-sm font-bold text-[#202820] hover:text-[#218C4B] line-clamp-1"
                          >
                            {item.productName}
                          </Link>
                          <div className="text-xs text-[#5C6B5C]">{item.variantLabel}</div>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="text-sm font-extrabold text-[#202820]">
                              {formatINR(item.lineTotal)}
                            </span>
                            {item.originalUnitPrice > item.unitPrice && (
                              <span className="text-[11px] text-[#7E8C7E] line-through">
                                {formatINR(item.originalUnitPrice * item.quantity)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-2">
                          <button
                            type="button"
                            onClick={() => updateCartItem(item.id, 0)}
                            className="text-[#889688] hover:text-red-500 transition"
                            aria-label="Remove item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                          <div className="flex items-center rounded-xl bg-[#218C4B] text-white">
                            <button
                              type="button"
                              onClick={() => updateCartItem(item.id, item.quantity - 1)}
                              className="p-1.5 hover:bg-[#176937] rounded-l-xl"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-6 text-center text-xs font-bold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartItem(item.id, item.quantity + 1)}
                              className="p-1.5 hover:bg-[#176937] rounded-r-xl"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Coupon */}
                  <div className="fb-card p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#202820]">
                      <Tag className="h-3.5 w-3.5 text-[#FF9F43]" /> Apply Coupon
                    </div>
                    {cart.couponCode ? (
                      <div className="flex items-center justify-between rounded-xl bg-[#E9F5EC] px-3 py-2 text-xs font-bold text-[#218C4B]">
                        <span>{cart.couponCode} applied</span>
                        <button
                          type="button"
                          onClick={removeCoupon}
                          className="text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleApplyCoupon} className="flex gap-2">
                        <input
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="Try FRESH50 or FARM10"
                          className="flex-1 rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3 py-2 text-xs uppercase focus:border-[#218C4B] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={applying}
                          className="rounded-xl bg-[#202820] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#218C4B] transition"
                        >
                          Apply
                        </button>
                      </form>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Footer Totals */}
            {user && cart && cart.items.length > 0 && (
              <div className="border-t border-[#E2EBE0] bg-white p-4 space-y-3">
                <div className="space-y-1.5 text-xs text-[#4A594A]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-semibold text-[#202820]">{formatINR(cart.subtotal)}</span>
                  </div>
                  {cart.productDiscount > 0 && (
                    <div className="flex justify-between text-[#218C4B]">
                      <span>You save on produce</span>
                      <span className="font-bold">−{formatINR(cart.productDiscount)}</span>
                    </div>
                  )}
                  {cart.couponDiscount > 0 && (
                    <div className="flex justify-between text-[#218C4B]">
                      <span>Coupon ({cart.couponCode})</span>
                      <span className="font-bold">−{formatINR(cart.couponDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Delivery fee</span>
                    <span className="font-semibold text-[#202820]">
                      {cart.deliveryFee === 0 ? 'FREE' : formatINR(cart.deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#E8EFE6] pt-2 text-sm font-extrabold text-[#202820]">
                    <span>Total payable</span>
                    <span>{formatINR(cart.grandTotal)}</span>
                  </div>
                </div>
                <Link
                  href="/checkout"
                  onClick={() => setCartOpen(false)}
                  className="flex w-full items-center justify-center rounded-2xl bg-[#218C4B] py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#176937] transition"
                >
                  Proceed to Checkout · {formatINR(cart.grandTotal)}
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
