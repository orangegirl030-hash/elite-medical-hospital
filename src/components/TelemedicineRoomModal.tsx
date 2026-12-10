import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  Camera,
  Check,
  ChevronDown,
  Globe,
  Languages,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  PhoneOff,
  Send,
  Sparkles,
  Stethoscope,
  User,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Appointment } from '../types/hospital';
import {
  QUICK_MEDICAL_PHRASES,
  QuickPhrase,
  translateMedicalText,
} from '../utils/medicalTranslator';
import { isSpeaking, speakInstantly, stopSpeech } from '../utils/speechUtils';
import { RevealUp } from './MotionEffects';

interface Props {
  appointment: Appointment;
  doctorName: string;
  doctorSpecialty?: string;
  doctorPhoto?: string;
  departmentName: string;
  lang: 'ar' | 'en';
  onClose: () => void;
}

interface ChatEntry {
  id: string;
  sender: 'patient' | 'doctor';
  originalText: string;
  translatedText: string;
  sourceLang: 'ar' | 'en';
  targetLang: 'ar' | 'en';
  timestamp: string;
}

export const TelemedicineRoomModal: React.FC<Props> = ({
  appointment,
  doctorName,
  doctorSpecialty,
  doctorPhoto,
  departmentName,
  lang,
  onClose,
}) => {
  // Media states
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isVideoOff, setIsVideoOff] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Translation & Speech states
  // Direction: 'en_to_ar' (Patient speaks English -> Doctor hears Arabic)
  // or 'ar_to_en' (Patient speaks Arabic -> Doctor hears English)
  const defaultDir =
    appointment.preferredLanguage === 'en' ? 'en_to_ar' : 'ar_to_en';
 const [translationDirection, setTranslationDirection] = useState<
  'ar_to_en' | 'en_to_ar' | 'ar_to_ar' | 'en_to_en'
>(defaultDir);

  const [isListening, setIsListening] = useState<boolean>(false);
  const [currentSpeech, setCurrentSpeech] = useState<string>('');
  const [inputText, setInputText] = useState<string>('');
  const [playingTtsId, setPlayingTtsId] = useState<string | null>(null);
  const [showQuickPhrases, setShowQuickPhrases] = useState<boolean>(true);

  // Call timer
  const [callDuration, setCallDuration] = useState<number>(0);

  // Transcripts / Dialogue history
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 'init-1',
      sender: 'doctor',
      originalText: 'أهلاً بك في مستشفى إيليت الطبي. أنا أسمعك بوضوح، تفضل بطرح استشارتك.',
      translatedText:
        'Welcome to Elite Medical Hospital. I can hear you clearly, please feel free to share your consultation.',
      sourceLang: 'ar',
      targetLang: 'en',
      timestamp: '00:01',
    },
  ]);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const modalContainerRef = useRef<HTMLDivElement>(null);
  const speechRecognitionRef = useRef<any>(null);

  // Format call duration MM:SS
  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
      .toString()
      .padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  // Timer interval
  useEffect(() => {
    const timer = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Initialize camera and microphone
  useEffect(() => {
    let stream: MediaStream | null = null;

    const startMedia = async () => {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: true,
          });
          setLocalStream(stream);
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
          }
        } else {
          setCameraError(true);
        }
      } catch (err) {
        // Fallback to simulated clinical preview mode smoothly
        setCameraError(true);
      }
    };

    startMedia();

    return () => {
      // Clean up all media tracks & audio
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      stopSpeech();
    };
  }, []);

  // Attach stream when video element or stream updates
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, isVideoOff]);

  // Handle Mute toggle
  const toggleMute = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = isMuted;
      });
    }
    setIsMuted(!isMuted);
  };

  // Handle Video toggle
  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach((track) => {
        track.enabled = isVideoOff;
      });
    }
    setIsVideoOff(!isVideoOff);
  };

  // Setup Web Speech Recognition for Live Speech-to-Text
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang =
        translationDirection === 'ar_to_en' ? 'ar-SA' : 'en-US';

      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setCurrentSpeech(transcript);

        // If sentence is final, translate and push to messages
        const lastResult = event.results[event.results.length - 1];
        if (lastResult.isFinal && transcript.trim()) {
          commitTranscript(transcript.trim());
          setCurrentSpeech('');
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      speechRecognitionRef.current = recognition;
    }

    return () => {
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.stop();
        } catch {}
      }
    };
  }, [translationDirection]);

  // Toggle speech recognition
  const toggleSpeechRecognition = () => {
    if (!speechRecognitionRef.current) {
      alert(
        lang === 'ar'
          ? 'المتصفح الحالي لا يدعم ميزة التعرف الصوتي المباشر، يمكنك الكتابة في المترجم.'
          : 'Your browser does not support Web Speech Recognition. You can type in the translator.'
      );
      return;
    }

    if (isListening) {
      try {
        speechRecognitionRef.current.stop();
      } catch {}
      setIsListening(false);
    } else {
      try {
        speechRecognitionRef.current.lang =
          translationDirection === 'ar_to_en' ? 'ar-SA' : 'en-US';
        speechRecognitionRef.current.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  };

  // Commit text translation
 const commitTranscript = (
  text: string,
  sender: 'patient' | 'doctor' = 'patient'
) => {
  if (!text.trim()) return;

  const isSameLang =
    translationDirection === 'ar_to_ar' || translationDirection === 'en_to_en';

  const sourceLang: 'ar' | 'en' =
    translationDirection === 'ar_to_en' || translationDirection === 'ar_to_ar'
      ? 'ar'
      : 'en';

  const targetLang: 'ar' | 'en' =
    translationDirection === 'ar_to_ar'
      ? 'ar'
      : translationDirection === 'en_to_en'
      ? 'en'
      : sourceLang === 'ar'
      ? 'en'
      : 'ar';

  const translated = isSameLang
    ? text.trim()
    : translateMedicalText(text, translationDirection as any);

  const newEntry: ChatEntry = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sender,
    originalText: text,
    translatedText: translated,
    sourceLang,
    targetLang,
    timestamp: formatTimer(callDuration),
  };

  setMessages((prev) => [...prev, newEntry]);
};



  // Manual input submission
  const handleSendInput = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;
    commitTranscript(inputText.trim(), 'patient');
    setInputText('');
  };

  // Fast phrase selection
 const handleSelectQuickPhrase = (phrase: QuickPhrase) => {
  const isSameLang =
    translationDirection === 'ar_to_ar' || translationDirection === 'en_to_en';

  const sourceLang: 'ar' | 'en' =
    translationDirection === 'ar_to_en' || translationDirection === 'ar_to_ar'
      ? 'ar'
      : 'en';

  const targetLang: 'ar' | 'en' =
    translationDirection === 'ar_to_ar'
      ? 'ar'
      : translationDirection === 'en_to_en'
      ? 'en'
      : sourceLang === 'ar'
      ? 'en'
      : 'ar';

  const original = sourceLang === 'ar' ? phrase.textAr : phrase.textEn;
  const translated = isSameLang
    ? original
    : targetLang === 'ar'
    ? phrase.textAr
    : phrase.textEn;

  const newEntry: ChatEntry = {
    id: `phrase-${Date.now()}`,
    sender: 'patient',
    originalText: original,
    translatedText: translated,
    sourceLang,
    targetLang,
    timestamp: formatTimer(callDuration),
  };

  setMessages((prev) => [...prev, newEntry]);
  playTts(translated, targetLang, newEntry.id);
};



  // Play TTS audio for translation
  const playTts = (text: string, targetLang: 'ar' | 'en', id: string) => {
    if (isSpeaking() && playingTtsId === id) {
      stopSpeech();
      setPlayingTtsId(null);
      return;
    }
    stopSpeech();
    setPlayingTtsId(id);
    speakInstantly(text, targetLang, {
      onEnd: () => setPlayingTtsId(null),
      onError: () => setPlayingTtsId(null),
    });
  };

  // Switch translation direction
 const switchDirection = () => {
  stopSpeech();
  if (isListening && speechRecognitionRef.current) {
    try {
      speechRecognitionRef.current.stop();
    } catch {}
    setIsListening(false);
  }
  setTranslationDirection((prev) =>
    prev === 'ar_to_en'
      ? 'en_to_ar'
      : prev === 'en_to_ar'
      ? 'ar_to_ar'
      : prev === 'ar_to_ar'
      ? 'en_to_en'
      : 'ar_to_en'
  );
};

  // Safe End Call
  const handleEndCall = () => {
    if (
      window.confirm(
        lang === 'ar'
          ? 'هل أنت متأكد من إنهاء جلسة استشارة الفيديو الطبية؟'
          : 'Are you sure you want to end this telemedicine consultation?'
      )
    ) {
      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());
      }
      stopSpeech();
      onClose();
    }
  };

  const latestMessage = messages[messages.length - 1];

  return (
    <div
      ref={modalContainerRef}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-xl p-2 sm:p-4 overflow-hidden"
    >
      <RevealUp className="elite-modal-enter relative w-full h-full max-w-7xl max-h-[96vh] rounded-3xl bg-[#071324] border border-teal-500/30 flex flex-col overflow-hidden shadow-2xl">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-[#0A192F]/90 border-b border-teal-500/20 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/30 text-teal-400 flex items-center justify-center shrink-0">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-extrabold text-white">
                  {lang === 'ar'
                    ? 'غرفة الاستشارة الطبية عن بُعد'
                    : 'Telemedicine Consultation Suite'}
                </h3>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{lang === 'ar' ? 'مكالمة آمنة ومباشرة' : 'Encrypted Live'}</span>
                </span>
              </div>
              <div className="text-xs text-slate-300 flex items-center gap-2 mt-0.5">
                <span className="text-teal-400 font-semibold">{doctorName}</span>
                <span>•</span>
                <span>{departmentName}</span>
                <span>•</span>
                <span className="font-mono-num font-bold text-white bg-white/10 px-2 py-0.2 rounded">
                  {formatTimer(callDuration)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            
          </div>
        </div>

        {/* Main Consultation Layout (Video Feeds + Side Translator Panel) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 sm:p-4 overflow-hidden">
          {/* Left/Center: Video Area (8 cols on lg) */}
          <div className="lg:col-span-8 flex flex-col rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 relative">
            {/* Primary Physician View (Simulated Live Clinical Feed) */}
            <div className="relative flex-1 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 flex items-center justify-center overflow-hidden">
              {/* Doctor Avatar / Mock Stream Visual */}
              <div className="flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className="relative">
                  <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-3xl bg-teal-950/80 border-2 border-teal-400/40 p-1 flex items-center justify-center overflow-hidden shadow-2xl">
                    {doctorPhoto ? (
                      <img
                        src={doctorPhoto}
                        alt={doctorName}
                        className="w-full h-full object-cover rounded-2xl"
                      />
                    ) : (
                      <Stethoscope className="w-14 h-14 text-teal-400" />
                    )}
                  </div>
                  <div className="absolute -bottom-2 inset-x-0 flex justify-center">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-500 text-slate-950 shadow-md">
                      HD 1080p
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="text-base sm:text-lg font-bold text-white">
                    {doctorName}
                  </h4>
                  <p className="text-xs text-teal-300">{doctorSpecialty}</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {lang === 'ar'
                      ? 'مستشفى إيليت الطبي — العيادات الاستشارية الافتراضية'
                      : 'Elite Medical Hospital — Virtual Consultation Clinics'}
                  </p>
                </div>

                {/* Animated Medical Audio / Heartbeat Pulse wave */}
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="w-1 h-3 bg-teal-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1 h-5 bg-teal-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1 h-7 bg-teal-400 rounded-full animate-bounce" />
                  <span className="w-1 h-4 bg-teal-400 rounded-full animate-bounce [animation-delay:-0.2s]" />
                  <span className="w-1 h-2 bg-teal-400 rounded-full animate-bounce [animation-delay:-0.35s]" />
                </div>
              </div>

              {/* Patient Picture-in-Picture Video Feed (Top Right / Left) */}
              <div className="absolute top-3 end-3 w-32 sm:w-44 h-24 sm:h-32 rounded-2xl border-2 border-teal-500/40 bg-slate-900/90 shadow-2xl overflow-hidden backdrop-blur-md z-20">
                {!cameraError && !isVideoOff ? (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover transform -scale-x-100"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-slate-950 text-slate-400">
                    <User className="w-8 h-8 text-teal-400/80 mb-1" />
                    <span className="text-[10px] font-semibold">
                      {isVideoOff
                        ? lang === 'ar'
                          ? 'الكاميرا مغلقة'
                          : 'Camera Off'
                        : lang === 'ar'
                        ? 'معاينة تجريبية'
                        : 'Demo Preview'}
                    </span>
                  </div>
                )}

                <div className="absolute bottom-1 inset-x-1 flex items-center justify-between px-1.5 py-0.5 rounded bg-black/60 text-[9px] text-white">
                  <span>{lang === 'ar' ? 'أنت (المريض)' : 'You (Patient)'}</span>
                  {isMuted && <MicOff className="w-2.5 h-2.5 text-rose-400" />}
                </div>
              </div>

              {/* Live Subtitles & Captions Bar across bottom of video */}
              {latestMessage && (
                <div className="absolute bottom-4 inset-x-4 max-w-2xl mx-auto rounded-2xl bg-black/80 border border-teal-500/30 p-3 backdrop-blur-md text-white shadow-2xl z-20 flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-bold px-2 py-0.2 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">
                        {latestMessage.sender === 'doctor'
                          ? lang === 'ar'
                            ? 'الطبيب'
                            : 'Doctor'
                          : lang === 'ar'
                          ? 'المريض'
                          : 'Patient'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono-num">
                        {latestMessage.timestamp}
                      </span>
                    </div>
                    <div
  dir={latestMessage.sourceLang === 'en' ? 'ltr' : 'rtl'}
  className="text-xs text-slate-200"
>
  {latestMessage.originalText}
</div>
<div className="text-xs font-bold text-teal-300 mt-1 flex items-center gap-1.5">
  <Languages className="w-3.5 h-3.5 text-teal-400 shrink-0" />
  <span dir={latestMessage.targetLang === 'en' ? 'ltr' : 'rtl'}>
    {latestMessage.translatedText}
  </span>
</div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      playTts(
                        latestMessage.translatedText,
                        latestMessage.targetLang,
                        latestMessage.id
                      )
                    }
                    className="p-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 transition-colors cursor-pointer shrink-0"
                    title={lang === 'ar' ? 'استماع للترجمة' : 'Listen to translation'}
                  >
                    {playingTtsId === latestMessage.id ? (
                      <VolumeX className="w-4 h-4 text-rose-400" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Video Control Bar at bottom of screen */}
            <div className="px-4 py-3 bg-[#0A192F] border-t border-slate-800 flex items-center justify-center gap-3 shrink-0">
              <button
                type="button"
                onClick={toggleMute}
                className={`p-3 rounded-2xl border transition-all cursor-pointer shadow-md ${
                  isMuted
                    ? 'bg-rose-600/20 text-rose-400 border-rose-500/40 hover:bg-rose-600/30'
                    : 'bg-slate-800 text-white border-slate-700 hover:bg-slate-700'
                }`}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? (
                  <MicOff className="w-5 h-5" />
                ) : (
                  <Mic className="w-5 h-5" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleVideo}
                className={`p-3 rounded-2xl border transition-all cursor-pointer shadow-md ${
                  isVideoOff
                    ? 'bg-rose-600/20 text-rose-400 border-rose-500/40 hover:bg-rose-600/30'
                    : 'bg-slate-800 text-white border-slate-700 hover:bg-slate-700'
                }`}
                title={isVideoOff ? 'Turn Video On' : 'Turn Video Off'}
              >
                {isVideoOff ? (
                  <VideoOff className="w-5 h-5" />
                ) : (
                  <Video className="w-5 h-5" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleSpeechRecognition}
                className={`px-4 py-2.5 rounded-2xl border transition-all cursor-pointer shadow-md flex items-center gap-2 text-xs font-bold ${
                  isListening
                    ? 'bg-teal-500 text-slate-950 border-teal-400 shadow-teal-500/25 animate-pulse'
                    : 'bg-slate-800 text-teal-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                <Languages className="w-4 h-4" />
                <span>
                  {isListening
                    ? lang === 'ar'
                      ? 'التعرف الصوتي نشط...'
                      : 'Listening Live...'
                    : lang === 'ar'
                    ? 'تفعيل الميكروفون للترجمة'
                    : 'Live Voice Interpreter'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleEndCall}
                className="p-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white transition-all cursor-pointer shadow-md"
                title="End Call"
              >
                <PhoneOff className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Right: Live Medical Interpreter & Chat Panel (4 cols on lg) */}
          <div className="lg:col-span-4 flex flex-col rounded-2xl bg-slate-900 border border-teal-500/30 overflow-hidden shadow-xl">
            {/* Interpreter Header with Direction Toggle */}
            <div className="p-3.5 bg-[#0A192F] border-b border-teal-500/20 flex flex-col gap-2 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-white">
                  <Languages className="w-4 h-4 text-teal-400" />
                  <span className="text-xs font-extrabold">
                    {lang === 'ar'
                      ? 'المترجم الطبي الفوري المباشر'
                      : 'Live Medical Interpreter'}
                  </span>
                </div>
                <span className="text-[10px] font-bold text-teal-300 bg-teal-950 px-2 py-0.5 rounded-md border border-teal-800">
                  {lang === 'ar' ? 'ثنائي الاتجاه' : 'Bidirectional'}
                </span>
              </div>

              {/* Translation Direction Switcher Button */}
              <button
                type="button"
                onClick={switchDirection}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/30 text-xs font-bold text-teal-200 transition-all cursor-pointer"
              >
                <span className="truncate">
  {translationDirection === 'ar_to_en'
    ? lang === 'ar'
      ? 'أنت تتحدث العربية ⇄ الطبيب يسمع الإنجليزية'
      : 'You speak Arabic ⇄ Doctor hears English'
    : translationDirection === 'en_to_ar'
    ? lang === 'ar'
      ? 'أنت تتحدث الإنجليزية ⇄ الطبيب يسمع العربية'
      : 'You speak English ⇄ Doctor hears Arabic'
    : translationDirection === 'ar_to_ar'
    ? lang === 'ar'
      ? 'نفس اللغة: عربي ⇄ عربي'
      : 'Same Language: Arabic ⇄ Arabic'
    : lang === 'ar'
    ? 'نفس اللغة: إنجليزي ⇄ إنجليزي'
    : 'Same Language: English ⇄ English'}
</span>


                <ArrowRightLeft className="w-3.5 h-3.5 text-teal-400 shrink-0 ms-2" />
              </button>
            </div>

            {/* Quick Medical Phrases Toggle & Grid */}
            <div className="p-2.5 bg-slate-950/60 border-b border-slate-800 shrink-0">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-teal-400" />
                  <span>
                    {lang === 'ar'
                      ? 'عبارات طبية سريعة بنقرة واحدة:'
                      : 'One-Tap Medical Phrases:'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowQuickPhrases(!showQuickPhrases)}
                  className="text-[10px] text-teal-400 hover:underline cursor-pointer"
                >
                  {showQuickPhrases
                    ? lang === 'ar'
                      ? 'إخفاء'
                      : 'Hide'
                    : lang === 'ar'
                    ? 'عرض'
                    : 'Show'}
                </button>
              </div>

              {showQuickPhrases && (
                <div className="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto pe-1">
                  {QUICK_MEDICAL_PHRASES.slice(0, 5).map((phrase) => {
                   const isAr =
  translationDirection === 'ar_to_en' ||
  translationDirection === 'ar_to_ar' ||
  (translationDirection !== 'en_to_ar' && translationDirection !== 'en_to_en' && lang === 'ar');

                    return (
                      <button
                        key={phrase.id}
                        type="button"
                        onClick={() => handleSelectQuickPhrase(phrase)}
                        className="text-start px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-teal-950/80 border border-slate-700/60 hover:border-teal-500/40 text-[11px] text-slate-200 transition-all cursor-pointer truncate"
                        title={isAr ? phrase.textAr : phrase.textEn}
                      >
                        {isAr ? phrase.textAr : phrase.textEn}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Live Chat / Translation Stream Feed */}
            <div className="flex-1 min-h-0 p-3 space-y-3 overflow-y-auto">
              {messages.map((entry) => (
                <div
                  key={entry.id}
                  className={`p-3 rounded-2xl border text-xs space-y-1.5 transition-all ${
                    entry.sender === 'doctor'
                      ? 'bg-teal-950/40 border-teal-500/25 text-slate-200'
                      : 'bg-slate-800/70 border-slate-700 text-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pb-1 border-b border-white/5">
                    <span className="font-bold text-teal-400">
                      {entry.sender === 'doctor'
                        ? doctorName
                        : lang === 'ar'
                        ? 'أنت (المريض)'
                        : 'You (Patient)'}
                    </span>
                    <span className="font-mono-num">{entry.timestamp}</span>
                  </div>

                  <p className="text-slate-100">{entry.originalText}</p>

                  <div className="pt-1 flex items-start justify-between gap-2 border-t border-white/5">
                    <div className="font-semibold text-teal-300 flex items-start gap-1">
                      <Languages className="w-3 h-3 text-teal-400 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">
                        {entry.translatedText}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        playTts(entry.translatedText, entry.targetLang, entry.id)
                      }
                      className="p-1 rounded-md text-teal-400 hover:text-teal-300 hover:bg-white/10 cursor-pointer shrink-0"
                      title={lang === 'ar' ? 'تشغيل الصوت' : 'Play Audio'}
                    >
                      {playingTtsId === entry.id ? (
                        <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ))}

              {/* Real-time listening indicator inside feed */}
              {isListening && currentSpeech && (
                <div className="p-2.5 rounded-xl bg-teal-500/10 border border-teal-500/30 text-xs text-teal-300 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-teal-400 animate-ping" />
                  <span className="italic">"{currentSpeech}..."</span>
                </div>
              )}
            </div>

            {/* Input Form to Type & Instant Translate */}
            <form
              onSubmit={handleSendInput}
              className="p-3 bg-[#0A192F] border-t border-slate-800 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  translationDirection === 'ar_to_en'
                    ? 'اكتب رسالتك بالعربية للترجمة الفورية...'
                    : 'Type in English for instant translation...'
                }
                className="flex-1 bg-slate-950 border border-slate-700 focus:border-teal-400 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 outline-none"
              />
              <button
                type="submit"
                disabled={!inputText.trim()}
                className="p-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-white transition-all cursor-pointer shrink-0 shadow-md"
                title="Send"
              >
                <Send className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
            </form>
          </div>
        </div>
      </RevealUp>
    </div>
  );
};
