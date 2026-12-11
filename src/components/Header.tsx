import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  BookOpen,
  Globe,
  Menu,
  Moon,
  Search,
  Shield,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';
import { useHospital } from '../contexts/HospitalContext';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onSearchSubmit: (query: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPath,
  onNavigate,
  onSearchSubmit,
}) => {
  const { lang, toggleLang, t } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const { user, isApproved, isStaff, logout } = useHospital();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [isScrolled, setIsScrolled] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLink = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  const handleOpenGuide = () => {
    setMobileOpen(false);
    window.dispatchEvent(new CustomEvent('open-platform-guide'));
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchValue.trim()) return;
    setSearchOpen(false);
    setMobileOpen(false);
    onSearchSubmit(searchValue.trim());
  };

  const isAdminUser = Boolean(isApproved && isStaff);
  const primaryNav = [
    { path: '/', label: t('nav.home') },
    { path: '/departments', label: t('nav.departments') },
    { path: '/doctors', label: t('nav.doctors') },
    { path: '/services', label: t('nav.services') },
  ];

  const guideLabel = lang === 'ar' ? 'دليل استخدام المنصة' : 'Platform User Guide';

  return (
    <header
      className={`sticky top-0 z-40 border-b elite-glass transition-all duration-300 no-print pt-[env(safe-area-inset-top)] ${
        isScrolled
          ? 'border-[var(--border-strong)] shadow-[0_8px_28px_-10px_rgba(10,25,47,0.14)] dark:shadow-[0_10px_30px_-10px_rgba(0,0,0,0.55)] backdrop-blur-xl'
          : 'border-[var(--border-subtle)]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-4">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('/')}
          className="flex items-center whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-600 rounded-lg p-0.5"
        >
          <BrandLogo variant="header" />
        </button>

        {/* Zone 2: Concise Primary Links + Platform User Guide (No "More" dropdown) */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[var(--text-secondary)]">
          {primaryNav.map((item) => {
            const active = currentPath === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleLink(item.path)}
                className={`relative whitespace-nowrap shrink-0 py-1.5 px-1.5 text-sm transition-colors duration-200 cursor-pointer ${
                  active
                    ? 'text-[var(--accent-teal)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
                {active &&
                  (shouldReduceMotion ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[1px] h-[2.5px] rounded-full bg-[var(--accent-teal)] pointer-events-none"
                    />
                  ) : (
                    <motion.span
                      layoutId="elite-nav-active-indicator"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[1px] h-[2.5px] rounded-full bg-[var(--accent-teal)] pointer-events-none"
                    />
                  ))}
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleOpenGuide}
            className="flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1.5 px-2.5 rounded-lg border border-teal-500/25 bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] text-xs font-bold hover:opacity-90 transition-all cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{guideLabel}</span>
          </button>
        </nav>

        {/* Zone 3: Single Clear Utility Control per Function + Primary Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Search button — desktop only (mobile uses bottom nav / more menu) */}
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label={t('nav.search')}
            className="hidden sm:inline-flex p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleLang}
            aria-label={t('nav.language')}
            className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'EN' : 'العربية'}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t('nav.lightMode') : t('nav.darkMode')}
            className="p-2 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-1.5">
              {/* Clicking account/sign-in button always opens /login (Auth verification page), never directly /portal */}
              <button
                type="button"
                onClick={() => handleLink('/login')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[140px]"
                title={user.displayName}
              >
                <User className="w-3.5 h-3.5 text-[var(--accent-blue)] shrink-0" />
                <span className="truncate">
                  {!isApproved
                    ? t(`auth.approvalStatuses.${user.approvalStatus || 'pending'}`)
                    : user.displayName}
                </span>
              </button>
              {isAdminUser && (
                <button
                  type="button"
                  onClick={() => handleLink('/admin')}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-teal-500/30 bg-[var(--accent-teal-soft)] text-xs font-bold text-[var(--accent-teal)] hover:opacity-90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('nav.admin')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => logout()}
                className="px-2.5 py-2 rounded-lg text-xs text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('nav.logout')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleLink('/login')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>{t('nav.login')}</span>
            </button>
          )}

          {currentPath !== '/' && (
            <button
              type="button"
              onClick={() => handleLink('/book')}
              className="hidden sm:inline-flex elite-btn-shine px-4 py-2 rounded-lg bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs sm:text-sm font-semibold hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              {t('nav.book')}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Menu"
            className="lg:hidden p-2 rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-xl px-4 py-3 shadow-sm animate-in fade-in duration-150">
          <form onSubmit={handleSearch} className="max-w-3xl mx-auto flex gap-2">
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder={t('nav.searchPlaceholder')}
              className="flex-1 px-4 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all"
            />
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors shadow-xs cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer (Clean, no duplicate lang/theme toggles or cluttered secondary links) */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-xl px-4 py-4 space-y-3 shadow-2xl transition-all animate-in fade-in slide-in-from-top-2 duration-200 max-h-[calc(100vh-4rem)] overflow-y-auto">
          <div className="space-y-1">
            {primaryNav.map((item) => {
              const active = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleLink(item.path)}
                  className={`w-full text-start px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer flex items-center justify-between ${
                    active
                      ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] font-bold border border-[var(--accent-teal)]/20 shadow-xs'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && (
                    <span className="w-2 h-2 rounded-full bg-[var(--accent-teal)] shrink-0" />
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={handleOpenGuide}
              className="w-full text-start px-3.5 py-2.5 rounded-xl text-sm font-bold bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] border border-teal-500/20 flex items-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>{guideLabel}</span>
            </button>
          </div>

          {/* Account actions in mobile drawer */}
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
            {user ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleLink('/login')}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4 text-[var(--accent-blue)]" />
                  <span className="truncate">
                    {!isApproved
                      ? t(`auth.approvalStatuses.${user.approvalStatus || 'pending'}`)
                      : user.displayName}
                  </span>
                </button>
                {isAdminUser && (
                  <button
                    type="button"
                    onClick={() => handleLink('/admin')}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[var(--accent-teal-soft)] border border-teal-500/30 text-xs font-bold text-[var(--accent-teal)] cursor-pointer"
                  >
                    <Shield className="w-4 h-4" />
                    <span>{t('nav.admin')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="py-2.5 px-3 rounded-xl border border-rose-200 dark:border-rose-900 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                >
                  {t('nav.logout')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleLink('/login')}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span>{t('nav.login')}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
