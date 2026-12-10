import React, { useEffect, useRef, useState } from 'react';
import { FastForward, Maximize2, Minimize2, Scan, Volume2, VolumeX } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';

interface PageTransitionVideoProps {
  isOpen: boolean;
  onComplete: () => void;
  targetPathLabel?: string;
}

export const PageTransitionVideo: React.FC<PageTransitionVideoProps> = ({
  isOpen,
  onComplete,
  targetPathLabel,
}) => {
  const { lang, t } = useI18n();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fitMode, setFitMode] = useState<'cover' | 'contain'>('cover');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // When transition opens, reset, enable audio, and play video
  useEffect(() => {
    if (!isOpen) {
      setProgress(0);
      return;
    }

    setProgress(0);

    const video = videoRef.current;
    if (video) {
      video.currentTime = 0;
      video.muted = false;
      video.volume = 1.0;
      setIsMuted(false);

      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          // If browser restricts autoplay with unmuted audio before user interaction, fallback to muted
          console.warn('Autoplay unmuted audio restricted by browser, fallback to muted:', err);
          video.muted = true;
          setIsMuted(true);
          video.play().catch(() => {
            // If playback completely fails, complete transition gracefully
            onComplete();
          });
        });
      }
    }

    // Keyboard shortcut to skip immediately: Escape, Space, Enter
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleSkip();
      }
    };

    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFsChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFsChange);
    };
  }, [isOpen]);

  const handleSkip = () => {
    // Navigate immediately to the next page as requested
    const video = videoRef.current;
    if (video) {
      video.pause();
    }
    onComplete();
  };

  const handleVideoEnded = () => {
    onComplete();
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (video && video.duration) {
      const current = (video.currentTime / video.duration) * 100;
      setProgress(current);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      const nextMuted = !videoRef.current.muted;
      videoRef.current.muted = nextMuted;
      setIsMuted(nextMuted);
    }
  };

  const toggleNativeFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  const toggleFitMode = () => {
    setFitMode((prev) => (prev === 'cover' ? 'contain' : 'cover'));
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-label={t('common.transitioning')}
      className="fixed inset-0 w-screen h-screen z-[99999] bg-black overflow-hidden select-none flex flex-col justify-between"
    >
      {/* 100% Fullscreen Video Player - Edge-to-Edge */}
      <video
        ref={videoRef}
        src="/videos/transition.mp4"
        playsInline
        autoPlay
        muted={isMuted}
        onEnded={handleVideoEnded}
        onError={handleSkip}
        onTimeUpdate={handleTimeUpdate}
        className={`absolute inset-0 w-full h-full object-center pointer-events-none transition-all duration-300 ${
          fitMode === 'cover' ? 'object-cover' : 'object-contain'
        }`}
      />

      {/* Top Bar with Branding, Controls, and Prominent Skip Button */}
      <div className="relative inset-x-0 p-4 sm:p-6 flex items-center justify-between z-30 bg-gradient-to-b from-black/85 via-black/40 to-transparent">
        {/* Brand info & Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-white text-xs font-bold shadow-lg">
            <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
            <span className="tracking-wide">
              {lang === 'ar' ? 'مستشفى إيليت الطبي' : 'Elite Medical Hospital'}
            </span>
          </div>

          {/* Audio toggle with live volume state */}
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
            className="p-2 sm:p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white/90 hover:text-white backdrop-blur-md border border-white/20 transition-all cursor-pointer shadow-md"
            title={isMuted ? (lang === 'ar' ? 'تشغيل صوت الفيديو' : 'Unmute') : (lang === 'ar' ? 'كتم الصوت' : 'Mute')}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5 text-teal-300 animate-pulse" />
            )}
          </button>

          {/* Fullscreen API Toggle */}
          <button
            type="button"
            onClick={toggleNativeFullscreen}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            className="p-2 sm:p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white/90 hover:text-white backdrop-blur-md border border-white/20 transition-all cursor-pointer shadow-md"
            title={isFullscreen ? (lang === 'ar' ? 'الخروج من ملء الشاشة' : 'Exit Fullscreen') : (lang === 'ar' ? 'ملء الشاشة بالكامل' : 'Fullscreen')}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5 text-teal-300" /> : <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>

          {/* Fit Mode Toggle (Cover / Contain) */}
          <button
            type="button"
            onClick={toggleFitMode}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white/80 hover:text-white backdrop-blur-md border border-white/20 text-xs font-medium transition-all cursor-pointer shadow-md"
            title={fitMode === 'cover' ? (lang === 'ar' ? 'عرض المقاس الأصلي (احتواء)' : 'Fit Original') : (lang === 'ar' ? 'تغطية كامل الشاشة' : 'Fill Screen')}
          >
            <Scan className="w-3.5 h-3.5 text-teal-400" />
            <span>{fitMode === 'cover' ? (lang === 'ar' ? 'ملء الشاشة' : 'Cover') : (lang === 'ar' ? 'احتواء' : 'Contain')}</span>
          </button>
        </div>

        {/* PRIMARY SKIP BUTTON (زر التخطي الفوري والانتقال المباشر للصفحة التالية) */}
        <button
          type="button"
          onClick={handleSkip}
          className="group inline-flex items-center gap-2 sm:gap-2.5 px-6 sm:px-8 py-2.5 sm:py-3 rounded-full bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 active:from-teal-700 text-white font-black text-sm sm:text-base shadow-2xl border border-teal-300/40 backdrop-blur-md transition-all duration-150 hover:scale-105 active:scale-95 cursor-pointer ring-4 ring-teal-500/30"
          title={lang === 'ar' ? 'تخطي والانتقال المباشر للصفحة التالية' : 'Skip and proceed to page immediately'}
        >
          <span className="tracking-wide">{lang === 'ar' ? 'تخطي' : 'Skip'}</span>
          <FastForward className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
        </button>
      </div>

      {/* Bottom Bar: Target Page Indicator & Progress Line */}
      <div className="relative inset-x-0 p-4 sm:p-6 flex flex-col items-center gap-2.5 z-30 pointer-events-none bg-gradient-to-t from-black/85 via-black/40 to-transparent">
        {targetPathLabel && (
          <div className="text-xs sm:text-sm font-bold text-white/95 backdrop-blur-md bg-black/60 px-4 py-1.5 rounded-full border border-white/20 shadow-lg">
            {lang === 'ar' ? `الانتقال إلى: ${targetPathLabel}` : `Navigating to: ${targetPathLabel}`}
          </div>
        )}

        {/* Smooth animated progress line */}
        <div className="w-full max-w-lg h-2 bg-white/20 rounded-full overflow-hidden backdrop-blur-sm border border-white/10 shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-teal-400 via-sky-400 to-teal-300 rounded-full transition-all duration-100 ease-out shadow-lg"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>

        <div className="text-[11px] sm:text-xs text-white/80 font-medium">
          {lang === 'ar'
            ? 'اضغط على زر تخطي أو زر المسافة (Space) للانتقال فوراً'
            : 'Press Skip or Space to proceed immediately'}
        </div>
      </div>
    </div>
  );
};
