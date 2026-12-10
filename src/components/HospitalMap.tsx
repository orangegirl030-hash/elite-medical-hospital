import React, { useCallback, useState } from 'react';
import { LocateFixed, MapPin, Navigation, RotateCcw } from 'lucide-react';
import { HOSPITAL_BRANCHES } from '../data/demoSeed';
import { useI18n } from '../contexts/I18nContext';
import { HospitalBranch } from '../types/hospital';

export const HospitalMap: React.FC = () => {
  const { lang, dir, t } = useI18n();
  const isRTL = dir === 'rtl';

  const [selectedBranch, setSelectedBranch] = useState<HospitalBranch>(
    HOSPITAL_BRANCHES[0]
  );
  const [userOrigin, setUserOrigin] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  const handleSelectBranch = (branch: HospitalBranch) => {
    setSelectedBranch(branch);
    setLocationError('');
  };

  const handleCalculateRouteInPage = useCallback(() => {
    setLocationError('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError(t('maps.locationDenied'));
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserOrigin({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationError(t('maps.locationDenied'));
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [t]);

  const mapLang = isRTL ? 'ar' : 'en';
  const mapEmbedUrl = userOrigin
    ? `https://www.google.com/maps?saddr=${userOrigin.lat},${userOrigin.lng}&daddr=${selectedBranch.lat},${selectedBranch.lng}&hl=${mapLang}&iwloc=&output=embed`
    : `https://www.google.com/maps?q=${selectedBranch.lat},${selectedBranch.lng}&hl=${mapLang}&z=15&iwloc=&output=embed`;

  return (
    <div dir={dir} className="elite-card rounded-2xl overflow-hidden">
      <div className="p-5 border-b border-[var(--border-subtle)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">
            {t('maps.title')}
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {t('maps.subtitle')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {HOSPITAL_BRANCHES.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => handleSelectBranch(b)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                selectedBranch.id === b.id
                  ? 'bg-[#0A192F] text-white border-[#0A192F] dark:bg-teal-500 dark:text-slate-950'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              }`}
            >
              {lang === 'ar' ? b.nameAr : b.nameEn}
            </button>
          ))}
        </div>
      </div>

      {/* Unobstructed Live Interactive Google Maps Iframe */}
      <div className="w-full h-[420px] bg-slate-100 dark:bg-slate-900 overflow-hidden">
        <iframe
          key={mapEmbedUrl}
          title={lang === 'ar' ? selectedBranch.nameAr : selectedBranch.nameEn}
          src={mapEmbedUrl}
          loading="lazy"
          allow="geolocation"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          className="w-full h-full border-0 block"
        />
      </div>

      {/* Footer Info & In-Page Route Controls (Strictly Outside Map Frame) */}
      <div className="p-4 bg-[var(--bg-elevated)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[var(--text-primary)] font-semibold">
            <MapPin className="w-3.5 h-3.5 text-[var(--accent-teal)] shrink-0" />
            <span>
              {lang === 'ar' ? selectedBranch.addressAr : selectedBranch.addressEn}
            </span>
          </div>
          <span dir="ltr" className="font-mono-num text-[11px] text-[var(--accent-blue)] font-semibold">
            {selectedBranch.lat.toFixed(4)}° N, {selectedBranch.lng.toFixed(4)}° E
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={locating}
              onClick={handleCalculateRouteInPage}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-60 cursor-pointer transition-colors shadow-xs"
            >
              {locating ? (
                <LocateFixed className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Navigation className="w-3.5 h-3.5" />
              )}
              <span>{locating ? t('common.loading') : t('maps.getDirections')}</span>
            </button>

            {userOrigin && (
              <button
                type="button"
                onClick={() => setUserOrigin(null)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'إعادة ضبط الموقع' : 'Reset Pin'}</span>
              </button>
            )}
          </div>

          {locationError && (
            <span className="text-xs text-amber-700 dark:text-amber-300 font-medium">
              {locationError}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
