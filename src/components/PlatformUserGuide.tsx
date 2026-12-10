import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  Box,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  HelpCircle,
  Lightbulb,
  MapPin,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { speakInstantly, stopSpeech as stopGlobalSpeech } from '../utils/speechUtils';

interface PlatformUserGuideProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

export interface GuideStep {
  id: string;
  badgeAr: string;
  badgeEn: string;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  icon: React.ElementType;
  color: string;
  targetPath?: string;
  targetPathLabelAr?: string;
  targetPathLabelEn?: string;
  instructionsAr: string[];
  instructionsEn: string[];
  tipsAr: string;
  tipsEn: string;
  speechTextAr: string;
  speechTextEn: string;
}

const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'step-overview',
    badgeAr: 'الخطوة 1: البدء السريع',
    badgeEn: 'Step 1: Getting Started',
    titleAr: 'مرحباً بك في مستشفى إيليت — نظرة عامة',
    titleEn: 'Welcome to Elite Medical — Overview',
    subtitleAr: 'منظومة طبية رقمية متكاملة لخدمة المرضى والأطباء بأعلى معايير الأمان والسرعة',
    subtitleEn: 'An integrated digital healthcare platform built for patient care, speed, and privacy',
    icon: Sparkles,
    color: 'from-teal-500 to-emerald-600',
    targetPath: '/',
    targetPathLabelAr: 'العودة للصفحة الرئيسية',
    targetPathLabelEn: 'Return to Home',
    instructionsAr: [
      'المنصة تتيح لك الوصول لجميع خدمات المستشفى: العيادات، الأطباء، الفحوصات، وحجز المواعيد.',
      'جميع الخدمات والبيانات معتمدة رسمياً ومحدثة لحظياً من إدارة المستشفى.',
      'تتميز المنصة بنظام حجز فوري يمنع التضارب وحجز المواعيد المزدوجة نهائياً.',
      'الموقع يدعم الوضعين الليلي والنهاري واللغتين العربية والإنجليزية بضغطة زر في الأعلى.',
    ],
    instructionsEn: [
      'Access all hospital departments, doctors, diagnostic services, and online appointments in one place.',
      'All clinical data and operational schedules are verified and updated live by hospital administration.',
      'Conflict-free scheduling ensures no overlapping or double bookings with atomic slot reservation.',
      'Full support for Arabic, English, Dark Mode, and Light Mode via the top utility bar.',
    ],
    tipsAr: 'نصيحة: يمكنك الوصول إلى دليل استخدام المنصة مباشرة من الشريط العلوي، واستعراض البوابات والصفحات الإضافية من التذييل.',
    tipsEn: 'Tip: You can launch the Platform User Guide directly from the top header, and access portals and secondary resources from the footer.',
    speechTextAr:
      'مرحباً بك في مستشفى إيليت الطبي. المنصة تتيح لك الوصول لجميع العيادات والأطباء وحجز المواعيد فورياً بدون تضارب.',
    speechTextEn:
      'Welcome to Elite Medical Hospital. The platform enables you to discover specialties, choose doctors, and book appointments instantly.',
  },
  {
    id: 'step-catalog',
    badgeAr: 'الخطوة 2: الأقسام والأطباء',
    badgeEn: 'Step 2: Clinics & Doctors',
    titleAr: 'استكشاف العيادات التخصصية والكوادر الطبية',
    titleEn: 'Discover Medical Departments & Specialists',
    subtitleAr: 'تصفح قائمة الأطباء والاستشاريين المعتمدين واعرف مواعيد عملهم ومؤهلاتهم',
    subtitleEn: 'Browse consultant directories, active schedules, and clinical specialties',
    icon: Stethoscope,
    color: 'from-blue-500 to-cyan-600',
    targetPath: '/doctors',
    targetPathLabelAr: 'تصفح دليل الأطباء',
    targetPathLabelEn: 'Browse Doctors Directory',
    instructionsAr: [
      'اضغط على "الأقسام الطبية" للاطلاع على تخصصات مثل: القلب، الباطنية، العظام، الأطفال، وطب العيون.',
      'اضغط على "دليل الأطباء" للبحث عن طبيب معين حسب التخصص أو الاسم، ورؤية سنوات الخبرة والتقييمات.',
      'ستجد شارة "متاح اليوم" أمام الأطباء الموجودين بالعيادة، بالإضافة إلى رسوم الاستشارة المقررة.',
      'يمكنك النقر مباشرة على زر "حجز موعد مع الطبيب" من بطاقة أي طبيب لاختياره تلقائياً في صفحة الحجز.',
    ],
    instructionsEn: [
      'Click "Departments" to explore cardiology, pediatrics, orthopedics, ophthalmology, and surgery.',
      'Click "Doctors Directory" to filter by specialty or name, view credentials, experience, and consultation fees.',
      'Look for the "Available Today" badge to see physicians actively holding outpatient clinics right now.',
      'Click "Book Appointment" on any doctor card to automatically select that specialist in the booking flow.',
    ],
    tipsAr: 'نصيحة: يمكنك استخدام شريط البحث في أعلى الصفحة للبحث السريع عن أي طبيب أو عرض طبي.',
    tipsEn: 'Tip: Use the top search bar anytime to quickly search across doctors, departments, and medical topics.',
    speechTextAr:
      'الخطوة الثانية: تصفح دليل الأطباء والأقسام التخصصية لمعرفة أوقات عمل الأطباء وحجز موعد مع الطبيب المناسب مباشرة.',
    speechTextEn:
      'Step two: Explore our approved doctors directory and medical departments to find available specialists.',
  },
  {
    id: 'step-booking',
    badgeAr: 'الخطوة 3: حجز المواعيد',
    badgeEn: 'Step 3: Appointment Booking',
    titleAr: 'كيفية حجز موعد مؤكد في 8 خطوات سهلة',
    titleEn: 'Book a Confirmed Appointment in 8 Steps',
    subtitleAr: 'نظام حجز فوري ذكي يضمن حجز الموعد دون انتظار ودون أي تعارض مع مواعيد الأطباء',
    subtitleEn: 'Live atomic slot reservation preventing double bookings with instant reference confirmation',
    icon: CalendarCheck,
    color: 'from-emerald-500 to-teal-600',
    targetPath: '/book',
    targetPathLabelAr: 'انتقل إلى حجز موعد الآن',
    targetPathLabelEn: 'Go to Appointment Booking',
    instructionsAr: [
      '1. اختر القسم الطبي المطلوب من القائمة المعتمدة.',
      '2. اختر الطبيب المعالج واطلع على تفاصيل دوامه وسعر الكشفية.',
      '3. حدد التاريخ المناسب من الأيام المتاحة في جدول الطبيب.',
      '4. اختر الفترة الزمنية الشاغرة (الفترات المحجوزة مسبقاً تُقفل تلقائياً).',
      '5. أدخل الاسم الكامل، رقم الجوال، البريد الإلكتروني، والرقم القومي/الهوية.',
      '6. دوّن سبب الزيارة أو الأعراض ليتجهز بها الطبيب قبل وصولك.',
      '7. راجع ملخص الحجز واضغط "تأكيد وإرسال طلب الحجز".',
      '8. استلم فوراً رقمك المرجعي المؤكد (Reference Number) لمتابعة الحجز في بوابة المريض.',
    ],
    instructionsEn: [
      '1. Select the approved medical department from the dropdown.',
      '2. Choose your preferred physician and check consultation fee details.',
      '3. Pick an available date from the physician live calendar.',
      '4. Choose an open time slot (booked slots are locked atomically).',
      '5. Enter patient name, phone number, email, and national/resident ID.',
      '6. Describe visit reason or primary symptoms for physician preparation.',
      '7. Review the complete booking summary and submit securely.',
      '8. Receive your instant confirmed Reference ID to track in your portal.',
    ],
    tipsAr: 'مهم: الحجز يتم بشكل فوري ومؤكد في قاعدة البيانات وتظهر تفاصيله مباشرة في بوابة المريض.',
    tipsEn: 'Important: Bookings are atomically verified and immediately accessible in your Patient Portal.',
    speechTextAr:
      'الخطوة الثالثة: حجز الموعد يتم عبر 8 خطوات سهلة باختيار القسم والطبيب والوقت وإدخال بياناتك واستلام رقم الحجز فوراً.',
    speechTextEn:
      'Step three: Book appointments in 8 clear steps, selecting department, doctor, time, and getting an instant reference ID.',
  },
  {
    id: 'step-portal',
    badgeAr: 'الخطوة 4: بوابة المريض',
    badgeEn: 'Step 4: Patient Portal',
    titleAr: 'بوابة المريض وسجلاتي الطبية الإلكترونية',
    titleEn: 'Patient Portal & Digital Health Records',
    subtitleAr: 'ملف صحي مستقل لكل مريض يضمن أعلى درجات الخصوصية وعزل البيانات',
    subtitleEn: 'A secure, isolated health portal showing upcoming visits, lab results, and prescriptions',
    icon: UserCheck,
    color: 'from-violet-500 to-purple-600',
    targetPath: '/portal',
    targetPathLabelAr: 'دخول بوابة المريض',
    targetPathLabelEn: 'Open Patient Portal',
    instructionsAr: [
      'سجّل الدخول بحساب Google المعتمد من صفحة "تسجيل الدخول" ثم اختر الدخول إلى "بوابة المريض" أو من قائمة البوابات في التذييل.',
      'استعرض مواعيدك وتذاكر الحجز الرسمية مع إمكانية الطباعة أو التعديل أو الإلغاء قبل موعد الحجز فقط.',
      'اطلع على نتائج التحاليل وتقارير الأشعة مع صورة الفحص المرفقة وتحميل التقرير أو طباعته للاستلام من المستشفى.',
      'استعرض الوصفات العلاجية بتصميمها الرسمي وقم بطباعتها أو تحميلها، كما يمكنك حذف الوثائق الطبية غير المطلوبة.',
      'حدّث ملفك الشخصي وإعدادات المظهر واللغة مع حماية بيانات الاتصال الموثقة (الهاتف والبريد).',
    ],
    instructionsEn: [
      'Sign in with your approved Google account on the Sign-In page, then open Patient Portal from there or from the Footer Portals list.',
      'Review upcoming visits and official booking vouchers with options to print, reschedule, or cancel prior to the scheduled time.',
      'View diagnostic lab results and radiology reports with attached exam images, and download or print hospital-ready pickup reports.',
      'View, print, or download formatted medical prescriptions, and delete personal medical documents when no longer needed.',
      'Update your personal profile and interface preferences while verified contact info (phone & email) stays protected.',
    ],
    tipsAr: 'أمان: بياناتك الطبية معزولة ولا يمكن لأي مريض آخر الاطلاع عليها بأي شكل.',
    tipsEn: 'Security: Patient medical records are strictly partitioned and inaccessible to any other user.',
    speechTextAr:
      'الخطوة الرابعة: في بوابة المريض يمكنك استعراض مواعيدك، نتائج التحاليل، تقارير الأشعة، والوصفات الطبية بأمان تام.',
    speechTextEn:
      'Step four: The Patient Portal allows you to check upcoming visits, diagnostic lab results, and verified prescriptions securely.',
  },
  {
    id: 'step-campus',
    badgeAr: 'الخطوة 5: الجولة 3D',
    badgeEn: 'Step 5: 3D Campus Explorer',
    titleAr: 'المستكشف ثلاثي الأبعاد لمرافق وأجنحة المستشفى',
    titleEn: 'Interactive 3D Hospital Campus Explorer',
    subtitleAr: 'تجربة افتراضية تفاعلية للتعرف على مباني المستشفى ومواقع الأجنحة والعيادات',
    subtitleEn: 'Interactive 3D model to explore outpatient wings, surgical theaters, and ICUs',
    icon: Box,
    color: 'from-amber-500 to-orange-600',
    targetPath: '/3d-campus',
    targetPathLabelAr: 'فتح المستكشف ثلاثي الأبعاد',
    targetPathLabelEn: 'Explore 3D Campus',
    instructionsAr: [
      'انتقل إلى "الجولة ثلاثية الأبعاد" من قائمة المستشفى والمحتوى في التذييل أسفل الصفحة.',
      'استخدم الماوس أو اللمس لتدوير المشهد وتكبيره أو تصغيره وتغيير زاوية الرؤية.',
      'انقر على أي مبنى (مبنى العيادات الخارجية، الجراحة، التنويم، الطوارئ) لعرض تفاصيله وأقسامه.',
      'بدّل بين الإضاءة النهارية والليلية لتجربة استكشاف بصرية واقعية.',
      'يمكنك الضغط على "حجز في هذا الجناح" للانتقال مباشرة لحجز موعد في التخصص الموجود بالمبنى.',
    ],
    instructionsEn: [
      'Open "3D Campus" from the Hospital & Resources section in the page footer.',
      'Use mouse or touch gestures to rotate, zoom, and inspect hospital wings from any angle.',
      'Click any facility (Outpatient Clinic, Surgical Suite, Inpatient Tower, Emergency) to view wings.',
      'Toggle between Daylight and Night Lighting for realistic visual ambiance.',
      'Click "Book in This Wing" to jump directly into booking an appointment in that department.',
    ],
    tipsAr: 'تجربة مبتكرة: تساعدك الجولة ثلاثية الأبعاد في معرفة مسارك وموقع عيادتك قبل زيارة المستشفى على أرض الواقع.',
    tipsEn: 'Convenience: The 3D campus lets you visualize your clinic destination before arriving at the hospital.',
    speechTextAr:
      'الخطوة الخامسة: الجولة ثلاثية الأبعاد تتيح لك استكشاف مباني المستشفى افتراضياً وتحديد جناح العيادة قبل زيارتك.',
    speechTextEn:
      'Step five: The 3D Campus Explorer lets you interactively tour hospital facilities, wings, and clinic locations.',
  },
  {
    id: 'step-assistant',
    badgeAr: 'الخطوة 6: المساعد الذكي والطوارئ',
    badgeEn: 'Step 6: AI Assistant & Care',
    titleAr: 'المساعد الذكي الفوري والتأمين ومسارات الوصول',
    titleEn: 'AI Smart Assistant, Insurance & GPS Routes',
    subtitleAr: 'دعم ذكي على مدار 24 ساعة، معرفة شركات التأمين، وحساب مسار الوصول الجغرافي',
    subtitleEn: '24/7 intelligent assistance, insurance network coverage, and GPS routing',
    icon: Bot,
    color: 'from-pink-500 to-rose-600',
    targetPath: '/contact',
    targetPathLabelAr: 'عرض بيانات الاتصال والخريطة',
    targetPathLabelEn: 'View Contact & Campus Map',
    instructionsAr: [
      'المساعد الذكي (الأيقونة العائمة أسفل الشاشة) متاح 24/7 للإجابة الفورية عن استفساراتك.',
      'يمكنك سؤال المساعد: "أعاني من كذا، ما القسم المناسب؟" أو الاستفسار عن أوقات دوام الأطباء.',
      'يمكنك إرفاق صورة تقرير مخبري أو روشتة ليقوم المساعد الذكي بتلخيصها وشرح محتواها طبياً.',
      'صفحة "التأمين الطبي" توضح شبكة شركات التأمين المعتمدة لتقديم التغطية والموافقات السريعة.',
      'صفحة "اتصل بنا" تتيح لك حساب المسار والوقت التقديري للوصول عبر GPS وخرائط Google.',
    ],
    instructionsEn: [
      'The Smart Assistant (floating bubble at bottom-end) is available 24/7 for instant guidance.',
      'Ask symptoms questions, department recommendations, physician schedules, or platform questions.',
      'Attach a lab report or prescription photo for the assistant to summarize clinical metrics safely.',
      'Check the "Insurance" page for our full network of approved healthcare insurers and direct billing.',
      'The "Contact" page provides automatic GPS directions and estimated driving time to our hospital.',
    ],
    tipsAr: 'تنبيه صحي: المساعد الذكي استرشادي؛ وفي الحالات الطارئة الحرجة يرجى الاتصال فوراً بخط الطوارئ أو التوجه لأقرب طوارئ.',
    tipsEn: 'Notice: The AI assistant is informational; for life-threatening emergencies, visit our Emergency Room.',
    speechTextAr:
      'الخطوة السادسة: المساعد الذكي متاح أسفل الشاشة لإرشادك وتحليل التقارير، ويمكنك معرفة شركات التأمين وحساب مسار المستشفى.',
    speechTextEn:
      'Step six: The Smart Assistant is available 24/7 to guide you, review lab reports, and verify insurance coverage.',
  },
];

export const PlatformUserGuide: React.FC<PlatformUserGuideProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const { lang, dir, t } = useI18n();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [viewMode, setViewMode] = useState<'walkthrough' | 'all-steps'>('walkthrough');

  const currentStep = GUIDE_STEPS[currentStepIndex];
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === GUIDE_STEPS.length - 1;

  // Stop speech when modal closes or step changes
  useEffect(() => {
    if (!isOpen) {
      stopSpeech();
    }
    return () => {
      stopSpeech();
    };
  }, [isOpen, currentStepIndex]);

  const stopSpeech = () => {
    stopGlobalSpeech();
    setIsSpeaking(false);
  };

  const handleSpeak = () => {
    if (isSpeaking) {
      stopSpeech();
      return;
    }

    const textToSpeak = lang === 'ar' ? currentStep.speechTextAr : currentStep.speechTextEn;
    speakInstantly(textToSpeak, lang, {
      rate: lang === 'ar' ? 1.05 : 1.0,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleNext = () => {
    stopSpeech();
    if (!isLastStep) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      handleCompleteGuide();
    }
  };

  const handlePrev = () => {
    stopSpeech();
    if (!isFirstStep) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  const handleCompleteGuide = () => {
    stopSpeech();
    if (dontShowAgain) {
      try {
        localStorage.setItem('elite_platform_guide_dismissed', 'true');
      } catch {
        // ignore storage errors
      }
    }
    onClose();
  };

  const handleActionJump = (path: string) => {
    stopSpeech();
    onClose();
    onNavigate(path);
  };

  if (!isOpen) return null;

  const StepIcon = currentStep.icon;
  const ArrowForward = dir === 'rtl' ? ArrowLeft : ArrowRight;
  const ArrowBack = dir === 'rtl' ? ArrowRight : ArrowLeft;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-title"
      className="fixed inset-0 z-[99990] flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-sm transition-opacity duration-300 animate-fadeIn"
    >
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="relative px-6 py-5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-500 to-sky-600 flex items-center justify-center text-white shadow-md">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                  {lang === 'ar' ? 'دليل الاستخدام للمبتدئين' : 'First-Time User Guide'}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-300 text-[10px] font-bold">
                  {lang === 'ar' ? `خطوة ${currentStepIndex + 1} من ${GUIDE_STEPS.length}` : `Step ${currentStepIndex + 1} of ${GUIDE_STEPS.length}`}
                </span>
              </div>
              <h2 id="guide-title" className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] leading-tight">
                {lang === 'ar' ? 'كيف تستخدم منصة مستشفى إيليت بالتفصيل؟' : 'How to Use Elite Medical Platform'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Switcher */}
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setViewMode((prev) => (prev === 'walkthrough' ? 'all-steps' : 'walkthrough'));
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer"
              title={viewMode === 'walkthrough' ? 'عرض الفهرس الكامل' : 'الوضع التفاعلي خطوة بخطوة'}
            >
              <span>{viewMode === 'walkthrough' ? (lang === 'ar' ? 'فهرس الدليل' : 'Full Index') : (lang === 'ar' ? 'جولة تفاعلية' : 'Interactive')}</span>
            </button>

            {/* Voice Audio Narration Button */}
            <button
              type="button"
              onClick={handleSpeak}
              className={`p-2 sm:px-3 sm:py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                isSpeaking
                  ? 'bg-teal-600 text-white border-teal-500 shadow-md animate-pulse'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-teal-600 hover:border-teal-400'
              }`}
              title={isSpeaking ? (lang === 'ar' ? 'إيقاف القراءة الصوتية' : 'Stop Narration') : (lang === 'ar' ? 'استمع للشرح صوتياً' : 'Listen with Voice')}
            >
              {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-teal-500" />}
              <span className="hidden sm:inline">
                {isSpeaking ? (lang === 'ar' ? 'إيقاف الصوت' : 'Stop') : (lang === 'ar' ? 'استمع صوتياً' : 'Listen')}
              </span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={handleCompleteGuide}
              aria-label="Close Guide"
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Container */}
        {viewMode === 'walkthrough' ? (
          <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
            {/* Step Navigation Tabs Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {GUIDE_STEPS.map((step, idx) => {
                const Icon = step.icon;
                const isActive = idx === currentStepIndex;
                const isPassed = idx < currentStepIndex;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => {
                      stopSpeech();
                      setCurrentStepIndex(idx);
                    }}
                    className={`flex items-center gap-2 p-2 sm:p-2.5 rounded-xl text-start transition-all cursor-pointer border ${
                      isActive
                        ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 shadow-sm font-bold ring-2 ring-teal-500/20'
                        : isPassed
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                        : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                        isActive
                          ? 'bg-teal-600 text-white'
                          : isPassed
                          ? 'bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-300'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      {isPassed ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                    </div>
                    <span className="text-xs truncate font-medium">
                      {lang === 'ar' ? step.badgeAr.split(':')[1] || step.badgeAr : step.badgeEn.split(':')[1] || step.badgeEn}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Step Content Card */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 sm:p-6 space-y-5 shadow-sm">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${currentStep.color} flex items-center justify-center text-white shadow-lg shrink-0`}>
                    <StepIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-teal-600 dark:text-teal-400">
                      {lang === 'ar' ? currentStep.badgeAr : currentStep.badgeEn}
                    </span>
                    <h3 className="text-lg sm:text-xl font-black text-[var(--text-primary)]">
                      {lang === 'ar' ? currentStep.titleAr : currentStep.titleEn}
                    </h3>
                  </div>
                </div>

                {currentStep.targetPath && (
                  <button
                    type="button"
                    onClick={() => handleActionJump(currentStep.targetPath!)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 active:bg-teal-700 text-white text-xs sm:text-sm font-bold shadow-md transition-all hover:scale-105 cursor-pointer shrink-0"
                  >
                    <span>{lang === 'ar' ? currentStep.targetPathLabelAr : currentStep.targetPathLabelEn}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <p className="text-sm font-medium text-[var(--text-secondary)] leading-relaxed">
                {lang === 'ar' ? currentStep.subtitleAr : currentStep.subtitleEn}
              </p>

              {/* Instructions List */}
              <div className="space-y-2.5 pt-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {lang === 'ar' ? 'خطوات وطريقة الاستخدام التفصيلية:' : 'Step-by-Step Instructions:'}
                </h4>
                <div className="grid grid-cols-1 gap-2.5">
                  {(lang === 'ar' ? currentStep.instructionsAr : currentStep.instructionsEn).map((inst, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed"
                    >
                      <span className="w-5 h-5 rounded-full bg-teal-500/15 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span>{inst}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Smart Tip Box */}
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">
                  {lang === 'ar' ? currentStep.tipsAr : currentStep.tipsEn}
                </span>
              </div>
            </div>

            {/* Direct Portals & Content Association Bar */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                {lang === 'ar' ? 'الوصول السريع للبوابات والمحتوى:' : 'Quick Access to Portals & Content:'}
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { path: '/login', label: t('nav.login') },
                  { path: '/portal', label: t('nav.portal') },
                  { path: '/admin', label: t('nav.admin') },
                  { path: '/departments', label: t('nav.departments') },
                  { path: '/blog', label: t('nav.blog') },
                  { path: '/insurance', label: t('nav.insurance') },
                  { path: '/faq', label: t('nav.faq') },
                ].map((lnk) => (
                  <button
                    key={lnk.path}
                    type="button"
                    onClick={() => handleActionJump(lnk.path)}
                    className="px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-teal-500 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-teal)] transition-colors cursor-pointer"
                  >
                    {lnk.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Full Overview Mode (Accordion/Index List) */
          <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-4">
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              {lang === 'ar'
                ? 'فهرس خدمات ومزايا المنصة بالكامل. انقر على أي خطوة للاطلاع على تفاصيلها والانتقال السريع لها:'
                : 'Complete platform guide index. Click any step to open its instructions and launch direct actions:'}
            </div>

            <div className="space-y-3">
              {GUIDE_STEPS.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.id}
                    className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-teal-400/50 transition-all space-y-3 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${step.color} flex items-center justify-center text-white shrink-0`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                            {lang === 'ar' ? step.badgeAr : step.badgeEn}
                          </span>
                          <h4 className="text-sm font-extrabold text-[var(--text-primary)]">
                            {lang === 'ar' ? step.titleAr : step.titleEn}
                          </h4>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {step.targetPath && (
                          <button
                            type="button"
                            onClick={() => handleActionJump(step.targetPath!)}
                            className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                          >
                            <span>{lang === 'ar' ? step.targetPathLabelAr : step.targetPathLabelEn}</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentStepIndex(idx);
                            setViewMode('walkthrough');
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                        >
                          {lang === 'ar' ? 'عرض الشرح' : 'View'}
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {lang === 'ar' ? step.subtitleAr : step.subtitleEn}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer Navigation Bar */}
        <div className="px-6 py-4 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
          {/* Checkbox: Do not show automatically again */}
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="w-4 h-4 rounded text-teal-600 border-[var(--border-subtle)] focus:ring-teal-500"
            />
            <span>
              {lang === 'ar'
                ? 'فهمت، عدم إظهار هذا الدليل تلقائياً في الزيارات القادمة'
                : 'Understood, do not show this tour automatically on next visits'}
            </span>
          </label>

          {/* Stepper Controls */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            {!isFirstStep && (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-canvas)] text-[var(--text-primary)] text-xs sm:text-sm font-bold transition-all cursor-pointer"
              >
                <ArrowBack className="w-4 h-4" />
                <span>{lang === 'ar' ? 'السابق' : 'Previous'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-sky-600 hover:from-teal-500 hover:to-sky-500 active:from-teal-700 active:to-sky-700 text-white text-xs sm:text-sm font-extrabold shadow-lg transition-all hover:scale-105 cursor-pointer"
            >
              <span>
                {isLastStep
                  ? lang === 'ar'
                    ? 'ابدأ استخدام المنصة'
                    : 'Get Started'
                  : lang === 'ar'
                  ? 'الخطوة التالية'
                  : 'Next Step'}
              </span>
              <ArrowForward className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
