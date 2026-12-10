import React, { useState } from 'react';
import {
  Calendar,
  ChevronRight,
  Clock,
  ExternalLink,
  RotateCcw,
  User,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { BlogPost } from '../types/hospital';
import { MedicalImage } from './IconRegistry';

interface BlogFlipCardProps {
  post: BlogPost;
  onNavigate: (path: string) => void;
}

export const BlogFlipCard: React.FC<BlogFlipCardProps> = ({ post, onNavigate }) => {
  const { lang, t, formatDate, formatNumber } = useI18n();
  const [isFlipped, setIsFlipped] = useState(false);

  const title = lang === 'ar' ? post.titleAr : post.titleEn;
  const category = lang === 'ar' ? post.categoryAr : post.categoryEn;
  const excerpt = lang === 'ar' ? post.excerptAr : post.excerptEn;
  const content = lang === 'ar' ? post.contentAr : post.contentEn;
  const author = lang === 'ar' ? post.authorAr : post.authorEn;

  return (
    <article className="elite-flip-perspective h-[450px] w-full">
      <div className={`elite-flip-inner ${isFlipped ? 'is-flipped' : ''}`}>
        {/* Front Face */}
        <div
          aria-hidden={isFlipped}
          className={`elite-flip-face elite-card group absolute inset-0 rounded-2xl overflow-hidden flex flex-col ${
            isFlipped ? 'pointer-events-none' : ''
          }`}
        >
          <div
            className="relative h-48 w-full overflow-hidden bg-[var(--bg-elevated)] cursor-pointer shrink-0"
            onClick={() => setIsFlipped(true)}
          >
            <MedicalImage
              src={post.imageUrl}
              alt={title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between min-h-0">
            <div className="min-h-0">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--accent-teal)] mb-1.5">
                <span className="truncate">{category}</span>
                <span className="inline-flex items-center gap-1 text-[var(--text-muted)] font-mono-num text-[11px] shrink-0">
                  <Calendar className="w-3 h-3 shrink-0" />
                  <span>{formatDate(post.publishedAt)}</span>
                </span>
              </div>
              <h2
                onClick={() => setIsFlipped(true)}
                className="text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-teal)] transition-colors mb-2 line-clamp-2 cursor-pointer"
              >
                {title}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-3">
                {excerpt}
              </p>
            </div>

            <div className="pt-3.5 mt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIsFlipped(true)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-blue)] hover:underline cursor-pointer"
              >
                <span>{t('pages.readMore')}</span>
                <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] font-mono-num">
                <Clock className="w-3 h-3 shrink-0" />
                <span>
                  {formatNumber(post.readMinutes)} {t('common.minutes')}
                </span>
              </span>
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
              <span className="text-[11px] font-bold text-[var(--accent-teal)] block truncate">
                {category}
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] line-clamp-2 mt-0.5 leading-snug">
                {title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsFlipped(false)}
              aria-label={t('pages.backToSummary')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-teal)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              <span>{t('pages.backToSummary')}</span>
            </button>
          </div>

          {/* Meta Bar */}
          <div className="flex flex-wrap items-center gap-3 py-2 text-[11px] text-[var(--text-muted)] border-b border-[var(--border-subtle)] shrink-0">
            <span className="inline-flex items-center gap-1">
              <User className="w-3 h-3 text-[var(--accent-blue)] shrink-0" />
              <span>{author}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-mono-num">
              <Clock className="w-3 h-3 text-[var(--accent-teal)] shrink-0" />
              <span>
                {formatNumber(post.readMinutes)} {t('common.minutes')}
              </span>
            </span>
            <span className="font-mono-num">{formatDate(post.publishedAt)}</span>
          </div>

          {/* Scrollable Full Article Content */}
          <div className="flex-1 overflow-y-auto py-3 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line min-h-0">
            {content}
          </div>

          {/* Back Footer */}
          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(`/blog/${post.id}`)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-blue)] hover:underline cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t('pages.readMore')}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
