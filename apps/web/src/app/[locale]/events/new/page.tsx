'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/routing';
import {
  EVENT_CATEGORIES,
  EVENT_PRIVACY,
  LANGUAGES,
  type EventDetail,
  type Language,
} from '@app/shared-types';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';

interface City {
  id: string;
  name: string;
}

export default function NewEventPage() {
  const t = useTranslations('create');
  const router = useRouter();
  const { user, ready } = useAuth();
  const [cities, setCities] = useState<City[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'NETWORKING',
    privacy: 'PUBLIC',
    cityId: '',
    startsAt: '',
    addressExact: '',
    locationName: '',
    maxParticipants: '',
    spokenLanguages: ['ENGLISH'] as Language[],
  });

  useEffect(() => {
    api<City[]>('/cities').then(setCities).catch(() => setCities([]));
  }, []);

  useEffect(() => {
    if (ready && !user) router.push('/login');
  }, [ready, user, router]);

  const toggleLang = (l: Language) =>
    setForm((f) => ({
      ...f,
      spokenLanguages: f.spokenLanguages.includes(l)
        ? f.spokenLanguages.filter((x) => x !== l)
        : [...f.spokenLanguages, l],
    }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const created = await api<EventDetail>('/events', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          startsAt: new Date(form.startsAt).toISOString(),
          maxParticipants: form.maxParticipants ? Number(form.maxParticipants) : undefined,
          locationName: form.locationName || undefined,
        }),
      });
      router.push(`/events/${created.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-x py-16">
      <h1 className="font-display text-4xl tracking-tightest">{t('title')}</h1>
      <form onSubmit={submit} className="mt-10 max-w-2xl space-y-6">
        <div>
          <label className="label">{t('name')}</label>
          <input
            required
            className="input"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
        </div>
        <div>
          <label className="label">{t('description')}</label>
          <textarea
            required
            rows={5}
            className="input"
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label className="label">{t('category')}</label>
            <select
              className="input"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            >
              {EVENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">{t('city')}</label>
            <select
              required
              className="input"
              value={form.cityId}
              onChange={(e) => setForm((f) => ({ ...f, cityId: e.target.value }))}
            >
              <option value="">—</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="label">{t('privacy')}</label>
          <div className="space-y-2">
            {EVENT_PRIVACY.map((p) => (
              <label key={p} className="flex cursor-pointer items-center gap-3 text-sm">
                <input
                  type="radio"
                  name="privacy"
                  checked={form.privacy === p}
                  onChange={() => setForm((f) => ({ ...f, privacy: p }))}
                />
                {t(
                  p === 'PUBLIC'
                    ? 'privacyPublic'
                    : p === 'REQUEST_ACCESS'
                      ? 'privacyRequest'
                      : 'privacyPrivate',
                )}
              </label>
            ))}
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label className="label">{t('startsAt')}</label>
            <input
              type="datetime-local"
              required
              className="input"
              value={form.startsAt}
              onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">{t('maxParticipants')}</label>
            <input
              type="number"
              min={1}
              className="input"
              value={form.maxParticipants}
              onChange={(e) => setForm((f) => ({ ...f, maxParticipants: e.target.value }))}
            />
          </div>
        </div>
        <div>
          <label className="label">{t('address')}</label>
          <input
            required
            className="input"
            value={form.addressExact}
            onChange={(e) => setForm((f) => ({ ...f, addressExact: e.target.value }))}
          />
          <p className="mt-1 text-xs text-muted">{t('addressNote')}</p>
        </div>
        <div>
          <label className="label">{t('locationName')}</label>
          <input
            className="input"
            value={form.locationName}
            onChange={(e) => setForm((f) => ({ ...f, locationName: e.target.value }))}
          />
        </div>
        <div>
          <label className="label">{t('languages')}</label>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <button
                type="button"
                key={l}
                onClick={() => toggleLang(l)}
                className={`tag ${form.spokenLanguages.includes(l) ? 'border-ink text-ink' : ''}`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={busy} className="btn-primary">
          {t('submit')}
        </button>
      </form>
    </div>
  );
}
