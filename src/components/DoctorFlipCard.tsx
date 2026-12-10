import React, { useState } from 'react';
import {
  Award,
  Building2,
  Clock,
  ExternalLink,
  RotateCcw,
  Stethoscope,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { Department, Doctor, DoctorSchedule } from '../types/hospital';
import { MedicalImage } from './IconRegistry';
import { LivePulseDot } from './MotionEffects';

interface DoctorFlipCardProps {
  doctor: Doctor;
  department?: Department;
  schedule?: DoctorSchedule;
  onNavigate: (path: string) => void;
  showBioOnFront?: boolean;
}

export const DoctorFlipCard: React.FC<DoctorFlipCardProps> = ({
  doctor,
  department,
  schedule,
  onNavigate,
  showBioOnFront = false,
}) => {
  const { lang, t } = useI18n();
  const [isFlipped, setIsFlipped] = useState(false);

  const doctorName = lang === 'ar' ? doctor.nameAr : doctor.nameEn;
  const specialty = lang === 'ar' ? doctor.specialtyAr : doctor.specialtyEn;
  const qualifications =
    lang === 'ar' ? doctor.qualificationsAr : doctor.qualificationsEn;
  const experienceSummary =
    lang === 'ar' ? doctor.experienceSummaryAr : doctor.experienceSummaryEn;
  const bio = lang === 'ar' ? doctor.bioAr : doctor.bioEn;
  const deptName = department
    ? lang === 'ar'
      ? department.nameAr
      : department.nameEn
    : '';

  return (
    <article className="elite-flip-perspective h-[450px] w-full">
      <div className={`elite-flip-inner ${isFlipped ? 'is-flipped' : ''}`}>
        {/* Front Face */}
        <div
          aria-hidden={isFlipped}
          className={`elite-flip-face elite-card elite-card-glow group absolute inset-0 rounded-2xl overflow-hidden flex flex-col ${
            isFlipped ? 'pointer-events-none' : ''
          }`}
        >
          <div
            className="relative h-52 w-full overflow-hidden bg-[var(--bg-elevated)] cursor-pointer shrink-0"
            onClick={() => setIsFlipped(true)}
          >
            <MedicalImage
              src={doctor.photoUrl}
              alt={doctorName}
              className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            <span className="absolute bottom-2.5 end-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0A192F]/80 text-white text-[11px] font-semibold backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <RotateCcw className="w-3 h-3" />
              <span>{t('doctors.flipDetails')}</span>
            </span>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between min-h-0">
            <div className="min-h-0">
              <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                <span className="font-semibold text-[var(--accent-blue)] truncate">
                  {deptName || specialty}
                </span>
                <span
                  className={`font-semibold inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] shrink-0 ${
                    doctor.isAvailable
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60'
                      : 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60'
                  }`}
                >
                  {doctor.isAvailable ? (
                    <LivePulseDot tone="available" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  )}
                  {doctor.isAvailable
                    ? t('doctors.available')
                    : t('doctors.unavailable')}
                </span>
              </div>

              <h3
                className="text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-teal)] transition-colors cursor-pointer truncate"
                onClick={() => setIsFlipped(true)}
              >
                {doctorName}
              </h3>

              {deptName && (
                <p className="text-xs font-medium text-[var(--accent-teal)] mt-0.5 truncate">
                  {specialty}
                </p>
              )}

              <p className="text-xs text-[var(--text-muted)] mt-1.5 line-clamp-2 leading-relaxed">
                {showBioOnFront ? bio || qualifications : qualifications}
              </p>
            </div>

            <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIsFlipped(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-teal)] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('doctors.flipDetails')}</span>
              </button>

              <button
                type="button"
                disabled={!doctor.isAvailable}
                onClick={(e) => {
                  e.stopPropagation();
                  if (doctor.isAvailable) {
                    onNavigate(`/book?dept=${doctor.departmentId}&doctor=${doctor.id}`);
                  }
                }}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  doctor.isAvailable
                    ? 'bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 hover:opacity-90 cursor-pointer active:scale-95 shadow-xs'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] cursor-not-allowed'
                }`}
              >
                {doctor.isAvailable ? t('doctors.bookDoctor') : t('doctors.unavailable')}
              </button>
            </div>
          </div>
        </div>

        {/* Back Face */}
        <div
          aria-hidden={!isFlipped}
          className={`elite-flip-face elite-flip-back elite-card absolute inset-0 rounded-2xl overflow-hidden flex flex-col p-5 ${
            !isFlipped ? 'pointer-events-none' : ''
          }`}
        >
          {/* Back Header */}
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)] shrink-0">
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-[var(--text-primary)] truncate">
                {doctorName}
              </h3>
              <p className="text-xs font-semibold text-[var(--accent-teal)] truncate mt-0.5">
                {specialty}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsFlipped(false)}
              aria-label={t('doctors.flipBack')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-teal)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{t('doctors.flipBack')}</span>
            </button>
          </div>

          {/* Back Scrollable Details */}
          <div className="flex-1 overflow-y-auto py-3.5 space-y-3 text-xs min-h-0">
            {deptName && (
              <div className="flex items-start gap-2.5">
                <Building2 className="w-4 h-4 text-[var(--accent-blue)] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {t('doctors.departmentLabel')}
                  </div>
                  <div className="text-[var(--text-secondary)]">{deptName}</div>
                </div>
              </div>
            )}

            {qualifications && (
              <div className="flex items-start gap-2.5">
                <Award className="w-4 h-4 text-[var(--accent-teal)] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {t('doctors.qualifications')}
                  </div>
                  <div className="text-[var(--text-secondary)] leading-relaxed">
                    {qualifications}
                  </div>
                </div>
              </div>
            )}

            {(experienceSummary || bio) && (
              <div className="flex items-start gap-2.5">
                <Stethoscope className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {t('doctors.experience')}
                  </div>
                  {experienceSummary && (
                    <div className="text-[var(--text-secondary)] font-medium">
                      {experienceSummary}
                    </div>
                  )}
                  {bio && (
                    <div className="text-[var(--text-muted)] leading-relaxed mt-0.5">
                      {bio}
                    </div>
                  )}
                </div>
              </div>
            )}

            {schedule && (
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[var(--text-primary)]">
                    {t('doctors.schedule')}
                  </div>
                  <div dir="ltr" className="font-mono-num text-[var(--text-secondary)]">
                    {schedule.startHour} – {schedule.endHour}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Back Actions */}
          <div className="pt-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(`/doctors/${doctor.id}`)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-blue)] hover:underline cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t('doctors.viewProfile')}</span>
            </button>

            <button
              type="button"
              disabled={!doctor.isAvailable}
              onClick={() => {
                if (doctor.isAvailable) {
                  onNavigate(`/book?dept=${doctor.departmentId}&doctor=${doctor.id}`);
                }
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                doctor.isAvailable
                  ? 'bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 hover:opacity-90 cursor-pointer active:scale-95 shadow-xs'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] cursor-not-allowed'
              }`}
            >
              {doctor.isAvailable ? t('doctors.bookDoctor') : t('doctors.unavailable')}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
