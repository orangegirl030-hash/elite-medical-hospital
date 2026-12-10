import React from 'react';
import { Mail, MapPin, Phone, ShieldAlert } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useHospital } from '../contexts/HospitalContext';
import { BrandLogo } from './BrandLogo';
import { RevealUp } from './MotionEffects';

export const Footer: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const { lang, t } = useI18n();
  const { settings } = useHospital();

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] no-print">
      <RevealUp className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Brand & Notice */}
        <div className="space-y-3">
          <BrandLogo variant="footer" />
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            {lang === 'ar' ? settings.taglineAr : settings.taglineEn}
          </p>
          <div className="flex items-start gap-2 pt-2 text-xs text-amber-700 dark:text-amber-400">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{t('brand.demoBanner')}</span>
          </div>
        </div>

        {/* Secondary / Less-Primary Hospital Pages (moved cleanly to Footer) */}
        <div>
          <h4 className="text-sm font-bold text-[var(--text-primary)] mb-4">
            {lang === 'ar' ? 'المستشفى والمحتوى' : 'Hospital & Resources'}
          </h4>
          <ul className="space-y-2 text-sm">
            {[
              { path: '/about', label: t('nav.about') },
              { path: '/3d-campus', label: t('nav.campus3d') },
              { path: '/insurance', label: t('nav.insurance') },
              { path: '/blog', label: t('nav.blog') },
              { path: '/faq', label: t('nav.faq') },
              { path: '/contact', label: t('nav.contact') },
            ].map((item) => (
              <li key={item.path}>
                <button
                  type="button"
                  onClick={() => onNavigate(item.path)}
                  className="hover:text-[var(--accent-teal)] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Portals & Policies */}
        <div>
          <h4 className="text-sm font-bold text-[var(--text-primary)] mb-4">
            {lang === 'ar' ? 'البوابات والسياسات' : 'Portals & Policies'}
          </h4>
          <ul className="space-y-2 text-sm">
            {[
              { path: '/portal', label: t('nav.portal') },
              { path: '/admin', label: t('nav.admin') },
              { path: '/privacy', label: t('pages.privacyTitle') },
              { path: '/terms', label: t('pages.termsTitle') },
            ].map((item) => (
              <li key={item.path}>
                <button
                  type="button"
                  onClick={() => onNavigate(item.path)}
                  className="hover:text-[var(--accent-teal)] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact Details */}
        <div className="space-y-3 text-sm">
          <h4 className="text-sm font-bold text-[var(--text-primary)] mb-4">
            {t('nav.contact')}
          </h4>
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-teal)]" />
            <span>{lang === 'ar' ? settings.addressAr : settings.addressEn}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 shrink-0 text-[var(--accent-teal)]" />
            <span className="tabular-nums" dir="ltr">
              {settings.contactPhone}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 shrink-0 text-[var(--accent-teal)]" />
            <span>{settings.contactEmail}</span>
          </div>
        </div>
      </RevealUp>

      <div className="border-t border-[var(--border-subtle)] px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>
            © {new Date().getFullYear()} {t('brand.name')} ({t('brand.shortName')}).{' '}
            {lang === 'ar'
              ? 'جميع الحقوق محفوظة.'
              : 'All rights reserved.'}
          </span>
          <span>{lang === 'ar' ? settings.workingHoursAr : settings.workingHoursEn}</span>
        </div>
      </div>
    </footer>
  );
};
