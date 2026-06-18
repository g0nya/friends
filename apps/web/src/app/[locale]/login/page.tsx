'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import { useAuth } from '@/lib/auth-store';
import { ApiError } from '@/lib/api';

export default function LoginPage() {
  const t = useTranslations('auth');
  const router = useRouter();
  const login = useAuth((s) => s.login);
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(form.email, form.password);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-x flex justify-center py-24">
      <form onSubmit={submit} className="w-full max-w-sm">
        <h1 className="font-display text-3xl tracking-tightest">{t('loginTitle')}</h1>
        <div className="mt-8 space-y-4">
          <div>
            <label className="label">{t('email')}</label>
            <input
              type="email"
              required
              className="input"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">{t('password')}</label>
            <input
              type="password"
              required
              className="input"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />
          </div>
        </div>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="btn-primary mt-6 w-full">
          {t('submitLogin')}
        </button>
        <div className="mt-6 flex justify-between text-sm text-muted">
          <Link href="/forgot-password" className="hover:text-ink">
            {t('forgot')}
          </Link>
          <Link href="/register" className="hover:text-ink">
            {t('noAccount')} {t('submitRegister')}
          </Link>
        </div>
      </form>
    </div>
  );
}
