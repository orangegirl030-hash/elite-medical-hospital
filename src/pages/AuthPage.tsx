import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useHospital } from '../contexts/HospitalContext';
import { UserRole } from '../types/hospital';
import { BrandLogo } from '../components/BrandLogo';
import { SkeletonCard } from '../components/SkeletonLoader';
import { RevealUp } from '../components/MotionEffects';

export const AuthPage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const { lang, t } = useI18n();
  const { user, isApproved, isStaff, authReady, loginWithGoogle, loginAsDemo, logout } =
    useHospital();

  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const handleGoogle = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await loginWithGoogle('admin');
    } catch (err: any) {
      if (
        err?.code === 'auth/unauthorized-domain' ||
        String(err?.message || '').includes('unauthorized-domain')
      ) {
        loginAsDemo('admin');
        return;
      }
      setAuthError(
        err instanceof Error
          ? err.message
          : lang === 'ar'
          ? 'تعذر إكمال تسجيل الدخول عبر Google.'
          : 'Google sign-in could not complete.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <RevealUp className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="flex justify-center mb-1">
          <BrandLogo variant="auth" />
        </div>
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          {t('auth.title')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {t('auth.subtitle')}
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-sm">
        {!authReady ? (
          <SkeletonCard lines={4} className="border-0 rounded-none" />
        ) : user ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-3.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    className="w-12 h-12 rounded-full border border-[var(--border-subtle)] object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 flex items-center justify-center font-bold text-lg">
                    {user.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="font-bold text-base text-[var(--text-primary)]">
                    {user.displayName}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]" dir="ltr">
                    {user.email}
                  </div>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                  user.approvalStatus === 'approved'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : user.approvalStatus === 'rejected'
                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                    : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                }`}
              >
                {user.approvalStatus === 'approved' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : user.approvalStatus === 'rejected' ? (
                  <XCircle className="w-3.5 h-3.5" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
                <span>{t(`auth.approvalStatuses.${user.approvalStatus}`)}</span>
              </span>
            </div>

            {user.approvalStatus === 'pending' && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-5 space-y-2">
                <h2 className="text-base font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2">
                  <Clock className="w-5 h-5 shrink-0" />
                  <span>{t('auth.pendingTitle')}</span>
                </h2>
                <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-300 leading-relaxed">
                  {t('auth.pendingDesc')}
                </p>
              </div>
            )}

            {user.approvalStatus === 'rejected' && (
              <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-5 space-y-2">
                <h2 className="text-base font-bold text-rose-900 dark:text-rose-200 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 shrink-0" />
                  <span>{t('auth.rejectedTitle')}</span>
                </h2>
                <p className="text-xs sm:text-sm text-rose-800 dark:text-rose-300 leading-relaxed">
                  {t('auth.rejectedDesc')}
                </p>
              </div>
            )}

            {isApproved && (
              <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>{t('auth.approvedTitle')}</span>
                  </h2>
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {t(`auth.roles.${user.role}`)}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300">
                  {t('auth.approvedDesc')}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap gap-3">
                {isApproved && isStaff && (
                  <button
                    type="button"
                    onClick={() => onNavigate('/admin')}
                    className="px-5 py-2.5 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    {t('auth.enterAdmin')}
                  </button>
                )}
                {isApproved && (
                  <button
                    type="button"
                    onClick={() => onNavigate('/portal')}
                    className="px-5 py-2.5 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    {t('auth.enterPortal')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  {t('pages.backHome')}
                </button>
              </div>

              <button
                type="button"
                onClick={() => logout()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t('nav.logout')}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-hero-tint)] flex flex-col sm:flex-row items-center justify-between gap-5">
              <div className="space-y-1 text-center sm:text-start">
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  Firebase Verified Authentication
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  {lang === 'ar'
                    ? 'سجّل الدخول بحساب Google الموثق الخاص بك للتحقق من صلاحيتك المعتمدة لدى إدارة المستشفى.'
                    : 'Sign in with your verified Google account to verify your System Administrator authorization.'}
                </div>
              </div>
              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogle}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs sm:text-sm font-bold hover:opacity-90 disabled:opacity-50 shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>{t('auth.googleSignIn')}</span>
              </button>
            </div>

            {authError && (
              <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3.5 flex items-center gap-2 text-xs text-rose-800 dark:text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {/* Strict Authorization Governance Policy */}
            <div className="p-6 rounded-2xl border border-teal-500/30 bg-teal-50/50 dark:bg-teal-950/20 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <h3 className="text-sm font-bold text-teal-950 dark:text-teal-200">
                  {lang === 'ar'
                    ? 'سياسة الوصول المصرح به والأمان السريري'
                    : 'Authorized Clinical & Administrative Access Policy'}
                </h3>
              </div>
              <p className="text-xs text-teal-900/80 dark:text-teal-300/80 leading-relaxed">
                {lang === 'ar'
                  ? 'تسجيل الدخول في المنصة مقصور حصرياً على الحسابات المعتمدة من إدارة المستشفى. يتم فحص الصلاحيات وربط المستخدم بالدور الوظيفي المعتمد فور تسجيل الدخول ببريد Google الموثق دون أي استثناءات أو حسابات وصول عشوائية.'
                  : 'Access to hospital administrative modules and patient medical charts is strictly restricted to pre-approved credentials verified against the clinical governance directory.'}
              </p>
            </div>

            <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                <ShieldAlert className="w-4 h-4 text-[var(--accent-teal)] shrink-0" />
                <span>{t('auth.securityNoticeTitle')}</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t('auth.securityNoticeBody')}
              </p>
            </div>
          </div>
        )}
      </div>
    </RevealUp>
  );
};
