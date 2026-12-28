'use client';

import React, { useState } from 'react';
import { AlertCircle, KeyRound, MapPin, Navigation, Phone } from 'lucide-react';
import { formatINR } from '@freshbasket/ui/utils';

interface DeliveryCardProps {
  delivery: any;
  onPickup: (id: string) => void;
  onComplete: (id: string, otp: string) => void;
  onFail: (id: string, reason: string) => void;
}

export function DeliveryCard({ delivery: d, onPickup, onComplete, onFail }: DeliveryCardProps) {
  const [otp, setOtp] = useState('');
  const [showFail, setShowFail] = useState(false);
  const [failReason, setFailReason] = useState('');

  return (
    <div className="rounded-2xl bg-white border border-[#E2EBE0] p-4 space-y-3">
      <div className="flex justify-between items-center">
        <span className="font-mono text-sm font-extrabold">{d.order.orderNumber}</span>
        <span className="rounded-full bg-[#E9F5EC] px-2.5 py-0.5 text-[11px] font-bold text-[#218C4B]">
          {d.status}
        </span>
      </div>

      <div className="text-xs text-[#4A594A] space-y-1">
        <div className="flex items-start gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-[#218C4B] shrink-0 mt-0.5" />
          <span>
            {d.order.address.recipientName} — {d.order.address.line1} ({d.order.address.pincode})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Phone className="h-3.5 w-3.5 text-[#218C4B]" />
          <span>{d.order.address.phone}</span>
        </div>
        {d.order.deliveryInstructions && (
          <div className="text-[11px] italic text-[#5C6B5C]">
            Note: {d.order.deliveryInstructions}
          </div>
        )}
        <div className="font-bold text-[#202820]">
          Payout: {formatINR(d.riderPayout)} · Order: {formatINR(d.order.grandTotal)} ({d.order.paymentMethod})
        </div>
      </div>

      {d.status === 'ASSIGNED' && (
        <button
          type="button"
          onClick={() => onPickup(d.id)}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#218C4B] py-2.5 text-xs font-extrabold text-white"
        >
          <Navigation className="h-3.5 w-3.5" /> Confirm Pickup &amp; Start Delivery
        </button>
      )}

      {d.status === 'IN_TRANSIT' && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6B7A6B]" />
              <input
                placeholder="Customer OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="w-full rounded-xl border border-[#DCE6D9] py-2 pl-8 pr-3 text-xs font-mono"
              />
            </div>
            <button
              type="button"
              onClick={() => onComplete(d.id, otp)}
              className="rounded-xl bg-[#FF9F43] px-4 py-2 text-xs font-extrabold text-[#202820]"
            >
              Verify &amp; Deliver
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowFail((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:underline"
          >
            <AlertCircle className="h-3 w-3" /> Report failed delivery
          </button>
          {showFail && (
            <div className="flex gap-2 pt-1">
              <input
                value={failReason}
                onChange={(e) => setFailReason(e.target.value)}
                placeholder="Reason (e.g. customer unreachable)"
                className="flex-1 rounded-xl border border-red-200 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                disabled={!failReason.trim()}
                onClick={() => {
                  onFail(d.id, failReason.trim());
                  setShowFail(false);
                }}
                className="rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
              >
                Submit
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
