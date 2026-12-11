/**
 * Speech synthesis utility for Elite Medical Hospital.
 *
 * IMPORTANT (Android / Capacitor WebView):
 * This module relies ONLY on the browser's built-in Web Speech API
 * (window.speechSynthesis). It does NOT call any backend endpoint
 * (no /api/tts/arabic), because the Android APK ships without an
 * Express server. Both Arabic and English use the device voices.
 *
 * Cross-platform edge cases handled:
 * - Chromium: prevents premature GC of utterances, unfreezes paused queues,
 *   fixes the ~15s single-utterance cutoff by chunking text.
 * - Android (Chrome/Samsung/System WebView): async voice loading,
 *   queue reset on stop, fallback to utterance.lang when no matching voice.
 * - Autoplay policy: speechSynthesis.speak() must be called from a user gesture;
 *   callers trigger speech on tap/click, so this is safe.
 */

let cachedVoices: SpeechSynthesisVoice[] = [];
const activeUtterances = new Set<SpeechSynthesisUtterance>();
let keepAliveInterval: any = null;
let speechGeneration = 0;

export interface NeuralArabicVoiceOption {
  id: string;
  shortLabelAr: string;
  shortLabelEn: string;
}

// Kept for API compatibility with callers that render a voice picker.
// These are treated as *preferred* voice names; if the device has a matching
// speechSynthesis voice it will be used, otherwise native ar-* fallback applies.
export const ARABIC_NEURAL_VOICES: NeuralArabicVoiceOption[] = [
  { id: 'ar-SA-ZariyahNeural', shortLabelAr: 'زارية', shortLabelEn: 'Zariyah (Saudi)' },
  { id: 'ar-EG-SalmaNeural', shortLabelAr: 'سلمى', shortLabelEn: 'Salma (Egyptian)' },
  { id: 'ar-SA-HamedNeural', shortLabelAr: 'حامد', shortLabelEn: 'Hamed (Saudi)' },
  { id: 'ar-EG-ShakirNeural', shortLabelAr: 'شاكر', shortLabelEn: 'Shakir (Egyptian)' },
];

const loadVoices = () => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const list = window.speechSynthesis.getVoices();
    if (list && list.length > 0) {
      cachedVoices = list;
    }
  } catch {
    cachedVoices = [];
  }
};

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
  if (window.speechSynthesis.addEventListener) {
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
  }
}

// Stop speech synthesis immediately when the document is hidden.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopSpeech();
    }
  });
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window
  );
}

export function isSpeaking(): boolean {
  if (!isSpeechSupported()) return false;
  return window.speechSynthesis.speaking;
}

/**
 * Strips markdown, URLs, code blocks, HTML tags, and emojis for fluid speech.
 */
export function cleanTextForSpeech(text: string, lang?: 'ar' | 'en'): string {
  if (!text) return '';
  let cleaned = text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/^\s*\|?[-:| ]+\|?\s*$/gm, '')
    .replace(/\|/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/^[\s>*-]+(?=\S)/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/[•▪▫–—✦★✓✔✕✖➔→←⇄↔]/g, ' ')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[\uFE00-\uFE0F\u200D\u20E3]/g, '')
    .replace(/[#*~`^_]/g, '');

  if (lang === 'en') {
    cleaned = cleaned
      .replace(/[،؛]/g, ', ')
      .replace(/؟/g, '? ')
      .replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+/g, ' ');
  } else {
    cleaned = cleaned.replace(/ـ+/g, '');
  }

  return cleaned
    .replace(/\.{2,}/g, '.')
    .replace(/!{2,}/g, '!')
    .replace(/\?{2,}/g, '?')
    .replace(/(?:,\s*){2,}/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

const ARABIC_PRIORITY_KEYWORDS = [
  'salma',
  'zariyah',
  'hamed',
  'shakira',
  'shakir',
  'laila',
  'mariam',
  'google العربية',
  'google arabic',
];

function isLangMatch(voice: SpeechSynthesisVoice, lang: 'ar' | 'en'): boolean {
  const langPrefix = lang === 'ar' ? 'ar' : 'en';
  const vLang = (voice.lang || '').toLowerCase().replace(/_/g, '-');
  return vLang === langPrefix || vLang.startsWith(`${langPrefix}-`);
}

export function getVoicesForLang(lang: 'ar' | 'en'): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  loadVoices();
  return cachedVoices.filter((v) => isLangMatch(v, lang));
}

export function hasNaturalArabicVoice(): boolean {
  const arVoices = getVoicesForLang('ar');
  return arVoices.length > 0;
}

export type VoiceAvailability = 'unsupported' | 'unknown' | 'missing' | 'available';

/**
 * Reports whether a usable voice exists for the given language.
 * - 'unsupported': the WebView has no speechSynthesis at all.
 * - 'unknown': voices have not finished loading yet (Android loads them async),
 *   so callers should still attempt playback.
 * - 'missing': voices are loaded but none matches the language (e.g. no Arabic
 *   speech pack installed on the device).
 * - 'available': a matching voice was found.
 */
export function getVoiceAvailability(lang: 'ar' | 'en'): VoiceAvailability {
  if (!isSpeechSupported()) return 'unsupported';
  if (cachedVoices.length === 0) {
    loadVoices();
  }
  if (cachedVoices.length === 0) return 'unknown';
  return getVoicesForLang(lang).length > 0 ? 'available' : 'missing';
}

/**
 * Picks the best available voice for the target language, preferring a
 * specific voiceURI if the caller provided one that exists on the device.
 */
export function getBestVoice(
  lang: 'ar' | 'en',
  preferredVoiceURI?: string
): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  loadVoices();

  const matchesLang = (v: SpeechSynthesisVoice) => isLangMatch(v, lang);

  if (preferredVoiceURI) {
    const manualVoice = cachedVoices.find(
      (v) => v.voiceURI === preferredVoiceURI && matchesLang(v)
    );
    if (manualVoice) return manualVoice;
  }

  const isPreferredEnglishLocale = (v: SpeechSynthesisVoice) => {
    const vLang = (v.lang || '').toLowerCase().replace(/_/g, '-');
    return vLang === 'en-us' || vLang === 'en-gb';
  };

  const highQualityEnNames = [
    'jenny', 'guy', 'aria', 'david', 'zira', 'mark', 'samantha',
    'daniel', 'alex', 'karen', 'google us english', 'google uk english',
  ];

  // 1. Arabic voices in priority order
  if (lang === 'ar') {
    const arVoices = cachedVoices.filter(matchesLang);
    for (const keyword of ARABIC_PRIORITY_KEYWORDS) {
      const match = arVoices.find((v) =>
        v.name.toLowerCase().includes(keyword)
      );
      if (match) return match;
    }
    const naturalAr = arVoices.find((v) =>
      v.name.toLowerCase().includes('natural')
    );
    if (naturalAr) return naturalAr;
    if (arVoices.length > 0) return arVoices[0];
  }

  // 2. High-quality local English voices
  if (lang === 'en') {
    const preferredNaturalLocalEn = cachedVoices.find((v) => {
      if (!isPreferredEnglishLocale(v)) return false;
      const lowerName = v.name.toLowerCase();
      return (
        (v.localService === true ||
          lowerName.includes('microsoft') ||
          lowerName.includes('apple') ||
          lowerName.includes('google')) &&
        highQualityEnNames.some((n) => lowerName.includes(n))
      );
    });
    if (preferredNaturalLocalEn) return preferredNaturalLocalEn;

    const preferredLocalEn = cachedVoices.find(
      (v) =>
        isPreferredEnglishLocale(v) &&
        (v.localService === true ||
          v.name.toLowerCase().includes('microsoft') ||
          v.name.toLowerCase().includes('apple') ||
          v.name.toLowerCase().includes('google'))
    );
    if (preferredLocalEn) return preferredLocalEn;
  }

  const localVoice = cachedVoices.find(
    (v) =>
      matchesLang(v) &&
      (v.localService === true ||
        v.name.toLowerCase().includes('microsoft') ||
        v.name.toLowerCase().includes('apple'))
  );
  if (localVoice) return localVoice;

  const naturalVoice = cachedVoices.find((v) => {
    if (!matchesLang(v)) return false;
    const lowerName = v.name.toLowerCase();
    return highQualityEnNames.some((n) => lowerName.includes(n));
  });
  if (naturalVoice) return naturalVoice;

  if (lang === 'en') {
    const preferredEn = cachedVoices.find(isPreferredEnglishLocale);
    if (preferredEn) return preferredEn;
  }

  const anyLangVoice = cachedVoices.find(matchesLang);
  if (anyLangVoice) return anyLangVoice;

  return null;
}

/**
 * Splits text into cohesive chunks (<= maxLen chars) so SpeechSynthesis
 * plays smoothly and stays under Chromium's ~15s single-utterance cutoff.
 */
export function splitIntoSpeechChunks(text: string, maxLen = 260): string[] {
  if (!text) return [];
  const rawSentences = text
    .split(/(?<=[.!?؟؛\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let buffer = '';

  const flushBuffer = () => {
    if (buffer.trim()) {
      chunks.push(buffer.trim());
      buffer = '';
    }
  };

  const pushWrapped = (segment: string) => {
    if (segment.length <= maxLen) {
      if ((buffer ? `${buffer} ${segment}` : segment).length <= maxLen) {
        buffer = buffer ? `${buffer} ${segment}` : segment;
      } else {
        flushBuffer();
        buffer = segment;
      }
      return;
    }
    flushBuffer();
    const subParts = segment.split(/(?<=[,،:])\s+/).filter(Boolean);
    let current = '';
    for (const part of subParts) {
      if (part.length > maxLen) {
        if (current) {
          chunks.push(current.trim());
          current = '';
        }
        const words = part.split(/\s+/);
        let wordLine = '';
        for (const w of words) {
          if ((wordLine ? `${wordLine} ${w}` : w).length > maxLen) {
            if (wordLine) chunks.push(wordLine);
            wordLine = w;
          } else {
            wordLine = wordLine ? `${wordLine} ${w}` : w;
          }
        }
        if (wordLine) chunks.push(wordLine);
      } else if ((current ? `${current} ${part}` : part).length > maxLen) {
        if (current) chunks.push(current.trim());
        current = part;
      } else {
        current = current ? `${current} ${part}` : part;
      }
    }
    if (current.trim()) chunks.push(current.trim());
  };

  for (const sentence of rawSentences) {
    pushWrapped(sentence);
  }
  flushBuffer();

  return chunks;
}

const stopKeepAlive = () => {
  if (keepAliveInterval) {
    clearInterval(keepAliveInterval);
    keepAliveInterval = null;
  }
};

export function hasSuitableVoice(lang: 'ar' | 'en'): boolean {
  if (!isSpeechSupported()) return false;
  if (cachedVoices.length === 0) {
    loadVoices();
  }
  // If voices haven't loaded yet, the browser will still attempt native
  // lang matching — so return true and let it try.
  if (cachedVoices.length === 0) return true;
  return getBestVoice(lang) !== null;
}

function speakWithBrowserSynthesis(
  chunks: string[],
  lang: 'ar' | 'en',
  currentGen: number,
  options?: {
    rate?: number;
    pitch?: number;
    voiceURI?: string;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (err?: any) => void;
  }
): void {
  if (!isSpeechSupported()) {
    options?.onError?.(new Error('SpeechSynthesis not supported'));
    return;
  }

  const bestVoice = getBestVoice(lang, options?.voiceURI);

  const resolvedLang = bestVoice?.lang || (lang === 'ar' ? 'ar-SA' : 'en-US');
  const resolvedRate = options?.rate ?? (lang === 'ar' ? 0.94 : 1.0);
  const resolvedPitch = options?.pitch ?? (lang === 'ar' ? 1.02 : 1.0);

  let hasStarted = false;
  let completedChunks = 0;

  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }

    chunks.forEach((chunkText, index) => {
      const utterance = new SpeechSynthesisUtterance(chunkText);
      utterance.lang = resolvedLang;
      utterance.rate = resolvedRate;
      utterance.pitch = resolvedPitch;
      if (bestVoice) {
        utterance.voice = bestVoice;
      }

      activeUtterances.add(utterance);

      utterance.onstart = () => {
        if (currentGen !== speechGeneration) return;
        if (!hasStarted) {
          hasStarted = true;
          options?.onStart?.();
        }
      };

      const handleFinishChunk = () => {
        activeUtterances.delete(utterance);
        if (currentGen !== speechGeneration) return;
        completedChunks += 1;
        if (completedChunks >= chunks.length) {
          options?.onEnd?.();
        }
      };

      utterance.onend = handleFinishChunk;

      utterance.onerror = (e) => {
        activeUtterances.delete(utterance);
        if (currentGen !== speechGeneration) return;
        if (e.error === 'interrupted' || e.error === 'canceled') {
          if (index === chunks.length - 1) {
            options?.onEnd?.();
          }
          return;
        }
        stopSpeech();
        options?.onError?.(e);
      };

      window.speechSynthesis.speak(utterance);
    });
  } catch (err) {
    if (currentGen === speechGeneration) {
      options?.onError?.(err);
    }
  }
}

export type ArabicVoiceStatus = {
  mode: 'loading' | 'neural' | 'fallback';
  voiceLabel: string;
  reason?: string;
};

/**
 * Speaks text using the device/browser speech synthesis engine.
 * - Both Arabic and English use window.speechSynthesis (no backend server).
 * - Returns a cancellation function.
 * - Maintains the public signature (neuralVoice, onVoiceStatus) for callers;
 *   onVoiceStatus reports 'neural' when a matching voice is found and 'fallback'
 *   when only default lang matching is used.
 */
export function speakInstantly(
  rawText: string,
  lang: 'ar' | 'en',
  options?: {
    rate?: number;
    pitch?: number;
    voiceURI?: string;
    neuralVoice?: string;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (err?: any) => void;
    onVoiceStatus?: (status: ArabicVoiceStatus) => void;
  }
): () => void {
  stopSpeech();
  const currentGen = ++speechGeneration;

  const cleaned = cleanTextForSpeech(rawText, lang);
  const chunks = splitIntoSpeechChunks(cleaned, lang === 'ar' ? 180 : 260);
  if (chunks.length === 0) {
    options?.onEnd?.();
    return () => {};
  }

  // Resolve a preferred voiceURI from the caller's neuralVoice hint if possible.
  let preferredVoiceURI = options?.voiceURI;
  if (!preferredVoiceURI && options?.neuralVoice) {
    const hint = ARABIC_NEURAL_VOICES.find((v) => v.id === options?.neuralVoice);
    if (hint) {
      const match = getBestVoice(lang, hint.id);
      if (match) preferredVoiceURI = match.voiceURI;
    }
  }

  const chosen = getBestVoice(lang, preferredVoiceURI);
  const voiceLabel = chosen
    ? chosen.name
    : lang === 'ar'
      ? 'صوت الجهاز الافتراضي'
      : 'Default device voice';

  options?.onVoiceStatus?.({
    mode: chosen ? 'neural' : 'fallback',
    voiceLabel,
  });

  speakWithBrowserSynthesis(chunks, lang, currentGen, {
    rate: options?.rate,
    pitch: options?.pitch,
    voiceURI: preferredVoiceURI,
    onStart: options?.onStart,
    onEnd: options?.onEnd,
    onError: options?.onError,
  });

  return () => {
    stopSpeech();
  };
}

export function pauseSpeech(): void {
  if (isSpeechSupported() && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
    try {
      window.speechSynthesis.pause();
    } catch {
      // ignore
    }
  }
}

export function resumeSpeech(): void {
  if (isSpeechSupported() && window.speechSynthesis.paused) {
    try {
      window.speechSynthesis.resume();
    } catch {
      // ignore
    }
  }
}

/**
 * Cancels all ongoing speech and cleans up state and keep-alive timers.
 */
export function stopSpeech(): void {
  speechGeneration++;
  stopKeepAlive();
  activeUtterances.forEach((utt) => {
    utt.onstart = null;
    utt.onend = null;
    utt.onerror = null;
  });
  activeUtterances.clear();
  if (isSpeechSupported()) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {
      // ignore
    }
  }
}
