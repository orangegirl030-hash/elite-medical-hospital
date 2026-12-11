import React from 'react';
import {
  Building2,
  CalendarCheck,
  Home,
  Layers,
  UserRound,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';

interface BottomNavigationProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

interface NavItem {
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  labelAr: string;
  labelEn: string;
}

const NAV_ITEMS: NavItem[] = [
  { path: '/', icon: Home, labelAr: 'الرئيسية', labelEn: 'Home' },
  { path: '/doctors', icon: UserRound, labelAr: 'الأطباء', labelEn: 'Doctors' },
  { path: '/book', icon: CalendarCheck, labelAr: 'الحجز', labelEn: 'Book' },
  { path: '/3d-campus', icon: Layers, labelAr: 'الجولة 3D', labelEn: '3D Tour' },
  { path: '/portal', icon: Building2, labelAr: 'بوابتي', labelEn: 'Portal' },
];

/**
 * BottomNavigation — Android-style fixed bottom navigation bar.
 * Visible only on mobile (≤ md). Respects safe-area-inset-bottom.
 */
export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  currentPath,
  onNavigate,
}) => {
  const { lang } = useI18n();

  const isActive = (path: string) => {
    if (path === '/') return currentPath === '/';
    return currentPath.startsWith(path);
  };

  return (
    <nav
      aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Main navigation'}
      className="elite-bottom-nav md:hidden no-print"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.path);
        return (
          <button
            key={item.path}
            type="button"
            onClick={() => onNavigate(item.path)}
            aria-current={active ? 'page' : undefined}
            className={`nav-item ${active ? 'is-active' : ''}`}
          >
            <Icon className="nav-icon" />
            <span className="nav-label">
              {lang === 'ar' ? item.labelAr : item.labelEn}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
