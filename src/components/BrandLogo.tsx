import React from 'react';
import { useI18n } from '../contexts/I18nContext';

export interface BrandLogoProps {
  variant?: 'header' | 'footer' | 'sidebar' | 'auth' | 'document';
  compact?: boolean;
  className?: string;
}

/**
 * BrandEmblem — logo image badge respecting the original 3:2 aspect ratio (1024×682 px).
 * The container uses aspect-[3/2] so the image always shows in full without clipping.
 *
 * size map (height-driven, width auto via aspect ratio):
 *   sm  → h-7  (≈ 28 px tall, ~42 px wide)
 *   md  → h-9  (≈ 36 px tall, ~54 px wide)
 *   lg  → h-11 (≈ 44 px tall, ~66 px wide)
 *   xl  → h-14 (≈ 56 px tall, ~84 px wide)
 */
export const BrandEmblem: React.FC<{
  size?: 'sm' | 'md' | 'lg' | 'xl';
  inverted?: boolean;
  className?: string;
}> = ({ size = 'md', className = '' }) => {
  const heightClass =
    size === 'xl'
      ? 'h-14'
      : size === 'lg'
      ? 'h-11'
      : size === 'sm'
      ? 'h-7'
      : 'h-9';

  const roundClass =
    size === 'xl' || size === 'lg' ? 'rounded-xl' : 'rounded-lg';

  return (
    <span
      className={`${heightClass} aspect-[3/2] relative inline-flex items-center justify-center shrink-0 ${roundClass} bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-teal-500/30 shadow-sm ${className}`}
      aria-hidden="true"
    >
      <img
        src="/images/logo.jpg"
        alt=""
        className="w-full h-full object-contain shrink-0 max-w-none rounded-[inherit]"
        draggable={false}
      />
    </span>
  );
};

/**
 * BrandLogo — full brand identity block used across header, footer, auth page, sidebar, etc.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'header',
  compact = false,
  className = '',
}) => {
  const { t, lang } = useI18n();

  /* ── AUTH variant: large logo image centred + name below ─────────────── */
  if (variant === 'auth') {
    return (
      <div className={`inline-flex flex-col items-center gap-3 ${className}`}>
        {/*
          Auth logo: fixed height, width is auto via aspect-[3/2] so the full image shows.
          No overflow-hidden — no clipping.
        */}
        <div
          className="h-20 sm:h-24 aspect-[3/2] shrink-0 rounded-2xl border border-slate-200/80 dark:border-teal-500/25 bg-white dark:bg-slate-800 shadow-md p-1"
        >
          <img
            src="/images/logo.jpg"
            alt={t('brand.name')}
            className="w-full h-full object-contain rounded-xl"
          />
        </div>

        {/* Name text — single occurrence below the image */}
        <div className="text-center leading-snug">
          <div className="text-base font-extrabold tracking-tight text-[var(--text-primary)]">
            {t('brand.name')}
          </div>
          <div
            className="text-[11px] font-bold tracking-[0.2em] text-[var(--accent-teal)] uppercase mt-0.5"
            dir="ltr"
          >
            ELITE MEDICAL
          </div>
        </div>
      </div>
    );
  }

  /* ── SIDEBAR variant: compact emblem + text ──────────────────────────── */
  if (variant === 'sidebar') {
    return (
      <div className={`flex items-center gap-2 min-w-0 ${className}`}>
        <BrandEmblem size="sm" />
        {!compact && (
          <div className="min-w-0 leading-tight text-start">
            <div className="font-bold text-xs text-white truncate">
              {t('brand.name')}
            </div>
            <div
              className="text-[9px] font-bold tracking-[0.15em] text-teal-300 uppercase truncate"
              dir="ltr"
            >
              ELITE MEDICAL
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ── HEADER / FOOTER / DOCUMENT: emblem + text side-by-side ─────────── */
  const isFooter = variant === 'footer' || variant === 'document';

  return (
    <div className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
      {/* Emblem: 3:2 ratio, full logo visible, no clipping */}
      <BrandEmblem size={isFooter ? 'md' : 'md'} />

      <div className="min-w-0 leading-tight text-start">
        {/* Hospital name in current language */}
        <div
          className={`font-extrabold tracking-tight text-[var(--text-primary)] truncate ${
            isFooter ? 'text-sm' : 'text-sm'
          }`}
        >
          {lang === 'ar' ? 'مستشفى إيليت الطبي' : 'Elite Medical Hospital'}
        </div>
        {/* Sub-label: always LTR teal uppercase */}
        <div
          className="text-[9px] font-extrabold tracking-[0.18em] text-[var(--accent-teal)] uppercase truncate mt-px"
          dir="ltr"
        >
          ELITE MEDICAL
        </div>
      </div>
    </div>
  );
};
