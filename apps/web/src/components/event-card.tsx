import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import type { EventListItem } from '@app/shared-types';

export function EventCard({ event }: { event: EventListItem }) {
  const t = useTranslations('events');
  const date = new Date(event.startsAt);

  return (
    <Link href={`/events/${event.id}`} className="card group flex flex-col">
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#f5f5f5]">
        {event.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.coverUrl}
            alt={event.title}
            className="h-full w-full object-cover grayscale transition group-hover:grayscale-0"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs uppercase tracking-widest text-muted">
            {event.category}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-center justify-between text-[11px] uppercase tracking-widest text-muted">
          <span>{event.category.replace('_', ' ')}</span>
          <span>{event.cityName}</span>
        </div>
        <h3 className="font-display text-lg leading-snug">{event.title}</h3>
        <div className="mt-auto flex items-center justify-between text-xs text-muted">
          <span>
            {date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} ·{' '}
            {date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
          </span>
          <span>{t('participants', { count: event.participantCount })}</span>
        </div>
      </div>
    </Link>
  );
}
