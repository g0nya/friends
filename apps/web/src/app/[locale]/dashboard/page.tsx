'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/routing';
import { useAuth } from '@/lib/auth-store';
import { api } from '@/lib/api';

interface Profile {
  id: string;
  displayName: string;
  countryCode: string | null;
  spokenLanguages: string[];
  createdEvents: { id: string; title: string; startsAt: string }[];
  participationHistory: { id: string; title: string; startsAt: string }[];
  avgRating: number | null;
}

export default function DashboardPage() {
  const t = useTranslations('profile');
  const tNav = useTranslations('nav');
  const router = useRouter();
  const { user, ready } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (ready && !user) router.push('/login');
    if (user) api<Profile>(`/users/${user.id}`).then(setProfile).catch(() => undefined);
  }, [ready, user, router]);

  if (!profile) return <div className="container-x py-20 text-muted">…</div>;

  return (
    <div className="container-x py-16">
      <div className="flex items-baseline justify-between border-b border-hairline pb-8">
        <h1 className="font-display text-4xl tracking-tightest">{profile.displayName}</h1>
        <Link href="/events/new" className="btn-primary">
          + {tNav('create')}
        </Link>
      </div>

      <div className="mt-8 grid gap-12 md:grid-cols-2">
        <section>
          <h2 className="label">{t('createdEvents')}</h2>
          <ul className="mt-2 divide-y divide-hairline">
            {profile.createdEvents.map((e) => (
              <li key={e.id} className="py-3">
                <Link href={`/events/${e.id}`} className="hover:text-muted">
                  {e.title}
                </Link>
              </li>
            ))}
            {!profile.createdEvents.length && <li className="py-3 text-sm text-muted">—</li>}
          </ul>
        </section>
        <section>
          <h2 className="label">{t('history')}</h2>
          <ul className="mt-2 divide-y divide-hairline">
            {profile.participationHistory.map((e) => (
              <li key={e.id} className="py-3">
                <Link href={`/events/${e.id}`} className="hover:text-muted">
                  {e.title}
                </Link>
              </li>
            ))}
            {!profile.participationHistory.length && <li className="py-3 text-sm text-muted">—</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
