import React, { useEffect, useState } from 'react';
import {
  Activity,
  Baby,
  Bone,
  Brain,
  CalendarCheck,
  ClipboardCheck,
  Ear,
  Eye,
  HeartHandshake,
  HeartPulse,
  Hospital,
  Microscope,
  ScanLine,
  Scissors,
  ShieldCheck,
  Siren,
  Smile,
  Stethoscope,
} from 'lucide-react';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  HeartPulse,
  Stethoscope,
  Baby,
  Activity,
  Scissors,
  Bone,
  Smile,
  Eye,
  ShieldCheck,
  Ear,
  Siren,
  Microscope,
  Brain,
  ScanLine,
  ClipboardCheck,
  HeartHandshake,
  CalendarCheck,
};

export const DepartmentIcon: React.FC<{
  iconKey?: string;
  className?: string;
}> = ({ iconKey = 'Hospital', className = 'w-5 h-5' }) => {
  const Icon = iconMap[iconKey] || Hospital;
  return <Icon className={className} />;
};

export const MedicalImage: React.FC<{
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}> = ({ src, alt, className = 'w-full h-full object-cover', fallbackTitle }) => {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-sky-50 via-slate-100 to-teal-50 dark:from-slate-800 dark:via-slate-900 dark:to-sky-950 text-sky-700 dark:text-sky-300 p-4 text-center ${className}`}
      >
        <Hospital className="w-8 h-8 mb-2 opacity-75" />
        {fallbackTitle && (
          <span className="text-xs font-semibold opacity-80 line-clamp-2">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 elite-skeleton"
        />
      )}
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`${className} transition-opacity duration-300 motion-reduce:transition-none ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
};
