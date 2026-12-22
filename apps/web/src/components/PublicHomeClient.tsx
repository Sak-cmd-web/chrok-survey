'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Droplets, ShieldCheck } from 'lucide-react';
import { PlovChrokLogo } from '@/components/PlovChrokLogo';
import { ReportFormWizard } from '@/components/report/ReportFormWizard';
import { TRANSLATIONS, type Locale } from '@/lib/i18n';

const LOCALE_STORAGE_KEY = 'plov_chrok_locale';

function EnglishFlagIcon() {
  return (
    <svg
      width="18"
      height="13"
      viewBox="0 0 60 40"
      className="rounded-[2px] shrink-0 shadow-sm ring-1 ring-black/15"
      aria-hidden="true"
    >
      <rect width="60" height="40" fill="#012169" />
      <path d="M0 0L60 40M60 0L0 40" stroke="#FFFFFF" strokeWidth="7" />
      <path d="M0 0L60 40M60 0L0 40" stroke="#C8102E" strokeWidth="4" />
      <path d="M30 0V40M0 20H60" stroke="#FFFFFF" strokeWidth="11" />
      <path d="M30 0V40M0 20H60" stroke="#C8102E" strokeWidth="6.5" />
    </svg>
  );
}

function CambodiaFlagIcon() {
  return (
    <svg
      width="18"
      height="13"
      viewBox="0 0 60 40"
      className="rounded-[2px] shrink-0 shadow-sm ring-1 ring-black/15"
      aria-hidden="true"
    >
      <rect width="60" height="10" y="0" fill="#032EA1" />
      <rect width="60" height="20" y="10" fill="#E00025" />
      <rect width="60" height="10" y="30" fill="#032EA1" />
      <path
        d="M21 26H39V24H37V20H35V16L34 15L33 16V20H31.5V14.5L30 12.5L28.5 14.5V20H27V16L26 15L25 16V20H23V24H21V26Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function PublicHomeClient() {
  const [locale, setLocale] = useState<Locale>('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
      if (saved === 'km' || saved === 'en') {
        setLocale(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleLocaleChange = (next: Locale) => {
    setLocale(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const t = TRANSLATIONS[locale];

  return (
    <div lang={locale} className="min-h-screen flex flex-col civic-backdrop">
      {/* Expressive Civic Top Banner */}
      <header className="relative z-20 bg-gradient-to-br from-brand-900 via-brand-800 to-sky-900 text-white shadow-md">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -left-16 bottom-0 h-48 w-48 rounded-full bg-teal-300/10 blur-2xl" />
        </div>

        <div className="relative mx-auto max-w-3xl px-4 sm:px-6 pt-5 pb-9 sm:pb-11 space-y-6">
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center">
              <PlovChrokLogo size={52} tone="white" />
            </div>

            <div className="flex items-center gap-2.5">
              {/* Language Switcher */}
              <div
                role="group"
                aria-label="Language switcher"
                className="inline-flex items-center gap-0.5 rounded-xl border border-white/25 bg-white/10 p-1 backdrop-blur-sm"
              >
                <button
                  type="button"
                  onClick={() => handleLocaleChange('en')}
                  aria-pressed={locale === 'en'}
                  aria-label="Switch to English"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                    locale === 'en'
                      ? 'bg-white text-brand-900 shadow-sm'
                      : 'text-white/90 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <EnglishFlagIcon />
                  <span>EN</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleLocaleChange('km')}
                  aria-pressed={locale === 'km'}
                  aria-label="Switch to Khmer"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                    locale === 'km'
                      ? 'bg-white text-brand-900 shadow-sm'
                      : 'text-white/90 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <CambodiaFlagIcon />
                  <span>ខ្មែរ</span>
                </button>
              </div>

              <Link
                href="/admin/login"
                className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 hover:bg-white/20 transition-colors"
              >
                {t.adminLink}
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="relative z-10 space-y-3 sm:pr-52 md:pr-60">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-300/30 bg-sky-400/15 px-3 py-1 text-xs font-medium text-sky-100">
                <Droplets className="w-3.5 h-3.5 text-sky-300" />
                {t.heroBadge}
              </div>

              <h1
                className={`text-2xl sm:text-4xl font-extrabold tracking-tight text-white ${
                  locale === 'km' ? 'leading-snug' : 'leading-tight'
                }`}
              >
                {t.heroTitle}
              </h1>

              <p className="text-sm sm:text-base text-sky-100/90 leading-relaxed max-w-2xl">
                {t.heroDescription}
              </p>

              <div className="pt-1 flex items-center gap-2 text-xs text-emerald-200">
                <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-300" />
                <span>{t.privacyLine}</span>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute -right-2 -bottom-9 sm:-right-2 sm:-bottom-12 md:-bottom-14 w-36 sm:w-52 md:w-60 z-10 opacity-45 sm:opacity-90"
            >
              <div className="absolute inset-x-4 top-6 bottom-2 rounded-full bg-sky-400/20 blur-2xl" />
              <img
                src="/cat-hero.png"
                alt=""
                className="relative w-full h-auto object-contain -rotate-2 drop-shadow-[0_14px_26px_rgba(7,35,48,0.55)]"
                style={{
                  maskImage:
                    'radial-gradient(ellipse 90% 86% at 50% 42%, rgba(0,0,0,1) 50%, rgba(0,0,0,0.72) 76%, rgba(0,0,0,0) 100%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 90% 86% at 50% 42%, rgba(0,0,0,1) 50%, rgba(0,0,0,0.72) 76%, rgba(0,0,0,0) 100%)',
                }}
              />
            </div>
          </div>
        </div>
      </header>

      <main className="relative flex-1 mx-auto w-full max-w-3xl px-4 sm:px-6 -mt-4 pb-12 z-10">
        <ReportFormWizard locale={locale} />
      </main>
    </div>
  );
}
