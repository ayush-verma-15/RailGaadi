'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Loader2, Radio, ShieldCheck } from 'lucide-react';

export default function LoginPage() {
  if (process.env.NODE_ENV === 'production') {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-220px)] max-w-md items-center justify-center py-8">
        <div className="glass-panel w-full rounded-3xl border-cyan-500/20 p-6 text-center md:p-8">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500 text-slate-950">
            <Radio className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-black text-white">Passenger Login Unavailable</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Passenger login will be available after an authorized booking-ownership provider and OTP verification are configured.
          </p>
        </div>
      </div>
    );
  }

  return <DevelopmentLoginPage />;
}

function DevelopmentLoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: '', pnr: '', trainNumber: '', journeyDate: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Login failed');
        return;
      }

      const currentParams = new URLSearchParams(window.location.search);
      const next = currentParams.get('next');
      router.replace(next && next.startsWith('/') ? next : '/');
      router.refresh();
    } catch {
      setError('Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-220px)] max-w-md items-center justify-center py-8">
      <div className="glass-panel w-full rounded-3xl p-6 md:p-8 border-cyan-500/20">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500 text-slate-950">
            <Radio className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-black text-white">Passenger Verification</h1>
          <p className="mt-2 text-sm text-slate-400">Sign in using your ticket journey details.</p>
        </div>

        {error && (
          <div className="mb-5 flex gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { label: 'Username', name: 'username', type: 'text', placeholder: 'Passenger name', maxLength: undefined },
            { label: 'PNR Number', name: 'pnr', type: 'text', placeholder: '10-digit PNR', maxLength: 10 },
            { label: 'Train Number', name: 'trainNumber', type: 'text', placeholder: 'e.g. 22436', maxLength: 5 },
            { label: 'Journey Date', name: 'journeyDate', type: 'date', placeholder: '', maxLength: undefined },
          ].map((field) => (
            <label key={field.name} className="block">
              <span className="mb-2 block text-xs font-bold font-mono text-slate-300">{field.label}</span>
              <input
                name={field.name}
                type={field.type}
                value={form[field.name as keyof typeof form]}
                onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.value }))}
                placeholder={field.placeholder}
                maxLength={field.maxLength}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20"
              />
            </label>
          ))}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-black text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {loading ? 'Verifying journey...' : 'Verify & Sign In'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs leading-relaxed text-slate-500">
          Local test login only. Production access requires authorized booking-ownership verification and OTP confirmation.
        </p>
      </div>
    </div>
  );
}
