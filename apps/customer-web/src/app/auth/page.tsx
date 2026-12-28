'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Leaf, ShieldCheck } from 'lucide-react';
import { useApp } from '@/components/providers';

export default function AuthPage() {
  const router = useRouter();
  const { login, register, toast } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        await register({
          fullName: form.fullName,
          email: form.email,
          phone: form.phone || undefined,
          password: form.password,
        });
      }
      router.push('/');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Authentication failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="grid grid-cols-1 md:grid-cols-2 overflow-hidden rounded-[2rem] border border-[#DCE6D9] bg-white shadow-lg">
        {/* Left brand panel */}
        <div className="hidden md:flex flex-col justify-between bg-gradient-to-br from-[#174A2D] to-[#218C4B] p-10 text-white">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold">
              <Leaf className="h-3.5 w-3.5 text-[#D4F596]" /> Fresh from Farm. Fast to Home.
            </span>
            <h1 className="text-3xl font-extrabold leading-tight">
              Your neighbourhood farm-fresh hub in Guntur &amp; Vijayawada.
            </h1>
            <p className="text-sm text-white/80 leading-relaxed">
              Manage your saved baskets, track every picking &amp; packing update live, and unlock
              verified Freshness Passports on every order.
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 p-4 text-xs space-y-1.5">
            <div className="font-bold flex items-center gap-1.5 text-[#D4F596]">
              <ShieldCheck className="h-4 w-4" /> Security First
            </div>
            <p className="text-white/75">
              JWT access &amp; rotating refresh tokens with bcrypt password hashing. Dev seed
              accounts are listed in the project README — never hardcoded in the UI.
            </p>
          </div>
        </div>

        {/* Right form */}
        <div className="p-8 md:p-10 space-y-6">
          <div className="flex rounded-2xl bg-[#F2F7F0] p-1">
            {(['login', 'register'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setMode(tab)}
                className={`flex-1 rounded-xl py-2 text-xs font-extrabold transition ${
                  mode === tab ? 'bg-white text-[#218C4B] shadow-xs' : 'text-[#5C6B5C]'
                }`}
              >
                {tab === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-[#202820]">
              {mode === 'login' ? 'Welcome back' : 'Join FreshBasket'}
            </h2>
            <p className="text-xs text-[#5C6B5C] mt-1">
              {mode === 'login'
                ? 'Sign in with your email and password.'
                : 'Start ordering fresh fruits & vegetables in minutes.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#3C4A3C]">Full name</label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Priya Sharma"
                    className="w-full rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3.5 py-2.5 text-sm focus:border-[#218C4B] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#3C4A3C]">Mobile number (optional)</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="9876543210"
                    className="w-full rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3.5 py-2.5 text-sm focus:border-[#218C4B] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#3C4A3C]">Email address</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3.5 py-2.5 text-sm focus:border-[#218C4B] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-[#3C4A3C]">Password</label>
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={mode === 'register' ? 'Min 8 chars, 1 uppercase, 1 number' : 'Enter password'}
                className="w-full rounded-xl border border-[#DCE6D9] bg-[#F8FBF6] px-3.5 py-2.5 text-sm focus:border-[#218C4B] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-[#218C4B] py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#176937] disabled:opacity-60 transition"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Free Account'}
            </button>
          </form>

          <p className="text-center text-xs text-[#6B7A6B]">
            By continuing, you agree to our{' '}
            <Link href="/" className="text-[#218C4B] font-semibold hover:underline">
              Terms &amp; Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
