import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FileText,
  HelpCircle,
  Lock,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useHospital } from '../contexts/HospitalContext';
import { INSURANCE_PARTNERS } from '../data/demoSeed';
import { MedicalImage } from '../components/IconRegistry';
import { BlogFlipCard } from '../components/BlogFlipCard';
import { HospitalMap } from '../components/HospitalMap';
import { Campus3DViewer } from '../components/Campus3DViewer';
import { RevealUp, SlideReveal, StaggerCard, StaggerGrid } from '../components/MotionEffects';
import { addFaqFeedback } from '../utils/faqFeedback';

export const InsurancePage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const { lang, t } = useI18n();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <RevealUp>
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          {t('pages.insuranceTitle')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1.5">
          {t('pages.insuranceSubtitle')}
        </p>
        <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
          {t('brand.demoBanner')}
        </p>
      </RevealUp>

      <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {INSURANCE_PARTNERS.map((ins) => (
          <StaggerCard
            key={ins.id}
            className="elite-card elite-card-interactive rounded-2xl p-6 space-y-3 flex flex-col justify-between hover:border-teal-500"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center justify-center mb-3">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="font-bold text-base text-[var(--text-primary)]">
                {lang === 'ar' ? ins.nameAr : ins.nameEn}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                {lang === 'ar' ? ins.tierAr : ins.tierEn}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/book')}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
            >
              <span>{lang === 'ar' ? 'حجز موعد بهذا التأمين' : 'Book with Insurance'}</span>
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </StaggerCard>
        ))}
      </StaggerGrid>

      <RevealUp className="elite-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-base text-[var(--text-primary)]">
            {lang === 'ar'
              ? 'هل ترغب في التحقق من تغطية وثيقتك قبل الحجز؟'
              : 'Need pre-authorization verification before visiting?'}
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            {lang === 'ar'
              ? 'أرسل استفسارك لقسم التأمين عبر نموذج الاتصال أو بوابة المريض.'
              : 'Send an insurance inquiry to our coordination desk via Contact or Patient Portal.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/contact')}
          className="px-5 py-2.5 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold shrink-0 cursor-pointer"
        >
          {t('nav.contact')}
        </button>
      </RevealUp>
    </div>
  );
};

export const BlogPage: React.FC<{
  selectedPostId?: string;
  onNavigate: (path: string) => void;
}> = ({ selectedPostId, onNavigate }) => {
  const { lang, dir, t, formatDate, formatNumber } = useI18n();
  const { blogPosts } = useHospital();
  const published = blogPosts.filter((p) => p.isPublished);
  const BackArrow = dir === 'rtl' ? ArrowRight : ArrowLeft;

  if (selectedPostId) {
    const post = published.find((p) => p.id === selectedPostId);
    if (!post) {
      return (
        <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
          <p className="text-[var(--text-secondary)]">{t('common.empty')}</p>
          <button
            type="button"
            onClick={() => onNavigate('/blog')}
            className="px-4 py-2 rounded-lg bg-[#0A192F] text-white text-sm font-semibold cursor-pointer"
          >
            {t('pages.backToBlog')}
          </button>
        </div>
      );
    }

    return (
      <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <button
          type="button"
          onClick={() => onNavigate('/blog')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-blue)] hover:underline cursor-pointer"
        >
          <BackArrow className="w-4 h-4" />
          <span>{t('pages.backToBlog')}</span>
        </button>

        <div className="space-y-3">
          <div className="text-xs font-semibold text-[var(--accent-teal)]">
            {lang === 'ar' ? post.categoryAr : post.categoryEn} ·{' '}
            {formatDate(post.publishedAt)} · {formatNumber(post.readMinutes)}{' '}
            {t('common.minutes')}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--text-primary)] leading-tight">
            {lang === 'ar' ? post.titleAr : post.titleEn}
          </h1>
          <div className="text-xs text-[var(--text-muted)]">
            {lang === 'ar' ? post.authorAr : post.authorEn}
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden border border-[var(--border-subtle)] h-72 sm:h-96">
          <MedicalImage
            src={post.imageUrl}
            alt={lang === 'ar' ? post.titleAr : post.titleEn}
          />
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 text-base text-[var(--text-secondary)] leading-loose whitespace-pre-line">
          {lang === 'ar' ? post.contentAr : post.contentEn}
        </div>
      </article>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          {t('pages.blogTitle')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1.5">
          {t('home.blogSubtitle')}
        </p>
      </div>

      <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {published.map((post) => (
          <StaggerCard key={post.id}>
            <BlogFlipCard post={post} onNavigate={onNavigate} />
          </StaggerCard>
        ))}
      </StaggerGrid>
    </div>
  );
};

export const FaqPage: React.FC = () => {
  const { lang, t } = useI18n();
  const { faqs } = useHospital();
  const [cat, setCat] = useState('all');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({ [faqs[0]?.id || '']: true });
  const [feedbackVote, setFeedbackVote] = useState<Record<string, 'yes' | 'no'>>({});
  const [feedbackNotes, setFeedbackNotes] = useState<Record<string, string>>({});
  const [submittedIds, setSubmittedIds] = useState<Record<string, 'yes' | 'no'>>({});

  const categoryLabels: Record<string, { ar: string; en: string }> = {
    all: { ar: 'الكل', en: 'All' },
    appointments: { ar: 'المواعيد', en: 'Appointments' },
    portal: { ar: 'بوابة المريض', en: 'Patient Portal' },
    facilities: { ar: 'المرافق والعيادات', en: 'Facilities & Clinics' },
    insurance: { ar: 'التأمين الطبي', en: 'Medical Insurance' },
  };

  const filtered = faqs.filter((f) => (cat === 'all' ? true : f.category === cat));

  const toggleFaq = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          {t('home.faqTitle')}
        </h1>
        <div className="flex flex-wrap gap-2 mt-4">
          {['all', 'appointments', 'portal', 'facilities', 'insurance'].map((c) => {
            const label =
              categoryLabels[c]?.[lang === 'ar' ? 'ar' : 'en'] ||
              (c === 'all' ? t('common.all') : c);
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                  cat === c
                    ? 'bg-[#0A192F] text-white border-[#0A192F] dark:bg-teal-500 dark:text-slate-950'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-teal-500/50'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <StaggerGrid className="space-y-3">
        {filtered.map((item) => {
          const isOpen = Boolean(openIds[item.id]);
          return (
            <StaggerCard
              key={item.id}
              className="elite-card rounded-2xl overflow-hidden transition-all"
            >
              <button
                type="button"
                onClick={() => toggleFaq(item.id)}
                className="w-full p-5 flex items-center justify-between gap-3 text-start hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <HelpCircle className="w-5 h-5 text-[var(--accent-teal)] shrink-0" />
                  <h2 className="font-bold text-base text-[var(--text-primary)]">
                    {lang === 'ar' ? item.questionAr : item.questionEn}
                  </h2>
                </div>
                <ChevronDown
                  className={`w-5 h-5 text-[var(--text-muted)] shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[var(--accent-teal)]' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="px-5 pb-5 pt-3 text-sm text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-subtle)] space-y-4">
                  <p>{lang === 'ar' ? item.answerAr : item.answerEn}</p>

                  {/* Helpful Feedback Bar */}
                  <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
                    {submittedIds[item.id] ? (
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-xl">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {submittedIds[item.id] === 'yes'
                            ? t('faqFeedback.thanksYes')
                            : t('faqFeedback.thanksNo')}
                        </span>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--text-muted)]">
                            {t('faqFeedback.prompt')}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                addFaqFeedback({
                                  faqId: item.id,
                                  questionAr: item.questionAr,
                                  questionEn: item.questionEn,
                                  helpful: 'yes',
                                });
                                setFeedbackVote((p) => ({ ...p, [item.id]: 'yes' }));
                                setSubmittedIds((p) => ({ ...p, [item.id]: 'yes' }));
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                              <span>{t('faqFeedback.yes')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setFeedbackVote((p) => ({ ...p, [item.id]: 'no' }))
                              }
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                                feedbackVote[item.id] === 'no'
                                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400'
                              }`}
                            >
                              <ThumbsDown className="w-3.5 h-3.5" />
                              <span>{t('faqFeedback.no')}</span>
                            </button>
                          </div>
                        </div>

                        {feedbackVote[item.id] === 'no' && (
                          <div className="flex flex-col sm:flex-row gap-2 pt-1">
                            <textarea
                              rows={2}
                              value={feedbackNotes[item.id] || ''}
                              onChange={(e) =>
                                setFeedbackNotes((p) => ({
                                  ...p,
                                  [item.id]: e.target.value,
                                }))
                              }
                              placeholder={t('faqFeedback.notePlaceholder')}
                              className="flex-1 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                addFaqFeedback({
                                  faqId: item.id,
                                  questionAr: item.questionAr,
                                  questionEn: item.questionEn,
                                  helpful: 'no',
                                  note: (feedbackNotes[item.id] || '').trim(),
                                });
                                setSubmittedIds((p) => ({ ...p, [item.id]: 'no' }));
                              }}
                              className="px-4 py-2 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold hover:opacity-90 cursor-pointer self-end sm:self-stretch shrink-0"
                            >
                              {t('faqFeedback.submit')}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </StaggerCard>
          );
        })}
      </StaggerGrid>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { lang, t } = useI18n();
  const { settings, submitMessage } = useHospital();
  const [senderName, setSenderName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState<
    'general' | 'appointment' | 'medical_records' | 'insurance'
  >('general');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = senderName.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedBody = body.trim();

    if (!trimmedName) {
      setFormError(
        lang === 'ar' ? 'يرجى كتابة الاسم بالكامل.' : 'Please enter your full name.'
      );
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      setFormError(
        lang === 'ar'
          ? 'يرجى إدخال عنوان بريد إلكتروني صحيح.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    if (!trimmedSubject) {
      setFormError(
        lang === 'ar' ? 'يرجى كتابة موضوع الاستفسار.' : 'Please enter the inquiry subject.'
      );
      return;
    }

    if (!trimmedBody) {
      setFormError(
        lang === 'ar' ? 'يرجى كتابة نص الرسالة.' : 'Please write your message body.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await submitMessage({
        senderName: trimmedName,
        email: trimmedEmail,
        category,
        subject: trimmedSubject,
        body: trimmedBody,
      });
    } catch (err) {
      console.warn('Local fallback save for inquiry:', err);
      try {
        const fallbackMsg = {
          id: `msg-${Date.now()}`,
          senderName: trimmedName,
          email: trimmedEmail,
          category,
          subject: trimmedSubject,
          body: trimmedBody,
          status: 'new',
          createdAt: new Date().toISOString(),
        };
        const current = JSON.parse(localStorage.getItem('kz_contact_messages_v1') || '[]');
        localStorage.setItem('kz_contact_messages_v1', JSON.stringify([fallbackMsg, ...current]));
      } catch {}
    } finally {
      setSent(true);
      setSenderName('');
      setEmail('');
      setSubject('');
      setBody('');
      setFormError('');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <RevealUp>
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          {t('pages.contactTitle')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1.5">
          {t('pages.contactSubtitle')}
        </p>
      </RevealUp>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <SlideReveal direction="start" className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[var(--accent-teal)] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-[var(--text-primary)]">
                  {lang === 'ar' ? settings.hospitalNameAr : settings.hospitalNameEn}
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {lang === 'ar' ? settings.addressAr : settings.addressEn}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-[var(--accent-teal)] shrink-0" />
              <span dir="ltr" className="tabular-nums font-semibold">
                {settings.contactPhone}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-[var(--accent-teal)] shrink-0" />
              <span>{settings.contactEmail}</span>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {t('portal.sendInquiry')}
            </h2>

            {sent && (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 p-4 flex items-start gap-3 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 shadow-sm animate-fade-in">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-sm">
                    {lang === 'ar'
                      ? 'تم إرسال رسالتك وحفظها بنجاح!'
                      : 'Your message has been sent and saved successfully!'}
                  </div>
                  <p className="text-xs leading-relaxed text-emerald-700 dark:text-emerald-300">
                    {lang === 'ar'
                      ? 'شكراً لتواصلك مع مستشفى إيليت الطبي. تم تسجيل رسالتك محلياً وتوجيهها لإدارة العيادات وسنقوم بالرد عليك في أقرب وقت.'
                      : 'Thank you for reaching out to Elite Medical Hospital. Your message has been saved locally and forwarded to administration.'}
                  </p>
                </div>
              </div>
            )}

            {formError && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 p-3.5 flex items-center gap-2 text-xs text-rose-800 dark:text-rose-200 animate-fade-in">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <input
              type="text"
              required
              value={senderName}
              onChange={(e) => {
                setSenderName(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder={t('booking.patientName')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder={t('booking.patientEmail')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <select
              value={category}
              onChange={(e) =>
                setCategory(
                  e.target.value as
                    | 'general'
                    | 'appointment'
                    | 'medical_records'
                    | 'insurance'
                )
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            >
              <option value="general">{lang === 'ar' ? 'استفسار عام' : 'General Inquiry'}</option>
              <option value="appointment">{lang === 'ar' ? 'المواعيد' : 'Appointments'}</option>
              <option value="medical_records">{lang === 'ar' ? 'السجلات الطبية' : 'Medical Records'}</option>
              <option value="insurance">{lang === 'ar' ? 'التأمين الطبي' : 'Insurance'}</option>
            </select>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder={t('portal.inquirySubject')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <textarea
              rows={4}
              required
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder={t('portal.inquiryBody')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-sm font-bold cursor-pointer hover:opacity-90 active:scale-[0.99] disabled:opacity-60 transition-all shadow-xs"
            >
              <Send className="w-4 h-4" />
              <span>
                {submitting
                  ? (lang === 'ar' ? 'جارٍ الإرسال...' : 'Sending...')
                  : t('portal.send')}
              </span>
            </button>
          </form>
        </SlideReveal>

        <SlideReveal direction="end" delay={0.08} className="lg:col-span-7">
          <HospitalMap />
        </SlideReveal>
      </div>
    </div>
  );
};

export const Campus3DPage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const { t } = useI18n();
  return (
    <RevealUp className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          {t('campus3d.title')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1.5">
          {t('campus3d.subtitle')}
        </p>
      </div>
      <Campus3DViewer
        onBookWing={(deptId) => onNavigate(`/book?dept=${deptId}`)}
        onSelectDepartment={(deptId) => onNavigate(`/departments/${deptId}`)}
      />
    </RevealUp>
  );
};

export const PrivacyPage: React.FC = () => {
  const { lang, t } = useI18n();
  const { settings } = useHospital();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="flex items-center gap-3">
        <Lock className="w-7 h-7 text-[var(--accent-teal)]" />
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          {t('pages.privacyTitle')}
        </h1>
      </div>
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4 text-sm text-[var(--text-secondary)] leading-relaxed">
        <p className="font-semibold text-[var(--text-primary)]">
          {lang === 'ar' ? settings.privacyNoticeAr : settings.privacyNoticeEn}
        </p>
        <p>
          {lang === 'ar'
            ? 'تُعزل سجلات المرضى ونتائج الفحوصات والوثائق الطبية وفق هوية المستخدم المصرح لها فقط، مع تسجيل جميع العمليات الإدارية الحساسة في سجل التدقيق غير القابل للتعديل.'
            : 'Patient visits, lab results, and medical documents are strictly scoped to the authenticated patient UID. Administrative actions are captured in immutable audit logs.'}
        </p>
      </div>
    </div>
  );
};

export const TermsPage: React.FC = () => {
  const { lang, t } = useI18n();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="flex items-center gap-3">
        <FileText className="w-7 h-7 text-[var(--accent-blue)]" />
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          {t('pages.termsTitle')}
        </h1>
      </div>
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4 text-sm text-[var(--text-secondary)] leading-relaxed">
        <p>
          {lang === 'ar'
            ? 'يخضع استخدام نظام الحجز الإلكتروني وبوابة المريض في مستشفى إيليت الطبي لضوابط جدولة العيادات وسياسة الحضور، ولا يغني المساعد الرقمي الذكي عن التقييم السريري المباشر.'
            : 'Use of the Elite Medical Hospital booking engine and Patient Portal is subject to clinic scheduling policies. The AI digital navigator offers guidance only and does not replace clinical diagnosis.'}
        </p>
      </div>
    </div>
  );
};

export const SearchPage: React.FC<{
  query: string;
  onNavigate: (path: string) => void;
}> = ({ query, onNavigate }) => {
  const { lang, t } = useI18n();
  const { isApproved, approvedDepartments, approvedDoctors, approvedServices, blogPosts } =
    useHospital();
  const [localQuery, setLocalQuery] = useState(query);

  const q = localQuery.trim().toLowerCase();
  const matchedDepts = approvedDepartments.filter(
    (d) =>
      !q ||
      d.nameAr.toLowerCase().includes(q) ||
      d.nameEn.toLowerCase().includes(q)
  );
  const matchedDoctors = approvedDoctors.filter(
    (d) =>
      !q ||
      d.nameAr.toLowerCase().includes(q) ||
      d.nameEn.toLowerCase().includes(q) ||
      d.specialtyAr.toLowerCase().includes(q) ||
      d.specialtyEn.toLowerCase().includes(q)
  );
  const matchedServices = approvedServices.filter(
    (s) =>
      !q ||
      s.titleAr.toLowerCase().includes(q) ||
      s.titleEn.toLowerCase().includes(q)
  );
  const matchedPosts = blogPosts.filter(
    (p) =>
      p.isPublished &&
      (!q || p.titleAr.toLowerCase().includes(q) || p.titleEn.toLowerCase().includes(q))
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-4">
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          {t('pages.searchTitle')}
        </h1>
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-4" />
          <input
            type="text"
            value={localQuery}
            onChange={(e) => setLocalQuery(e.target.value)}
            placeholder={t('nav.searchPlaceholder')}
            className="w-full ps-11 pe-4 py-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
          <h2 className="font-bold text-base">{t('nav.departments')}</h2>
          {matchedDepts.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">{t('common.empty')}</p>
          ) : (
            matchedDepts.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onNavigate(`/departments/${d.id}`)}
                className="block w-full text-start p-2.5 rounded-lg hover:bg-[var(--bg-elevated)] text-sm font-medium cursor-pointer"
              >
                {lang === 'ar' ? d.nameAr : d.nameEn}
              </button>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
          <h2 className="font-bold text-base">{t('nav.doctors')}</h2>
          {matchedDoctors.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">{t('common.empty')}</p>
          ) : (
            matchedDoctors.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onNavigate(`/doctors/${d.id}`)}
                className="block w-full text-start p-2.5 rounded-lg hover:bg-[var(--bg-elevated)] text-sm font-medium cursor-pointer"
              >
                {lang === 'ar' ? d.nameAr : d.nameEn}
              </button>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
          <h2 className="font-bold text-base">{t('nav.services')}</h2>
          {matchedServices.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">{t('common.empty')}</p>
          ) : (
            matchedServices.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onNavigate('/services')}
                className="block w-full text-start p-2.5 rounded-lg hover:bg-[var(--bg-elevated)] text-sm font-medium cursor-pointer"
              >
                {lang === 'ar' ? s.titleAr : s.titleEn}
              </button>
            ))
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
          <h2 className="font-bold text-base">{t('nav.blog')}</h2>
          {matchedPosts.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">{t('common.empty')}</p>
          ) : (
            matchedPosts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onNavigate(`/blog/${p.id}`)}
                className="block w-full text-start p-2.5 rounded-lg hover:bg-[var(--bg-elevated)] text-sm font-medium cursor-pointer"
              >
                {lang === 'ar' ? p.titleAr : p.titleEn}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const NotFoundPage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const { t } = useI18n();
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
      <div className="text-5xl font-extrabold text-[var(--accent-teal)] tabular-nums">
        404
      </div>
      <h1 className="text-2xl font-bold text-[var(--text-primary)]">
        {t('pages.notFoundTitle')}
      </h1>
      <p className="text-sm text-[var(--text-secondary)]">
        {t('pages.notFoundDesc')}
      </p>
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="mt-2 px-6 py-3 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-sm font-bold cursor-pointer"
      >
        {t('pages.backHome')}
      </button>
    </div>
  );
};
