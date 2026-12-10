/**
 * High-performance, zero-latency speech synthesis utility for Elite Medical Hospital.
 * Addresses cross-platform edge cases:
 * - Chromium/Edge: Prevents premature GC of utterance (Issue 679437), unfreezes paused queues,
 *   bypasses network voice round-trip delays, and fixes the 15-second speech cutoff bug.
 * - Safari / iOS WebKit: Preserves synchronous user gesture activation without setTimeout drops.
 * - Android (Chrome/Samsung): Handles async voice loading and speech queue reset.
 */

let cachedVoices: SpeechSynthesisVoice[] = [];
const activeUtterances = new Set<SpeechSynthesisUtterance>();
let activeArabicAudio: HTMLAudioElement | null = null;
const activeFetchControllers = new Set<AbortController>();
const activeBlobUrls = new Set<string>();
let keepAliveInterval: any = null;
let speechGeneration = 0;

export interface NeuralArabicVoiceOption {
  id: string;
  shortLabelAr: string;
  shortLabelEn: string;
}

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

// Stop speech synthesis immediately when the document is hidden (user switches tab or minimizes window)
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopSpeech();
    }
  });
}

/**
 * Checks whether SpeechSynthesis is supported in the current environment.
 */
export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window
  );
}

/**
 * Checks if speech synthesis is currently active.
 */
export function isSpeaking(): boolean {
  if (!isSpeechSupported()) return false;
  return window.speechSynthesis.speaking;
}

/**
 * Strips markdown symbols, URLs, code blocks, HTML tags, and emojis
 * to produce fluid, natural speech without audio glitches or delays.
 */
export function cleanTextForSpeech(text: string, lang?: 'ar' | 'en'): string {
  if (!text) return '';
  let cleaned = text
    // 1. Remove fenced code blocks
    .replace(/```[\s\S]*?```/g, '')
    // 2. Remove inline code but retain the inner text
    .replace(/`([^`]+)`/g, '$1')
    // 3. Convert markdown links: [label](url) -> label (must run before raw URL removal)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    // 4. Remove standalone raw URLs
    .replace(/https?:\/\/\S+/gi, '')
    // 5. Remove HTML tags & decode common entities
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    // 6. Clean markdown table formatting
    .replace(/^\s*\|?[-:| ]+\|?\s*$/gm, '')
    .replace(/\|/g, ' ')
    // 7. Remove markdown headers
    .replace(/^#{1,6}\s+/gm, '')
    // 8. Remove strikethrough
    .replace(/~~(.*?)~~/g, '$1')
    // 9. Remove bold and italics
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    // 10. Remove blockquotes and list markers
    .replace(/^[\s>*-]+(?=\S)/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    // 11. Remove special bullet and arrow characters
    .replace(/[•▪▫–—✦★✓✔✕✖➔→←⇄↔]/g, ' ')
    // 12. Remove all emojis, variation selectors, and keycap marks
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/[\uFE00-\uFE0F\u200D\u20E3]/g, '')
    // 13. Remove remaining standalone decorative symbols
    .replace(/[#*~`^_]/g, '');

  // When speaking in English, avoid unspoken Arabic characters or Arabic punctuation
  if (lang === 'en') {
    cleaned = cleaned
      .replace(/[،؛]/g, ', ')
      .replace(/؟/g, '? ')
      .replace(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+/g, ' ');
  } else {
    // Strip decorative Arabic tatweel (kashida) for fluid Arabic pronunciation
    cleaned = cleaned.replace(/ـ+/g, '');
  }

  return cleaned
    // 14. Normalize duplicate punctuation
    .replace(/\.{2,}/g, '.')
    .replace(/!{2,}/g, '!')
    .replace(/\?{2,}/g, '?')
    .replace(/(?:,\s*){2,}/g, ', ')
    // 15. Normalize spaces and whitespace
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

/**
 * Returns all currently available browser voices for the given language,
 * refreshing the voice list directly from speechSynthesis.
 */
export function getVoicesForLang(lang: 'ar' | 'en'): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  loadVoices();
  return cachedVoices.filter((v) => isLangMatch(v, lang));
}

/**
 * Checks whether at least one natural/neural Arabic voice is available.
 */
export function hasNaturalArabicVoice(): boolean {
  const arVoices = getVoicesForLang('ar');
  return arVoices.some((v) => {
    const lowerName = v.name.toLowerCase();
    return (
      lowerName.includes('natural') ||
      lowerName.includes('online') ||
      ARABIC_PRIORITY_KEYWORDS.some((kw) => lowerName.includes(kw))
    );
  });
}

/**
 * Gets the best available voice for the target language, preferring local, zero-latency voices
 * or an explicitly selected voiceURI.
 */
export function getBestVoice(
  lang: 'ar' | 'en',
  preferredVoiceURI?: string
): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;

  // Always refresh voices at speak-time because browsers populate getVoices() asynchronously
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

  // Known high-performance/natural voice names for English
  const highQualityEnNames = [
    'jenny',
    'guy',
    'aria',
    'david',
    'zira',
    'mark',
    'samantha',
    'daniel',
    'alex',
    'karen',
    'google us english',
    'google uk english',
  ];

  // 1a. Arabic voices in strict priority order + diagnostic logging
  if (lang === 'ar') {
    const arVoices = cachedVoices.filter(matchesLang);
    console.log(
      '[Elite Arabic TTS] All voices:',
      cachedVoices.map((v) => `${v.name} (${v.lang})`)
    );
    console.log(
      '[Elite Arabic TTS] Arabic voices:',
      arVoices.map((v) => `${v.name} (${v.lang})`)
    );

    for (const keyword of ARABIC_PRIORITY_KEYWORDS) {
      const match = arVoices.find((v) =>
        v.name.toLowerCase().includes(keyword)
      );
      if (match) {
        console.log('[Elite Arabic TTS] Selected priority voice:', match.name, match.lang);
        return match;
      }
    }

    const naturalAr = arVoices.find((v) =>
      v.name.toLowerCase().includes('natural')
    );
    if (naturalAr) {
      console.log('[Elite Arabic TTS] Selected natural Arabic voice:', naturalAr.name, naturalAr.lang);
      return naturalAr;
    }

    if (arVoices.length > 0) {
      console.log('[Elite Arabic TTS] Selected fallback Arabic voice:', arVoices[0].name, arVoices[0].lang);
      return arVoices[0];
    }
  }

  // 1b. Local voice matching language (and natural en-US/en-GB first for English)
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

  // 2. High-quality natural voice matching name keywords
  const naturalVoice = cachedVoices.find((v) => {
    if (!matchesLang(v)) return false;
    const lowerName = v.name.toLowerCase();
    return highQualityEnNames.some((n) => lowerName.includes(n));
  });
  if (naturalVoice) return naturalVoice;

  // 3. Preferred English locale (en-US / en-GB) before any other en-* variant
  if (lang === 'en') {
    const preferredEn = cachedVoices.find(isPreferredEnglishLocale);
    if (preferredEn) return preferredEn;
  }

  // 4. Any voice matching language code (e.g. ar-SA, ar-EG, en-US, en-GB)
  const anyLangVoice = cachedVoices.find(matchesLang);
  if (anyLangVoice) return anyLangVoice;

  // 5. Voice whose name explicitly mentions the target language (excluding opposite language)
  const nameVoice = cachedVoices.find((v) => {
    const lowerName = v.name.toLowerCase();
    const vLang = (v.lang || '').toLowerCase().replace(/_/g, '-');
    if (lang === 'en' && vLang.startsWith('ar')) return false;
    if (lang === 'ar' && vLang.startsWith('en')) return false;
    return lang === 'ar'
      ? lowerName.includes('arabic') || lowerName.includes('عربي')
      : lowerName.includes('english');
  });
  if (nameVoice) return nameVoice;

  // Return null if no voice matches target language so the browser respects utterance.lang
  return null;
}

/**
 * Groups sentences into cohesive chunks (<= maxLen chars) so SpeechSynthesis
 * plays smoothly without jarring gaps between short sentences while staying
 * safely under Chromium's ~15s single-utterance cutoff.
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
    // Split oversized sentences by comma/semicolon first, then by word boundaries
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

/**
 * Checks whether the browser has a suitable voice loaded for the target language.
 * Returns true if voices haven't finished loading yet (empty list) so the browser
 * can still attempt native lang matching, or true when a matching voice exists.
 */
export function hasSuitableVoice(lang: 'ar' | 'en'): boolean {
  if (!isSpeechSupported()) return false;
  if (cachedVoices.length === 0) {
    loadVoices();
  }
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
  if (lang === 'en' && cachedVoices.length > 0 && !bestVoice) {
    options?.onError?.(new Error('VOICE_UNAVAILABLE_EN'));
    return;
  }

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

      // Retain reference to prevent Chromium GC mid-utterance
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

function splitArabicIntoShortChunks(
  text: string,
  minWords = 8,
  maxWords = 14
): string[] {
  if (!text) return [];
  const rawClauses = text
    .split(/(?<=[.!?؟؛،,:\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const normalizedClauses: string[] = [];
  for (const clause of rawClauses) {
    const words = clause.split(/\s+/).filter(Boolean);
    if (words.length <= maxWords) {
      normalizedClauses.push(words.join(' '));
    } else {
      const targetSliceSize = 11;
      for (let i = 0; i < words.length; i += targetSliceSize) {
        normalizedClauses.push(words.slice(i, i + targetSliceSize).join(' '));
      }
    }
  }

  const chunks: string[] = [];
  let bufferWords: string[] = [];

  for (const clause of normalizedClauses) {
    const words = clause.split(/\s+/).filter(Boolean);
    if (bufferWords.length === 0) {
      bufferWords = words;
    } else if (
      bufferWords.length < minWords &&
      bufferWords.length + words.length <= maxWords
    ) {
      bufferWords = bufferWords.concat(words);
    } else {
      chunks.push(bufferWords.join(' '));
      bufferWords = words;
    }
  }

  if (bufferWords.length > 0) {
    chunks.push(bufferWords.join(' '));
  }

  return chunks;
}

async function fetchArabicChunkBlobUrl(
  chunkText: string,
  voiceId: string,
  timeoutMs = 6000
): Promise<string> {
  const controller = new AbortController();
  activeFetchControllers.add(controller);
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const url = `/api/tts/arabic?text=${encodeURIComponent(chunkText)}&voice=${encodeURIComponent(
      voiceId
    )}`;
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      let detail = `HTTP ${response.status}`;
      try {
        const errJson = await response.json();
        if (errJson?.error) detail += ` (${errJson.error})`;
      } catch {
        // ignore non-json
      }
      throw new Error(detail);
    }
    const blob = await response.blob();
    if (!blob || blob.size === 0) {
      throw new Error('EMPTY_AUDIO_BLOB');
    }
    const blobUrl = URL.createObjectURL(blob);
    activeBlobUrls.add(blobUrl);
    return blobUrl;
  } catch (err) {
    if (timedOut) {
      throw new Error(`TIMEOUT_${timeoutMs}MS`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
    activeFetchControllers.delete(controller);
  }
}

export type ArabicVoiceStatus = {
  mode: 'loading' | 'neural' | 'fallback';
  voiceLabel: string;
  reason?: string;
};

function speakArabicNeural(
  chunks: string[],
  currentGen: number,
  options?: {
    neuralVoice?: string;
    rate?: number;
    pitch?: number;
    voiceURI?: string;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (err?: any) => void;
    onVoiceStatus?: (status: ArabicVoiceStatus) => void;
  }
): void {
  const voiceOption =
    ARABIC_NEURAL_VOICES.find((v) => v.id === options?.neuralVoice) ??
    ARABIC_NEURAL_VOICES[0];

  let hasStarted = false;
  const prefetchMap = new Map<number, Promise<string>>();

  const getOrFetchChunk = (index: number): Promise<string> => {
    const existing = prefetchMap.get(index);
    if (existing) return existing;
    const promise = fetchArabicChunkBlobUrl(chunks[index], voiceOption.id, 6000);
    prefetchMap.set(index, promise);
    return promise;
  };

  const prefetchNext = (nextIndex: number) => {
    if (nextIndex >= chunks.length || currentGen !== speechGeneration) return;
    if (!prefetchMap.has(nextIndex)) {
      const p = fetchArabicChunkBlobUrl(chunks[nextIndex], voiceOption.id, 6000);
      p.catch(() => {
        // Handled when playChunk reaches nextIndex
      });
      prefetchMap.set(nextIndex, p);
    }
  };

  const fallbackToBrowser = (fromIndex: number, err?: unknown) => {
    if (currentGen !== speechGeneration) return;
    const rawReason = err instanceof Error ? err.message : String(err || 'UNKNOWN_ERROR');
    console.error('[Elite Arabic TTS] Cloud neural TTS failed, falling back to browser speechSynthesis:', {
      voice: voiceOption.id,
      chunkIndex: fromIndex,
      reason: rawReason,
    });
    const friendlyReason = rawReason.startsWith('TIMEOUT_')
      ? 'انتهت مهلة الاتصال بالخادم الصوتي'
      : rawReason.includes('HTTP')
      ? `خطأ من الخادم الصوتي (${rawReason})`
      : 'تعذر تشغيل الصوت السحابي';

    activeArabicAudio = null;
    prefetchMap.clear();
    options?.onVoiceStatus?.({
      mode: 'fallback',
      voiceLabel: `صوت المتصفح الاحتياطي (${friendlyReason})`,
      reason: rawReason,
    });
    speakWithBrowserSynthesis(chunks.slice(fromIndex), 'ar', currentGen, options);
  };

  const playChunk = async (index: number) => {
    if (currentGen !== speechGeneration) return;
    if (index >= chunks.length) {
      activeArabicAudio = null;
      prefetchMap.clear();
      options?.onEnd?.();
      return;
    }

    if (index === 0 && !hasStarted) {
      options?.onVoiceStatus?.({
        mode: 'loading',
        voiceLabel: `جاري تحميل الصوت (${voiceOption.shortLabelAr})...`,
      });
    }

    let blobUrl: string;
    try {
      blobUrl = await getOrFetchChunk(index);
    } catch (fetchErr) {
      if (fetchErr instanceof DOMException && fetchErr.name === 'AbortError' && currentGen !== speechGeneration) {
        return;
      }
      fallbackToBrowser(index, fetchErr);
      return;
    }

    if (currentGen !== speechGeneration) {
      URL.revokeObjectURL(blobUrl);
      activeBlobUrls.delete(blobUrl);
      return;
    }

    // Immediately prefetch the next sentence in the background while playing this one
    prefetchNext(index + 1);

    const audio = new Audio(blobUrl);
    activeArabicAudio = audio;

    const cleanupBlob = () => {
      if (activeBlobUrls.has(blobUrl)) {
        URL.revokeObjectURL(blobUrl);
        activeBlobUrls.delete(blobUrl);
      }
    };

    audio.onplay = () => {
      if (currentGen !== speechGeneration) {
        audio.pause();
        cleanupBlob();
        return;
      }
      if (!hasStarted) {
        hasStarted = true;
        options?.onVoiceStatus?.({
          mode: 'neural',
          voiceLabel: `صوت طبيعي: ${voiceOption.shortLabelAr}`,
        });
        options?.onStart?.();
      }
    };

    audio.onended = () => {
      cleanupBlob();
      if (currentGen !== speechGeneration) return;
      playChunk(index + 1);
    };

    audio.onerror = () => {
      cleanupBlob();
      fallbackToBrowser(index, new Error('AUDIO_ELEMENT_ERROR'));
    };

    audio.play().catch((playErr) => {
      cleanupBlob();
      fallbackToBrowser(index, playErr);
    });
  };

  // Start immediately with the first short sentence
  void playChunk(0);
}

/**
 * Speaks text immediately with zero latency.
 * - For Arabic: uses Neural Cloud TTS via /api/tts/arabic (first-chunk first + background prefetch + 6s timeout).
 * - For English: uses the existing optimized SpeechSynthesis path.
 * Returns a cancellation function.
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
  // 1. Instantly cancel any prior speech (both Audio, pending fetches, and SpeechSynthesis)
  stopSpeech();
  const currentGen = ++speechGeneration;

  const cleaned = cleanTextForSpeech(rawText, lang);
  const chunks =
    lang === 'ar'
      ? splitArabicIntoShortChunks(cleaned, 8, 14)
      : splitIntoSpeechChunks(cleaned, 260);
  if (chunks.length === 0) {
    options?.onEnd?.();
    return () => {};
  }

  if (lang === 'ar') {
    speakArabicNeural(chunks, currentGen, options);
    return () => {
      stopSpeech();
    };
  }

  speakWithBrowserSynthesis(chunks, 'en', currentGen, options);

  return () => {
    stopSpeech();
  };
}

/**
 * Pauses current speech playback if active.
 */
export function pauseSpeech(): void {
  if (isSpeechSupported() && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
    try {
      window.speechSynthesis.pause();
    } catch {
      // ignore
    }
  }
}

/**
 * Resumes speech playback if paused.
 */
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
 * Immediately cancels all ongoing speech and cleans up all state and keep-alive timers.
 */
export function stopSpeech(): void {
  speechGeneration++;
  stopKeepAlive();
  activeFetchControllers.forEach((controller) => {
    try {
      controller.abort();
    } catch {
      // ignore
    }
  });
  activeFetchControllers.clear();
  if (activeArabicAudio) {
    try {
      activeArabicAudio.onplay = null;
      activeArabicAudio.onended = null;
      activeArabicAudio.onerror = null;
      activeArabicAudio.pause();
      activeArabicAudio.src = '';
    } catch {
      // ignore
    }
    activeArabicAudio = null;
  }
  activeBlobUrls.forEach((blobUrl) => {
    try {
      URL.revokeObjectURL(blobUrl);
    } catch {
      // ignore
    }
  });
  activeBlobUrls.clear();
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
