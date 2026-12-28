'use client';

import React, { useState } from 'react';
import { FreshBasketLogo } from '@freshbasket/ui/brand';

interface AdminLoginProps {
  apiUrl: string;
  onSuccess: (token: string) => void;
}

export function AdminLogin({ apiUrl, onSuccess }: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || 'Login failed');
      if (!['ADMIN', 'SUPER_ADMIN'].includes(json.data.user.role)) {
        throw new Error('This account does not have Admin access.');
      }
      window.localStorage.setItem('fb_admin_token', json.data.tokens.accessToken);
      onSuccess(json.data.tokens.accessToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F4F7F3]">
      <form onSubmit={handleLogin} className="ops-card w-full max-w-md p-8 space-y-5">
        <FreshBasketLogo showTagline />
        <div>
          <h1 className="text-xl font-extrabold text-[#202820]">Admin Operations Sign In</h1>
          <p className="text-xs text-[#5C6B5C] mt-1">
            Restricted to authorised FreshBasket operations &amp; admin staff.
          </p>
        </div>
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}
        <input
          type="email"
          required
          placeholder="Admin email"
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
          disabled={submitting}
          className="w-full rounded-xl bg-[#218C4B] py-3 text-sm font-extrabold text-white hover:bg-[#176937] disabled:opacity-60 transition"
        >
          {submitting ? 'Signing in...' : 'Sign In to Admin Console'}
        </button>
      </form>
    </div>
  );
}
