'use client';

import { useTranslations, useLocale } from 'next-intl';
import { Link, usePathname, useRouter } from '@/i18n/routing';
import { useAuth } from '@/lib/auth-store';

export function Navbar() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const switchLocale = (next: 'en' | 'ru') => router.replace(pathname, { locale: next });

  return (
    <header className="border-b border-hairline">
      <div className="container-x flex h-20 items-center justify-between">
        <Link href="/" className="font-display text-xl font-semibold tracking-tightest">
          events<span className="text-muted">.ru</span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm md:flex">
          <Link href="/events" className="hover:text-muted">
            {t('events')}
          </Link>
          <Link href="/events/new" className="hover:text-muted">
            {t('create')}
          </Link>
          {user && (
            <Link href="/dashboard" className="hover:text-muted">
              {t('dashboard')}
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1 text-xs uppercase tracking-widest text-muted">
            <button
              onClick={() => switchLocale('en')}
              className={locale === 'en' ? 'text-ink' : ''}
            >
              EN
            </button>
            <span>/</span>
            <button
              onClick={() => switchLocale('ru')}
              className={locale === 'ru' ? 'text-ink' : ''}
            >
              RU
            </button>
          </div>
          {user ? (
            <>
              <Link href="/dashboard" className="hidden sm:inline hover:text-muted">
                {user.displayName}
              </Link>
              <button onClick={() => logout()} className="hover:text-muted">
                {t('logout')}
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:text-muted">
                {t('login')}
              </Link>
              <Link href="/register" className="btn-primary px-4 py-2">
                {t('register')}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
