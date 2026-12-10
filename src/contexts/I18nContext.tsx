import React, { createContext, useContext, useEffect, useState } from 'react';
import arDict from '../i18n/ar.json';
import enDict from '../i18n/en.json';
import { Language } from '../types/hospital';

type DictNode = string | { [key: string]: DictNode } | string[];

interface I18nContextValue {
  lang: Language;
  dir: 'rtl' | 'ltr';
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (path: string, params?: Record<string, string | number>) => string;
  tArray: (path: string) => string[];
  formatDate: (isoDate: string) => string;
  formatNumber: (value: number) => string;
}

const dictionaries: Record<Language, Record<string, DictNode>> = {
  ar: arDict as unknown as Record<string, DictNode>,
  en: enDict as unknown as Record<string, DictNode>,
};

const I18nContext = createContext<I18nContextValue | null>(null);

function resolvePath(obj: Record<string, DictNode>, path: string): DictNode | undefined {
  if (!obj || !path) return undefined;
  const parts = path.split('.');
  let current: DictNode | undefined = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && !Array.isArray(current)) {
      current = (current as Record<string, DictNode>)[part];
    } else {
      return undefined;
    }
  }
  return current;
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('elite_lang');
      if (saved === 'en' || saved === 'ar') return saved;
    } catch {
      // ignore storage errors
    }
    return 'ar';
  });

  const dir: 'rtl' | 'ltr' = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    if (document.body) {
      document.body.dir = dir;
    }
    try {
      localStorage.setItem('elite_lang', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang, dir]);

  const setLang = (next: Language) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'ar' ? 'en' : 'ar'));

  const t = (path: string, params?: Record<string, string | number>): string => {
    let val = resolvePath(dictionaries[lang], path);
    // Fallback to English if untranslated in current language
    if (typeof val !== 'string') {
      val = resolvePath(dictionaries.en, path);
    }
    // Fallback to Arabic if missing in English
    if (typeof val !== 'string') {
      val = resolvePath(dictionaries.ar, path);
    }
    let text = typeof val === 'string' ? val : path;
    if (params && typeof text === 'string') {
      for (const [key, paramVal] of Object.entries(params)) {
        text = text.replace(new RegExp(`\\{${key}\\}`, 'g'), String(paramVal));
      }
    }
    return text;
  };

  const tArray = (path: string): string[] => {
    let val = resolvePath(dictionaries[lang], path);
    if (Array.isArray(val)) return val;
    val = resolvePath(dictionaries.en, path);
    if (Array.isArray(val)) return val;
    val = resolvePath(dictionaries.ar, path);
    if (Array.isArray(val)) return val;
    return [];
  };

  const formatDate = (isoDate: string): string => {
    try {
      if (!isoDate) return '';
      const d = new Date(isoDate);
      if (Number.isNaN(d.getTime())) return isoDate;
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(d);
    } catch {
      return isoDate;
    }
  };

  const formatNumber = (value: number): string => {
    try {
      if (typeof value !== 'number' || Number.isNaN(value)) return '0';
      return new Intl.NumberFormat(lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US').format(
        value
      );
    } catch {
      return String(value);
    }
  };

  return (
    <I18nContext.Provider
      value={{ lang, dir, setLang, toggleLang, t, tArray, formatDate, formatNumber }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
