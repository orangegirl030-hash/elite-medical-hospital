import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Brain,
  ExternalLink,
  Globe,
  ImagePlus,
  Loader2,
  Send,
  Square,
  Stethoscope,
  Volume2,
  X,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useHospital } from '../contexts/HospitalContext';
import {
  ARABIC_NEURAL_VOICES,
  ArabicVoiceStatus,
  getVoiceAvailability,
  isSpeechSupported,
  speakInstantly,
  stopSpeech,
} from '../utils/speechUtils';
import {
  generateLocalSmartReply,
  isEmergencyQuery,
  LocalAssistantOutput,
} from '../utils/localAssistant';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  imagePreview?: string;
  sources?: Array<{ uri: string; title: string }>;
  isEmergency?: boolean;
  action?: LocalAssistantOutput['action'];
}

function stripFormattingForSpeech(raw: string): string {
  return raw
    .replace(/<\/?strong>/gi, '')
    .replace(/\*\*/g, '')
    .trim();
}

function sanitizeAssistantReply(raw: string, targetLang: 'ar' | 'en'): string {
  if (targetLang !== 'en') return raw;
  return raw
    .replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+/g, ' ')
    .replace(/[،؛]/g, ', ')
    .replace(/؟/g, '? ')
    .replace(/\(\s*\)/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function renderCleanFormattedText(raw: string): React.ReactNode {
  const tokens = raw.split(/(<strong>.*?<\/strong>|\*\*.*?\*\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('<strong>') && token.endsWith('</strong>')) {
      return (
        <strong key={idx} className="font-bold">
          {token.slice(8, -9)}
        </strong>
      );
    }
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {token.slice(2, -2)}
        </strong>
      );
    }
    return (
      <React.Fragment key={idx}>
        {token.replace(/\*\*/g, '').replace(/<\/?strong>/gi, '')}
      </React.Fragment>
    );
  });
}

export const SmartAssistant: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const { lang, t, tArray } = useI18n();
  const { approvedDepartments, approvedDoctors, approvedServices, faqs, settings } =
    useHospital();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [deepReasoning, setDeepReasoning] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [selectedNeuralVoice, setSelectedNeuralVoice] = useState<string>(
    ARABIC_NEURAL_VOICES[0].id
  );
  const [arabicVoiceStatus, setArabicVoiceStatus] = useState<ArabicVoiceStatus>({
    mode: 'neural',
    voiceLabel: `صوت طبيعي: ${ARABIC_NEURAL_VOICES[0].shortLabelAr}`,
  });
  const [attachedImage, setAttachedImage] = useState<{
    base64: string;
    mimeType: string;
    preview: string;
    fileName: string;
  } | null>(null);

  const getWelcomeText = (targetLang: 'ar' | 'en') =>
    targetLang === 'ar'
      ? 'مرحباً بك في مستشفى إيليت الطبي. يمكنني مساعدتك في اختيار القسم الطبي المناسب، البحث عن طبيب، شرح خطوات حجز الموعد، أو تلخيص صورة تقرير مخبري. كيف أساعدك اليوم؟'
      : 'Welcome to Elite Medical Hospital. I can help you choose an approved department, find an available physician, explain booking steps, or summarize an uploaded lab report photo. How can I help today?';

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'model',
      text: getWelcomeText(lang),
    },
  ]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const prevLangRef = useRef<'ar' | 'en'>(lang);
  const listenSessionRef = useRef<number>(0);

  const stopAudio = () => {
    stopSpeech();
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setSpeakingId(null);
  };

  useEffect(() => {
    const handleOpenAssistant = (event: Event) => {
      const customEvent = event as CustomEvent<{ prompt?: string }>;
      setOpen(true);
      if (customEvent.detail?.prompt) {
        setInput(customEvent.detail.prompt);
      }
    };
    const handleCloseAssistant = () => {
      setOpen(false);
    };
    window.addEventListener('open-smart-assistant', handleOpenAssistant);
    window.addEventListener('close-smart-assistant', handleCloseAssistant);
    return () => {
      window.removeEventListener('open-smart-assistant', handleOpenAssistant);
      window.removeEventListener('close-smart-assistant', handleCloseAssistant);
      stopAudio();
    };
  }, []);

  // Stop audio immediately when the assistant panel is closed
  useEffect(() => {
    if (!open) {
      stopAudio();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Keep welcome message synchronized with UI language and stop active speech only on actual language switch
  useEffect(() => {
    if (prevLangRef.current !== lang) {
      prevLangRef.current = lang;
      stopAudio();
      setSpeechNotice(null);
    }
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome-msg' ? { ...m, text: getWelcomeText(lang) } : m
      )
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const buildHospitalContext = () => {
    const depts = approvedDepartments
      .map((d) =>
        lang === 'ar'
          ? `${d.nameAr} (${d.floorLabelAr}): ${d.descriptionAr}`
          : `${d.nameEn} (${d.floorLabelEn}): ${d.descriptionEn}`
      )
      .join(' | ');
    const docs = approvedDoctors.length
      ? approvedDoctors
          .map((docItem) =>
            lang === 'ar'
              ? `${docItem.nameAr} - ${docItem.specialtyAr} (${
                  docItem.isAvailable ? 'متاح' : 'غير متاح'
                })`
              : `${docItem.nameEn} - ${docItem.specialtyEn} (${
                  docItem.isAvailable ? 'Available' : 'Unavailable'
                })`
          )
          .join('; ')
      : lang === 'ar'
      ? 'مقيد — يجب تسجيل الدخول بحساب معتمد من مدير النظام لعرض قائمة الأطباء.'
      : 'Restricted — user must sign in with a System Administrator approved account to view physicians.';
    const svcs = approvedServices
      .slice(0, 8)
      .map((s) => (lang === 'ar' ? s.titleAr : s.titleEn))
      .join(', ');
    const addr =
      (lang === 'ar' ? settings.addressAr : settings.addressEn) ||
      (lang === 'ar'
        ? 'صنعاء، اليمن — قرب جامعة الجيل الجديد'
        : "Sana'a, Yemen — Near Al-Jeel Al-Jadeed University");
    const phone = settings.contactPhone || '+967 1 000 000';
    return lang === 'ar'
      ? `العنوان: ${addr}\nالهاتف/الطوارئ: ${phone}\nساعات العمل: ${settings.workingHoursAr}\nالطوارئ: ${settings.emergencyNoteAr}\nالأقسام المعتمدة: ${depts}\nالأطباء: ${docs}\nالخدمات: ${svcs}`
      : `Address: ${addr}\nPhone/Emergency: ${phone}\nHours: ${settings.workingHoursEn}\nEmergency: ${settings.emergencyNoteEn}\nApproved Departments: ${depts}\nPhysicians: ${docs}\nServices: ${svcs}`;
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input value so selecting the same file again triggers onChange
    e.target.value = '';
    if (!file) return;

    const allowedTypes = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
    const mime = (file.type || '').toLowerCase();
    if (!allowedTypes.has(mime)) {
      setSpeechNotice(
        lang === 'ar'
          ? 'صيغة الصورة غير مدعومة. يرجى اختيار صورة بصيغة PNG أو JPG أو JPEG أو WEBP.'
          : 'Unsupported image format. Please choose a PNG, JPG, JPEG, or WEBP image.'
      );
      return;
    }

    if (file.size > 6 * 1024 * 1024) {
      setSpeechNotice(
        lang === 'ar'
          ? 'حجم الصورة كبير جداً (الحد الأقصى 6 ميجابايت). يرجى اختيار صورة أصغر أو أوضح.'
          : 'Image is too large (max 6 MB). Please select a smaller image.'
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const result = String(reader.result || '');
        const base64 = result.split(',')[1] || '';
        if (!base64) {
          throw new Error('EMPTY_IMAGE_DATA');
        }
        setSpeechNotice(null);
        setAttachedImage({
          base64,
          mimeType: mime === 'image/jpg' ? 'image/jpeg' : mime,
          preview: result,
          fileName: file.name,
        });
      } catch {
        setSpeechNotice(
          lang === 'ar'
            ? 'تعذر قراءة ملف الصورة. يرجى تجربة صورة أوضح أو إدخال نص التقرير يدوياً.'
            : 'Could not read the image file. Please try a clearer image or paste the report text manually.'
        );
      }
    };
    reader.onerror = () => {
      setSpeechNotice(
        lang === 'ar'
          ? 'تعذر تحميل الصورة المختارة. يرجى المحاولة بصورة أخرى أو كتابة نص التقرير يدوياً.'
          : 'Failed to load the selected image. Please try another image or enter the report text manually.'
      );
    };
    reader.readAsDataURL(file);
  };

  const sendMessage = async (textOverride?: string) => {
    const queryText = (textOverride ?? input).trim();
    if (!queryText && !attachedImage) return;
    if (loading) return;

    // Immediately cancel any playing or loading speech queue when sending a new question
    listenSessionRef.current += 1;
    stopAudio();

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text:
        queryText ||
        (lang === 'ar' ? 'يرجى توضيح الصورة المرفقة.' : 'Please explain the attached image.'),
      imagePreview: attachedImage?.preview,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    const currentImage = attachedImage;
    setAttachedImage(null);

    // Immediate emergency triage override before normal AI / guide flow
    if (isEmergencyQuery(queryText)) {
      const emergencyReply = generateLocalSmartReply({
        query: queryText,
        lang,
        deepReasoning: false,
        useSearch: false,
        hasImage: Boolean(currentImage),
        departments: approvedDepartments,
        doctors: approvedDoctors,
        services: approvedServices,
        faqs,
        settings,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: sanitizeAssistantReply(emergencyReply.text, lang),
          isEmergency: true,
          action: emergencyReply.action,
        },
      ]);
      return;
    }

    const isHowToUse = Boolean(
      queryText &&
        ((queryText.includes('كيف') &&
          (queryText.includes('استخدم') ||
            queryText.includes('استخدام') ||
            queryText.includes('المنصة') ||
            queryText.includes('الموقع') ||
            queryText.includes('أول مرة'))) ||
          queryText.toLowerCase().includes('how to use') ||
          queryText.toLowerCase().includes('how do i use') ||
          queryText.toLowerCase().includes('guide') ||
          queryText.toLowerCase().includes('first time'))
    );

    if (isHowToUse) {
      setLoading(false);
      const guideResponseText =
        lang === 'ar'
          ? `مرحباً بك في مستشفى إيليت الطبي! يسعدني إرشادك لكيفية استخدام المنصة بالتفصيل:

1️⃣ <strong>استكشاف العيادات التخصصية والأطباء:</strong>
يمكنك تصفح العيادات المعتمدة من قائمة "الأقسام الطبية" ودليل الأطباء لمعرفة تخصصات الأطباء، ومواعيد العيادات، وسعر الكشفية.

2️⃣ <strong>حجز موعد طبي إلكتروني مؤكد:</strong>
عبر 8 خطوات واضحة (القسم ← الطبيب ← التاريخ ← الوقت الشاغر ← بيانات المريض ← سبب الزيارة ← تأكيد الحجز)، وتستلم فوراً رقماً مرجعياً يمنع أي تضارب بالمواعيد.

3️⃣ <strong>بوابة المريض وسجلاتي الصحية:</strong>
ملف رقمي مؤمّن ومستقل لمتابعة مواعيدك القادمة، استعراض نتائج التحاليل المخبرية وتقارير الأشعة، والوصفات الطبية.

4️⃣ <strong>المستكشف ثلاثي الأبعاد (3D Campus):</strong>
تجربة تفاعلية ثلاثية الأبعاد لاستكشاف مباني وأجنحة المستشفى وتحديد موقع عيادتك قبل الزيارة.

5️⃣ <strong>المساعد الذكي الفوري:</strong>
أنا هنا لمساعدتك على مدار الساعة في اقتراح التخصص المناسب، إجابة استفساراتك، وتلخيص صور التقارير الطبية.

💡 <strong>يمكنك النقر على زر "دليل الاستخدام" في أعلى الشاشة أو الضغط على شريط الجولة في أعلى هذا المساعد لبدء جولة مرئية تفاعلية خطوة بخطوة مع قراءة صوتية!</strong>`
          : `Welcome to Elite Medical Hospital! Here is your comprehensive guide to using the platform:

1️⃣ <strong>Explore Departments & Specialists:</strong>
Browse verified clinical specialties and our doctor directory to view credentials, shift availability, and consultation fees.

2️⃣ <strong>Book Confirmed Appointments:</strong>
Follow our conflict-free 8-step flow (Department → Doctor → Date → Open Slot → Patient Info → Symptoms → Confirm), receiving an instant Reference ID with atomic locking.

3️⃣ <strong>Patient Portal & Medical Records:</strong>
An isolated, secure digital profile to review upcoming visits, view lab and imaging reports, and download verified prescriptions.

4️⃣ <strong>3D Campus Explorer:</strong>
An interactive 3D model to virtually tour hospital buildings, departments, and wings before visiting.

5️⃣ <strong>AI Smart Assistant:</strong>
I am here 24/7 to recommend specialties, answer scheduling questions, and analyze uploaded medical report images.

💡 <strong>Click "User Guide" in the top bar to launch our interactive step-by-step tour with audio narration!</strong>`;

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: guideResponseText,
        },
      ]);
      return;
    }

    setLoading(true);

    try {
      const sanitizedHistory = nextHistory
        .map((m) => ({
          role: m.role,
          text: sanitizeAssistantReply(stripFormattingForSpeech(m.text), lang),
        }))
        .filter((m) => m.text.length > 0);

      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: sanitizedHistory,
          imageBase64: currentImage?.base64,
          imageMimeType: currentImage?.mimeType,
          lang,
          deepReasoning,
          useSearch,
          hospitalContext: buildHospitalContext(),
        }),
      });

      if (!resp.ok) {
        throw new Error('FALLBACK_TO_LOCAL');
      }

      const data = await resp.json();
      if (!data?.text) {
        throw new Error('FALLBACK_TO_LOCAL');
      }

      const cleanAiText = sanitizeAssistantReply(data.text, lang);
      const aiDetectedEmergency = isEmergencyQuery(cleanAiText);
      const aiAction: LocalAssistantOutput['action'] | undefined = aiDetectedEmergency
        ? {
            type: 'emergency',
            labelAr: `اتصال طارئ فوري: ${settings.contactPhone || '+967 1 000 000'}`,
            labelEn: `Call Emergency Now: ${settings.contactPhone || '+967 1 000 000'}`,
          }
        : currentImage
        ? {
            type: 'book',
            labelAr: 'حجز موعد لمراجعة التقرير',
            labelEn: 'Book Report Review Appointment',
            path: '/book',
          }
        : undefined;

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: cleanAiText,
          sources: data.sources || [],
          isEmergency: aiDetectedEmergency,
          action: aiAction,
        },
      ]);
    } catch {
      const localReply = generateLocalSmartReply({
        query: queryText,
        lang,
        deepReasoning,
        useSearch,
        hasImage: Boolean(currentImage),
        departments: approvedDepartments,
        doctors: approvedDoctors,
        services: approvedServices,
        faqs,
        settings,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: sanitizeAssistantReply(localReply.text, lang),
          sources: localReply.sources,
          isEmergency: localReply.isEmergency,
          action: localReply.action,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleListen = (msg: ChatMessage) => {
    if (speakingId === msg.id) {
      listenSessionRef.current += 1;
      stopAudio();
      return;
    }

    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }

    const sessionId = ++listenSessionRef.current;
    setSpeechNotice(null);

    // Android WebView: never assume voices exist. Guide the user calmly if the
    // device has no Arabic speech pack, but still attempt playback (the WebView
    // may synthesise using the utterance lang as a fallback).
    const availability = getVoiceAvailability(lang);
    if (availability === 'unsupported') {
      setSpeakingId(null);
      setSpeechNotice(t('assistant.speechUnsupported'));
      return;
    }
    if (availability === 'missing' && lang === 'en') {
      setSpeakingId(null);
      setSpeechNotice(t('assistant.voiceUnavailableEn'));
      return;
    }
    if (availability === 'missing' && lang === 'ar') {
      setSpeechNotice(t('assistant.voiceUnavailableAr'));
    }

    setSpeakingId(msg.id);

    speakInstantly(stripFormattingForSpeech(msg.text), lang, {
      rate: lang === 'ar' ? 0.94 : 1.0,
      pitch: lang === 'ar' ? 1.02 : 1.0,
      neuralVoice: lang === 'ar' ? selectedNeuralVoice : undefined,
      onVoiceStatus: (status) => {
        if (sessionId === listenSessionRef.current) {
          setArabicVoiceStatus(status);
        }
      },
      onStart: () => {
        if (sessionId === listenSessionRef.current) {
          setSpeakingId(msg.id);
        }
      },
      onEnd: () => {
        if (sessionId === listenSessionRef.current) {
          setSpeakingId(null);
        }
      },
      onError: (err) => {
        if (sessionId === listenSessionRef.current) {
          setSpeakingId(null);
          const isMissingEnVoice =
            lang === 'en' &&
            err instanceof Error &&
            err.message === 'VOICE_UNAVAILABLE_EN';
          setSpeechNotice(
            isMissingEnVoice || lang === 'en'
              ? t('assistant.voiceUnavailableEn')
              : t('assistant.voicePlaybackFailed')
          );
        }
      },
    });
  };

  const handleTestArabicVoice = () => {
    if (speakingId === '__test_voice__') {
      listenSessionRef.current += 1;
      stopAudio();
      return;
    }

    const sessionId = ++listenSessionRef.current;
    setSpeechNotice(null);

    if (!isSpeechSupported()) {
      setSpeakingId(null);
      setSpeechNotice(t('assistant.speechUnsupported'));
      return;
    }
    if (getVoiceAvailability('ar') === 'missing') {
      setSpeechNotice(t('assistant.voiceUnavailableAr'));
    }

    setSpeakingId('__test_voice__');

    speakInstantly(
      'مرحباً بكم في مستشفى إيليت الطبي، الصوت العربي الطبيعي يعمل بنجاح.',
      'ar',
      {
        neuralVoice: selectedNeuralVoice,
        onVoiceStatus: (status) => {
          if (sessionId === listenSessionRef.current) {
            setArabicVoiceStatus(status);
          }
        },
        onStart: () => {
          if (sessionId === listenSessionRef.current) {
            setSpeakingId('__test_voice__');
          }
        },
        onEnd: () => {
          if (sessionId === listenSessionRef.current) {
            setSpeakingId(null);
          }
        },
        onError: () => {
          if (sessionId === listenSessionRef.current) {
            setSpeakingId(null);
            setSpeechNotice(t('assistant.voicePlaybackFailed'));
          }
        },
      }
    );
  };

  const quickPrompts = tArray('assistant.quickPrompts');

  // Shared chat panel markup (used by both desktop floating card & mobile bottom sheet)
  const chatPanel = (
    <div className="flex flex-col h-full overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 bg-[#0A192F] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-300 flex items-center justify-center">
                <Stethoscope className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold leading-tight">
                  {t('assistant.title')}
                </div>
                <div className="text-[11px] text-slate-300">
                  {t('assistant.subtitle')}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  stopAudio();
                  setOpen(false);
                }}
                aria-label={t('admin.close')}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Safety Disclaimer */}
          <div className="px-3.5 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/50 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{t('assistant.disclaimer')}</span>
          </div>

          {/* Mode Toggles */}
          <div className="px-3 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setDeepReasoning((v) => !v)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                deepReasoning
                  ? 'bg-[#0A192F] text-white border-[#0A192F] dark:bg-sky-500 dark:text-slate-950'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              }`}
            >
              <Brain className="w-3.5 h-3.5" />
              <span>{t('assistant.thinkingToggle')}</span>
            </button>
            <button
              type="button"
              onClick={() => setUseSearch((v) => !v)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                useSearch
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t('assistant.searchToggle')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onNavigate('/book');
              }}
              className="ms-auto text-teal-700 dark:text-teal-300 font-semibold hover:underline cursor-pointer"
            >
              {t('nav.book')}
            </button>
          </div>

          {/* Arabic Neural Voice Badge, Selector & Test Button */}
          {lang === 'ar' && (
            <div className="px-3 py-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-wrap items-center gap-1.5 text-[11px]">
              <span
                title={arabicVoiceStatus.reason || arabicVoiceStatus.voiceLabel}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-semibold border ${
                  arabicVoiceStatus.mode === 'loading'
                    ? 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800'
                    : arabicVoiceStatus.mode === 'neural'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                    : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                }`}
              >
                {arabicVoiceStatus.mode === 'loading' ? (
                  <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                ) : (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      arabicVoiceStatus.mode === 'neural' ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                )}
                {arabicVoiceStatus.voiceLabel}
              </span>

              <select
                id="elite-ar-voice-select"
                aria-label={t('assistant.arabicVoiceLabel')}
                value={selectedNeuralVoice}
                onChange={(e) => {
                  stopAudio();
                  const nextId = e.target.value;
                  setSelectedNeuralVoice(nextId);
                  const found =
                    ARABIC_NEURAL_VOICES.find((v) => v.id === nextId) ??
                    ARABIC_NEURAL_VOICES[0];
                  setArabicVoiceStatus({
                    mode: 'neural',
                    voiceLabel: `صوت طبيعي: ${found.shortLabelAr}`,
                  });
                }}
                className="flex-1 min-w-[115px] bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded px-2 py-0.5 text-[11px] focus:outline-none focus:ring-1 focus:ring-teal-500"
              >
                {ARABIC_NEURAL_VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.shortLabelAr} ({v.id})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleTestArabicVoice}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-600 hover:bg-teal-700 text-white font-semibold transition-colors cursor-pointer shrink-0"
              >
                {speakingId === '__test_voice__' ? (
                  <>
                    <Square className="w-2.5 h-2.5" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3 h-3" />
                    <span>تجربة الصوت</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* First-time User Guide Banner */}
          <div className="px-3 py-2 bg-gradient-to-r from-teal-500/10 via-sky-500/10 to-teal-500/5 dark:bg-teal-950/40 border-b border-teal-500/20 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 text-xs text-teal-900 dark:text-teal-200 font-semibold truncate">
              <BookOpen className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="truncate">{lang === 'ar' ? 'جديد في المنصة؟ كيف تبدأ؟' : 'New here? Learn how to start'}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                window.dispatchEvent(new CustomEvent('open-platform-guide'));
              }}
              className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-bold shrink-0 cursor-pointer transition-all shadow-sm"
            >
              {lang === 'ar' ? 'دليل الاستخدام' : 'User Guide'}
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-sm">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#0A192F] text-white dark:bg-sky-500 dark:text-slate-950'
                      : m.isEmergency
                      ? 'bg-rose-50 dark:bg-rose-950/70 text-rose-950 dark:text-rose-100 border-2 border-rose-500 shadow-sm'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  }`}
                >
                  {m.isEmergency && (
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-rose-700 dark:text-rose-300">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'حالة طوارئ — طوارئ مستشفى إيليت الطبي (24/7)'
                          : 'EMERGENCY — Elite Medical Hospital ER (24/7)'}
                      </span>
                    </div>
                  )}
                  {m.imagePreview && (
                    <img
                      src={m.imagePreview}
                      alt="Uploaded attachment"
                      className="w-40 h-28 object-cover rounded-lg mb-2"
                    />
                  )}
                  <p className="whitespace-pre-wrap text-[13px]">
                    {renderCleanFormattedText(m.text)}
                  </p>
                  {m.action && (
                    <div className="mt-2.5">
                      {m.action.type === 'emergency' ? (
                        <a
                          href={`tel:${(settings.contactPhone || '+9671000000').replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors shadow-xs"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'ar' ? m.action.labelAr : m.action.labelEn}
                          </span>
                        </a>
                      ) : m.action.path ? (
                        <button
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            onNavigate(m.action!.path!);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                        >
                          <span>
                            {lang === 'ar' ? m.action.labelAr : m.action.labelEn}
                          </span>
                        </button>
                      ) : null}
                    </div>
                  )}
                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-[var(--border-subtle)] space-y-1">
                      <div className="text-[11px] font-semibold text-[var(--text-muted)]">
                        {t('assistant.sources')}
                      </div>
                      {m.sources.slice(0, 3).map((src, idx) => (
                        <a
                          key={idx}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-[11px] text-sky-600 dark:text-sky-400 hover:underline truncate"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span className="truncate">{src.title}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
                {m.role === 'model' && (
                  <div className="mt-1 flex items-center gap-2">
                    {speakingId === m.id ? (
                      <button
                        type="button"
                        onClick={stopAudio}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[11px] font-bold hover:bg-rose-200 dark:hover:bg-rose-900/60 cursor-pointer"
                      >
                        <Square className="w-3 h-3 fill-current" />
                        <span>{t('assistant.stopAudio')}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleListen(m)}
                        className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--accent-teal)] cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>{t('assistant.listenAudio')}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex flex-col gap-2 max-w-[82%] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3 shadow-xs">
                <div className="flex items-center gap-2 text-xs text-[var(--accent-teal)] font-medium">
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>{t('common.loading')}</span>
                </div>
                <div className="space-y-1.5">
                  <div className="h-2.5 w-44 rounded-md elite-skeleton" />
                  <div className="h-2.5 w-32 rounded-md elite-skeleton" />
                </div>
              </div>
            )}

            {messages.length <= 2 && quickPrompts.length > 0 && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {quickPrompts.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => sendMessage(qp)}
                    className="text-xs px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-teal-500 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Speech Availability Notice */}
          {speechNotice && (
            <div className="px-3 py-2 border-t border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/40 text-[11px] text-amber-900 dark:text-amber-200 flex items-start justify-between gap-2">
              <div className="space-y-1 leading-relaxed">
                <div className="font-semibold">{speechNotice}</div>
                {speechNotice === t('assistant.voiceUnavailableEn') && (
                  <div className="text-[10.5px] opacity-90">
                    {t('assistant.voiceInstallGuide')}
                  </div>
                )}
                {speechNotice === t('assistant.voiceUnavailableAr') && (
                  <div className="text-[10.5px] opacity-90">
                    {t('assistant.voiceInstallGuideAr')}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSpeechNotice(null)}
                aria-label={t('common.close')}
                className="text-amber-700 dark:text-amber-300 hover:opacity-80 cursor-pointer shrink-0 mt-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Attached Image Preview */}
          {attachedImage && (
            <div className="px-3 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={attachedImage.preview}
                  alt={attachedImage.fileName}
                  className="w-10 h-10 rounded-lg object-cover border border-[var(--border-subtle)] shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-semibold text-[var(--text-primary)] truncate">
                    {attachedImage.fileName}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {lang === 'ar' ? 'صورة مرفقة للتحليل الإرشادي' : 'Image attached for guidance'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                aria-label={lang === 'ar' ? 'إزالة الصورة المرفقة' : 'Remove attached image'}
                title={lang === 'ar' ? 'إزالة الصورة' : 'Remove image'}
                className="p-1 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              onChange={handleImagePick}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title={t('assistant.attachImage')}
              className="p-2 rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('assistant.placeholder')}
              className="flex-1 px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="p-2 rounded-lg bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
  );

  const triggerButton = (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={t('assistant.title')}
      className="group relative flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 shadow-xl hover:shadow-2xl hover:shadow-teal-500/25 transition-all duration-300 hover:-translate-y-1 active:translate-y-0 cursor-pointer"
    >
      <span className="absolute -inset-1 rounded-2xl bg-teal-500/20 dark:bg-teal-400/25 blur-xs elite-pulse-soft pointer-events-none -z-10 group-hover:bg-teal-500/35" />
      <div className="relative flex items-center justify-center">
        <Stethoscope className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
        <span className="absolute -top-1 -end-1 w-2 h-2 rounded-full bg-teal-400 dark:bg-emerald-300 ring-2 ring-[#0A192F] dark:ring-teal-500 animate-ping" />
      </div>
      <span className="text-sm font-semibold hidden sm:inline">
        {t('assistant.title')}
      </span>
    </button>
  );

  return (
    <>
      {/* Mobile Bottom Sheet */}
      {open && (
        <>
          <div
            className={`elite-bottom-sheet-backdrop sm:hidden ${open ? 'is-open' : ''}`}
            onClick={() => {
              stopAudio();
              setOpen(false);
            }}
          />
          <div
            className={`elite-bottom-sheet sm:hidden ${open ? 'is-open' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label={t('assistant.title')}
          >
            {chatPanel}
          </div>
        </>
      )}

      {/* Desktop floating panel + mobile trigger */}
      <div className="fixed z-50 no-print bottom-[72px] sm:bottom-5 end-4 sm:end-5">
        {!open ? (
          triggerButton
        ) : (
          <div className="hidden sm:block elite-modal-enter w-[410px] h-[560px] max-h-[82vh] rounded-2xl elite-card shadow-2xl overflow-hidden">
            {chatPanel}
          </div>
        )}
      </div>
    </>
  );
};
