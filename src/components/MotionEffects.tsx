import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, Variants } from 'motion/react';
import { useI18n } from '../contexts/I18nContext';

const repeatViewport = { once: false, amount: 0.15 } as const;
const EASE_CURVE = [0.22, 1, 0.36, 1] as const;

interface RevealUpProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
}

export const RevealUp: React.FC<RevealUpProps> = ({
  children,
  className = '',
  delay = 0,
  duration = 0.45,
}) => {
  const shouldReduce = useReducedMotion();

  if (shouldReduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={repeatViewport}
      transition={{ duration, delay, ease: EASE_CURVE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface SlideRevealProps {
  children: React.ReactNode;
  direction?: 'start' | 'end';
  className?: string;
  delay?: number;
  distance?: number;
}

export const SlideReveal: React.FC<SlideRevealProps> = ({
  children,
  direction = 'start',
  className = '',
  delay = 0,
  distance = 24,
}) => {
  const { dir } = useI18n();
  const shouldReduce = useReducedMotion();

  if (shouldReduce) {
    return <div className={className}>{children}</div>;
  }

  // Flip horizontal slide direction automatically between RTL and LTR
  const isRtl = dir === 'rtl';
  const initialX =
    direction === 'start'
      ? isRtl
        ? distance
        : -distance
      : isRtl
      ? -distance
      : distance;

  return (
    <motion.div
      initial={{ opacity: 0, x: initialX }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={repeatViewport}
      transition={{ duration: 0.5, delay, ease: EASE_CURVE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.04,
    },
  },
};

const staggerCardVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.42,
      ease: EASE_CURVE,
    },
  },
};

interface StaggerGridProps {
  children: React.ReactNode;
  className?: string;
}

export const StaggerGrid: React.FC<StaggerGridProps> = ({
  children,
  className = '',
}) => {
  const shouldReduce = useReducedMotion();

  if (shouldReduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={repeatViewport}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface StaggerCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const StaggerCard: React.FC<StaggerCardProps> = ({
  children,
  className = '',
  onClick,
}) => {
  const shouldReduce = useReducedMotion();

  if (shouldReduce) {
    return (
      <div className={className} onClick={onClick}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      variants={staggerCardVariants}
      className={className}
      onClick={onClick}
    >
      {children}
    </motion.div>
  );
};

/**
 * Safe scoped stagger hook (replaces global ScrollTrigger.getAll().kill() patterns
 * with an isolated IntersectionObserver + cleanup per container).
 */
export function useGsapStagger(
  containerRef: React.RefObject<HTMLElement | null>,
  selector = '[data-stagger-item]',
  deps: React.DependencyList = []
): void {
  const shouldReduce = useReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const items = Array.from(container.querySelectorAll<HTMLElement>(selector));
    if (items.length === 0) return;

    if (shouldReduce || !('IntersectionObserver' in window)) {
      items.forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }

    items.forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(14px)';
      el.style.transition =
        'opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1), transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)';
    });

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((entry) => entry.isIntersecting);
        if (isVisible) {
          // Play forward on enter / re-enter (toggleActions: 'play reverse play reverse')
          items.forEach((el, idx) => {
            el.style.transitionDelay = `${Math.min(idx * 55, 360)}ms`;
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
          });
        } else {
          // Reverse when leaving viewport so it replays on scroll up/down
          items.forEach((el) => {
            el.style.transitionDelay = '0ms';
            el.style.opacity = '0';
            el.style.transform = 'translateY(14px)';
          });
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(container);
    return () => {
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldReduce, selector, ...deps]);
}

interface MedicalPreloaderProps {
  label?: string;
  className?: string;
}

export const MedicalPreloader: React.FC<MedicalPreloaderProps> = ({
  label,
  className = '',
}) => {
  const { lang } = useI18n();
  const shouldReduce = useReducedMotion();
  const displayLabel =
    label || (lang === 'ar' ? 'جاري تهيئة المنظومة الطبية...' : 'Initializing clinical workspace...');

  return (
    <div
      role="status"
      aria-busy="true"
      className={`flex flex-col items-center justify-center gap-3 py-8 ${className}`}
    >
      {/* EKG pulse wave must always remain LTR */}
      <div
        dir="ltr"
        className="w-44 h-12 flex items-center justify-center rounded-2xl bg-[var(--accent-teal-soft)] border border-teal-500/25 px-3"
      >
        <svg
          viewBox="0 0 180 40"
          className="w-full h-8 overflow-visible"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M2 22 H38 L46 14 L54 28 L64 6 L74 34 L82 22 H112 L120 16 L128 24 L136 22 H178"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-[var(--accent-teal)] opacity-25"
          />
          {!shouldReduce ? (
            <motion.path
              d="M2 22 H38 L46 14 L54 28 L64 6 L74 34 L82 22 H112 L120 16 L128 24 L136 22 H178"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-[var(--accent-teal)]"
              initial={{ pathLength: 0.15, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                duration: 1.4,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          ) : (
            <path
              d="M2 22 H38 L46 14 L54 28 L64 6 L74 34 L82 22 H112 L120 16 L128 24 L136 22 H178"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-[var(--accent-teal)]"
            />
          )}
        </svg>
      </div>
      <span className="text-xs font-semibold text-[var(--text-muted)]">
        {displayLabel}
      </span>
    </div>
  );
};

/**
 * Thin 3px medical scroll progress bar pinned to the top edge (pointer-events-none, RTL/LTR aware).
 */
export const ScrollProgressBar: React.FC = () => {
  const shouldReduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  if (shouldReduce) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 h-[3px] z-50 pointer-events-none no-print bg-transparent"
    >
      <motion.div
        style={{ scaleX }}
        className="h-full w-full origin-left rtl:origin-right bg-gradient-to-r from-teal-500 via-emerald-500 to-sky-500 dark:from-teal-400 dark:via-emerald-400 dark:to-sky-400"
      />
    </div>
  );
};

interface AnimatedCounterProps {
  value: number;
  durationMs?: number;
  suffix?: string;
  prefix?: string;
  formatter?: (val: number) => string;
}

/**
 * Counts up once when entering the viewport, respecting prefers-reduced-motion.
 */
export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  durationMs = 1050,
  suffix = '',
  prefix = '',
  formatter,
}) => {
  const shouldReduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const hasAnimatedRef = useRef(false);
  const [displayValue, setDisplayValue] = useState<number>(shouldReduce ? value : 0);

  useEffect(() => {
    if (shouldReduce) {
      setDisplayValue(value);
      return;
    }

    if (hasAnimatedRef.current) {
      setDisplayValue(value);
      return;
    }

    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) {
      setDisplayValue(value);
      return;
    }

    let rafId = 0;

    const startAnimation = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayValue(Math.round(eased * value));
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          setDisplayValue(value);
        }
      };

      rafId = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          startAnimation();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [value, durationMs, shouldReduce]);

  const formatted = formatter ? formatter(displayValue) : String(displayValue);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

interface LivePulseDotProps {
  tone?: 'emergency' | 'available' | 'teal';
  className?: string;
}

/**
 * Calm clinical live status pulse indicator (non-blocking, reduced-motion safe).
 */
export const LivePulseDot: React.FC<LivePulseDotProps> = ({
  tone = 'available',
  className = '',
}) => {
  const pingColor =
    tone === 'emergency'
      ? 'bg-rose-400'
      : tone === 'teal'
      ? 'bg-teal-400'
      : 'bg-emerald-400';
  const coreColor =
    tone === 'emergency'
      ? 'bg-rose-500'
      : tone === 'teal'
      ? 'bg-teal-500'
      : 'bg-emerald-500';

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex h-2 w-2 shrink-0 pointer-events-none ${className}`}
    >
      <span
        className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping motion-reduce:animate-none ${pingColor}`}
      />
      <span className={`relative inline-flex rounded-full h-2 w-2 ${coreColor}`} />
    </span>
  );
};
