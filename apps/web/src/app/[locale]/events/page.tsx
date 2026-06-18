'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { EVENT_CATEGORIES, LANGUAGES, type EventListItem, type Paginated } from '@app/shared-types';
import { api } from '@/lib/api';
import { EventCard } from '@/components/event-card';

interface City {
  id: string;
  name: string;
}

export default function EventsPage() {
  const t = useTranslations('events');
  const [items, setItems] = useState<EventListItem[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: '', cityId: '', category: '', language: '' });

  const query = useMemo(() => {
    const p = new URLSearchParams({ pageSize: '24' });
    if (filters.q) p.set('q', filters.q);
    if (filters.cityId) p.set('cityId', filters.cityId);
    if (filters.category) p.set('category', filters.category);
    if (filters.language) p.set('language', filters.language);
    return p.toString();
  }, [filters]);

  useEffect(() => {
    api<City[]>('/cities').then(setCities).catch(() => setCities([]));
  }, []);

  useEffect(() => {
    setLoading(true);
    const id = setTimeout(() => {
      api<Paginated<EventListItem>>(`/events?${query}`)
        .then((r) => setItems(r.items))
        .catch(() => setItems([]))
        .finally(() => setLoading(false));
    }, 250); // debounce search
    return () => clearTimeout(id);
  }, [query]);

  return (
    <div className="container-x py-16">
      <h1 className="font-display text-4xl tracking-tightest">{t('title')}</h1>

      <div className="mt-10 grid gap-4 border-y border-hairline py-6 md:grid-cols-4">
        <input
          className="input"
          placeholder={t('searchPlaceholder')}
          value={filters.q}
          onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
        />
        <select
          className="input"
          value={filters.cityId}
          onChange={(e) => setFilters((f) => ({ ...f, cityId: e.target.value }))}
        >
          <option value="">{t('anyCity')}</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className="input"
          value={filters.category}
          onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
        >
          <option value="">{t('anyCategory')}</option>
          {EVENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c.replace('_', ' ')}
            </option>
          ))}
        </select>
        <select
          className="input"
          value={filters.language}
          onChange={(e) => setFilters((f) => ({ ...f, language: e.target.value }))}
        >
          <option value="">{t('anyLanguage')}</option>
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-10">
        {loading ? (
          <p className="text-sm text-muted">…</p>
        ) : items.length ? (
          <div className="grid gap-px bg-hairline sm:grid-cols-2 lg:grid-cols-3">
            {items.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">{t('empty')}</p>
        )}
      </div>
    </div>
  );
}
