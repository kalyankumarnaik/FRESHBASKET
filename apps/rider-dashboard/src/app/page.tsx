'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  LogOut,
  MapPin,
  Navigation,
  Phone,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import { FreshBasketLogo } from '@freshbasket/ui/brand';
import { formatINR } from '@freshbasket/ui/utils';
import { DeliveryCard } from '@/components/delivery-card';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function RiderDashboardPage() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [profile, setProfile] = useState<any | null>(null);
  const [otpMap, setOtpMap] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('fb_rider_token') : null;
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
      const data = await authFetch('/riders/me');
      setProfile(data);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to load rider profile');
    }
  }, [token, authFetch]);

  useEffect(() => {
    if (token) load();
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
      if (!['RIDER', 'ADMIN', 'SUPER_ADMIN'].includes(json.data.user.role)) {
        throw new Error('This account does not have Rider access.');
      }
      window.localStorage.setItem('fb_rider_token', json.data.tokens.accessToken);
      setToken(json.data.tokens.accessToken);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  const toggleFlag = async (field: 'isOnline' | 'locationOptIn', value: boolean) => {
    try {
      await authFetch('/riders/availability', {
        method: 'PATCH',
        body: JSON.stringify({ [field]: value }),
      });
      setMessage(
        field === 'locationOptIn'
          ? value
            ? 'GPS sharing enabled while actively online.'
            : 'GPS location sharing turned off.'
          : value
            ? 'You are now ONLINE for deliveries.'
            : 'You are now OFFLINE.',
      );
      load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const pickup = async (deliveryId: string) => {
    try {
      await authFetch(`/riders/deliveries/${deliveryId}/pickup`, { method: 'POST' });
      setMessage('Picked up! Order marked Out for Delivery.');
      load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Pickup failed');
    }
  };

  const complete = async (deliveryId: string) => {
    const otp = otpMap[deliveryId] || '';
    try {
      await authFetch(`/riders/deliveries/${deliveryId}/complete`, {
        method: 'POST',
        body: JSON.stringify({ otp }),
      });
      setMessage('OTP verified! Delivery completed & payout recorded.');
      load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'OTP verification failed');
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-3xl bg-white border border-[#DCE6D9] p-7 space-y-5 shadow-md"
        >
          <FreshBasketLogo showTagline />
          <div>
            <h1 className="text-xl font-extrabold">Rider Delivery PWA</h1>
            <p className="text-xs text-[#5C6B5C] mt-1">Sign in to view assigned hub deliveries.</p>
          </div>
          {authError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-semibold">
              {authError}
            </div>
          )}
          <input
            type="email"
            required
            placeholder="Rider email"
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
            className="w-full rounded-2xl bg-[#218C4B] py-3 text-sm font-extrabold text-white"
          >
            Sign In
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen max-w-md bg-[#F8FBF6] pb-12 shadow-lg">
      <header className="bg-[#218C4B] text-white px-5 py-4 flex items-center justify-between">
        <div>
          <div className="text-sm font-extrabold">FreshBasket Rider</div>
          <div className="text-[11px] text-white/80">
            {profile?.warehouse?.name ?? 'Loading hub...'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            window.localStorage.removeItem('fb_rider_token');
            setToken(null);
          }}
          className="rounded-xl bg-white/15 p-2"
          aria-label="Sign out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </header>

      <main className="p-4 space-y-4">
        {message && (
          <div className="rounded-2xl bg-[#E9F5EC] border border-[#CBE6D2] px-4 py-2.5 text-xs font-bold text-[#176937]">
            {message}
          </div>
        )}

        {/* Stats */}
        {profile && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white border border-[#E2EBE0] p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5C6B5C]">
                  <Wallet className="h-3.5 w-3.5 text-[#218C4B]" /> Earnings
                </div>
                <div className="text-xl font-extrabold mt-1">
                  {formatINR(profile.totalEarnings)}
                </div>
              </div>
              <div className="rounded-2xl bg-white border border-[#E2EBE0] p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5C6B5C]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#218C4B]" /> Completed
                </div>
                <div className="text-xl font-extrabold mt-1">{profile.totalDeliveries}</div>
              </div>
            </div>

            {/* Availability & Privacy Controls */}
            <div className="rounded-2xl bg-white border border-[#E2EBE0] p-4 space-y-3">
              <label className="flex items-center justify-between text-xs font-bold">
                <span>Online for new deliveries</span>
                <input
                  type="checkbox"
                  checked={profile.isOnline}
                  onChange={(e) => toggleFlag('isOnline', e.target.checked)}
                  className="h-4 w-4 accent-[#218C4B]"
                />
              </label>
              <label className="flex items-start justify-between gap-3 text-xs border-t border-[#EDF3EA] pt-3">
                <div>
                  <div className="font-bold flex items-center gap-1">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#FF9F43]" /> Opt-in GPS tracking
                  </div>
                  <p className="text-[11px] text-[#5C6B5C] mt-0.5">
                    Location is only shared when online and explicitly enabled by you.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={profile.locationOptIn}
                  onChange={(e) => toggleFlag('locationOptIn', e.target.checked)}
                  className="h-4 w-4 mt-1 accent-[#218C4B]"
                />
              </label>
            </div>

            {/* Deliveries */}
            <div className="space-y-3">
              <h2 className="text-sm font-extrabold">Assigned &amp; Recent Deliveries</h2>
              {profile.deliveries.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E2EBE0] p-6 text-center text-xs text-[#5C6B5C]">
                  No deliveries assigned yet.
                </div>
              ) : (
                profile.deliveries.map((d: any) => (
                  <DeliveryCard
                    key={d.id}
                    delivery={d}
                    onPickup={pickup}
                    onComplete={async (id, otp) => {
                      try {
                        await authFetch(`/riders/deliveries/${id}/complete`, {
                          method: 'POST',
                          body: JSON.stringify({ otp }),
                        });
                        setMessage('OTP verified! Delivery completed & payout recorded.');
                        load();
                      } catch (err) {
                        setMessage(err instanceof Error ? err.message : 'OTP verification failed');
                      }
                    }}
                    onFail={async (id, reason) => {
                      try {
                        await authFetch(`/riders/deliveries/${id}/fail`, {
                          method: 'POST',
                          body: JSON.stringify({ reason }),
                        });
                        setMessage('Failed delivery reported to hub.');
                        load();
                      } catch (err) {
                        setMessage(err instanceof Error ? err.message : 'Could not report failure');
                      }
                    }}
                  />
                ))
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
