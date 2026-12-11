import React, { useEffect, useRef, useState } from 'react';
import { FastForward, Globe, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';

interface IntroSplashScreenProps {
  onComplete: () => void;
  durationSeconds?: number;
}

const getPreferredIntroVideoSrc = (_lang: 'ar' | 'en') => '/intro.mp4';

export const IntroSplashScreen: React.FC<IntroSplashScreenProps> = ({
  onComplete,
  durationSeconds = 12,
}) => {
  const { lang, dir, toggleLang, t, formatNumber } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const completedRef = useRef<boolean>(false);

  const [effectiveDuration, setEffectiveDuration] = useState<number>(durationSeconds);
  const [timeLeft, setTimeLeft] = useState<number>(durationSeconds);
  const [progress, setProgress] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isExiting, setIsExiting] = useState<boolean>(false);
  const [restartNonce, setRestartNonce] = useState<number>(0);
  const [videoFailed, setVideoFailed] = useState<boolean>(false);
  const [videoSrc, setVideoSrc] = useState<string>(() =>
    getPreferredIntroVideoSrc(lang)
  );

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const handleTriggerComplete = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsExiting(true);
    const video = videoRef.current;
    if (video) {
      video.pause();
    }
    setTimeout(() => {
      onComplete();
    }, prefersReducedMotion ? 50 : 450);
  };

  // Sync video source and restart from 00:00 whenever language changes
  useEffect(() => {
    setVideoSrc(getPreferredIntroVideoSrc(lang));
    setProgress(0);
    setTimeLeft(effectiveDuration);
    const video = videoRef.current;
    if (video) {
      try {
        video.currentTime = 0;
      } catch {
        // ignore if metadata not loaded yet
      }
    }
  }, [lang, restartNonce]);

  // Reload and play video safely whenever videoSrc or restartNonce changes
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = isMuted;
    video.volume = isMuted ? 0 : 1.0;

    if (prefersReducedMotion) {
      video.pause();
    } else {
      try {
        video.currentTime = 0;
      } catch {
        // ignore
      }
      video.load();
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Android WebView / mobile browsers block unmuted autoplay before a
          // user gesture. Fall back silently to muted playback; the user can
          // unmute instantly with the prominent sound button.
          const vid = videoRef.current;
          if (!vid || completedRef.current) return;
          setIsMuted(true);
          vid.muted = true;
          vid.volume = 0;
          vid.play().catch(() => {});
        });
      }
    }
  }, [videoSrc, restartNonce, prefersReducedMotion]);

  // Keep mute state synced without restarting the video
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = isMuted;
    video.volume = isMuted ? 0 : 1.0;
  }, [isMuted]);

  // Sync countdown timer with actual video playback (or fallback timer if reduced-motion/video error)
  // Resets completely whenever lang or restartNonce changes
  useEffect(() => {
    const startTime = Date.now();
    const fallbackTotalMs = effectiveDuration * 1000;

    const interval = setInterval(() => {
      if (completedRef.current) {
        clearInterval(interval);
        return;
      }

      const video = videoRef.current;
      const hasLiveVideo =
        !prefersReducedMotion &&
        !videoFailed &&
        video &&
        Number.isFinite(video.duration) &&
        video.duration > 0;

      if (hasLiveVideo && video) {
        const dur = video.duration;
        const cur = video.currentTime;
        const remaining = Math.max(0, Math.ceil(dur - cur));
        const pct = Math.min(100, (cur / dur) * 100);
        setTimeLeft(remaining);
        setProgress(pct);
        return;
      }

      // Fallback timer when reduced-motion is active or video metadata isn't available yet
      const elapsed = Date.now() - startTime;
      const remainingSeconds = Math.max(0, Math.ceil((fallbackTotalMs - elapsed) / 1000));
      const currentProgress = Math.min(100, (elapsed / fallbackTotalMs) * 100);

      setTimeLeft(remainingSeconds);
      setProgress(currentProgress);

      if (elapsed >= fallbackTotalMs && (prefersReducedMotion || videoFailed)) {
        clearInterval(interval);
        handleTriggerComplete();
      }
    }, 100);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleTriggerComplete();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearInterval(interval);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [lang, restartNonce, effectiveDuration, prefersReducedMotion, videoFailed]);

  const toggleSound = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    const video = videoRef.current;
    if (video) {
      video.muted = nextMuted;
      video.volume = nextMuted ? 0 : 1.0;
      if (!nextMuted && !prefersReducedMotion) {
        video.play().catch(() => {});
      }
    }
  };

  const handleLanguageSwitch = (e: React.MouseEvent) => {
    e.stopPropagation();
    setProgress(0);
    setTimeLeft(effectiveDuration);
    setRestartNonce((n) => n + 1);
    toggleLang();
  };

  const handleVideoError = () => {
    if (videoSrc !== '/intro.mp4') {
      setVideoSrc('/intro.mp4');
    } else {
      setVideoFailed(true);
    }
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (video && Number.isFinite(video.duration) && video.duration > 0) {
      const actualSec = Math.ceil(video.duration);
      setEffectiveDuration(actualSec);
      setTimeLeft(actualSec);
      setProgress(0);
    }
  };

  const handleVideoEnded = () => {
    setTimeLeft(0);
    setProgress(100);
    setTimeout(() => {
      handleTriggerComplete();
    }, 450);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('intro.ariaLabel')}
      dir={dir}
      className={`fixed inset-0 z-[100] bg-black text-white flex flex-col justify-between overflow-hidden select-none transition-opacity duration-500 motion-reduce:transition-none ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Background Fullscreen Video */}
      <div className="absolute inset-0 w-full h-full overflow-hidden bg-black">
        <video
          key={`${lang}-${restartNonce}-${videoSrc}`}
          ref={videoRef}
          src={videoSrc}
          autoPlay={!prefersReducedMotion}
          playsInline
          muted={isMuted}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={handleVideoEnded}
          onError={handleVideoError}
          className="w-full h-full object-contain object-center"
        >
          <track
            kind="captions"
            src={lang === 'en' ? '/videos/intro-en.vtt' : '/videos/intro-ar.vtt'}
            srcLang={lang}
            label={lang === 'en' ? 'English' : 'العربية'}
            default
          />
        </video>
        {/* Subtle cinematic gradient vignette overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/70 pointer-events-none" />
      </div>

      {/* Top Header Bar */}
      <header className="relative z-10 px-4 sm:px-6 pb-4 sm:pb-6 pt-[calc(1rem+var(--safe-top))] flex items-center justify-between gap-4">
        {/* Hospital Branding */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 overflow-hidden shadow-lg p-0.5 shrink-0">
            <img
              src="/images/logo.jpg"
              alt={t('intro.hospitalName')}
              className="w-full h-full object-cover object-[50%_24%] scale-[1.55] rounded-lg"
            />
          </div>
          <div className="hidden sm:block">
            <div className="text-xs font-bold text-teal-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span>{t('intro.hospitalName')}</span>
            </div>
            <div className="text-[11px] text-slate-300">
              {t('intro.tagline')}
            </div>
          </div>
        </div>

        {/* Top Controls: Language Toggle, Sound Toggle & Skip Button */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language Toggle */}
          <button
            type="button"
            onClick={handleLanguageSwitch}
            aria-label={t('nav.languageToggle')}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl bg-black/45 hover:bg-black/65 active:scale-95 text-white/90 hover:text-white text-xs font-semibold backdrop-blur-md border border-white/15 transition-all motion-reduce:transition-none cursor-pointer shadow-lg"
          >
            <Globe className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>{lang === 'ar' ? 'EN' : 'AR'}</span>
          </button>

          {/* Audio Toggle Button — prominent, comfortable 44px touch target */}
          <button
            type="button"
            onClick={toggleSound}
            aria-label={isMuted ? t('intro.unmuteAria') : t('intro.muteAria')}
            className={`relative inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] min-w-[44px] rounded-xl backdrop-blur-md border-2 shadow-xl transition-all motion-reduce:transition-none cursor-pointer active:scale-95 ${
              isMuted
                ? 'bg-amber-500/25 hover:bg-amber-500/40 border-amber-300/70 text-amber-100'
                : 'bg-emerald-500/25 hover:bg-emerald-500/40 border-emerald-300/70 text-emerald-100'
            }`}
          >
            {isMuted ? (
              <>
                <VolumeX className="w-5 h-5 shrink-0" />
                <span className="text-[11px] sm:text-xs font-bold">
                  {t('intro.unmuteAria')}
                </span>
              </>
            ) : (
              <>
                <Volume2 className="w-5 h-5 shrink-0" />
                <span className="hidden sm:inline text-xs font-bold">
                  {t('intro.audioOnLabel')}
                </span>
              </>
            )}
          </button>

          {/* Skip Button with Counter */}
          <button
            type="button"
            onClick={handleTriggerComplete}
            className="inline-flex items-center gap-2 px-4 py-2 sm:px-5 sm:py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-teal-500 to-sky-600 hover:from-teal-400 hover:to-sky-500 active:scale-95 text-white text-xs sm:text-sm font-bold shadow-xl border border-white/20 transition-all motion-reduce:transition-none cursor-pointer hover:shadow-teal-500/25"
          >
            <span>
              {t('intro.skipBtn')} ({formatNumber(timeLeft)}{t('intro.secondsShort')})
            </span>
            <FastForward className="w-4 h-4 rtl:rotate-180 shrink-0" />
          </button>
        </div>
      </header>

      {/* Bottom Bar: Clean Linear Progress Bar Only */}
      <footer className="relative z-10 px-4 sm:px-8 pb-[calc(1.5rem+var(--safe-bottom))]">
        <div className="w-full h-1.5 sm:h-2 rounded-full bg-white/20 overflow-hidden backdrop-blur-xs">
          <div
            className="h-full bg-gradient-to-r from-teal-400 via-sky-400 to-indigo-400 transition-all duration-100 ease-linear motion-reduce:transition-none rounded-full shadow-[0_0_12px_rgba(45,212,191,0.6)]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </footer>
    </div>
  );
};
