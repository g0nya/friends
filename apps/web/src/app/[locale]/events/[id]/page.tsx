'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { EventDetail } from '@app/shared-types';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-store';
import { EventChat } from '@/components/event-chat';

export default function EventDetailPage() {
  const t = useTranslations('events');
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    api<EventDetail>(`/events/${id}`)
      .then(setEvent)
      .catch((e: ApiError) => setError(e.message));

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const join = async () => {
    setBusy(true);
    try {
      await api(`/events/${id}/participants/join`, { method: 'POST', body: '{}' });
      await load();
    } finally {
      setBusy(false);
    }
  };

  const leave = async () => {
    setBusy(true);
    try {
      await api(`/events/${id}/participants/leave`, { method: 'DELETE' });
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (error) return <div className="container-x py-20 text-muted">{error}</div>;
  if (!event) return <div className="container-x py-20 text-muted">…</div>;

  const date = new Date(event.startsAt);
  const isApproved = event.viewerStatus === 'APPROVED' || event.viewerStatus === 'ORGANIZER';
  const isPending = event.viewerStatus === 'PENDING';

  return (
    <article className="container-x py-16">
      <div className="grid gap-12 md:grid-cols-3">
        <div className="md:col-span-2">
          <span className="tag">{event.category.replace('_', ' ')}</span>
          <h1 className="mt-4 font-display text-4xl leading-tight tracking-tightest">
            {event.title}
          </h1>
          <p className="mt-2 text-muted">
            {event.cityName} ·{' '}
            {date.toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })}
          </p>

          {event.coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={event.coverUrl} alt="" className="mt-8 aspect-video w-full object-cover" />
          )}

          <p className="mt-8 whitespace-pre-line leading-relaxed">{event.description}</p>

          {event.photos.length > 1 && (
            <div className="mt-8 grid grid-cols-3 gap-px bg-hairline">
              {event.photos.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.id} src={p.url} alt="" className="aspect-square w-full object-cover" />
              ))}
            </div>
          )}
        </div>

        <aside className="md:col-span-1">
          <div className="card sticky top-8 p-6">
            <div className="label">{t('city')}</div>
            <p className="mb-4">{event.locationName ?? event.cityName}</p>

            <div className="label">{t('language')}</div>
            <p className="mb-4">{event.spokenLanguages.join(', ')}</p>

            <div className="label">Address</div>
            {/* Exact address only present in the payload when viewer is approved */}
            {event.addressExact ? (
              <p className="mb-6">{event.addressExact}</p>
            ) : (
              <p className="mb-6 text-sm text-muted">{t('addressHidden')}</p>
            )}

            {user ? (
              isApproved ? (
                event.viewerStatus === 'ORGANIZER' ? (
                  <span className="tag">Organizer</span>
                ) : (
                  <button onClick={leave} disabled={busy} className="btn-outline w-full">
                    {t('leave')} · {t('approved')}
                  </button>
                )
              ) : isPending ? (
                <button disabled className="btn-outline w-full opacity-50">
                  {t('requestPending')}
                </button>
              ) : (
                <button onClick={join} disabled={busy} className="btn-primary w-full">
                  {event.privacy === 'PUBLIC' ? t('join') : t('requestAccess')}
                </button>
              )
            ) : (
              <a href="../login" className="btn-primary w-full">
                {t('join')}
              </a>
            )}
          </div>
        </aside>
      </div>

      {/* Chat — only for approved participants / organizer */}
      {user && isApproved && <EventChat eventId={event.id} selfId={user.id} />}
    </article>
  );
}
