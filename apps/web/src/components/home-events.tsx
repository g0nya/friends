'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Paginated, EventListItem } from '@app/shared-types';
import { api } from '@/lib/api';
import { EventCard } from './event-card';

export function HomeEvents() {
  const t = useTranslations('events');
  const [events, setEvents] = useState<EventListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<Paginated<EventListItem>>('/events?pageSize=6')
      .then((r) => setEvents(r.items))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-sm text-muted">…</p>;
  if (!events.length) return <p className="text-sm text-muted">{t('empty')}</p>;

  return (
    <div className="grid gap-px bg-hairline sm:grid-cols-2 lg:grid-cols-3">
      {events.map((e) => (
        <EventCard key={e.id} event={e} />
      ))}
    </div>
  );
}
