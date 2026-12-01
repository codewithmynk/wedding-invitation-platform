'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const nextPath = params.get('next') || '/create';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'signup' | 'magic'>('login');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg('');
    const supabase = createClient();

    if (mode === 'magic') {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}${nextPath}` },
      });
      setMsg(error ? error.message : 'Magic login link sent! Check your email.');
      setLoading(false);
      return;
    }

    if (mode === 'signup') {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setMsg(error.message);
        setLoading(false);
        return;
      }
      if (data.session) {
        router.push(nextPath);
        router.refresh();
        return;
      }
      setMsg('Account created! Please check your email to confirm, then sign in.');
      setLoading(false);
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setMsg(error.message);
      setLoading(false);
      return;
    }
    router.push(nextPath);
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#faf6f0] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-amber-900/15 p-8 shadow-lg">
        <Link href="/" className="text-xs font-semibold text-[#8b1526] uppercase tracking-widest">
          ← Shubh Kankotri
        </Link>
        <h1 className="text-3xl font-serif font-bold mt-3">
          {mode === 'signup' ? 'Create Account' : mode === 'magic' ? 'Magic Link Login' : 'Welcome Back'}
        </h1>
        <p className="text-sm text-stone-500 mt-1">Sign in to build, edit, or manage your wedding invitation.</p>

        <div className="flex gap-2 mt-5 text-xs">
          {(['login', 'signup', 'magic'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-3 py-1.5 rounded-full border ${
                mode === m ? 'bg-[#8b1526] text-white border-[#8b1526]' : 'border-stone-300 text-stone-600'
              }`}
            >
              {m === 'login' ? 'Password' : m === 'signup' ? 'Sign Up' : 'Magic Link'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="couple@example.com"
              className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          {mode !== 'magic' && (
            <div>
              <label className="block text-xs font-semibold uppercase text-stone-600 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {msg && <p className="text-sm text-[#8b1526] bg-rose-50 p-3 rounded-xl">{msg}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-[#8b1526] text-[#f7e2a8] font-semibold text-sm disabled:opacity-60"
          >
            {loading ? 'Please wait...' : mode === 'signup' ? 'Create Account' : mode === 'magic' ? 'Send Magic Link' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading...</div>}>
      <LoginInner />
    </Suspense>
  );
}
