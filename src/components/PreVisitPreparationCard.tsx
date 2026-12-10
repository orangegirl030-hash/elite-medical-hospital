import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  HelpCircle,
  Sparkles,
  Stethoscope,
  Video,
} from 'lucide-react';
import { getPreVisitGuide } from '../utils/preVisitGuides';

interface Props {
  departmentId?: string;
  deptName?: string;
  lang: 'ar' | 'en';
  compact?: boolean;
  appointmentType?: 'in_person' | 'telemedicine';
  interactive?: boolean;
  appointmentId?: string;
  onAskAssistant?: (prepText: string) => void;
}

export const PreVisitPreparationCard: React.FC<Props> = ({
  departmentId,
  deptName,
  lang,
  compact = false,
  appointmentType = 'in_person',
  interactive = false,
  appointmentId,
  onAskAssistant,
}) => {
  const guide = getPreVisitGuide(departmentId, appointmentType);
  const isTelemedicine = appointmentType === 'telemedicine';

  // Interactive checked items state (indexed by item number)
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [expanded, setExpanded] = useState<boolean>(!compact || interactive);

  const toggleCheck = (idx: number) => {
    setCheckedItems((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const items = lang === 'ar' ? guide.itemsAr : guide.itemsEn;
  const completedCount = items.filter((_, idx) => checkedItems[idx]).length;

  const handleAskDoctorAssistant = () => {
    const special =
      lang === 'ar' ? guide.specialInstructionAr : guide.specialInstructionEn;
    const promptText =
      lang === 'ar'
        ? `مرحباً دكتور، لدي موعد قادم ${
            isTelemedicine ? 'استشارة فيديو عن بُعد' : 'زيارة حضورية'
          } ${
            deptName ? `في قسم ${deptName}` : ''
          }. إرشادات التحضير المطلوبة مني هي: "${special}". كيف أستعد بشكل ممتاز وما هي نصائحك الطبية لي؟`
        : `Hello Doctor, I have an upcoming ${
            isTelemedicine ? 'telemedicine video consultation' : 'in-person visit'
          } ${
            deptName ? `in ${deptName}` : ''
          }. My preparation instruction is: "${special}". How should I best prepare and what are your recommendations?`;

    if (onAskAssistant) {
      onAskAssistant(promptText);
    } else {
      window.dispatchEvent(
        new CustomEvent('open-smart-assistant', {
          detail: { prompt: promptText },
        })
      );
    }
  };

  return (
    <div
      className={`rounded-2xl border transition-all duration-300 shadow-xs ${
        isTelemedicine
          ? 'border-sky-500/35 bg-gradient-to-br from-sky-50/80 via-[var(--bg-surface)] to-teal-50/50 dark:from-[#091B33]/90 dark:via-slate-900/90 dark:to-sky-950/40'
          : 'border-teal-500/30 bg-gradient-to-br from-teal-50/70 via-[var(--bg-surface)] to-sky-50/40 dark:from-[#0A192F]/90 dark:via-slate-900/90 dark:to-teal-950/40'
      } p-4 sm:p-5`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-xs ${
            isTelemedicine
              ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/25'
              : 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/20'
          }`}
        >
          {isTelemedicine ? (
            <Video className="w-5 h-5" />
          ) : (
            <ClipboardCheck className="w-5 h-5" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5 flex-wrap">
                <span>
                  {lang === 'ar'
                    ? isTelemedicine
                      ? 'إرشادات تحضير استشارة الفيديو'
                      : 'قائمة التحضير قبل الموعد'
                    : isTelemedicine
                    ? 'Video Consultation Preparation'
                    : 'Pre-Visit Preparation Checklist'}
                </span>
                {deptName && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]">
                    {deptName}
                  </span>
                )}
              </h4>

              {isTelemedicine && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 dark:text-sky-300 bg-sky-100/80 dark:bg-sky-950/80 px-2.5 py-0.5 rounded-md border border-sky-300 dark:border-sky-800">
                  <Video className="w-3 h-3" />
                  <span>{lang === 'ar' ? 'عن بُعد' : 'Telemedicine'}</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-md ${
                  isTelemedicine
                    ? 'text-sky-800 dark:text-sky-300 bg-sky-100/70 dark:bg-sky-950/80'
                    : 'text-teal-700 dark:text-teal-300 bg-teal-100/70 dark:bg-teal-950/80'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>
                  {isTelemedicine
                    ? lang === 'ar'
                      ? 'التواجد قبل 10 دقائق'
                      : 'Join 10 min early'
                    : lang === 'ar'
                    ? 'الوصول مبكراً 15 دقيقة'
                    : 'Arrive 15 min early'}
                </span>
              </span>

              {compact && interactive && (
                <button
                  type="button"
                  onClick={() => setExpanded(!expanded)}
                  className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-md cursor-pointer transition-colors"
                  title={expanded ? 'Collapse' : 'Expand'}
                >
                  {expanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Highlighted Key Instruction */}
          <div
            className={`mt-2.5 p-3 rounded-xl border flex items-start gap-2.5 ${
              isTelemedicine
                ? 'bg-sky-600/10 dark:bg-sky-400/10 border-sky-500/25'
                : 'bg-teal-600/10 dark:bg-teal-400/10 border-teal-500/25'
            }`}
          >
            <Sparkles
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                isTelemedicine
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-teal-600 dark:text-teal-400'
              }`}
            />
            <p
              className={`text-xs font-bold leading-relaxed ${
                isTelemedicine
                  ? 'text-sky-950 dark:text-sky-200'
                  : 'text-teal-950 dark:text-teal-200'
              }`}
            >
              {lang === 'ar'
                ? guide.specialInstructionAr
                : guide.specialInstructionEn}
            </p>
          </div>

          {/* Checklist items (supports interactive ticking in Patient Portal) */}
          {expanded && (
            <div className="mt-3 space-y-2">
              {interactive && (
                <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)] pb-1 border-b border-[var(--border-subtle)]">
                  <span>
                    {lang === 'ar'
                      ? 'قائمة التحقق الشخصية (اضغط للتأشير عند الجاهزية):'
                      : 'Your Checklist (Click to mark when ready):'}
                  </span>
                  <span className="font-mono-num text-[var(--accent-teal)]">
                    {completedCount} / {items.length}{' '}
                    {lang === 'ar' ? 'جاهز' : 'ready'}
                  </span>
                </div>
              )}

              <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                {items.map((item, idx) => {
                  const isChecked = Boolean(checkedItems[idx]);
                  return (
                    <li
                      key={idx}
                      onClick={() => interactive && toggleCheck(idx)}
                      className={`flex items-start gap-2.5 transition-all ${
                        interactive
                          ? 'cursor-pointer hover:bg-[var(--bg-elevated)] p-1.5 rounded-lg select-none'
                          : ''
                      } ${isChecked ? 'opacity-85' : ''}`}
                    >
                      {interactive ? (
                        <div
                          className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center shrink-0 transition-colors border ${
                            isChecked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                          }`}
                        >
                          {isChecked && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </div>
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      )}
                      <span
                        className={`leading-relaxed ${
                          interactive && isChecked
                            ? 'line-through text-[var(--text-muted)] font-normal'
                            : ''
                        }`}
                      >
                        {item}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {/* Telemedicine gentle clinical disclaimer note */}
              {isTelemedicine && guide.disclaimerAr && (
                <div className="mt-3 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2 text-amber-900 dark:text-amber-200 text-[11px] leading-relaxed">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    {lang === 'ar' ? guide.disclaimerAr : guide.disclaimerEn}
                  </span>
                </div>
              )}

              {/* "Ask Doctor Assistant about preparation" action button */}
              <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleAskDoctorAssistant}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600/10 hover:bg-teal-600/20 text-teal-800 dark:text-teal-300 border border-teal-500/30 text-xs font-bold transition-all cursor-pointer shadow-2xs hover:-translate-y-0.5 active:translate-y-0"
                >
                  <Stethoscope className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>
                    {lang === 'ar'
                      ? 'اسأل طبيب مساعد عن التحضير'
                      : 'Ask Doctor Assistant About Prep'}
                  </span>
                </button>

                {interactive && completedCount === items.length && (
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>
                      {lang === 'ar'
                        ? 'أنت جاهز تماماً للموعد!'
                        : 'Fully prepared for your visit!'}
                    </span>
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
