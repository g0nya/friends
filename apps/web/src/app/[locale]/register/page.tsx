'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import { useAuth } from '@/lib/auth-store';
import { ApiError } from '@/lib/api';

export default function RegisterPage() {
  const t = useTranslations('auth');
  const router = useRouter();
  const { register, login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '', displayName: '', countryCode: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await register({
        email: form.email,
        password: form.password,
        displayName: form.displayName,
        countryCode: form.countryCode || undefined,
      });
      await login(form.email, form.password).catch(() => undefined);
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
        <h1 className="font-display text-3xl tracking-tightest">{t('registerTitle')}</h1>
        <div className="mt-8 space-y-4">
          <div>
            <label className="label">{t('displayName')}</label>
            <input
              required
              className="input"
              value={form.displayName}
              onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
            />
          </div>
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
              minLength={10}
              className="input"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">{t('country')}</label>
            <input
              maxLength={2}
              placeholder="US, CN, ES…"
              className="input uppercase"
              value={form.countryCode}
              onChange={(e) => setForm((f) => ({ ...f, countryCode: e.target.value }))}
            />
          </div>
        </div>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="btn-primary mt-6 w-full">
          {t('submitRegister')}
        </button>
        <p className="mt-6 text-sm text-muted">
          {t('hasAccount')}{' '}
          <Link href="/login" className="hover:text-ink">
            {t('submitLogin')}
          </Link>
        </p>
      </form>
    </div>
  );
}
