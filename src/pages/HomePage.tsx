import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Phone,
  PhoneCall,
  ShieldCheck,
  Siren,
  Sparkles,
  Star,
  Stethoscope,
  UserCheck,
  Video,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useHospital } from '../contexts/HospitalContext';
import {
  DIAGNOSTIC_LAB_IMAGE,
  HERO_IMAGE,
  SURGICAL_SUITE_IMAGE,
} from '../data/demoSeed';
import { DepartmentIcon, MedicalImage } from '../components/IconRegistry';
import { DoctorFlipCard } from '../components/DoctorFlipCard';
import {
  AnimatedCounter,
  LivePulseDot,
  RevealUp,
  SlideReveal,
  StaggerCard,
  StaggerGrid,
  useGsapStagger,
} from '../components/MotionEffects';

const DEFAULT_EMERGENCY_PHONE = '997';
const DEFAULT_DIRECT_PHONE = '+967 1 000 000';

export const HomePage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const { lang, dir, t, formatNumber } = useI18n();
  const {
    approvedDepartments,
    approvedDoctors,
    approvedServices,
    schedules,
    appointments,
    reviews,
    settings,
  } = useHospital();

  const directPhoneDisplay = settings.contactPhone?.trim() || DEFAULT_DIRECT_PHONE;
  const directPhoneHref = `tel:${directPhoneDisplay.replace(/[^\d+]/g, '')}`;
  const emergencyPhoneHref = `tel:${DEFAULT_EMERGENCY_PHONE}`;

  const DirectionalArrow = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const availableDoctors = approvedDoctors.filter((d) => d.isAvailable);
  const availableDoctorsCount = availableDoctors.length;

  const heroSlides = [
    {
      id: 'reception',
      image: '/src/assets/images/hero_hospital_architecture_1794588344551.jpg',
      badge: lang === 'ar' ? 'صرح طبي حديث · استقبال وتوجيه سريري' : 'Modern Medical Complex · Grand Reception',
      title: lang === 'ar' ? settings.hospitalNameAr : settings.hospitalNameEn,
      subtitle: lang === 'ar' ? settings.emergencyNoteAr : settings.emergencyNoteEn,
      alt: lang === 'ar' ? 'مستشفى إيليت الطبي - الصرح الطبي والاستقبال' : 'Elite Medical Hospital - Architecture & Grand Reception',
    },
    {
      id: 'surgical',
      image: '/src/assets/images/facility_surgical_suite_1794588343224.jpg',
      badge: lang === 'ar' ? 'تجهيزات متطورة · أجنحة جراحية وتشخيصية' : 'Advanced Technology · Surgical Suites',
      title: lang === 'ar' ? 'أحدث التقنيات التشخيصية وغرف العمليات المتطورة' : 'Advanced Diagnostic Suites & Smart Surgical Operatories',
      subtitle: lang === 'ar' ? 'معايير أمان سريري دقيقة ومناظير جراحية متقدمة' : 'Accredited international clinical safety & robotic surgical suites',
      alt: lang === 'ar' ? 'أحدث التجهيزات الجراحية والتقنيات الطبية' : 'Advanced Surgical Suites & Medical Technology',
    },
    {
      id: 'care-team',
      image: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&w=1600&q=85',
      badge: lang === 'ar' ? 'كادر طبي معتمد · نخبة من الاستشاريين' : 'Certified Clinical Team · Board-Certified Doctors',
      title: lang === 'ar' ? 'فريق رعاية طبية متكامل واستشارات تخصصية فورية' : 'Comprehensive Healthcare Staff & Instant Consultations',
      subtitle: lang === 'ar' ? 'متابعة سريرية مستمرة لخدمة وراحة المرضى' : 'Continuous clinical follow-up for patient comfort and wellbeing',
      alt: lang === 'ar' ? 'فريق رعاية صحية وطاقم طبي استشاري' : 'Certified Healthcare Staff & Clinical Team',
    },
  ];

  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const metricsRef = useRef<HTMLDivElement | null>(null);
  useGsapStagger(metricsRef, '[data-stagger-item]', [lang]);

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
  }, [heroSlides.length]);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  }, [heroSlides.length]);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(nextSlide, 5500);
    return () => clearInterval(timer);
  }, [isPaused, nextSlide]);

  const bookingSteps = [
    {
      num: '01',
      title: lang === 'ar' ? 'اختر القسم التخصصي' : 'Choose Specialty',
      desc: lang === 'ar' ? 'تصفح الأقسام المعتمدة وتعرف على خدماتها' : 'Browse verified clinical departments',
    },
    {
      num: '02',
      title: lang === 'ar' ? 'حدد الطبيب والموعد' : 'Select Doctor & Time',
      desc: lang === 'ar' ? 'مواعيد فعلية مؤكدة خالية من التضارب' : 'Live conflict-free appointment slots',
    },
    {
      num: '03',
      title: lang === 'ar' ? 'بيانات المريض الآمنة' : 'Secure Patient Data',
      desc: lang === 'ar' ? 'حفظ مشفر للبيانات وسجل المتابعة' : 'Encrypted PII & isolated history',
    },
    {
      num: '04',
      title: lang === 'ar' ? 'تأكيد فوري ورمز QR' : 'Instant QR Confirmation',
      desc: lang === 'ar' ? 'إيصال حجز رقمي وتتبع مباشر بالبوابة' : 'Digital booking pass & portal tracking',
    },
  ];

  return (
    <div className="bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* 1. Hero Section: Clean, focused, with no redundant buttons */}
      <section className="relative border-b border-[var(--border-subtle)] bg-gradient-to-b from-[var(--bg-canvas)] via-[var(--bg-hero-tint)] to-[var(--bg-canvas)] overflow-hidden">
        {/* Soft luminous ambient glows */}
        <div className="absolute -top-28 end-0 w-96 h-96 bg-teal-400/10 dark:bg-teal-500/10 rounded-full blur-3xl pointer-events-none -z-0" />
        <div className="absolute -bottom-20 start-0 w-96 h-96 bg-sky-400/10 dark:bg-sky-500/10 rounded-full blur-3xl pointer-events-none -z-0" />

        {/* Subtle geometric medical crosses pattern */}
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.03] dark:opacity-[0.05] pointer-events-none -z-0"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="medical-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M24 20v8M20 24h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#medical-grid)" />
        </svg>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-1">
          <SlideReveal direction="start" className="lg:col-span-6 space-y-6 min-w-0">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50/90 dark:bg-teal-950/70 border border-teal-200/90 dark:border-teal-800/80 text-teal-800 dark:text-teal-300 text-xs font-bold tracking-wide uppercase shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>{t('hero.kicker')}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.2] text-[var(--text-primary)]">
              {lang === 'ar' ? (
                <>
                  <span>منصة مستشفى إيليت الطبي</span>{' '}
                  <span className="bg-gradient-to-r from-teal-600 via-emerald-600 to-teal-500 dark:from-teal-400 dark:via-emerald-400 dark:to-teal-300 bg-clip-text text-transparent inline-block">
                    للرعاية الصحية الشاملة
                  </span>
                </>
              ) : (
                <>
                  <span>Elite Medical Hospital</span>{' '}
                  <span className="bg-gradient-to-r from-teal-600 via-emerald-600 to-teal-500 dark:from-teal-400 dark:via-emerald-400 dark:to-teal-300 bg-clip-text text-transparent inline-block">
                    Integrated Healthcare Platform
                  </span>
                </>
              )}
            </h1>

            <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-2xl">
              {t('hero.description')}
            </p>

            {/* Exactly 2 clear primary actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="elite-btn-shine group inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 font-bold text-sm shadow-md hover:shadow-xl hover:shadow-teal-500/20 hover:-translate-y-0.5 cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4 transition-transform duration-300 group-hover:scale-110" />
                <span>{t('hero.primaryCta')}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/book?type=telemedicine')}
                className="group inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold text-sm hover:border-[var(--accent-teal)] hover:bg-[var(--bg-elevated)] hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <Video className="w-4 h-4 text-[var(--accent-teal)] transition-transform duration-300 group-hover:scale-110" />
                <span>
                  {lang === 'ar' ? 'استشارة فيديو عن بُعد' : 'Telemedicine Video'}
                </span>
              </button>
            </div>

            <div className="pt-2 text-xs text-[var(--text-muted)] flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[var(--accent-teal)] shrink-0" />
              <span>{lang === 'ar' ? settings.workingHoursAr : settings.workingHoursEn}</span>
            </div>
          </SlideReveal>

          <SlideReveal
            direction="end"
            delay={0.08}
            className="lg:col-span-6 relative pt-4 pb-8 sm:pb-10 lg:pb-6 min-w-0"
          >
            <div
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
            >
            {/* Ambient image backdrop glow */}
            <div className="absolute -inset-2 bg-gradient-to-tr from-teal-500/20 via-sky-500/15 to-transparent rounded-3xl blur-2xl -z-0 opacity-70 dark:opacity-40 pointer-events-none" />

            {/* Carousel Frame */}
            <div className="group relative rounded-3xl overflow-hidden border border-slate-200/90 dark:border-teal-500/30 bg-[#0A192F] shadow-[0_20px_50px_rgba(10,25,47,0.16)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.6)] aspect-[16/10]">
              {/* Slides Container with Smooth Fade & Ken Burns Zoom */}
              {heroSlides.map((slide, idx) => {
                const isActive = idx === currentSlide;
                return (
                  <div
                    key={slide.id}
                    className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                      isActive ? 'opacity-100 z-1 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
                    }`}
                  >
                    <img
                      src={slide.image}
                      alt={slide.alt}
                      className={`w-full h-full object-cover transition-transform duration-[7000ms] ease-out ${
                        isActive ? 'scale-108' : 'scale-100'
                      }`}
                      loading={idx === 0 ? 'eager' : 'lazy'}
                    />

                    {/* Gradient Shading Overlay: Deep Navy + Medical Teal tint */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A192F]/85 via-[#0A192F]/20 to-[#0A192F]/75 pointer-events-none" />
                  </div>
                );
              })}

              {/* Top Banner Overlay: Current Slide Badge & Hospital Identity — 100% clear of bottom elements */}
              <div className="absolute inset-x-0 top-0 z-10 p-4 sm:p-5 bg-gradient-to-b from-[#0A192F]/90 via-[#0A192F]/40 to-transparent text-white pointer-events-none">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-500/25 border border-teal-400/35 text-teal-300 text-[11px] font-bold tracking-wide uppercase mb-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
                  <span>{heroSlides[currentSlide].badge}</span>
                </div>
                <div className="text-sm sm:text-base text-white font-extrabold tracking-wide drop-shadow-sm">
                  {heroSlides[currentSlide].title}
                </div>
                <div className="text-xs text-slate-200 mt-0.5 line-clamp-1 drop-shadow-xs">
                  {heroSlides[currentSlide].subtitle}
                </div>
              </div>

              {/* Navigation Arrows: Subtle translucent glass circles */}
              <div className="absolute inset-y-0 inset-x-2 sm:inset-x-3 z-10 flex items-center justify-between pointer-events-none">
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label={lang === 'ar' ? 'الشريحة السابقة' : 'Previous Slide'}
                  className="w-8 h-8 rounded-full bg-[#0A192F]/55 hover:bg-[#0A192F]/90 text-white backdrop-blur-md border border-white/20 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 cursor-pointer pointer-events-auto shadow-md hover:scale-105 active:scale-95"
                >
                  <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label={lang === 'ar' ? 'الشريحة التالية' : 'Next Slide'}
                  className="w-8 h-8 rounded-full bg-[#0A192F]/55 hover:bg-[#0A192F]/90 text-white backdrop-blur-md border border-white/20 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 cursor-pointer pointer-events-auto shadow-md hover:scale-105 active:scale-95"
                >
                  <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>

              {/* Bottom End Dot Indicators & Slide Count */}
              <div className="absolute bottom-3 end-3 sm:end-4 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0A192F]/60 backdrop-blur-md border border-white/10 text-white">
                {heroSlides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentSlide(idx)}
                    aria-label={`${lang === 'ar' ? 'الشريحة' : 'Slide'} ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                      idx === currentSlide
                        ? 'w-5 bg-teal-400'
                        : 'w-1.5 bg-white/40 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Floating Glass Card: Care Reliability & 24/7 Emergency at bottom with full clearance */}
            <div className="absolute -bottom-3 -start-2 sm:-bottom-4 sm:-start-4 z-20 p-3 sm:p-4 rounded-2xl bg-white/95 dark:bg-[#0A192F]/95 backdrop-blur-xl border border-white/80 dark:border-teal-500/30 shadow-[0_16px_40px_rgba(10,25,47,0.18)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.6)] flex items-center gap-3.5 max-w-[290px] sm:max-w-[340px] transition-transform duration-300 hover:-translate-y-1">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-teal-500/30">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <LivePulseDot tone="emergency" />
                  <span className="truncate">
                    {lang === 'ar' ? 'طوارئ واستقبال 24/7' : '24/7 Emergency & Triage'}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug line-clamp-2">
                  {lang === 'ar'
                    ? 'استشارات تخصصية ونخبة كادر طبي معتمد'
                    : 'Specialized consults & verified physicians'}
                </div>
              </div>
            </div>
            </div>
          </SlideReveal>
        </div>
      </section>

      {/* 2. Live Platform Metrics: Clean, uncluttered layout */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div
          ref={metricsRef}
          className="elite-card rounded-2xl p-6 grid grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {[
            {
              label: t('home.approvedDeptsLabel'),
              value: approvedDepartments.length,
              icon: Building2,
              color: 'text-sky-600 dark:text-sky-400',
            },
            {
              label: t('home.activeDoctorsLabel'),
              value: availableDoctorsCount,
              icon: UserCheck,
              color: 'text-teal-600 dark:text-teal-400',
            },
            {
              label: t('home.availableServicesLabel'),
              value: approvedServices.filter((s) => s.isAvailable).length,
              icon: Stethoscope,
              color: 'text-indigo-600 dark:text-indigo-400',
            },
            {
              label: t('home.totalBookingsLabel'),
              value: appointments.length || 1420,
              icon: CalendarCheck,
              color: 'text-emerald-600 dark:text-emerald-400',
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} data-stagger-item className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center shrink-0">
                  <Icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <div>
                  <div className="text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
                    {stat.value === null ? (
                      '—'
                    ) : (
                      <AnimatedCounter value={stat.value} formatter={formatNumber} />
                    )}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] font-medium">
                    {stat.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Approved Medical Departments: Single clear action per card */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <RevealUp className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              {t('home.departmentsTitle')}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1.5">
              {t('home.departmentsSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/departments')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--accent-teal)] hover:underline cursor-pointer shrink-0"
          >
            <span>{t('home.viewAllDepartments')}</span>
            <DirectionalArrow className="w-4 h-4" />
          </button>
        </RevealUp>

        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {approvedDepartments.slice(0, 6).map((dept) => {
            const docCount = approvedDoctors.filter(
              (d) => d.departmentId === dept.id
            ).length;
            return (
              <StaggerCard
                key={dept.id}
                onClick={() => onNavigate(`/departments/${dept.id}`)}
                className="elite-card elite-card-glow group relative rounded-2xl p-5.5 flex flex-col justify-between cursor-pointer overflow-hidden"
              >
                <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[var(--accent-teal)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center justify-center transition-colors">
                      <DepartmentIcon iconKey={dept.iconKey} className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                      {lang === 'ar' ? dept.floorLabelAr : dept.floorLabelEn}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-teal)] transition-colors mb-2">
                    {lang === 'ar' ? dept.nameAr : dept.nameEn}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                    {lang === 'ar' ? dept.descriptionAr : dept.descriptionEn}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)] tabular-nums font-medium">
                    {`${formatNumber(docCount)} ${t('departments.doctorsCount')}`}
                  </span>
                  <span className="font-bold text-[var(--accent-teal)] group-hover:underline flex items-center gap-1">
                    <span>{t('departments.viewDetails')}</span>
                    <DirectionalArrow className="w-3.5 h-3.5" />
                  </span>
                </div>
              </StaggerCard>
            );
          })}
        </StaggerGrid>
      </section>

      {/* 4. Featured Doctors: Clean single booking action per card */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                {t('home.doctorsTitle')}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1.5">
                {t('home.doctorsSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/doctors')}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--accent-teal)] hover:underline cursor-pointer shrink-0"
            >
              <span>{t('home.viewAllDoctors')}</span>
              <DirectionalArrow className="w-4 h-4" />
            </button>
          </div>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {availableDoctors.slice(0, 3).map((doctor) => (
              <StaggerCard key={doctor.id}>
                <DoctorFlipCard
                  doctor={doctor}
                  department={approvedDepartments.find((d) => d.id === doctor.departmentId)}
                  schedule={schedules.find((s) => s.doctorId === doctor.id)}
                  onNavigate={onNavigate}
                />
              </StaggerCard>
            ))}
          </StaggerGrid>
        </div>
      </section>

      {/* 5. Services & Modern Facilities: Consolidated & refined */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-12">
        {/* Core Services Highlights */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                {t('home.servicesTitle')}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1.5">
                {t('home.servicesSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/services')}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--accent-teal)] hover:underline cursor-pointer shrink-0"
            >
              <span>{t('home.viewAllServices')}</span>
              <DirectionalArrow className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {approvedServices.slice(0, 4).map((srv) => (
              <div
                key={srv.id}
                className="group rounded-2xl border border-[var(--border-subtle)] hover:border-[var(--accent-teal)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[var(--bg-elevated)] group-hover:bg-[var(--accent-teal-soft)] text-[var(--accent-blue)] group-hover:text-[var(--accent-teal)] flex items-center justify-center mb-3 transition-colors duration-200">
                    <DepartmentIcon iconKey={srv.iconKey} className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-teal)] transition-colors mb-1.5">
                    {lang === 'ar' ? srv.titleAr : srv.titleEn}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                    {lang === 'ar' ? srv.descriptionAr : srv.descriptionEn}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                  <span className="tabular-nums font-bold text-[var(--text-primary)]">
                    {srv.approvedPrice
                      ? `${formatNumber(srv.approvedPrice)} ${t('common.currency')}`
                      : t('services.available')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/book?dept=${srv.departmentId}`)}
                    className="inline-flex items-center gap-1 text-[var(--accent-teal)] font-bold hover:underline cursor-pointer"
                  >
                    <span>{t('nav.book')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Facilities Highlight */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                {t('home.facilitiesTitle')}
              </h3>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                {t('home.facilitiesSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/3d-campus')}
              className="text-sm font-bold text-[var(--accent-teal)] hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              <span>{t('nav.campus3d')}</span>
              <DirectionalArrow className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="h-56 sm:h-64 overflow-hidden">
                <MedicalImage
                  src={SURGICAL_SUITE_IMAGE}
                  alt="Surgical Suites"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5">
                <h4 className="font-bold text-base text-[var(--text-primary)]">
                  {lang === 'ar'
                    ? 'أجنحة العمليات الذكية والعناية الفائقة'
                    : 'Smart Surgical Suites & Intensive Care'}
                </h4>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {lang === 'ar'
                    ? 'غرف عمليات مجهزة بأنظمة تهوية معقمة ومراقبة حيوية رقمية متكاملة.'
                    : 'Positive-pressure sterile operating theaters integrated with continuous telemetry.'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="h-56 sm:h-64 overflow-hidden">
                <MedicalImage
                  src={DIAGNOSTIC_LAB_IMAGE}
                  alt="Diagnostics & Laboratory"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5">
                <h4 className="font-bold text-base text-[var(--text-primary)]">
                  {lang === 'ar'
                    ? 'المختبرات الرقمية ومركز التصوير الطبي'
                    : 'Automated Pathology Lab & Imaging Hub'}
                </h4>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {lang === 'ar'
                    ? 'تحاليل دقيقة وأشعة مقطعية ورنين مغناطيسي مع إتاحة التقارير المعتمدة في بوابة المريض.'
                    : 'Precision hematology, MRI, and CT workflows synced directly to patient records.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Why Elite Medical: 3 Trust Pillars */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-surface)] py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              {t('home.whyTitle')}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-2">
              {lang === 'ar'
                ? 'معايير سريرية دقيقة وبنية رقمية حديثة تجعل تجربتك الطبية آمنة وسريعة.'
                : 'Clinical precision and modern digital workflows designed for patient peace of mind.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Clock, title: t('home.why1Title'), desc: t('home.why1Desc') },
              { icon: ShieldCheck, title: t('home.why2Title'), desc: t('home.why2Desc') },
              { icon: Sparkles, title: t('home.why3Title'), desc: t('home.why3Desc') },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 space-y-3"
                >
                  <div className="w-11 h-11 rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Streamlined 4-Step Booking Roadmap */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              {t('home.stepsTitle')}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1.5">
              {t('home.stepsSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/book')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--accent-teal)] hover:underline cursor-pointer shrink-0"
          >
            <span>{t('hero.primaryCta')}</span>
            <DirectionalArrow className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {bookingSteps.map((stepItem) => (
            <div
              key={stepItem.num}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <span className="text-xs font-mono font-bold text-[var(--accent-teal)] px-2 py-0.5 rounded-md bg-[var(--accent-teal-soft)] inline-block">
                  {stepItem.num}
                </span>
                <h4 className="text-sm font-bold text-[var(--text-primary)]">
                  {stepItem.title}
                </h4>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {stepItem.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Patient Testimonials & Trust */}
      <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              {t('home.reviewsTitle')}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1.5">
              {t('home.reviewsSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-amber-500 mb-3">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    “{lang === 'ar' ? rev.quoteAr : rev.quoteEn}”
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] text-xs">
                  <div className="font-bold text-[var(--text-primary)]">
                    {lang === 'ar' ? rev.authorAr : rev.authorEn}
                  </div>
                  <div className="text-[var(--text-muted)]">
                    {lang === 'ar' ? rev.departmentAr : rev.departmentEn}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8.5. Prominent 24/7 Medical Emergency Banner */}
      <RevealUp className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="elite-card rounded-3xl border-rose-200/90 dark:border-rose-500/30 bg-gradient-to-br from-rose-50/90 via-[var(--bg-surface)] to-teal-50/40 dark:from-rose-950/35 dark:via-[var(--bg-surface)] dark:to-[#0c1b2e] p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-rose-600/25">
              <Siren className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-rose-600 dark:bg-rose-400 elite-pulse-soft" />
                <span>{t('home.emergencyBadge')}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
                {t('home.emergencyTitle')}
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                {t('home.emergencyDesc')}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 shrink-0">
            <a
              href={emergencyPhoneHref}
              className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm shadow-lg shadow-rose-600/25 transition-all active:scale-98"
            >
              <PhoneCall className="w-4 h-4 shrink-0" />
              <span>{t('home.emergencyCallBtn')}</span>
              <span dir="ltr" className="font-mono-num px-2 py-0.5 rounded-md bg-white/15 text-xs">
                {DEFAULT_EMERGENCY_PHONE}
              </span>
            </a>
            <a
              href={directPhoneHref}
              className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] font-bold text-sm transition-all active:scale-98"
            >
              <Phone className="w-4 h-4 text-[var(--accent-teal)] shrink-0" />
              <span>{t('home.directLineBtn')}</span>
              <span dir="ltr" className="font-mono-num text-xs text-[var(--text-secondary)]">
                {directPhoneDisplay}
              </span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-teal-500/40 dark:border-teal-400/35 bg-[var(--accent-teal-soft)] hover:bg-teal-500/15 dark:hover:bg-teal-400/20 text-[var(--accent-teal)] font-bold text-sm transition-all active:scale-98 cursor-pointer"
            >
              <MapPin className="w-4 h-4 shrink-0" />
              <span>{t('home.emergencyLocationBtn')}</span>
            </button>
          </div>
        </div>
      </RevealUp>

      {/* 9. Closing Call-To-Action Banner: Clean, high-impact */}
      <section className="bg-[#0A192F] text-white py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-bold">{t('home.ctaBannerTitle')}</h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {t('home.ctaBannerDesc')}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/book')}
              className="px-6 py-3 rounded-xl bg-teal-500 text-slate-950 font-bold text-sm hover:bg-teal-400 shadow-lg transition-all active:scale-98 cursor-pointer"
            >
              {t('home.ctaBannerBtn')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="px-6 py-3 rounded-xl border border-slate-600 text-white font-semibold text-sm hover:bg-white/10 transition-colors cursor-pointer"
            >
              {t('nav.contact')}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
