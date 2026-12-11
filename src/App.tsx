/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { I18nProvider, useI18n } from './contexts/I18nContext';
import { HospitalProvider } from './contexts/HospitalContext';
import { stopSpeech } from './utils/speechUtils';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { SmartAssistant } from './components/SmartAssistant';
import { PageTransitionVideo } from './components/PageTransitionVideo';
import { IntroSplashScreen } from './components/IntroSplashScreen';
import { PlatformUserGuide } from './components/PlatformUserGuide';
import { BottomNavigation } from './components/BottomNavigation';
import { ScrollProgressBar } from './components/MotionEffects';
import { BookOpen, Sparkles, X } from 'lucide-react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { HomePage } from './pages/HomePage';
import {
  AboutPage,
  DepartmentsPage,
  DoctorsPage,
  ServicesPage,
} from './pages/PublicCatalogPages';
import { BookingPage } from './pages/BookingPage';
import {
  BlogPage,
  Campus3DPage,
  ContactPage,
  FaqPage,
  InsurancePage,
  NotFoundPage,
  PrivacyPage,
  SearchPage,
  TermsPage,
} from './pages/SecondaryPages';
import { AuthPage } from './pages/AuthPage';
import { PatientPortalPage } from './pages/PatientPortalPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function getCurrentRoute() {
  return window.location.pathname + window.location.search;
}

const RouterShell: React.FC = () => {
  const { lang } = useI18n();
  const [route, setRoute] = useState<string>(() => getCurrentRoute());
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [showWelcomeToast, setShowWelcomeToast] = useState(false);
  const [showIntro, setShowIntro] = useState(true);

  const handleIntroComplete = () => {
    setShowIntro(false);
    navigate('/', { skipTransition: true });
  };

  useEffect(() => {
    const handleOpenIntro = () => {
      setShowIntro(true);
    };
    window.addEventListener('open-intro-splash', handleOpenIntro);
    return () => window.removeEventListener('open-intro-splash', handleOpenIntro);
  }, []);

  // Cinematic video transition interface with instant skip support
  const navigate = (path: string, options?: { skipTransition?: boolean }) => {
    if (path === route) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (options?.skipTransition) {
      window.history.pushState({}, '', path);
      setRoute(path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    // Launch video transition interface to target page
    setPendingRoute(path);
    setIsTransitioning(true);
  };

  // Stop all audio/speech immediately on every route change
  useEffect(() => {
    stopSpeech();
  }, [route]);

  const handleTransitionComplete = () => {
    if (pendingRoute) {
      window.history.pushState({}, '', pendingRoute);
      setRoute(pendingRoute);
      setPendingRoute(null);
    }
    setIsTransitioning(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getRouteLabel = (path: string | null): string => {
    if (!path) return '';
    const clean = path.split('?')[0].replace(/\/+$/, '') || '/';
    const labels: Record<string, { ar: string; en: string }> = {
      '/': { ar: 'الرئيسية', en: 'Home' },
      '/about': { ar: 'عن المستشفى', en: 'About Us' },
      '/departments': { ar: 'الأقسام الطبية', en: 'Departments' },
      '/doctors': { ar: 'دليل الأطباء', en: 'Doctors Directory' },
      '/services': { ar: 'الخدمات الطبية', en: 'Medical Services' },
      '/book': { ar: 'حجز موعد', en: 'Book Appointment' },
      '/portal': { ar: 'بوابة المريض', en: 'Patient Portal' },
      '/admin': { ar: 'لوحة الإدارة', en: 'Admin Console' },
      '/contact': { ar: 'اتصل بنا', en: 'Contact Us' },
      '/3d-campus': { ar: 'الجولة ثلاثية الأبعاد', en: '3D Campus' },
      '/insurance': { ar: 'التأمين الطبي', en: 'Medical Insurance' },
      '/blog': { ar: 'المدونة الطبية', en: 'Medical Blog' },
      '/faq': { ar: 'الأسئلة الشائعة', en: 'FAQ' },
      '/privacy': { ar: 'سياسة الخصوصية', en: 'Privacy Policy' },
      '/terms': { ar: 'الشروط والأحكام', en: 'Terms & Conditions' },
      '/login': { ar: 'تسجيل الدخول', en: 'Sign In' },
      '/search': { ar: 'نتائج البحث', en: 'Search Results' },
    };

    if (labels[clean]) {
      return lang === 'ar' ? labels[clean].ar : labels[clean].en;
    }
    if (clean.startsWith('/departments/')) {
      return lang === 'ar' ? 'تفاصيل القسم الطبي' : 'Department Details';
    }
    if (clean.startsWith('/doctors/')) {
      return lang === 'ar' ? 'الملف التعريفي للطبيب' : 'Doctor Profile';
    }
    if (clean.startsWith('/blog/')) {
      return lang === 'ar' ? 'المقال الطبي' : 'Medical Article';
    }
    return clean;
  };

  useEffect(() => {
    const onPopState = () => setRoute(getCurrentRoute());
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('popstate', onPopState);
    window.addEventListener('gmp-quota-exceeded', onQuota);

    const handleDocumentClick = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
      const anchor = (e.target as HTMLElement)?.closest?.('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href) return;
      if (
        href.startsWith('/') &&
        !href.startsWith('//') &&
        !href.startsWith('/videos/') &&
        !anchor.hasAttribute('download') &&
        anchor.target !== '_blank'
      ) {
        e.preventDefault();
        navigate(href);
      }
    };
    document.addEventListener('click', handleDocumentClick);

    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('gmp-quota-exceeded', onQuota);
      document.removeEventListener('click', handleDocumentClick);
    };
  }, [route]);

  useEffect(() => {
    const handleOpenGuide = () => {
      setShowWelcomeToast(false);
      setIsGuideOpen(true);
    };
    window.addEventListener('open-platform-guide', handleOpenGuide);

    try {
      const dismissed = localStorage.getItem('elite_platform_guide_dismissed');
      if (!dismissed) {
        const timer = setTimeout(() => {
          setShowWelcomeToast(true);
        }, 1500);
        return () => {
          clearTimeout(timer);
          window.removeEventListener('open-platform-guide', handleOpenGuide);
        };
      }
    } catch {
      // storage disabled
    }

    return () => {
      window.removeEventListener('open-platform-guide', handleOpenGuide);
    };
  }, []);

  const handleSearchSubmit = (q: string) => {
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const [pathname, searchStr = ''] = route.split('?');
  const params = new URLSearchParams(searchStr);
  const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const isAdminRoute = normalizedPath === '/admin';

  // Android hardware back button handling (native-app behaviour)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let listener: { remove: () => void } | null = null;
    (async () => {
      try {
        listener = await CapacitorApp.addListener('backButton', ({ canGoBack }) => {
          // 1. Close open overlays first
          if (isGuideOpen) {
            setIsGuideOpen(false);
            return;
          }
          if (isTransitioning) {
            handleTransitionComplete();
            return;
          }
          if (showIntro) {
            handleIntroComplete();
            return;
          }
          if (showWelcomeToast) {
            setShowWelcomeToast(false);
            try {
              localStorage.setItem('elite_platform_guide_dismissed', 'true');
            } catch {
              /* storage disabled */
            }
            return;
          }
          // Try closing the smart assistant via custom event
          window.dispatchEvent(new CustomEvent('close-smart-assistant'));
          // 2. Navigate back in browser history if possible
          if (canGoBack) {
            window.history.back();
          } else if (normalizedPath === '/') {
            // At home → exit the app
            CapacitorApp.exitApp?.();
          } else {
            navigate('/', { skipTransition: true });
          }
        });
      } catch {
        /* Capacitor not available */
      }
    })();
    return () => {
      listener?.remove();
    };
  }, [isGuideOpen, isTransitioning, showIntro, showWelcomeToast, normalizedPath]);

  const renderPage = () => {
    if (normalizedPath === '/') {
      return <HomePage onNavigate={navigate} />;
    }
    if (normalizedPath === '/about') {
      return <AboutPage onNavigate={navigate} />;
    }
    if (normalizedPath === '/departments') {
      return <DepartmentsPage onNavigate={navigate} />;
    }
    if (normalizedPath.startsWith('/departments/')) {
      const deptId = normalizedPath.replace('/departments/', '');
      return <DepartmentsPage selectedDeptId={deptId} onNavigate={navigate} />;
    }
    if (normalizedPath === '/doctors') {
      return <DoctorsPage onNavigate={navigate} />;
    }
    if (normalizedPath.startsWith('/doctors/')) {
      const docId = normalizedPath.replace('/doctors/', '');
      return <DoctorsPage selectedDoctorId={docId} onNavigate={navigate} />;
    }
    if (normalizedPath === '/services') {
      return <ServicesPage onNavigate={navigate} />;
    }
    if (normalizedPath === '/book') {
      return (
        <BookingPage
          initialDeptId={params.get('dept') || ''}
          initialDoctorId={params.get('doctor') || ''}
          onNavigate={navigate}
        />
      );
    }
    if (normalizedPath === '/insurance') {
      return <InsurancePage onNavigate={navigate} />;
    }
    if (normalizedPath === '/blog') {
      return <BlogPage onNavigate={navigate} />;
    }
    if (normalizedPath.startsWith('/blog/')) {
      const postId = normalizedPath.replace('/blog/', '');
      return <BlogPage selectedPostId={postId} onNavigate={navigate} />;
    }
    if (normalizedPath === '/faq') {
      return <FaqPage />;
    }
    if (normalizedPath === '/contact') {
      return <ContactPage />;
    }
    if (normalizedPath === '/3d-campus') {
      return <Campus3DPage onNavigate={navigate} />;
    }
    if (normalizedPath === '/privacy') {
      return <PrivacyPage />;
    }
    if (normalizedPath === '/terms') {
      return <TermsPage />;
    }
    if (normalizedPath === '/search') {
      return <SearchPage query={params.get('q') || ''} onNavigate={navigate} />;
    }
    if (normalizedPath === '/login') {
      return <AuthPage onNavigate={navigate} />;
    }
    if (normalizedPath === '/portal') {
      return <PatientPortalPage onNavigate={navigate} />;
    }
    if (normalizedPath === '/admin') {
      return <AdminDashboardPage onNavigate={navigate} />;
    }
    return <NotFoundPage onNavigate={navigate} />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <ScrollProgressBar />
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm no-print">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {!isAdminRoute && (
        <Header
          currentPath={normalizedPath}
          onNavigate={navigate}
          onSearchSubmit={handleSearchSubmit}
        />
      )}

      <main className="flex-1 elite-app-main">{renderPage()}</main>

      {!isAdminRoute && <Footer onNavigate={navigate} />}
      {!isAdminRoute && <SmartAssistant onNavigate={navigate} />}
      {!isAdminRoute && (
        <BottomNavigation currentPath={normalizedPath} onNavigate={navigate} />
      )}

      {/* 10-Second AutoPlay Intro / Splash Screen with Instant Skip */}
      {showIntro && (
        <IntroSplashScreen
          onComplete={handleIntroComplete}
          durationSeconds={10}
        />
      )}

      {/* Fullscreen Video Transition Between Pages with Sound & Instant Skip */}
      <PageTransitionVideo
        isOpen={isTransitioning}
        onComplete={handleTransitionComplete}
        targetPathLabel={getRouteLabel(pendingRoute)}
      />

      {/* First-time Visitor Welcome Floating Card */}
      {showWelcomeToast && !isGuideOpen && !isTransitioning && !showIntro && (
        <aside
          role="region"
          aria-label={lang === 'ar' ? 'ترحيب الزائر الجديد ودليل الاستخدام' : 'New Visitor Welcome & User Guide'}
          className="fixed bottom-20 sm:bottom-6 start-3 end-3 sm:end-auto sm:start-6 max-w-sm sm:max-w-md p-4 rounded-2xl bg-[var(--bg-surface)] text-[var(--text-primary)] border border-teal-500/40 shadow-2xl backdrop-blur-md transition-all z-40 no-print"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-500 to-sky-600 flex items-center justify-center text-white shrink-0 shadow-md">
              <Sparkles className="w-5 h-5" />
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-teal-600 dark:text-teal-400 uppercase tracking-wide">
                  {lang === 'ar' ? 'مرحباً بك لأول مرة' : 'First-Time Visitor'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowWelcomeToast(false);
                    try {
                      localStorage.setItem('elite_platform_guide_dismissed', 'true');
                    } catch {}
                  }}
                  className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <h4 className="text-sm font-bold text-[var(--text-primary)] leading-snug">
                {lang === 'ar'
                  ? 'هل ترغب في جولة سريعة لمعرفة كيفية استخدام المنصة؟'
                  : 'Would you like a quick tour on how to use the platform?'}
              </h4>

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {lang === 'ar'
                  ? 'شرح تفصيلي خطوة بخطوة لكيفية اختيار العيادات، حجز موعد مؤكد، بوابة المريض، والمستكشف 3D.'
                  : 'A detailed step-by-step walkthrough explaining departments, conflict-free booking, patient portal, and 3D campus.'}
              </p>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowWelcomeToast(false);
                    setIsGuideOpen(true);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold shadow transition-all hover:scale-105 cursor-pointer flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'ابدأ الجولة الإرشادية' : 'Start Tour'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowWelcomeToast(false);
                    try {
                      localStorage.setItem('elite_platform_guide_dismissed', 'true');
                    } catch {}
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)] font-medium transition-colors cursor-pointer"
                >
                  {lang === 'ar' ? 'استكشف بنفسي' : 'I’ll Explore'}
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Interactive Platform Guide Modal */}
      <PlatformUserGuide
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        onNavigate={navigate}
      />
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <HospitalProvider>
          <RouterShell />
        </HospitalProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
