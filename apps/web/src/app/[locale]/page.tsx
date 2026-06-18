import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { HomeEvents } from '@/components/home-events';

export default function HomePage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  return <Home />;
}

function Home() {
  const t = useTranslations('home');
  return (
    <>
      {/* Hero — editorial, monochrome, generous whitespace (per reference mockup) */}
      <section className="border-b border-hairline">
        <div className="container-x grid gap-10 py-20 md:grid-cols-2 md:py-32">
          <div className="flex flex-col justify-center">
            <span className="label">{t('kicker')}</span>
            <h1 className="font-display text-4xl leading-[1.05] tracking-tightest md:text-6xl">
              {t('title')}
            </h1>
            <p className="mt-6 max-w-md text-muted">{t('subtitle')}</p>
            <div className="mt-10 flex gap-4">
              <Link href="/events" className="btn-primary">
                {t('cta')}
              </Link>
              <Link href="/events/new" className="btn-outline">
                {t('ctaCreate')}
              </Link>
            </div>
          </div>
          <div className="relative hidden md:block">
            <div className="absolute inset-0 bg-panel" />
            <div className="absolute bottom-8 left-8 right-8 top-8 border border-[#2a2a2a]" />
          </div>
        </div>
      </section>

      {/* Upcoming events */}
      <section className="container-x py-20">
        <div className="mb-10 flex items-end justify-between">
          <h2 className="font-display text-2xl tracking-tightest">{t('sectionEvents')}</h2>
          <Link href="/events" className="text-sm text-muted hover:text-ink">
            {t('cta')} →
          </Link>
        </div>
        <HomeEvents />
      </section>

      {/* How it works */}
      <section className="border-t border-hairline">
        <div className="container-x grid gap-px bg-hairline py-0 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-paper p-10">
              <span className="font-display text-3xl text-muted">0{n}</span>
              <h3 className="mt-4 font-display text-xl">{t(`step${n}Title`)}</h3>
              <p className="mt-2 text-sm text-muted">{t(`step${n}Body`)}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
