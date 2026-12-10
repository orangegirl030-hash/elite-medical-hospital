import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Box,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  Filter,
  HeartHandshake,
  Layers,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Target,
  UserCheck,
  Video,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useHospital } from '../contexts/HospitalContext';
import { HERO_IMAGE } from '../data/demoSeed';
import { DepartmentIcon, MedicalImage } from '../components/IconRegistry';
import { DoctorFlipCard } from '../components/DoctorFlipCard';
import { HOSPITAL_FLOORS } from '../components/Campus3DViewer';
import { SkeletonGrid } from '../components/SkeletonLoader';
import {
  RevealUp,
  SlideReveal,
  StaggerCard,
  StaggerGrid,
} from '../components/MotionEffects';

const WEEKDAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const AboutPage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const { lang, dir, t, formatNumber } = useI18n();
  const { approvedDepartments, approvedDoctors, approvedServices } =
    useHospital();

  const DirectionalArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      {/* 1. Hero Section */}
      <RevealUp>
        <section className="elite-card rounded-3xl overflow-hidden p-6 sm:p-8 lg:p-10 bg-gradient-to-br from-[var(--bg-hero-tint)] via-[var(--bg-surface)] to-[var(--accent-teal-soft)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <SlideReveal direction="start" className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-teal-soft)] border border-teal-500/25 text-[var(--accent-teal)] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{t('about.heroBadge')}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[var(--text-primary)] leading-tight">
              {t('about.title')}
            </h1>
            <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl">
              {t('about.lead')}
            </p>
            <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
              {t('brand.demoBanner')}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-sm font-bold hover:opacity-90 transition-all active:scale-98 cursor-pointer shadow-sm"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span>{t('about.ctaBookBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/departments')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-sm font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <span>{t('nav.departments')}</span>
                <DirectionalArrow className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/3d-campus')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-teal)] text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Box className="w-4 h-4 text-[var(--accent-teal)] shrink-0" />
                <span>{t('nav.campus3d')}</span>
              </button>
            </div>
          </SlideReveal>

          <SlideReveal direction="end" delay={0.08} className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-[var(--border-subtle)] shadow-lg aspect-[16/10] bg-[var(--bg-elevated)]">
              <MedicalImage
                src={HERO_IMAGE}
                alt={lang === 'ar' ? 'مستشفى إيليت الطبي' : 'Elite Medical Hospital'}
              />
            </div>
          </SlideReveal>
        </div>
      </section>
      </RevealUp>

      {/* 2. Vision / Mission / History */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { icon: Award, title: t('about.historyTitle'), body: t('about.historyBody') },
          { icon: Target, title: t('about.visionTitle'), body: t('about.visionBody') },
          { icon: ShieldCheck, title: t('about.missionTitle'), body: t('about.missionBody') },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="elite-card rounded-2xl p-6 space-y-3"
            >
              <div className="w-11 h-11 rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                {card.title}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {card.body}
              </p>
            </div>
          );
        })}
      </section>

      {/* 3. Key Achievements & Institutional Metrics */}
      <section className="elite-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            {t('about.indicatorsTitle')}
          </h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            {
              value: `${formatNumber(15)}+`,
              label: t('about.yearsLabel'),
              icon: Award,
              color: 'text-amber-600 dark:text-amber-400',
            },
            {
              value: formatNumber(approvedDepartments.length),
              label: t('home.approvedDeptsLabel'),
              icon: Building2,
              color: 'text-[var(--accent-teal)]',
            },
            {
              value: formatNumber(approvedDoctors.length),
              label: t('home.activeDoctorsLabel'),
              icon: UserCheck,
              color: 'text-[var(--accent-blue)]',
            },
            {
              value: formatNumber(approvedServices.length),
              label: t('home.availableServicesLabel'),
              icon: Stethoscope,
              color: 'text-indigo-600 dark:text-indigo-400',
            },
            {
              value: '98.6%',
              label: t('about.qualityRateLabel'),
              icon: HeartHandshake,
              color: 'text-emerald-600 dark:text-emerald-400',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-[var(--bg-surface)] flex items-center justify-center">
                  <Icon className={`w-4 h-4 ${item.color}`} />
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold font-mono-num text-[var(--text-primary)]">
                    {item.value}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] font-medium mt-1">
                    {item.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Quality Standards, Patient Safety & Modern Technologies */}
      <section className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {t('about.techTitle')}
          </h2>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            {t('about.techSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Lock,
              title: t('about.tech1Title'),
              desc: t('about.tech1Desc'),
              accent: 'text-sky-600 dark:text-sky-400',
            },
            {
              icon: Video,
              title: t('about.tech2Title'),
              desc: t('about.tech2Desc'),
              accent: 'text-[var(--accent-teal)]',
            },
            {
              icon: Cpu,
              title: t('about.tech3Title'),
              desc: t('about.tech3Desc'),
              accent: 'text-indigo-600 dark:text-indigo-400',
            },
          ].map((tech) => {
            const Icon = tech.icon;
            return (
              <div key={tech.title} className="elite-card rounded-2xl p-6 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center">
                  <Icon className={`w-5 h-5 ${tech.accent}`} />
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  {tech.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {tech.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Goals & Core Medical Values */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="elite-card rounded-2xl p-6 space-y-4">
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            {t('about.goalsTitle')}
          </h2>
          <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
            {[t('about.goal1'), t('about.goal2'), t('about.goal3')].map((g) => (
              <li key={g} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent-teal)] shrink-0 mt-1" />
                <span className="leading-relaxed">{g}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="elite-card rounded-2xl p-6 space-y-4">
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            {t('about.valuesTitle')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[t('about.val1'), t('about.val2'), t('about.val3'), t('about.val4')].map(
              (val) => (
                <div
                  key={val}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 text-[var(--accent-teal)] shrink-0" />
                  <span>{val}</span>
                </div>
              )
            )}
          </div>
        </div>
      </section>

      {/* 6. Closing Call-To-Action */}
      <section className="rounded-3xl bg-[#0A192F] text-white p-8 sm:p-10 text-center space-y-4 shadow-xl">
        <h2 className="text-2xl sm:text-3xl font-extrabold">
          {t('about.ctaTitle')}
        </h2>
        <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
          {t('about.ctaDesc')}
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/book')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm shadow-lg transition-all active:scale-98 cursor-pointer"
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span>{t('about.ctaBookBtn')}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/departments')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-600 hover:bg-white/10 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            <span>{t('about.ctaDeptsBtn')}</span>
            <DirectionalArrow className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </section>
    </div>
  );
};

export const DepartmentsPage: React.FC<{
  selectedDeptId?: string;
  onNavigate: (path: string) => void;
}> = ({ selectedDeptId, onNavigate }) => {
  const { lang, dir, t, formatNumber } = useI18n();
  const { authReady, approvedDepartments, approvedDoctors, approvedServices } =
    useHospital();
  const [search, setSearch] = useState('');
  const [floorFilter, setFloorFilter] = useState<string>('all');

  const BackArrow = dir === 'rtl' ? ArrowRight : ArrowLeft;
  const DirectionalArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  const getDeptFloor = (floorLabelAr?: string, floorLabelEn?: string) =>
    HOSPITAL_FLOORS.find((f) =>
      f.matchKeywords.some(
        (kw) => floorLabelAr?.includes(kw) || floorLabelEn?.includes(kw)
      )
    );

  if (selectedDeptId) {
    const dept = approvedDepartments.find((d) => d.id === selectedDeptId);
    if (!dept) {
      return (
        <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
          <p className="text-[var(--text-secondary)]">{t('departments.noResults')}</p>
          <button
            type="button"
            onClick={() => onNavigate('/departments')}
            className="px-4 py-2 rounded-lg bg-[#0A192F] text-white text-sm font-semibold cursor-pointer"
          >
            {t('nav.departments')}
          </button>
        </div>
      );
    }

    const deptDoctors = approvedDoctors.filter((d) => d.departmentId === dept.id);
    const deptServices = approvedServices.filter((s) => s.departmentId === dept.id);

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        <button
          type="button"
          onClick={() => onNavigate('/departments')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-blue)] hover:underline cursor-pointer"
        >
          <BackArrow className="w-4 h-4" />
          <span>{t('nav.departments')}</span>
        </button>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 h-64 lg:h-auto">
            <MedicalImage
              src={dept.imageUrl}
              alt={lang === 'ar' ? dept.nameAr : dept.nameEn}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-teal)]">
                <DepartmentIcon iconKey={dept.iconKey} className="w-4 h-4" />
                <span>{lang === 'ar' ? dept.floorLabelAr : dept.floorLabelEn}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
                {lang === 'ar' ? dept.nameAr : dept.nameEn}
              </h1>
              <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                {lang === 'ar' ? dept.descriptionAr : dept.descriptionEn}
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate(`/book?dept=${dept.id}`)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-sm font-bold cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                <span>{t('departments.bookDepartment')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Associated Doctors */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            {t('departments.associatedDoctors')}
          </h2>
          {deptDoctors.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">{t('common.empty')}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {deptDoctors.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-center gap-4"
                >
                  <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                    <MedicalImage src={doc.photoUrl} alt={doc.nameEn} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-sm text-[var(--text-primary)] truncate">
                      {lang === 'ar' ? doc.nameAr : doc.nameEn}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {lang === 'ar' ? doc.specialtyAr : doc.specialtyEn}
                    </p>
                    <div className="mt-2 flex items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/doctors/${doc.id}`)}
                        className="text-[var(--accent-blue)] font-semibold hover:underline cursor-pointer"
                      >
                        {t('doctors.viewProfile')}
                      </button>
                      {doc.isAvailable ? (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(`/book?dept=${dept.id}&doctor=${doc.id}`)
                          }
                          className="text-[var(--accent-teal)] font-bold hover:underline cursor-pointer"
                        >
                          {t('nav.book')}
                        </button>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">
                          {t('doctors.unavailable')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Associated Services */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[var(--text-primary)]">
            {t('departments.associatedServices')}
          </h2>
          {deptServices.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">{t('common.empty')}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {deptServices.map((srv) => (
                <div
                  key={srv.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-start justify-between gap-4"
                >
                  <div>
                    <h3 className="font-bold text-sm text-[var(--text-primary)]">
                      {lang === 'ar' ? srv.titleAr : srv.titleEn}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      {lang === 'ar' ? srv.descriptionAr : srv.descriptionEn}
                    </p>
                  </div>
                  {srv.approvedPrice && (
                    <span className="text-xs font-bold tabular-nums text-[var(--accent-teal)] shrink-0">
                      {formatNumber(srv.approvedPrice)} {t('common.currency')}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  const filtered = approvedDepartments.filter((d) => {
    const matchedFloor = getDeptFloor(d.floorLabelAr, d.floorLabelEn);
    if (floorFilter !== 'all' && matchedFloor?.id !== floorFilter) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.nameAr.toLowerCase().includes(q) ||
      d.nameEn.toLowerCase().includes(q) ||
      d.descriptionAr.toLowerCase().includes(q) ||
      d.descriptionEn.toLowerCase().includes(q) ||
      (d.floorLabelAr || '').toLowerCase().includes(q) ||
      (d.floorLabelEn || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
            {t('departments.title')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
            {t('departments.subtitle')}
          </p>
          <p className="text-xs text-[var(--accent-teal)] font-semibold">
            {t('departments.onlyApprovedNote')}
          </p>
        </div>

        <div className="relative w-full md:w-80 shrink-0">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('departments.searchPlaceholder')}
            className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
      </div>

      {/* Floor Quick Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => setFloorFilter('all')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            floorFilter === 'all'
              ? 'bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 shadow-xs'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
          }`}
        >
          <Layers className="w-3.5 h-3.5 shrink-0" />
          <span>{t('departments.allFloors')}</span>
        </button>
        {HOSPITAL_FLOORS.map((floor) => {
          const active = floorFilter === floor.id;
          return (
            <button
              key={floor.id}
              type="button"
              onClick={() => setFloorFilter(floor.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              <span
                className={`font-mono-num px-1.5 py-0.5 rounded text-[10px] ${
                  active
                    ? 'bg-white/20 dark:bg-slate-950/20'
                    : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)]'
                }`}
              >
                {floor.code}
              </span>
              <span>{lang === 'ar' ? floor.nameAr : floor.nameEn}</span>
            </button>
          );
        })}
      </div>

      {!authReady ? (
        <SkeletonGrid count={6} columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" />
      ) : filtered.length === 0 ? (
        <div className="elite-card rounded-2xl p-10 text-center text-sm text-[var(--text-muted)]">
          {t('departments.noResults')}
        </div>
      ) : (
        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((dept) => {
            const docCount = approvedDoctors.filter(
              (d) => d.departmentId === dept.id
            ).length;
            const srvCount = approvedServices.filter(
              (s) => s.departmentId === dept.id
            ).length;
            const floorMeta = getDeptFloor(dept.floorLabelAr, dept.floorLabelEn);
            return (
              <StaggerCard
                key={dept.id}
                className="elite-card elite-card-glow rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center justify-center shrink-0 border border-teal-500/20">
                      <DepartmentIcon iconKey={dept.iconKey} className="w-5 h-5" />
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] max-w-[70%]">
                      {floorMeta && (
                        <span className="font-mono-num font-bold text-[var(--accent-teal)] shrink-0">
                          {floorMeta.code}
                        </span>
                      )}
                      <MapPin className="w-3 h-3 text-[var(--accent-blue)] shrink-0" />
                      <span className="truncate">
                        {lang === 'ar' ? dept.floorLabelAr : dept.floorLabelEn}
                      </span>
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)] mb-2 leading-snug">
                    {lang === 'ar' ? dept.nameAr : dept.nameEn}
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-3">
                    {lang === 'ar' ? dept.descriptionAr : dept.descriptionEn}
                  </p>
                </div>

                <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                  <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] font-mono-num">
                    <span>
                      {formatNumber(docCount)} {t('departments.doctorsCount')}
                    </span>
                    <span>·</span>
                    <span>
                      {formatNumber(srvCount)} {t('departments.servicesCount')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/departments/${dept.id}`)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-blue)] hover:underline cursor-pointer"
                    >
                      <span>{t('departments.viewDetails')}</span>
                      <DirectionalArrow className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/book?dept=${dept.id}`)}
                      className="px-3.5 py-2 rounded-lg bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold hover:opacity-90 transition-all active:scale-95 cursor-pointer"
                    >
                      {t('departments.bookDepartment')}
                    </button>
                  </div>
                </div>
              </StaggerCard>
            );
          })}
        </StaggerGrid>
      )}
    </div>
  );
};

export const DoctorsPage: React.FC<{
  selectedDoctorId?: string;
  onNavigate: (path: string) => void;
}> = ({ selectedDoctorId, onNavigate }) => {
  const { lang, dir, t, formatNumber } = useI18n();
  const { user, isApproved, approvedDoctors, approvedDepartments, schedules } = useHospital();

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [availableOnly, setAvailableOnly] = useState(true);

  const BackArrow = dir === 'rtl' ? ArrowRight : ArrowLeft;
  const weekdayNames = lang === 'ar' ? WEEKDAYS_AR : WEEKDAYS_EN;

  if (selectedDoctorId) {
    const doctor = approvedDoctors.find((d) => d.id === selectedDoctorId);
    if (!doctor) {
      return (
        <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
          <p className="text-[var(--text-secondary)]">{t('doctors.noDoctors')}</p>
          <button
            type="button"
            onClick={() => onNavigate('/doctors')}
            className="px-4 py-2 rounded-lg bg-[#0A192F] text-white text-sm font-semibold cursor-pointer"
          >
            {t('doctors.backToList')}
          </button>
        </div>
      );
    }

    const dept = approvedDepartments.find((d) => d.id === doctor.departmentId);
    const schedule = schedules.find((s) => s.doctorId === doctor.id);

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <button
          type="button"
          onClick={() => onNavigate('/doctors')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-blue)] hover:underline cursor-pointer"
        >
          <BackArrow className="w-4 h-4" />
          <span>{t('doctors.backToList')}</span>
        </button>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 h-72 md:h-auto bg-[var(--bg-elevated)]">
            <MedicalImage
              src={doctor.photoUrl}
              alt={lang === 'ar' ? doctor.nameAr : doctor.nameEn}
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="md:col-span-7 p-6 sm:p-8 space-y-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                <span className="font-bold text-[var(--accent-teal)]">
                  {dept ? (lang === 'ar' ? dept.nameAr : dept.nameEn) : ''}
                </span>
                <span
                  className={`font-semibold ${
                    doctor.isAvailable
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {doctor.isAvailable ? t('doctors.available') : t('doctors.unavailable')}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
                {lang === 'ar' ? doctor.nameAr : doctor.nameEn}
              </h1>
              <p className="text-sm font-semibold text-[var(--accent-blue)] mt-1">
                {lang === 'ar' ? doctor.specialtyAr : doctor.specialtyEn}
              </p>
            </div>

            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {lang === 'ar' ? doctor.bioAr : doctor.bioEn}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)] text-xs">
              <div>
                <div className="font-bold text-[var(--text-primary)] mb-1">
                  {t('doctors.qualifications')}
                </div>
                <p className="text-[var(--text-secondary)]">
                  {lang === 'ar' ? doctor.qualificationsAr : doctor.qualificationsEn}
                </p>
              </div>
              <div>
                <div className="font-bold text-[var(--text-primary)] mb-1">
                  {t('doctors.experience')}
                </div>
                <p className="text-[var(--text-secondary)]">
                  {lang === 'ar'
                    ? doctor.experienceSummaryAr
                    : doctor.experienceSummaryEn}
                </p>
              </div>
            </div>

            {schedule && (
              <div className="rounded-xl bg-[var(--bg-elevated)] p-4 text-xs space-y-2">
                <div className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
                  <span>{t('doctors.schedule')}</span>
                </div>
                <div className="text-[var(--text-secondary)]">
                  {t('doctors.workDays')}:{' '}
                  {schedule.workDays.map((d) => weekdayNames[d]).join(' · ')}
                </div>
                <div className="text-[var(--text-secondary)] tabular-nums">
                  {schedule.startHour} – {schedule.endHour} ({t('doctors.breakTime')}:{' '}
                  {schedule.breakStart}–{schedule.breakEnd})
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              {doctor.consultationFee && (
                <div className="text-sm tabular-nums">
                  <span className="text-[var(--text-muted)]">
                    {t('doctors.consultationFee')}:{' '}
                  </span>
                  <span className="font-extrabold text-[var(--text-primary)]">
                    {formatNumber(doctor.consultationFee)} {t('common.currency')}
                  </span>
                </div>
              )}
              <button
                type="button"
                disabled={!doctor.isAvailable}
                onClick={() =>
                  doctor.isAvailable &&
                  onNavigate(`/book?dept=${doctor.departmentId}&doctor=${doctor.id}`)
                }
                className={`px-5 py-3 rounded-xl text-sm font-bold transition-all ${
                  doctor.isAvailable
                    ? 'bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 hover:opacity-90 cursor-pointer active:scale-95'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] cursor-not-allowed'
                }`}
              >
                {doctor.isAvailable ? t('doctors.bookDoctor') : t('doctors.unavailable')}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const filteredDoctors = approvedDoctors.filter((doc) => {
    if (deptFilter !== 'all' && doc.departmentId !== deptFilter) return false;
    if (availableOnly && !doc.isAvailable) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      doc.nameAr.toLowerCase().includes(q) ||
      doc.nameEn.toLowerCase().includes(q) ||
      doc.specialtyAr.toLowerCase().includes(q) ||
      doc.specialtyEn.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          {t('doctors.title')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1.5">
          {t('doctors.subtitle')}
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('doctors.searchPlaceholder')}
            className="w-full ps-10 pe-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
        >
          <option value="all">{t('doctors.allDepartments')}</option>
          {approvedDepartments.map((d) => (
            <option key={d.id} value={d.id}>
              {lang === 'ar' ? d.nameAr : d.nameEn}
            </option>
          ))}
        </select>

        <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => setAvailableOnly(e.target.checked)}
            className="rounded accent-teal-600"
          />
          <span>{t('doctors.availableOnly')}</span>
        </label>
      </div>

      {filteredDoctors.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-muted)]">
          {t('doctors.noDoctors')}
        </div>
      ) : (
        <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDoctors.map((doc) => (
            <StaggerCard key={doc.id}>
              <DoctorFlipCard
                doctor={doc}
                department={approvedDepartments.find((d) => d.id === doc.departmentId)}
                schedule={schedules.find((s) => s.doctorId === doc.id)}
                onNavigate={onNavigate}
                showBioOnFront
              />
            </StaggerCard>
          ))}
        </StaggerGrid>
      )}
    </div>
  );
};

export const ServicesPage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const { lang, t, formatNumber } = useI18n();
  const { approvedServices, approvedDepartments } = useHospital();
  const [deptFilter, setDeptFilter] = useState('all');

  const filtered = approvedServices.filter((s) =>
    deptFilter === 'all' ? true : s.departmentId === deptFilter
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <RevealUp className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
            {t('services.title')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5">
            {t('services.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[var(--text-muted)]" />
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm text-[var(--text-primary)]"
          >
            <option value="all">{t('services.filterAll')}</option>
            {approvedDepartments.map((d) => (
              <option key={d.id} value={d.id}>
                {lang === 'ar' ? d.nameAr : d.nameEn}
              </option>
            ))}
          </select>
        </div>
      </RevealUp>

      <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((srv) => {
          const dept = approvedDepartments.find((d) => d.id === srv.departmentId);
          return (
            <StaggerCard
              key={srv.id}
              className="elite-card elite-card-interactive rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="h-44 overflow-hidden">
                <MedicalImage
                  src={srv.imageUrl}
                  alt={lang === 'ar' ? srv.titleAr : srv.titleEn}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-[var(--accent-teal)]">
                      {dept ? (lang === 'ar' ? dept.nameAr : dept.nameEn) : ''}
                    </span>
                    <span
                      className={`font-semibold ${
                        srv.isAvailable
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {srv.isAvailable ? t('services.available') : t('services.unavailable')}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    {lang === 'ar' ? srv.titleAr : srv.titleEn}
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                    {lang === 'ar' ? srv.descriptionAr : srv.descriptionEn}
                  </p>
                </div>

                <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between">
                  <div className="text-xs">
                    {srv.approvedPrice && (
                      <span className="tabular-nums font-bold text-[var(--text-primary)]">
                        {t('services.approvedFee')}: {formatNumber(srv.approvedPrice)}{' '}
                        {t('common.currency')}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/book?dept=${srv.departmentId}`)}
                    className="px-3.5 py-2 rounded-lg bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold hover:opacity-90 cursor-pointer transition-all active:scale-95"
                  >
                    {t('services.bookService')}
                  </button>
                </div>
              </div>
            </StaggerCard>
          );
        })}
      </StaggerGrid>
    </div>
  );
};
