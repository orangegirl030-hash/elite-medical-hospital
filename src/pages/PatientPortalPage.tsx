import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Bell,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  Image as ImageIcon,
  Info,
  LayoutDashboard,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Pill,
  Printer,
  QrCode,
  Send,
  Settings,
  ShieldCheck,
  Stethoscope,
  Trash2,
  User,
  Video,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';
import { useHospital } from '../contexts/HospitalContext';
import {
  Appointment,
  AppointmentStatus,
  MedicalDocument,
  MedicalRecord,
  PrescriptionItem,
} from '../types/hospital';
import { BrandLogo } from '../components/BrandLogo';
import { SkeletonPortal } from '../components/SkeletonLoader';
import { PreVisitPreparationCard } from '../components/PreVisitPreparationCard';
import { TelemedicineRoomModal } from '../components/TelemedicineRoomModal';
import { HOSPITAL_FLOORS } from '../components/Campus3DViewer';
import { MedicalPreloader, RevealUp, StaggerCard, StaggerGrid } from '../components/MotionEffects';

type PortalTab =
  | 'overview'
  | 'appointments'
  | 'prescriptions'
  | 'results'
  | 'documents'
  | 'messages'
  | 'notifications'
  | 'visits'
  | 'profile';

function isBeforeAppointmentTime(apt: Appointment): boolean {
  if (
    apt.status !== AppointmentStatus.PENDING &&
    apt.status !== AppointmentStatus.CONFIRMED
  ) {
    return false;
  }
  const scheduled = new Date(`${apt.date}T${(apt.timeSlot || '00:00').padStart(5, '0')}:00`);
  if (Number.isNaN(scheduled.getTime())) return false;
  return scheduled.getTime() > Date.now();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function parseAppointmentStartMs(dateStr: string, timeSlot: string): number | null {
  if (!dateStr || !timeSlot) return null;
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!dateMatch) return null;
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]) - 1;
  const day = Number(dateMatch[3]);

  const timeMatch = /^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i.exec(timeSlot.trim());
  if (!timeMatch) return null;
  let hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);
  const meridiem = timeMatch[3]?.toUpperCase();
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;

  const dt = new Date(year, month, day, hours, minutes, 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt.getTime();
}

type TelemedicineJoinState = 'available' | 'upcoming' | 'ended' | 'none';

function getTelemedicineJoinState(
  apt: Appointment,
  nowMs: number
): TelemedicineJoinState {
  if (
    apt.appointmentType !== 'telemedicine' ||
    apt.status !== AppointmentStatus.CONFIRMED
  ) {
    return 'none';
  }
  const startMs = parseAppointmentStartMs(apt.date, apt.timeSlot);
  if (startMs === null) return 'upcoming';

  const graceBeforeMs = 10 * 60 * 1000;
  const durationMs = 30 * 60 * 1000;

  if (nowMs < startMs - graceBeforeMs) return 'upcoming';
  if (nowMs > startMs + durationMs) return 'ended';
  return 'available';
}

export const PatientPortalPage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const { lang, toggleLang, t, formatDate, formatNumber } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const {
    user,
    isApproved,
    authReady,
    loginAsDemo,
    logout,
    appointments,
    doctors,
    departments,
    visits,
    medicalRecords,
    medicalDocuments,
    prescriptions,
    messages,
    notifications,
    patients,
    settings,
    getAvailableSlots,
    savePatient,
    updateAppointmentStatus,
    rescheduleAppointment,
    deleteMedicalDocument,
    submitMessage,
    markNotificationRead,
  } = useHospital();

  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [aptFilter, setAptFilter] = useState<
    'all' | 'confirmed' | 'pending' | 'completed' | 'cancelled'
  >('all');
  const [resultsFilter, setResultsFilter] = useState<'all' | 'lab' | 'imaging'>('all');
  const [rxFilter, setRxFilter] = useState<'all' | 'active' | 'completed'>('all');

  // Interactive View/Print & Telemedicine Modals
  const [viewingApt, setViewingApt] = useState<Appointment | null>(null);
  const [telemedicineApt, setTelemedicineApt] = useState<Appointment | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const [viewingRx, setViewingRx] = useState<PrescriptionItem | null>(null);
  const [viewingRecord, setViewingRecord] = useState<MedicalRecord | null>(null);
  const [recordImageZoom, setRecordImageZoom] = useState<number>(1);
  const [viewingDoc, setViewingDoc] = useState<MedicalDocument | null>(null);

  // Reschedule Modal State
  const [reschedulingApt, setReschedulingApt] = useState<Appointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlot, setRescheduleSlot] = useState('');
  const [rescheduleError, setRescheduleError] = useState('');
  const [rescheduleSaving, setRescheduleSaving] = useState(false);

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [calendarMenuOpenAptId, setCalendarMenuOpenAptId] = useState<string | null>(null);

  // Inquiries State
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<
    'general' | 'appointment' | 'medical_records' | 'insurance'
  >('appointment');
  const [body, setBody] = useState('');
  const [msgSent, setMsgSent] = useState(false);

  const patientUid = user?.uid || '';
  const patientRecord = patients.find((p) => p.id === patientUid);

  const [profileName, setProfileName] = useState('');
  const [profileNationalId, setProfileNationalId] = useState('');
  const [profileDob, setProfileDob] = useState('');
  const [profileGender, setProfileGender] = useState<'male' | 'female'>('male');
  const [profileInsurance, setProfileInsurance] = useState('');
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [profileSaved, setProfileSaved] = useState(false);

  // Sync profile fields whenever authenticated patient or patientRecord updates
  useEffect(() => {
    if (!user) return;
    setProfileName(
      (lang === 'ar' ? patientRecord?.nameAr : patientRecord?.nameEn) ||
        patientRecord?.nameAr ||
        user.displayName ||
        ''
    );
    setProfileNationalId(patientRecord?.nationalId || '1000000001');
    setProfileDob(patientRecord?.dateOfBirth || '1990-05-15');
    setProfileGender(patientRecord?.gender || 'male');
    setProfileInsurance(patientRecord?.insuranceProvider || '');
  }, [user?.uid, user?.displayName, patientRecord, lang]);

  // Keep viewingApt synchronized if status or schedule changes
  useEffect(() => {
    if (!viewingApt) return;
    const latest = appointments.find((a) => a.id === viewingApt.id);
    if (latest && latest !== viewingApt) {
      setViewingApt(latest);
    }
  }, [appointments, viewingApt]);

  const rescheduleSlots = useMemo(() => {
    if (!reschedulingApt || !rescheduleDate) return [];
    const list = getAvailableSlots(reschedulingApt.doctorId, rescheduleDate);
    const now = Date.now();
    return list.map((s) => {
      const slotDt = new Date(`${rescheduleDate}T${s.time.padStart(5, '0')}:00`);
      const isPast = !Number.isNaN(slotDt.getTime()) && slotDt.getTime() <= now;
      const isSameAsCurrent =
        rescheduleDate === reschedulingApt.date && s.time === reschedulingApt.timeSlot;
      return {
        ...s,
        occupied: s.occupied || isPast || isSameAsCurrent,
      };
    });
  }, [reschedulingApt, rescheduleDate, getAvailableSlots]);

  if (!authReady) {
    return (
      <div className="space-y-4">
        <MedicalPreloader />
        <SkeletonPortal />
      </div>
    );
  }

  // Access Guard — strict approved account requirement (no demo bypass button)
  if (!user || !isApproved) {
    const isPending = user?.approvalStatus === 'pending';
    const isRejected = user?.approvalStatus === 'rejected';
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
          {isPending
            ? t('portal.pendingTitle')
            : isRejected
            ? t('portal.rejectedTitle')
            : t('portal.title')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {isPending
            ? t('portal.pendingDesc')
            : isRejected
            ? t('portal.rejectedDesc')
            : lang === 'ar'
            ? 'الدخول إلى بوابة المريض مقصور على الحسابات المعتمدة. يرجى تسجيل الدخول أولاً للتحقق من حسابك.'
            : 'Patient Portal access is restricted to verified accounts. Please sign in first to verify your account.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {!user ? (
            <button
              type="button"
              onClick={() => {
                const isLocalhost =
                  typeof window !== 'undefined' &&
                  (window.location.hostname === 'localhost' ||
                    window.location.hostname === '127.0.0.1' ||
                    window.location.hostname === '0.0.0.0' ||
                    window.location.hostname === '');
                if (isLocalhost) {
                  loginAsDemo('patient');
                } else {
                  onNavigate('/login');
                }
              }}
              className="px-6 py-2.5 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-sm font-bold cursor-pointer shadow-sm"
            >
              {t('nav.login')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => logout()}
              className="px-5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm font-bold cursor-pointer"
            >
              {t('nav.logout')}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            {t('pages.backHome')}
          </button>
        </div>
      </div>
    );
  }

  // Strict per-patient isolation
  const myAppointments = appointments.filter((a) => a.patientId === patientUid);
  const myVisits = visits.filter((v) => v.patientId === patientUid);
  const myRecords = medicalRecords.filter((r) => r.patientId === patientUid);
  const myDocuments = medicalDocuments.filter((d) => d.patientId === patientUid);
  const myPrescriptions = prescriptions.filter((rx) => rx.patientId === patientUid);
  const myMessages = messages.filter((m) => m.senderId === patientUid);
  const myNotifications = notifications.filter((n) => n.userId === patientUid);

  const upcomingApt = myAppointments.find(
    (a) =>
      a.status === AppointmentStatus.CONFIRMED ||
      a.status === AppointmentStatus.PENDING
  );
  const pendingCount = myAppointments.filter(
    (a) => a.status === AppointmentStatus.PENDING
  ).length;
  const unreadNotifs = myNotifications.filter((n) => !n.isRead).length;
  const activeRxCount = myPrescriptions.filter((r) => r.status === 'active').length;

  const hasActivePrintModal = Boolean(
    viewingApt || viewingRx || viewingRecord || viewingDoc
  );

  const getDoctorName = (id: string) => {
    const d = doctors.find((item) => item.id === id);
    return d ? (lang === 'ar' ? d.nameAr : d.nameEn) : id;
  };
  const getDoctorSpecialty = (id: string) => {
    const d = doctors.find((item) => item.id === id);
    return d ? (lang === 'ar' ? d.specialtyAr : d.specialtyEn) : '';
  };
  const getDeptName = (id: string) => {
    const d = departments.find((item) => item.id === id);
    return d ? (lang === 'ar' ? d.nameAr : d.nameEn) : id;
  };
  const getDeptLocation = (id: string) => {
    const d = departments.find((item) => item.id === id);
    return d ? (lang === 'ar' ? d.floorLabelAr : d.floorLabelEn) : '';
  };
  const getDeptFloor = (id: string) => {
    const d = departments.find((item) => item.id === id);
    if (!d) return undefined;
    return HOSPITAL_FLOORS.find((f) =>
      f.matchKeywords.some(
        (kw) => d.floorLabelAr?.includes(kw) || d.floorLabelEn?.includes(kw)
      )
    );
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // ignore clipboard fallback
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const openRescheduleModal = (apt: Appointment) => {
    setRescheduleError('');
    setReschedulingApt(apt);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    setRescheduleDate(apt.date >= new Date().toISOString().slice(0, 10) ? apt.date : tomorrow);
    setRescheduleSlot('');
  };

  const handleConfirmReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reschedulingApt || !rescheduleDate || !rescheduleSlot) {
      setRescheduleError(
        lang === 'ar'
          ? 'يرجى اختيار التاريخ والوقت الجديد أولاً.'
          : 'Please select both a new date and an open time slot.'
      );
      return;
    }
    setRescheduleSaving(true);
    setRescheduleError('');
    const res = await rescheduleAppointment(
      reschedulingApt.id,
      rescheduleDate,
      rescheduleSlot
    );
    setRescheduleSaving(false);
    if (!res.ok) {
      setRescheduleError(
        res.error === 'SLOT_CONFLICT'
          ? t('booking.conflictError')
          : res.error === 'PAST_APPOINTMENT' || res.error === 'INVALID_NEW_TIME'
          ? lang === 'ar'
            ? 'يمكن تعديل الموعد فقط قبل حلول موعده إلى وقت مستقبلي متاح.'
            : 'Appointments can only be rescheduled prior to their time to a future open slot.'
          : t('booking.validation.required')
      );
      return;
    }
    setReschedulingApt(null);
  };

  const getGoogleCalendarUrl = (apt: Appointment) => {
    const [h = '09', m = '00'] = (apt.timeSlot || '09:00').split(':');
    const pad = (n: number) => String(n).padStart(2, '0');
    const startDate = new Date(`${apt.date}T${h.padStart(2, '0')}:${m.padStart(2, '0')}:00`);
    if (Number.isNaN(startDate.getTime())) return '#';
    const endDate = new Date(startDate.getTime() + 30 * 60 * 1000);

    const formatUtc = (d: Date) =>
      `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
        d.getUTCHours()
      )}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

    const docName = getDoctorName(apt.doctorId);
    const depName = getDeptName(apt.departmentId);
    const title = encodeURIComponent(`Consultation: ${docName} (${apt.referenceCode})`);
    const details = encodeURIComponent(
      `${settings.hospitalNameEn}\nReference: ${apt.referenceCode}\nDoctor: ${docName}\nDepartment: ${depName}\nTime: ${apt.timeSlot}`
    );
    const loc = encodeURIComponent(settings.addressEn);
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${formatUtc(startDate)}/${formatUtc(endDate)}&details=${details}&location=${loc}`;
  };

  const downloadIcsCalendar = (apt: Appointment) => {
    const [h = '09', m = '00'] = (apt.timeSlot || '09:00').split(':');
    const pad = (n: number) => String(n).padStart(2, '0');
    const startDate = new Date(`${apt.date}T${h.padStart(2, '0')}:${m.padStart(2, '0')}:00`);
    if (Number.isNaN(startDate.getTime())) return;
    const endDate = new Date(startDate.getTime() + 30 * 60 * 1000);

    const formatUtc = (d: Date) =>
      `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
        d.getUTCHours()
      )}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

    const docName = getDoctorName(apt.doctorId);
    const depName = getDeptName(apt.departmentId);

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Elite Medical Hospital//Appointment System//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:apt-${apt.referenceCode}-${Date.now()}@elitemedical.hospital`,
      `DTSTAMP:${formatUtc(new Date())}`,
      `DTSTART:${formatUtc(startDate)}`,
      `DTEND:${formatUtc(endDate)}`,
      `SUMMARY:Medical Consultation: ${docName} (${apt.referenceCode})`,
      `DESCRIPTION:${settings.hospitalNameEn}\\nReference: ${apt.referenceCode}\\nDoctor: ${docName}\\nDepartment: ${depName}\\nTime: ${apt.timeSlot}`,
      `LOCATION:${settings.addressEn}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Appointment-${apt.referenceCode}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setCalendarMenuOpenAptId(null);
  };

  // Redesigned Visual e-Rx Medical Prescription Image Export (PNG)
  const downloadPrescriptionSlip = async (rx: PrescriptionItem) => {
    try {
      if (document.fonts?.ready) await document.fonts.ready;
    } catch {
      // ignore font wait errors
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1520;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isAr = lang === 'ar';
    const fontFamily = isAr ? '"Cairo", Arial, sans-serif' : '"Plus Jakarta Sans", Arial, sans-serif';

    // Crisp clinical white paper background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle outer clinical frame
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 32, 32, 1136, 1456, 20);
    ctx.stroke();

    // Top Hospital Clinical Letterhead Band
    ctx.fillStyle = '#0A192F';
    drawRoundedRect(ctx, 32, 32, 1136, 190, 20);
    ctx.fill();
    ctx.fillRect(32, 180, 1136, 42);

    // Teal accent line under header
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(32, 222, 1136, 10);

    // Header text (LTR balanced hospital branding)
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = `bold 34px ${fontFamily}`;
    ctx.fillText(settings.hospitalNameEn, 76, 98);
    ctx.fillStyle = '#5eead4';
    ctx.font = `bold 18px ${fontFamily}`;
    ctx.fillText('OFFICIAL ELECTRONIC PRESCRIPTION (e-Rx) · PHARMACY VERIFIED', 76, 134);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `15px ${fontFamily}`;
    ctx.fillText(`${settings.contactPhone}  |  ${settings.contactEmail}`, 76, 168);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 32px "Cairo", Arial, sans-serif`;
    ctx.fillText(settings.hospitalNameAr, 1124, 98);
    ctx.fillStyle = '#5eead4';
    ctx.font = `bold 20px "Cairo", Arial, sans-serif`;
    ctx.fillText('وصفة علاجية رقمية معتمدة', 1124, 138);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `16px "Cairo", Arial, sans-serif`;
    ctx.fillText(settings.addressAr, 1124, 172);

    // Rx Number & Validity Ribbon
    ctx.fillStyle = '#f0fdfa';
    ctx.strokeStyle = '#99f6e4';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 72, 265, 1056, 96, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = isAr ? 'right' : 'left';
    const xPrimary = isAr ? 1090 : 108;
    const xSecondary = isAr ? 108 : 1090;

    ctx.fillStyle = '#0f766e';
    ctx.font = `bold 18px ${fontFamily}`;
    ctx.fillText(isAr ? 'رقم الوصفة الطبية المرجعي' : 'PRESCRIPTION NUMBER', xPrimary, 302);
    ctx.fillStyle = '#0A192F';
    ctx.font = 'bold 30px "JetBrains Mono", monospace';
    ctx.fillText(rx.rxNumber, xPrimary, 340);

    ctx.textAlign = isAr ? 'left' : 'right';
    ctx.fillStyle = '#047857';
    ctx.font = `bold 20px ${fontFamily}`;
    ctx.fillText(
      rx.status === 'active'
        ? isAr
          ? 'الحالة: وصفة سارية للصرف'
          : 'STATUS: ACTIVE & DISPENSABLE'
        : isAr
        ? 'الحالة: مكتملة'
        : 'STATUS: COMPLETED',
      xSecondary,
      306
    );
    ctx.fillStyle = '#334155';
    ctx.font = `17px ${fontFamily}`;
    ctx.fillText(
      isAr
        ? `تاريخ التحرير: ${rx.prescribedDate}  |  صالحة حتى: ${rx.expiryDate}`
        : `Issued: ${rx.prescribedDate}  |  Valid Until: ${rx.expiryDate}`,
      xSecondary,
      340
    );

    // Patient & Physician Info Cards
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 72, 390, 512, 165, 14);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 616, 390, 512, 165, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = isAr ? 'right' : 'left';
    const card1X = isAr ? 556 : 100;
    const card2X = isAr ? 1100 : 644;

    ctx.fillStyle = '#64748b';
    ctx.font = `bold 17px ${fontFamily}`;
    ctx.fillText(isAr ? 'بيانات المريض' : 'PATIENT DETAILS', card1X, 426);
    ctx.fillStyle = '#0f172a';
    ctx.font = `bold 24px ${fontFamily}`;
    ctx.fillText(profileName || user.displayName, card1X, 464);
    ctx.fillStyle = '#334155';
    ctx.font = `18px ${fontFamily}`;
    ctx.fillText(
      `${isAr ? 'الهوية الوطنية' : 'National ID'}: ${patientRecord?.nationalId || '1000000001'}`,
      card1X,
      500
    );
    ctx.fillText(
      `${isAr ? 'التأمين' : 'Insurance'}: ${patientRecord?.insuranceProvider || 'N/A'}`,
      card1X,
      532
    );

    ctx.fillStyle = '#64748b';
    ctx.font = `bold 17px ${fontFamily}`;
    ctx.fillText(isAr ? 'الطبيب المُعالج والقسم' : 'PRESCRIBING PHYSICIAN', card2X, 426);
    ctx.fillStyle = '#0f172a';
    ctx.font = `bold 24px ${fontFamily}`;
    ctx.fillText(isAr ? rx.doctorNameAr : rx.doctorNameEn, card2X, 464);
    ctx.fillStyle = '#0284c7';
    ctx.font = `bold 19px ${fontFamily}`;
    ctx.fillText(isAr ? rx.departmentNameAr : rx.departmentNameEn, card2X, 500);
    ctx.fillStyle = '#334155';
    ctx.font = `18px ${fontFamily}`;
    ctx.fillText(
      `${isAr ? 'مرات إعادة الصرف المتاحة' : 'Refills Remaining'}: ${rx.refillsLeft}`,
      card2X,
      532
    );

    // Central Clinical Rx Body Card
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0D9488';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 72, 588, 1056, 520, 18);
    ctx.fill();
    ctx.stroke();

    // Left/Top Rx Emblem Badge
    ctx.fillStyle = '#0A192F';
    drawRoundedRect(ctx, 104, 620, 96, 96, 16);
    ctx.fill();
    ctx.fillStyle = '#5eead4';
    ctx.textAlign = 'center';
    ctx.font = 'bold 58px Georgia, serif';
    ctx.fillText('℞', 152, 688);

    // Medication Header & Dosage
    ctx.textAlign = isAr ? 'right' : 'left';
    const rxTextX = isAr ? 1090 : 228;
    ctx.fillStyle = '#0f766e';
    ctx.font = `bold 19px ${fontFamily}`;
    ctx.fillText(isAr ? 'العلاج الموصوف والتركيز' : 'PRESCRIBED MEDICATION & STRENGTH', rxTextX, 650);
    ctx.fillStyle = '#0A192F';
    ctx.font = `bold 32px ${fontFamily}`;
    ctx.fillText(isAr ? rx.medicationAr : rx.medicationEn, rxTextX, 696);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(104, 746);
    ctx.lineTo(1096, 746);
    ctx.stroke();

    // Dosage Box
    ctx.fillStyle = '#f0fdfa';
    drawRoundedRect(ctx, 104, 774, 992, 110, 12);
    ctx.fill();
    ctx.fillStyle = '#0f766e';
    ctx.font = `bold 18px ${fontFamily}`;
    ctx.fillText(isAr ? 'الجرعة وطريقة الاستخدام (Sig):' : 'DOSAGE & FREQUENCY (SIG):', isAr ? 1070 : 132, 812);
    ctx.fillStyle = '#0f172a';
    ctx.font = `bold 26px ${fontFamily}`;
    ctx.fillText(isAr ? rx.dosageAr : rx.dosageEn, isAr ? 1070 : 132, 856);

    // Instructions Box
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, 104, 906, 992, 164, 12);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.font = `bold 18px ${fontFamily}`;
    ctx.fillText(isAr ? 'التعليمات السريرية وإرشادات الصرف:' : 'CLINICAL & DISPENSING INSTRUCTIONS:', isAr ? 1070 : 132, 944);
    ctx.fillStyle = '#1e293b';
    ctx.font = `22px ${fontFamily}`;
    wrapCanvasText(
      ctx,
      isAr ? rx.instructionsAr : rx.instructionsEn,
      isAr ? 1070 : 132,
      988,
      930,
      34
    );

    // Pharmacy Verification & Barcode Strip
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 72, 1142, 1056, 200, 14);
    ctx.fill();
    ctx.stroke();

    // Draw deterministic barcode bars from rxNumber
    let barX = 110;
    for (let i = 0; i < 42; i++) {
      const code = rx.rxNumber.charCodeAt(i % rx.rxNumber.length);
      const w = (code + i) % 3 === 0 ? 6 : 3;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(barX, 1178, w, 92);
      barX += w + ((code + i) % 2 === 0 ? 4 : 6);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText(rx.rxNumber, 110, 1300);

    // Official Seal on Right
    ctx.strokeStyle = '#0D9488';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(980, 1242, 66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(980, 1242, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0D9488';
    ctx.textAlign = 'center';
    ctx.font = `bold 15px ${fontFamily}`;
    ctx.fillText('ELITE MEDICAL', 980, 1232);
    ctx.font = `bold 14px ${fontFamily}`;
    ctx.fillText('e-Rx VERIFIED', 980, 1254);
    ctx.font = `12px ${fontFamily}`;
    ctx.fillText(rx.prescribedDate, 980, 1274);

    // Signature line in middle
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    ctx.font = `bold 20px ${fontFamily}`;
    ctx.fillText(isAr ? rx.doctorNameAr : rx.doctorNameEn, 610, 1232);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(470, 1252);
    ctx.lineTo(750, 1252);
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.font = `16px ${fontFamily}`;
    ctx.fillText(
      isAr ? 'التوقيع الرقمي المعتمد للطبيب' : 'Authorized Physician Digital Signature',
      610,
      1280
    );

    // Footer Note
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.font = `17px ${fontFamily}`;
    ctx.fillText(
      isAr
        ? 'وصفة إلكترونية معتمدة من نظام المعلومات الصحية — صالحة للصرف في صيدليات مستشفى إيليت الطبي والصيدليات المعتمدة.'
        : 'Authorized Electronic Prescription issued by Elite Medical HIS — Valid at Hospital Pharmacy & Approved Network Pharmacies.',
      600,
      1410
    );
    ctx.font = `15px ${fontFamily}`;
    ctx.fillText(
      `${settings.addressAr}  ·  ${settings.contactPhone}`,
      600,
      1445
    );

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Prescription-${rx.rxNumber}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  // Download Radiology / Diagnostic Report as High-Resolution PNG Image (including exam scan image!)
  const downloadDiagnosticReport = async (record: MedicalRecord) => {
    try {
      if (document.fonts?.ready) await document.fonts.ready;
    } catch {
      // ignore font wait errors
    }

    const examImg = record.imageUrl ? await loadImageElement(record.imageUrl) : null;

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isAr = lang === 'ar';
    const isImaging = record.category === 'imaging';
    const fontFamily = isAr ? '"Cairo", Arial, sans-serif' : '"Plus Jakarta Sans", Arial, sans-serif';

    // Pure white clinical background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 28, 28, 1144, 1664, 18);
    ctx.stroke();

    // Letterhead
    ctx.fillStyle = '#0A192F';
    drawRoundedRect(ctx, 28, 28, 1144, 178, 18);
    ctx.fill();
    ctx.fillRect(28, 170, 1144, 36);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(28, 206, 1144, 8);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 32px ${fontFamily}`;
    ctx.fillText(settings.hospitalNameEn, 68, 88);
    ctx.fillStyle = '#5eead4';
    ctx.font = `bold 17px ${fontFamily}`;
    ctx.fillText(
      isImaging
        ? 'DEPARTMENT OF DIAGNOSTIC RADIOLOGY & IMAGING'
        : 'CENTRAL PATHOLOGY & CLINICAL LABORATORY',
      68,
      124
    );
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `15px ${fontFamily}`;
    ctx.fillText(`Report ID: ${record.id.toUpperCase()}  |  ${settings.contactPhone}`, 68, 158);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 30px "Cairo", Arial, sans-serif`;
    ctx.fillText(settings.hospitalNameAr, 1132, 88);
    ctx.fillStyle = '#5eead4';
    ctx.font = `bold 19px "Cairo", Arial, sans-serif`;
    ctx.fillText(
      isImaging ? 'تقرير الأشعة والتصوير التشخيصي المعتمد' : 'تقرير الفحص المخبري المعتمد',
      1132,
      126
    );
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `15px "Cairo", Arial, sans-serif`;
    ctx.fillText(settings.addressAr, 1132, 160);

    // Report Title & Patient Meta Box
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 64, 238, 1072, 168, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = isAr ? 'right' : 'left';
    const leftEdge = isAr ? 1106 : 94;
    const rightEdge = isAr ? 94 : 1106;

    ctx.fillStyle = '#0f766e';
    ctx.font = `bold 17px ${fontFamily}`;
    ctx.fillText(
      isAr
        ? record.modalityAr || (isImaging ? 'فحص أشعة تشخيصي' : 'تحليل مخبري')
        : record.modalityEn || (isImaging ? 'Diagnostic Radiology' : 'Laboratory Panel'),
      leftEdge,
      274
    );
    ctx.fillStyle = '#0A192F';
    ctx.font = `bold 28px ${fontFamily}`;
    ctx.fillText(isAr ? record.titleAr : record.titleEn, leftEdge, 314);
    ctx.fillStyle = '#334155';
    ctx.font = `18px ${fontFamily}`;
    ctx.fillText(
      `${isAr ? 'المريض' : 'Patient'}: ${profileName || user.displayName}   |   ${
        isAr ? 'الهوية' : 'National ID'
      }: ${patientRecord?.nationalId || '1000000001'}   |   ${
        isAr ? 'التاريخ' : 'Date'
      }: ${record.recordedAt}`,
      leftEdge,
      354
    );
    ctx.fillStyle = '#475569';
    ctx.font = `17px ${fontFamily}`;
    ctx.fillText(
      `${isAr ? 'الطبيب المعتمد' : 'Verified By'}: ${
        isAr
          ? record.doctorNameAr || 'استشاري التشخيص'
          : record.doctorNameEn || 'Diagnostic Consultant'
      }`,
      leftEdge,
      386
    );

    // Status pill
    ctx.textAlign = isAr ? 'left' : 'right';
    ctx.fillStyle = '#047857';
    ctx.font = `bold 18px ${fontFamily}`;
    ctx.fillText(isAr ? record.statusAr : record.statusEn, rightEdge, 274);

    // Exam / Radiology Scan Image Frame
    ctx.fillStyle = isImaging ? '#030712' : '#f1f5f9';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 64, 430, 1072, 540, 14);
    ctx.fill();
    ctx.stroke();

    if (examImg) {
      const boxW = 1040;
      const boxH = 500;
      const ratio = Math.min(boxW / examImg.width, boxH / examImg.height);
      const drawW = examImg.width * ratio;
      const drawH = examImg.height * ratio;
      const dx = 64 + (1072 - drawW) / 2;
      const dy = 430 + (540 - drawH) / 2;
      ctx.drawImage(examImg, dx, dy, drawW, drawH);
    }

    // Clinical Findings Box
    ctx.fillStyle = '#f0fdfa';
    ctx.strokeStyle = '#99f6e4';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 64, 996, 1072, 165, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.fillStyle = '#0f766e';
    ctx.font = `bold 20px ${fontFamily}`;
    ctx.fillText(
      isAr ? 'النتائج والتشخيص السريري:' : 'CLINICAL FINDINGS & RADIOLOGIST IMPRESSION:',
      leftEdge,
      1038
    );
    ctx.fillStyle = '#0f172a';
    ctx.font = `22px ${fontFamily}`;
    wrapCanvasText(
      ctx,
      isAr ? record.resultSummaryAr : record.resultSummaryEn,
      leftEdge,
      1080,
      1000,
      34
    );

    // Reference Metrics Table
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 64, 1184, 1072, 220, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(66, 1186, 1068, 44);
    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.fillStyle = '#0A192F';
    ctx.font = `bold 18px ${fontFamily}`;
    ctx.fillText(
      isAr ? 'المؤشرات الفنية والقيم المرجعية للفحص' : 'CLINICAL METRICS & REFERENCE VALUES',
      leftEdge,
      1215
    );

    const rows = isImaging
      ? [
          ['Ejection Fraction (LVEF)', '62% [55 - 70%] — Normal'],
          ['Left Ventricular Wall Motion', 'Normokinetic (No regional defect)'],
          ['Pericardium & Valves', 'Intact, no effusion or stenosis'],
        ]
      : [
          ['Fasting Blood Glucose', '94 mg/dL [70 - 99] — Normal'],
          ['Total Cholesterol / HDL', '172 mg/dL / 54 mg/dL — Optimal'],
          ['Triglycerides & Hemoglobin', '128 mg/dL / 14.2 g/dL — Normal'],
        ];

    rows.forEach((r, idx) => {
      const ry = 1268 + idx * 42;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.fillText(r[0], 98, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#047857';
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.fillText(r[1], 1102, ry);
    });

    // Hospital Pickup Instructions & Official Verification Stamp
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#0A192F';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 64, 1430, 1072, 210, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.fillStyle = '#0A192F';
    ctx.font = `bold 20px ${fontFamily}`;
    ctx.fillText(
      isAr
        ? 'نموذج معتمد للطباعة والاستلام من مكتب التقارير والأشعة بالمستشفى:'
        : 'HOSPITAL PICKUP & OFFICIAL VERIFICATION RECORD:',
      leftEdge,
      1474
    );
    ctx.fillStyle = '#334155';
    ctx.font = `18px ${fontFamily}`;
    ctx.fillText(
      isAr
        ? '• موقع الاستلام: الطابق الأرضي — مكتب التقارير الطبية والأشعة، مستشفى إيليت الطبي.'
        : '• Pickup Desk: Ground Floor — Radiology & Medical Records Counter, Elite Medical Hospital.',
      leftEdge,
      1516
    );
    ctx.fillText(
      isAr
        ? '• يرجى إبراز أصل الهوية الوطنية / الإقامة ورقم التقرير عند استلام النسخة الورقية أو CD الأشعة.'
        : '• Present original National ID / Iqama and Report ID when collecting printed film/CD at reception.',
      leftEdge,
      1554
    );
    ctx.fillStyle = '#0f766e';
    ctx.font = `bold 17px ${fontFamily}`;
    ctx.fillText(
      isAr
        ? `معتمد رقمياً · رقم الملف: ${patientUid.slice(0, 14)} · ختم المستشفى المركزي`
        : `Digitally Certified · Patient File: ${patientUid.slice(0, 14)} · Central Diagnostics Seal`,
      leftEdge,
      1598
    );

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = isImaging
        ? `Radiology-Report-${record.id}.png`
        : `Lab-Report-${record.id}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) return;
    try {
      await submitMessage({
        senderId: patientUid,
        senderName: profileName || user.displayName,
        email: user.email || 'patient@elitemedical-demo.example',
        category,
        subject: subject.trim(),
        body: body.trim(),
      });
    } catch (err) {
      console.warn('Portal message local fallback:', err);
      try {
        const fallbackMsg = {
          id: `msg-${Date.now()}`,
          senderId: patientUid,
          senderName: profileName || user.displayName,
          email: user.email || 'patient@elitemedical-demo.example',
          category,
          subject: subject.trim(),
          body: body.trim(),
          status: 'new',
          createdAt: new Date().toISOString(),
        };
        const current = JSON.parse(localStorage.getItem('kz_contact_messages_v1') || '[]');
        localStorage.setItem('kz_contact_messages_v1', JSON.stringify([fallbackMsg, ...current]));
      } catch {}
    }
    setSubject('');
    setBody('');
    setMsgSent(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await savePatient({
      id: patientUid,
      nameAr: profileName.trim() || user.displayName,
      nameEn: profileName.trim() || user.displayName,
      email: user.email || patientRecord?.email || '',
      phone: patientRecord?.phone || '+967770000001',
      nationalId: profileNationalId.trim() || patientRecord?.nationalId || '1000000001',
      dateOfBirth: profileDob || patientRecord?.dateOfBirth || '1990-05-15',
      gender: profileGender,
      insuranceProvider: profileInsurance.trim(),
      registeredAt: patientRecord?.registeredAt || new Date().toISOString().slice(0, 10),
      visitsCount: myVisits.length,
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  const navTabs: Array<{
    id: PortalTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: t('portal.tabs.overview'), icon: LayoutDashboard },
    { id: 'appointments', label: t('portal.tabs.appointments'), icon: CalendarCheck },
    { id: 'prescriptions', label: lang === 'ar' ? 'الوصفات الطبية' : 'Prescriptions', icon: Pill },
    { id: 'results', label: t('portal.tabs.results'), icon: FlaskConical },
    { id: 'documents', label: t('portal.tabs.documents'), icon: FileText },
    { id: 'visits', label: t('portal.tabs.visits'), icon: ClipboardList },
    { id: 'messages', label: t('portal.tabs.messages'), icon: MessageSquare },
    { id: 'notifications', label: t('portal.tabs.notifications'), icon: Bell },
    { id: 'profile', label: t('portal.tabs.profile'), icon: Settings },
  ];

  const filteredAppointments = myAppointments.filter((apt) => {
    if (aptFilter === 'all') return true;
    return apt.status === aptFilter;
  });

  const filteredRecords = myRecords.filter((rec) => {
    if (resultsFilter === 'all') return true;
    return rec.category === resultsFilter;
  });

  const filteredPrescriptions = myPrescriptions.filter((rx) => {
    if (rxFilter === 'all') return true;
    return rx.status === rxFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print shadow-xs">
        <div>
          <BrandLogo variant="document" className="mb-3" />
          <div className="text-xs font-bold text-[var(--accent-teal)] flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>{t('portal.privacyBanner')}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)] mt-1">
            {t('portal.welcome')} — {profileName || user.displayName}
          </h1>
          <div className="text-xs text-[var(--text-muted)] mt-0.5 flex flex-wrap items-center gap-2">
            <span>
              ID: <span className="font-mono-num font-semibold">{user.uid}</span>
            </span>
            <span>·</span>
            <span>
              {lang === 'ar' ? 'الهوية الوطنية: ' : 'National ID: '}
              <span className="font-mono-num font-semibold">
                {patientRecord?.nationalId || '1000000001'}
              </span>
            </span>
            {patientRecord?.insuranceProvider && (
              <>
                <span>·</span>
                <span className="text-[var(--accent-teal)] font-medium">
                  {patientRecord.insuranceProvider}
                </span>
              </>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/book')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold shrink-0 cursor-pointer shadow-xs hover:opacity-90 transition-all"
        >
          <CalendarCheck className="w-4 h-4" />
          <span>{t('portal.bookNew')}</span>
        </button>
      </div>

      {/* Tabs + Main Workspace (Hidden cleanly when printing a modal document) */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-12 gap-6 items-start ${
          hasActivePrintModal ? 'no-print' : ''
        }`}
      >
        {/* Navigation Sidebar */}
        <aside className="lg:col-span-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-1 no-print shadow-xs">
          {navTabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0A192F] text-white dark:bg-teal-500 dark:text-slate-950 shadow-xs'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'notifications' && unreadNotifs > 0 && (
                  <span className="tabular-nums font-bold text-[11px] px-1.5 py-0.5 rounded-full bg-rose-500 text-white">
                    {unreadNotifs}
                  </span>
                )}
                {item.id === 'prescriptions' && activeRxCount > 0 && (
                  <span
                    className={`tabular-nums font-bold text-[11px] px-1.5 py-0.5 rounded-full ${
                      active
                        ? 'bg-teal-700 text-white dark:bg-teal-900 dark:text-teal-200'
                        : 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
                    }`}
                  >
                    {activeRxCount}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Content Pane */}
        <div key={activeTab} className="lg:col-span-9 space-y-6 elite-fade-in">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <StaggerGrid className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  {
                    label: t('portal.totalBookings'),
                    value: myAppointments.length,
                    icon: CalendarCheck,
                    color: 'text-teal-600',
                  },
                  {
                    label: t('portal.pendingBookings'),
                    value: pendingCount,
                    icon: Calendar,
                    color: 'text-amber-600',
                  },
                  {
                    label: lang === 'ar' ? 'الوصفات النشطة' : 'Active Prescriptions',
                    value: activeRxCount,
                    icon: Pill,
                    color: 'text-emerald-600',
                  },
                  {
                    label: t('portal.newNotifications'),
                    value: unreadNotifs,
                    icon: Bell,
                    color: 'text-sky-600',
                  },
                ].map((kpi) => {
                  const KpiIcon = kpi.icon;
                  return (
                    <StaggerCard
                      key={kpi.label}
                      className="elite-card rounded-2xl p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
                          {formatNumber(kpi.value)}
                        </div>
                        <KpiIcon className={`w-5 h-5 ${kpi.color}`} />
                      </div>
                      <div className="text-xs text-[var(--text-muted)] mt-1.5 font-medium">
                        {kpi.label}
                      </div>
                    </StaggerCard>
                  );
                })}
              </StaggerGrid>

              {/* Next Appointment Card */}
              <RevealUp className="elite-card rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <CalendarCheck className="w-5 h-5 text-[var(--accent-teal)]" />
                    <span>{t('portal.nextAppointment')}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('appointments')}
                    className="text-xs font-semibold text-[var(--accent-blue)] hover:underline cursor-pointer"
                  >
                    {lang === 'ar' ? 'عرض كل المواعيد' : 'View all bookings'}
                  </button>
                </div>

                {upcomingApt ? (
                  <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono-num text-xs font-bold text-[var(--accent-teal)] bg-[var(--accent-teal-soft)] px-2.5 py-1 rounded-md border border-teal-500/20">
                            {upcomingApt.referenceCode}
                          </span>
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border inline-flex items-center gap-1 ${
                              upcomingApt.status === AppointmentStatus.CONFIRMED
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                            }`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                            <span>{t(`status.${upcomingApt.status}`)}</span>
                          </span>

                          {upcomingApt.appointmentType === 'telemedicine' && (
                            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 inline-flex items-center gap-1.5">
                              <Video className="w-3 h-3 text-sky-600" />
                              <span>{lang === 'ar' ? 'استشارة فيديو عن بُعد' : 'Telemedicine Video'}</span>
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-base text-[var(--text-primary)]">
                          {getDoctorName(upcomingApt.doctorId)} · {getDeptName(upcomingApt.departmentId)}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-3 tabular-nums">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
                            <span>{formatDate(upcomingApt.date)}</span>
                          </span>
                          <span>·</span>
                          <span className="flex items-center gap-1 font-semibold text-[var(--accent-teal)]">
                            <Clock className="w-3.5 h-3.5" />
                            <span>{upcomingApt.timeSlot}</span>
                          </span>
                          {(getDeptLocation(upcomingApt.departmentId) || getDeptFloor(upcomingApt.departmentId)) && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)]">
                                {getDeptFloor(upcomingApt.departmentId) && (
                                  <span className="font-mono-num font-bold text-[var(--accent-teal)]">
                                    {getDeptFloor(upcomingApt.departmentId)!.code}
                                  </span>
                                )}
                                <MapPin className="w-3 h-3 text-[var(--accent-blue)] shrink-0" />
                                <span>
                                  {getDeptLocation(upcomingApt.departmentId) ||
                                    (lang === 'ar'
                                      ? getDeptFloor(upcomingApt.departmentId)?.nameAr
                                      : getDeptFloor(upcomingApt.departmentId)?.nameEn)}
                                </span>
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                        {(() => {
                          const joinState = getTelemedicineJoinState(upcomingApt, nowMs);
                          if (joinState === 'available') {
                            return (
                              <button
                                type="button"
                                onClick={() => setTelemedicineApt(upcomingApt)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer shadow-md transition-all hover:scale-105 active:scale-100"
                              >
                                <Video className="w-3.5 h-3.5 animate-pulse" />
                                <span>{t('portal.startVideoCall')}</span>
                              </button>
                            );
                          }
                          if (joinState === 'upcoming') {
                            return (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200 text-xs font-semibold">
                                <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                                <span>{t('portal.telemedicineScheduledNotice')}</span>
                              </span>
                            );
                          }
                          if (joinState === 'ended') {
                            return (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] text-xs font-semibold">
                                <Clock className="w-3.5 h-3.5 shrink-0" />
                                <span>{t('portal.telemedicineWindowEnded')}</span>
                              </span>
                            );
                          }
                          return null;
                        })()}
                        <button
                          type="button"
                          onClick={() => setViewingApt(upcomingApt)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-primary)] cursor-pointer shadow-xs transition-colors"
                        >
                          <Printer className="w-3.5 h-3.5 text-teal-600" />
                          <span>{lang === 'ar' ? 'عرض وطباعة التذكرة' : 'View & Print Ticket'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadIcsCalendar(upcomingApt)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer shadow-xs transition-all"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'إضافة للتقويم' : 'Add to Calendar'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Pre-Visit Interactive Checklist for Upcoming Appointment */}
                    <div className="pt-3 border-t border-[var(--border-subtle)]">
                      <PreVisitPreparationCard
                        departmentId={upcomingApt.preparationGuideKey || upcomingApt.departmentId}
                        deptName={getDeptName(upcomingApt.departmentId)}
                        lang={lang}
                        compact={true}
                        interactive={true}
                        appointmentId={upcomingApt.id}
                        appointmentType={upcomingApt.appointmentType || 'in_person'}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">{t('portal.noUpcoming')}</p>
                )}
              </RevealUp>

              {/* Active Prescriptions Preview */}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <Pill className="w-5 h-5 text-emerald-600" />
                    <span>{lang === 'ar' ? 'أحدث الوصفات الطبية السارية' : 'Active Prescriptions'}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('prescriptions')}
                    className="text-xs font-semibold text-[var(--accent-blue)] hover:underline cursor-pointer"
                  >
                    {lang === 'ar' ? 'عرض السجل الكامل' : 'View full Rx record'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {myPrescriptions.slice(0, 2).map((rx) => (
                    <div
                      key={rx.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 flex flex-col justify-between space-y-3"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono-num text-[11px] font-bold text-[var(--accent-teal)]">
                            {rx.rxNumber}
                          </span>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                            {lang === 'ar' ? 'سارية' : 'Active'}
                          </span>
                        </div>
                        <h3 className="font-bold text-sm text-[var(--text-primary)] mt-1.5">
                          {lang === 'ar' ? rx.medicationAr : rx.medicationEn}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                          {lang === 'ar' ? rx.dosageAr : rx.dosageEn}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-xs">
                        <span className="text-[var(--text-muted)] text-[11px]">
                          {lang === 'ar' ? rx.doctorNameAr : rx.doctorNameEn}
                        </span>
                        <button
                          type="button"
                          onClick={() => setViewingRx(rx)}
                          className="inline-flex items-center gap-1 text-[var(--accent-teal)] font-bold hover:underline cursor-pointer"
                        >
                          <Printer className="w-3 h-3" />
                          <span>{lang === 'ar' ? 'عرض وطباعة الوصفة' : 'Print Rx'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* APPOINTMENTS TAB */}
          {activeTab === 'appointments' && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <CalendarCheck className="w-5 h-5 text-[var(--accent-teal)]" />
                    <span>{t('portal.tabs.appointments')}</span>
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {lang === 'ar'
                      ? 'استعرض تذاكر المواعيد واطبعها، أو قم بتعديل/إلغاء الحجز قبل موعد الحجز فقط.'
                      : 'View and print appointment tickets, or reschedule/cancel strictly prior to scheduled time.'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] overflow-x-auto">
                  {(['all', 'confirmed', 'pending', 'completed', 'cancelled'] as const).map(
                    (filterKey) => (
                      <button
                        key={filterKey}
                        type="button"
                        onClick={() => setAptFilter(filterKey)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                          aptFilter === filterKey
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {filterKey === 'all'
                          ? lang === 'ar'
                            ? 'الكل'
                            : 'All'
                          : t(`status.${filterKey}`)}
                      </button>
                    )
                  )}
                </div>
              </div>

              {filteredAppointments.length === 0 ? (
                <div className="py-12 text-center text-sm text-[var(--text-muted)]">
                  {t('common.empty')}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredAppointments.map((apt) => {
                    const isUpcoming =
                      apt.status === AppointmentStatus.CONFIRMED ||
                      apt.status === AppointmentStatus.PENDING;
                    const canModify = isBeforeAppointmentTime(apt);

                    return (
                      <div
                        key={apt.id}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 space-y-4 hover:border-[var(--accent-teal)] transition-colors shadow-xs"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono-num text-xs font-extrabold text-[var(--accent-teal)] bg-[var(--bg-surface)] px-2.5 py-1 rounded-lg border border-[var(--border-subtle)]">
                              {apt.referenceCode}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(apt.referenceCode)}
                              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 rounded-md cursor-pointer"
                              title={lang === 'ar' ? 'نسخ رقم الحجز' : 'Copy code'}
                            >
                              {copiedCode === apt.referenceCode ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <span
                              className={`text-xs font-bold px-2.5 py-0.5 rounded-full border inline-flex items-center gap-1.5 ${
                                apt.status === AppointmentStatus.CONFIRMED
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                  : apt.status === AppointmentStatus.PENDING
                                  ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                                  : apt.status === AppointmentStatus.COMPLETED
                                  ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800'
                                  : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                              }`}
                            >
                              {apt.status === AppointmentStatus.CONFIRMED && (
                                <CheckCircle2 className="w-3 h-3" />
                              )}
                              {apt.status === AppointmentStatus.PENDING && (
                                <Clock className="w-3 h-3" />
                              )}
                              {apt.status === AppointmentStatus.COMPLETED && (
                                <Check className="w-3 h-3" />
                              )}
                              {apt.status === AppointmentStatus.CANCELLED && (
                                <XCircle className="w-3 h-3" />
                              )}
                              <span>{t(`status.${apt.status}`)}</span>
                            </span>

                            {apt.appointmentType === 'telemedicine' && (
                              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 inline-flex items-center gap-1.5">
                                <Video className="w-3 h-3 text-sky-600" />
                                <span>{lang === 'ar' ? 'استشارة فيديو عن بُعد' : 'Telemedicine Video'}</span>
                              </span>
                            )}
                          </div>

                          <div className="text-xs text-[var(--text-muted)]">
                            {lang === 'ar' ? 'تاريخ الحجز: ' : 'Booked: '}
                            {formatDate(apt.createdAt || apt.date)}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                          <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                            <div className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                              <Stethoscope className="w-3 h-3 text-[var(--accent-teal)]" />
                              <span>{lang === 'ar' ? 'الطبيب والعيادة' : 'Physician & Clinic'}</span>
                            </div>
                            <div className="font-bold text-[var(--text-primary)]">
                              {getDoctorName(apt.doctorId)}
                            </div>
                            <div className="text-xs text-[var(--accent-blue)]">
                              {getDoctorSpecialty(apt.doctorId)}
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                            <div className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-[var(--accent-teal)]" />
                              <span>{t('portal.clinicFloorLabel')}</span>
                            </div>
                            <div className="font-bold text-[var(--text-primary)]">
                              {getDeptName(apt.departmentId)}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
                              {getDeptFloor(apt.departmentId) && (
                                <span className="font-mono-num font-bold px-1.5 py-0.5 rounded bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] text-[10px]">
                                  {getDeptFloor(apt.departmentId)!.code}
                                </span>
                              )}
                              <span>
                                {getDeptLocation(apt.departmentId) || t('portal.mainOutpatientWing')}
                              </span>
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                            <div className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-[var(--accent-teal)]" />
                              <span>{lang === 'ar' ? 'الموعد المحدد' : 'Scheduled Window'}</span>
                            </div>
                            <div className="font-bold text-[var(--accent-teal)] tabular-nums">
                              {formatDate(apt.date)}
                            </div>
                            <div className="text-xs font-semibold tabular-nums text-[var(--text-secondary)]">
                              {apt.timeSlot} (30 min)
                            </div>
                          </div>
                        </div>

                        {apt.notes && (
                          <div className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                            <span className="font-bold text-[var(--text-muted)]">
                              {lang === 'ar' ? 'ملاحظات: ' : 'Notes: '}
                            </span>
                            {apt.notes}
                          </div>
                        )}

                        {/* Pre-Visit Preparation Checklist — shown only for upcoming appointments */}
                        {isUpcoming && (
                          <PreVisitPreparationCard
                            departmentId={apt.preparationGuideKey || apt.departmentId}
                            deptName={getDeptName(apt.departmentId)}
                            lang={lang}
                            compact={false}
                            interactive={true}
                            appointmentId={apt.id}
                            appointmentType={apt.appointmentType || 'in_person'}
                          />
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
                          <div className="flex flex-wrap items-center gap-2">
                            {(() => {
                              const joinState = getTelemedicineJoinState(apt, nowMs);
                              if (joinState === 'available') {
                                return (
                                  <button
                                    type="button"
                                    onClick={() => setTelemedicineApt(apt)}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer shadow-md transition-all hover:scale-105 active:scale-100"
                                  >
                                    <Video className="w-3.5 h-3.5 animate-pulse" />
                                    <span>{t('portal.startVideoCall')}</span>
                                  </button>
                                );
                              }
                              if (joinState === 'upcoming') {
                                return (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200 text-xs font-semibold">
                                    <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                                    <span>{t('portal.telemedicineScheduledNotice')}</span>
                                  </span>
                                );
                              }
                              if (joinState === 'ended') {
                                return (
                                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] text-xs font-semibold">
                                    <Clock className="w-3.5 h-3.5 shrink-0" />
                                    <span>{t('portal.telemedicineWindowEnded')}</span>
                                  </span>
                                );
                              }
                              return null;
                            })()}

                            <button
                              type="button"
                              onClick={() => setViewingApt(apt)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-primary)] cursor-pointer shadow-xs transition-colors"
                            >
                              <Printer className="w-3.5 h-3.5 text-teal-600" />
                              <span>
                                {lang === 'ar' ? 'عرض وطباعة التذكرة' : 'View & Print Ticket'}
                              </span>
                            </button>

                            {isUpcoming && canModify && (
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCalendarMenuOpenAptId(
                                      calendarMenuOpenAptId === apt.id ? null : apt.id
                                    )
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer shadow-xs transition-colors"
                                >
                                  <CalendarPlus className="w-3.5 h-3.5" />
                                  <span>{lang === 'ar' ? 'إضافة للتقويم' : 'Calendar'}</span>
                                  <ChevronDown className="w-3 h-3 opacity-80" />
                                </button>

                                {calendarMenuOpenAptId === apt.id && (
                                  <div className="absolute z-20 mt-1.5 w-52 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-lg space-y-1">
                                    <a
                                      href={getGoogleCalendarUrl(apt)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => setCalendarMenuOpenAptId(null)}
                                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                                    >
                                      <span>Google Calendar</span>
                                      <ExternalLink className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => downloadIcsCalendar(apt)}
                                      className="w-full text-start px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                                    >
                                      {lang === 'ar'
                                        ? 'تحميل iCal / Outlook (.ics)'
                                        : 'Download .ics File'}
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Reschedule & Cancel strictly allowed ONLY BEFORE appointment time */}
                          {canModify ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openRescheduleModal(apt)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs font-semibold hover:bg-sky-50 dark:hover:bg-sky-950/30 cursor-pointer transition-colors"
                              >
                                <CalendarClock className="w-3.5 h-3.5" />
                                <span>{lang === 'ar' ? 'تعديل الموعد' : 'Reschedule'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      lang === 'ar'
                                        ? 'هل أنت متأكد من رغبتك في إلغاء هذا الموعد؟'
                                        : 'Are you sure you want to cancel this appointment?'
                                    )
                                  ) {
                                    updateAppointmentStatus(apt.id, AppointmentStatus.CANCELLED);
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer transition-colors"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>{t('portal.cancelBooking')}</span>
                              </button>
                            </div>
                          ) : (
                            isUpcoming && (
                              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                                {lang === 'ar'
                                  ? 'انتهى وقت الموعد — لا يمكن التعديل أو الإلغاء'
                                  : 'Appointment time passed — locked'}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PRESCRIPTIONS TAB */}
          {activeTab === 'prescriptions' && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <Pill className="w-5 h-5 text-emerald-600" />
                    <span>
                      {lang === 'ar'
                        ? 'الوصفات والعلاجات الطبية'
                        : 'Prescriptions & Medication Records'}
                    </span>
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {lang === 'ar'
                      ? 'وصفات علاجية معتمدة رقمياً بتصميم روشتة رسمية للطباعة والتحميل كصورة.'
                      : 'Digitally verified clinical e-Rx prescriptions formatted for print & image download.'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  {(['all', 'active', 'completed'] as const).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setRxFilter(key)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                        rxFilter === key
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {key === 'all'
                        ? lang === 'ar'
                          ? 'الكل'
                          : 'All'
                        : key === 'active'
                        ? lang === 'ar'
                          ? 'سارية'
                          : 'Active'
                        : lang === 'ar'
                        ? 'مكتملة'
                        : 'Completed'}
                    </button>
                  ))}
                </div>
              </div>

              {filteredPrescriptions.length === 0 ? (
                <div className="py-12 text-center text-sm text-[var(--text-muted)]">
                  {t('common.empty')}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredPrescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 space-y-4 shadow-xs hover:border-emerald-500/50 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-num text-xs font-extrabold text-[var(--accent-teal)] bg-[var(--bg-surface)] px-2.5 py-1 rounded-lg border border-[var(--border-subtle)]">
                            {rx.rxNumber}
                          </span>
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border inline-flex items-center gap-1.5 ${
                              rx.status === 'active'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                            }`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                            <span>
                              {rx.status === 'active'
                                ? lang === 'ar'
                                  ? 'وصفة سارية'
                                  : 'Active Rx'
                                : lang === 'ar'
                                ? 'علاج مكتمل'
                                : 'Completed Course'}
                            </span>
                          </span>
                          {rx.status === 'active' && rx.refillsLeft > 0 && (
                            <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/30 px-2 py-0.5 rounded-md">
                              {rx.refillsLeft}{' '}
                              {lang === 'ar' ? 'مرات إعادة صرف' : 'Refills Available'}
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-[var(--text-muted)] tabular-nums">
                          {lang === 'ar' ? 'تاريخ التحرير: ' : 'Prescribed: '}
                          {formatDate(rx.prescribedDate)}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                        <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                          <div className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                            <Pill className="w-3 h-3 text-emerald-600" />
                            <span>{lang === 'ar' ? 'الدواء والجرعة' : 'Medication'}</span>
                          </div>
                          <div className="font-bold text-base text-[var(--text-primary)]">
                            {lang === 'ar' ? rx.medicationAr : rx.medicationEn}
                          </div>
                          <div className="text-xs font-medium text-[var(--accent-teal)]">
                            {lang === 'ar' ? rx.dosageAr : rx.dosageEn}
                          </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                          <div className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                            <Stethoscope className="w-3 h-3 text-[var(--accent-teal)]" />
                            <span>{lang === 'ar' ? 'الطبيب المعالج' : 'Prescriber'}</span>
                          </div>
                          <div className="font-bold text-sm text-[var(--text-primary)]">
                            {lang === 'ar' ? rx.doctorNameAr : rx.doctorNameEn}
                          </div>
                          <div className="text-xs text-[var(--text-muted)]">
                            {lang === 'ar' ? rx.departmentNameAr : rx.departmentNameEn}
                          </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                          <div className="text-xs text-[var(--text-muted)] flex items-center gap-1">
                            <Info className="w-3 h-3 text-teal-600" />
                            <span>{lang === 'ar' ? 'تعليمات الاستخدام' : 'Clinical Instructions'}</span>
                          </div>
                          <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                            {lang === 'ar' ? rx.instructionsAr : rx.instructionsEn}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {lang === 'ar' ? 'صالحة حتى: ' : 'Valid until: '}
                          <span className="font-semibold tabular-nums">
                            {formatDate(rx.expiryDate)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setViewingRx(rx)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-primary)] cursor-pointer shadow-xs transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5 text-teal-600" />
                            <span>{lang === 'ar' ? 'عرض وطباعة الوصفة' : 'Print Rx Sheet'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadPrescriptionSlip(rx)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer shadow-xs transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>
                              {lang === 'ar' ? 'تحميل صورة الوصفة' : 'Download Rx Image'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* LAB & IMAGING RESULTS TAB */}
          {activeTab === 'results' && (
            <div className="elite-card rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <FlaskConical className="w-5 h-5 text-[var(--accent-teal)]" />
                    <span>{t('portal.tabs.results')}</span>
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {lang === 'ar'
                      ? 'النتائج المخبرية وتقارير الأشعة مرفقة بصورة الفحص ومجهزة للتحميل كصورة أو الطباعة للاستلام من المستشفى.'
                      : 'Certified lab & radiology reports with diagnostic images, ready for image export or hospital reception pickup printing.'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  {(['all', 'lab', 'imaging'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setResultsFilter(cat)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                        resultsFilter === cat
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {cat === 'all'
                        ? lang === 'ar'
                          ? 'الكل'
                          : 'All'
                        : cat === 'lab'
                        ? lang === 'ar'
                          ? 'المختبر'
                          : 'Laboratory'
                        : lang === 'ar'
                        ? 'الأشعة'
                        : 'Radiology'}
                    </button>
                  ))}
                </div>
              </div>

              {filteredRecords.length === 0 ? (
                <div className="py-12 text-center text-sm text-[var(--text-muted)]">
                  {t('common.empty')}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredRecords.map((r) => {
                    const isLab = r.category === 'lab';
                    return (
                      <div
                        key={r.id}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 space-y-4 shadow-xs hover:border-[var(--accent-teal)] transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs font-bold px-2.5 py-0.5 rounded-md border flex items-center gap-1 ${
                                isLab
                                  ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800'
                                  : 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800'
                              }`}
                            >
                              {isLab ? (
                                <FlaskConical className="w-3 h-3" />
                              ) : (
                                <Activity className="w-3 h-3" />
                              )}
                              <span>
                                {isLab
                                  ? lang === 'ar'
                                    ? 'تحليل مخبري'
                                    : 'Laboratory'
                                  : lang === 'ar'
                                  ? 'فحص أشعة تشخيصية'
                                  : 'Diagnostic Radiology'}
                              </span>
                            </span>

                            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>{lang === 'ar' ? r.statusAr : r.statusEn}</span>
                            </span>
                          </div>

                          <span className="text-xs text-[var(--text-muted)] tabular-nums flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{formatDate(r.recordedAt)}</span>
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                          <div className="md:col-span-8 space-y-2">
                            <h3 className="font-bold text-base text-[var(--text-primary)]">
                              {lang === 'ar' ? r.titleAr : r.titleEn}
                            </h3>
                            {(r.modalityAr || r.doctorNameAr) && (
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                                {(r.modalityAr || r.modalityEn) && (
                                  <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] font-semibold text-[var(--text-secondary)]">
                                    {lang === 'ar' ? r.modalityAr : r.modalityEn}
                                  </span>
                                )}
                                {(r.doctorNameAr || r.doctorNameEn) && (
                                  <span>
                                    {lang === 'ar' ? 'الطبيب:' : 'Physician:'}{' '}
                                    <strong className="text-[var(--text-primary)]">
                                      {lang === 'ar' ? r.doctorNameAr : r.doctorNameEn}
                                    </strong>
                                  </span>
                                )}
                              </div>
                            )}
                            <p className="text-xs text-[var(--text-secondary)] leading-relaxed bg-[var(--bg-surface)] p-3 rounded-xl border border-[var(--border-subtle)]">
                              <span className="font-bold text-[var(--accent-teal)]">
                                {lang === 'ar' ? 'خلاصة النتائج السريرية: ' : 'Clinical Findings: '}
                              </span>
                              {lang === 'ar' ? r.resultSummaryAr : r.resultSummaryEn}
                            </p>
                            {(r.notesAr || r.notesEn) && (
                              <p className="text-[11px] text-[var(--text-muted)] px-1">
                                <strong className="text-[var(--text-secondary)]">
                                  {lang === 'ar' ? 'ملاحظات الطبيب: ' : 'Physician Notes: '}
                                </strong>
                                {lang === 'ar' ? r.notesAr : r.notesEn}
                              </p>
                            )}
                          </div>

                          {r.imageUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                setRecordImageZoom(1);
                                setViewingRecord(r);
                              }}
                              className="md:col-span-4 group relative rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-slate-950 aspect-[16/10] cursor-pointer text-start"
                              title={lang === 'ar' ? 'تكبير ومعاينة صورة الفحص والتقرير' : 'Zoom & Inspect Scan & Report'}
                            >
                              <img
                                src={r.imageUrl}
                                alt={lang === 'ar' ? r.titleAr : r.titleEn}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                              <span className="absolute top-1.5 end-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-600/90 text-white text-[10px] font-bold opacity-90 group-hover:opacity-100">
                                <ZoomIn className="w-3 h-3" />
                                <span>{lang === 'ar' ? 'تكبير' : 'Zoom'}</span>
                              </span>
                              <span className="absolute bottom-1.5 start-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-bold">
                                <ImageIcon className="w-3 h-3 text-teal-300" />
                                <span>
                                  {isLab
                                    ? lang === 'ar'
                                      ? 'صورة التحليل'
                                      : 'Lab Visual'
                                    : lang === 'ar'
                                    ? 'صورة الأشعة'
                                    : 'Scan Image'}
                                </span>
                              </span>
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {lang === 'ar'
                              ? 'معتمد للطباعة والاستلام من مكتب التقارير والأشعة بالمستشفى'
                              : 'Authorized for hospital printing & medical records counter pickup'}
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setViewingRecord(r)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-primary)] cursor-pointer shadow-xs transition-colors"
                            >
                              <Printer className="w-3.5 h-3.5 text-teal-600" />
                              <span>
                                {lang === 'ar' ? 'عرض وطباعة للمستشفى' : 'View & Print'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadDiagnosticReport(r)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer shadow-xs transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>
                                {r.category === 'imaging'
                                  ? lang === 'ar'
                                    ? 'تحميل صورة التقرير'
                                    : 'Download Report Image'
                                  : lang === 'ar'
                                  ? 'تحميل صورة التقرير'
                                  : 'Download Report Image'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* MEDICAL DOCUMENTS TAB (With Delete Support) */}
          {activeTab === 'documents' && (
            <div className="elite-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                <div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <FileText className="w-5 h-5 text-[var(--accent-teal)]" />
                    <span>{t('portal.tabs.documents')}</span>
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {lang === 'ar'
                      ? 'الوثائق والشهادات الطبية الرسمية مع إمكانية العرض والطباعة أو الحذف من بوابتك.'
                      : 'Official medical records and certificates with view, print, and delete controls.'}
                  </p>
                </div>
                <span className="text-xs text-[var(--text-muted)]">{profileName || user.displayName}</span>
              </div>

              {myDocuments.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] py-8 text-center">
                  {t('common.empty')}
                </p>
              ) : (
                <div className="space-y-3">
                  {myDocuments.map((docItem) => {
                    const docBadgeLabel =
                      docItem.docType === 'lab_report'
                        ? lang === 'ar'
                          ? 'شهادة فحص مخبري'
                          : 'Laboratory Certificate'
                        : docItem.docType === 'discharge'
                        ? lang === 'ar'
                          ? 'تقرير خروج طبي'
                          : 'Discharge Summary'
                        : lang === 'ar'
                        ? 'ملخص زيارة سريرية'
                        : 'Clinical Summary';

                    return (
                      <div
                        key={docItem.id}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs hover:border-[var(--accent-teal)] transition-colors"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                              {docBadgeLabel}
                            </span>
                            <span className="text-xs text-[var(--text-muted)] tabular-nums">
                              {formatDate(docItem.issuedAt)}
                            </span>
                          </div>
                          <div className="font-bold text-sm text-[var(--text-primary)]">
                            {lang === 'ar' ? docItem.titleAr : docItem.titleEn}
                          </div>
                          <div className="text-xs text-[var(--text-muted)]">
                            {getDeptName(docItem.departmentId)}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setViewingDoc(docItem)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-bold cursor-pointer transition-colors shadow-xs"
                          >
                            <Printer className="w-3.5 h-3.5 text-teal-600" />
                            <span>{t('portal.downloadDoc')}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  lang === 'ar'
                                    ? 'هل تريد حذف هذه الوثيقة الطبية من بوابتك؟'
                                    : 'Delete this medical document from your portal?'
                                )
                              ) {
                                deleteMedicalDocument(docItem.id);
                                if (viewingDoc?.id === docItem.id) setViewingDoc(null);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-bold cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* VISITS TAB */}
          {activeTab === 'visits' && (
            <div className="elite-card rounded-2xl p-6 space-y-4">
              <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-[var(--accent-teal)]" />
                <span>{t('portal.tabs.visits')}</span>
              </h2>
              {myVisits.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] py-8 text-center">
                  {t('common.empty')}
                </p>
              ) : (
                <div className="space-y-3">
                  {myVisits.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2 shadow-xs"
                    >
                      <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                        <span className="font-bold text-[var(--accent-teal)] flex items-center gap-1.5">
                          <Stethoscope className="w-3.5 h-3.5" />
                          <span>
                            {getDeptName(v.departmentId)} · {getDoctorName(v.doctorId)}
                          </span>
                        </span>
                        <span className="tabular-nums font-medium">
                          {formatDate(v.visitDate)}
                        </span>
                      </div>
                      <p className="text-sm text-[var(--text-primary)]">
                        {lang === 'ar' ? v.summaryAr : v.summaryEn}
                      </p>
                      <div className="text-xs font-mono-num text-[var(--text-muted)] bg-[var(--bg-surface)] px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] inline-block">
                        {v.vitals}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MESSAGES TAB */}
          {activeTab === 'messages' && (
            <div className="space-y-6">
              <form
                onSubmit={handleInquirySubmit}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4 shadow-xs"
              >
                <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-[var(--accent-teal)]" />
                  <span>{t('portal.sendInquiry')}</span>
                </h2>
                {msgSent && (
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{t('portal.savedSuccess')}</span>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={t('portal.inquirySubject')}
                    className="px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                  />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as typeof category)}
                    className="px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                  >
                    <option value="appointment">
                      {lang === 'ar' ? 'المواعيد' : 'Appointments'}
                    </option>
                    <option value="medical_records">
                      {lang === 'ar' ? 'التقارير والفحوصات' : 'Lab & Records'}
                    </option>
                    <option value="insurance">
                      {lang === 'ar' ? 'التأمين الطبي' : 'Insurance'}
                    </option>
                    <option value="general">{lang === 'ar' ? 'عام' : 'General'}</option>
                  </select>
                </div>
                <textarea
                  rows={3}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={t('portal.inquiryBody')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer hover:bg-teal-500 shadow-xs transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{t('portal.send')}</span>
                </button>
              </form>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3 shadow-xs">
                {myMessages.length === 0 ? (
                  <p className="text-sm text-[var(--text-muted)] py-6 text-center">
                    {t('common.empty')}
                  </p>
                ) : (
                  myMessages.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2 shadow-xs"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[var(--text-primary)]">{m.subject}</span>
                        <span className="text-[var(--accent-teal)] font-semibold">
                          {t(`status.${m.status}`)}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">{m.body}</p>
                      {m.replyText && (
                        <div className="rounded-lg bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-primary)]">
                          <span className="font-bold text-[var(--accent-blue)]">
                            {lang === 'ar' ? 'رد المستشفى: ' : 'Hospital Reply: '}
                          </span>
                          {m.replyText}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === 'notifications' && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3 shadow-xs">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <Bell className="w-5 h-5 text-[var(--accent-teal)]" />
                  <span>{t('portal.tabs.notifications')}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  aria-label={t('admin.close')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>{t('admin.close')}</span>
                </button>
              </div>
              {myNotifications.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] py-8 text-center">
                  {t('common.empty')}
                </p>
              ) : (
                myNotifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-4 flex items-start justify-between gap-3 shadow-xs transition-colors ${
                      n.isRead
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-75'
                        : 'border-teal-400 dark:border-teal-700 bg-[var(--accent-teal-soft)]'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm text-[var(--text-primary)]">
                        {lang === 'ar' ? n.titleAr : n.titleEn}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {lang === 'ar' ? n.bodyAr : n.bodyEn}
                      </p>
                    </div>
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-xs font-bold text-[var(--accent-teal)] hover:underline shrink-0 cursor-pointer"
                      >
                        {t('portal.markRead')}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* PROFILE & SETTINGS TAB (Editable settings EXCEPT locked Phone & Email) */}
          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5 max-w-2xl shadow-xs"
            >
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <Settings className="w-5 h-5 text-[var(--accent-teal)]" />
                  <span>{t('portal.tabs.profile')}</span>
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  {lang === 'ar'
                    ? 'يمكنك تعديل بيانات الملف الشخصي وإعدادات المنصة؛ بينما يظل رقم الهاتف والبريد الإلكتروني الموثقان مقفلين لأغراض التحقق.'
                    : 'Update your personal profile and platform preferences; verified phone and email remain locked for security.'}
                </p>
              </div>

              {profileSaved && (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-200">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{t('portal.savedSuccess')}</span>
                </div>
              )}

              {/* Locked Verified Contact Fields (Phone & Email) */}
              <div className="rounded-xl border border-amber-500/30 bg-amber-50/40 dark:bg-amber-950/20 p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ar'
                      ? 'بيانات الاتصال الموثقة (غير قابلة للتعديل)'
                      : 'Verified Contact Credentials (Read-Only)'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1 flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      <span>{t('booking.patientPhone')}</span>
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      readOnly
                      disabled
                      value={patientRecord?.phone || '+967770000001'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm font-mono-num text-[var(--text-muted)] cursor-not-allowed opacity-80"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1 flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      <span>{t('booking.patientEmail')}</span>
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      readOnly
                      disabled
                      value={user.email || patientRecord?.email || ''}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-sm font-mono-num text-[var(--text-muted)] cursor-not-allowed opacity-80"
                    />
                  </div>
                </div>
              </div>

              {/* Editable Profile Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    {t('booking.patientName')}
                  </label>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    {lang === 'ar' ? 'رقم الهوية الوطنية / الإقامة' : 'National ID / Iqama'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={10}
                    value={profileNationalId}
                    onChange={(e) => setProfileNationalId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    {lang === 'ar' ? 'تاريخ الميلاد' : 'Date of Birth'}
                  </label>
                  <input
                    type="date"
                    value={profileDob}
                    onChange={(e) => setProfileDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    {lang === 'ar' ? 'الجنس' : 'Gender'}
                  </label>
                  <select
                    value={profileGender}
                    onChange={(e) => setProfileGender(e.target.value as 'male' | 'female')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                  >
                    <option value="male">{lang === 'ar' ? 'ذكر' : 'Male'}</option>
                    <option value="female">{lang === 'ar' ? 'أنثى' : 'Female'}</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    {t('nav.insurance')}
                  </label>
                  <input
                    type="text"
                    value={profileInsurance}
                    onChange={(e) => setProfileInsurance(e.target.value)}
                    placeholder={
                      lang === 'ar' ? 'مثال: بوبا العربية / التعاونية' : 'e.g. Bupa Arabia / Tawuniya'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm"
                  />
                </div>
              </div>

              {/* Interface & Notification Preferences */}
              <div className="pt-2 border-t border-[var(--border-subtle)] space-y-3">
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  {lang === 'ar' ? 'تفضيلات العرض والتنبيهات' : 'Display & Alert Settings'}
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={toggleLang}
                    className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors"
                  >
                    {t('nav.language')}: {lang === 'ar' ? 'العربية' : 'English'}
                  </button>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors"
                  >
                    {theme === 'dark' ? t('nav.darkMode') : t('nav.lightMode')}
                  </button>
                </div>

                <label className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remindersEnabled}
                    onChange={(e) => setRemindersEnabled(e.target.checked)}
                    className="rounded accent-teal-600 w-4 h-4"
                  />
                  <span>
                    {lang === 'ar'
                      ? 'تفعيل إشعارات وتنبيهات المواعيد قبل الحضور'
                      : 'Enable pre-visit appointment reminders in portal'}
                  </span>
                </label>
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer shadow-xs hover:opacity-90"
              >
                {t('portal.saveProfile')}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* RESCHEDULE MODAL (Before Appointment Time Only)                           */}
      {/* ========================================================================= */}
      {reschedulingApt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs no-print">
          <form
            onSubmit={handleConfirmReschedule}
            className="bg-[var(--bg-surface)] rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-[var(--border-subtle)] max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  {lang === 'ar' ? 'تعديل موعد الحجز' : 'Reschedule Appointment'}
                </h3>
                <div className="text-xs font-mono-num text-[var(--accent-teal)]">
                  {reschedulingApt.referenceCode} · {getDoctorName(reschedulingApt.doctorId)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReschedulingApt(null)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {rescheduleError && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 p-3 flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{rescheduleError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                {lang === 'ar' ? 'اختر التاريخ الجديد:' : 'Select New Date:'}
              </label>
              <input
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                max={new Date(Date.now() + (settings.maxAdvanceDays || 30) * 86400000)
                  .toISOString()
                  .slice(0, 10)}
                value={rescheduleDate}
                onChange={(e) => {
                  setRescheduleDate(e.target.value);
                  setRescheduleSlot('');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm tabular-nums"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--text-secondary)]">
                {lang === 'ar' ? 'الأوقات المتاحة:' : 'Available Time Slots:'}
              </label>
              {rescheduleSlots.length === 0 ? (
                <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3 rounded-xl">
                  {t('booking.noSlotsForDate')}
                </p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-0.5">
                  {rescheduleSlots.map((slot) => {
                    const active = rescheduleSlot === slot.time;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={slot.occupied}
                        onClick={() => setRescheduleSlot(slot.time)}
                        className={`px-2.5 py-2 rounded-lg border text-xs font-bold tabular-nums transition-all ${
                          slot.occupied
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-muted)] line-through opacity-50 cursor-not-allowed'
                            : active
                            ? 'bg-teal-600 border-teal-600 text-white cursor-pointer'
                            : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] hover:border-teal-500 cursor-pointer'
                        }`}
                      >
                        {slot.time}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setReschedulingApt(null)}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold cursor-pointer"
              >
                {t('admin.cancel')}
              </button>
              <button
                type="submit"
                disabled={rescheduleSaving || !rescheduleSlot}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {rescheduleSaving
                  ? t('common.loading')
                  : lang === 'ar'
                  ? 'حفظ الموعد الجديد'
                  : 'Confirm New Time'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PRINTABLE MODAL 1: APPOINTMENT TICKET VOUCHER                             */}
      {/* ========================================================================= */}
      {viewingApt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static">
          <div className="bg-[var(--bg-surface)] print:bg-white print:text-slate-900 rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto print:max-h-none print:overflow-visible p-6 sm:p-8 space-y-5 shadow-2xl border border-[var(--border-subtle)] print:shadow-none print:border-2 print:border-slate-300 relative">
            {/* Hospital Administration Letterhead */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b-2 border-teal-600/30">
              <div className="space-y-1">
                <BrandLogo variant="document" />
                <div className="text-xs font-bold text-teal-700 dark:text-teal-400 print:text-teal-800">
                  {lang === 'ar'
                    ? 'إدارة العيادات الخارجية وحجز المواعيد · تذكرة مراجعة رسمية'
                    : 'Hospital Outpatient Administration · Official Appointment Ticket'}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] print:text-slate-600 flex flex-wrap gap-x-3 gap-y-0.5">
                  <span>{lang === 'ar' ? settings.addressAr : settings.addressEn}</span>
                  <span>·</span>
                  <span dir="ltr">{settings.contactPhone}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingApt(null)}
                className="p-2 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] no-print cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Reference & Status */}
            <div className="p-4 rounded-xl bg-[var(--bg-canvas)] print:bg-slate-50 border border-[var(--border-subtle)] print:border-slate-300 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[var(--text-muted)] print:text-slate-600 font-semibold">
                  {t('booking.referenceCode')}
                </div>
                <div className="text-2xl font-mono-num font-extrabold text-[var(--accent-teal)] print:text-teal-800">
                  {viewingApt.referenceCode}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full border inline-flex items-center gap-1.5 ${
                    viewingApt.status === AppointmentStatus.CONFIRMED
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : viewingApt.status === AppointmentStatus.CANCELLED
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-current" />
                  <span>{t(`status.${viewingApt.status}`)}</span>
                </span>
                {viewingApt.appointmentType === 'telemedicine' && (
                  <span className="text-xs font-bold px-3 py-1 rounded-full border border-sky-300 bg-sky-50 text-sky-700 inline-flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-sky-600" />
                    <span>{lang === 'ar' ? 'استشارة فيديو عن بُعد' : 'Telemedicine Video'}</span>
                  </span>
                )}
                <div className="w-12 h-12 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-slate-900 shrink-0">
                  <QrCode className="w-9 h-9" />
                </div>
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] print:border-slate-300">
                <div className="text-[var(--text-muted)] print:text-slate-600">
                  {lang === 'ar' ? 'اسم المريض' : 'Patient Name'}
                </div>
                <div className="font-bold text-sm text-[var(--text-primary)] print:text-slate-900 mt-0.5">
                  {viewingApt.patientName || profileName || user.displayName}
                </div>
                <div className="text-[var(--text-muted)] print:text-slate-600 font-mono-num mt-0.5">
                  ID: {patientRecord?.nationalId || '1000000001'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] print:border-slate-300">
                <div className="text-[var(--text-muted)] print:text-slate-600">
                  {lang === 'ar' ? 'الطبيب والعيادة' : 'Physician & Clinic'}
                </div>
                <div className="font-bold text-sm text-[var(--text-primary)] print:text-slate-900 mt-0.5">
                  {getDoctorName(viewingApt.doctorId)}
                </div>
                <div className="text-[var(--accent-blue)] print:text-sky-800">
                  {getDoctorSpecialty(viewingApt.doctorId)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] print:border-slate-300">
                <div className="text-[var(--text-muted)] print:text-slate-600">
                  {lang === 'ar' ? 'القسم والموقع' : 'Department & Floor'}
                </div>
                <div className="font-bold text-sm text-[var(--text-primary)] print:text-slate-900 mt-0.5">
                  {getDeptName(viewingApt.departmentId)}
                </div>
                <div className="text-[var(--text-muted)] print:text-slate-600">
                  {getDeptLocation(viewingApt.departmentId)}
                </div>
              </div>
              <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] print:border-slate-300">
                <div className="text-[var(--text-muted)] print:text-slate-600">
                  {lang === 'ar' ? 'الموعد المحدد' : 'Scheduled Time'}
                </div>
                <div className="font-bold text-sm text-[var(--accent-teal)] print:text-teal-800 mt-0.5 tabular-nums">
                  {formatDate(viewingApt.date)} · {viewingApt.timeSlot}
                </div>
                <div className="text-[var(--text-muted)] print:text-slate-600">
                  {lang === 'ar' ? 'مدة الجلسة 30 دقيقة' : 'Duration: 30 minutes'}
                </div>
              </div>
            </div>

            {/* Attendance & Reception Verification */}
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] print:border-slate-400 p-3.5 text-xs text-[var(--text-muted)] print:text-slate-700 space-y-1">
              <div className="font-bold text-[var(--text-primary)] print:text-slate-900">
                {lang === 'ar'
                  ? 'تعليمات الاستقبال والحضور للمستشفى:'
                  : 'Hospital Reception & Attendance Instructions:'}
              </div>
              <p>
                {lang === 'ar'
                  ? 'يرجى التواجد قبل الموعد بـ 15 دقيقة مصطحباً أصل الهوية الوطنية / الإقامة وتذكرة الحجز لإتمام الدخول عبر استقبال العيادات.'
                  : 'Please arrive 15 minutes prior to appointment with original National ID and this ticket for outpatient check-in.'}
              </p>
            </div>

            {/* Modal Actions (including Reschedule / Cancel before appointment time ONLY) */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)] no-print">
              <div className="flex flex-wrap items-center gap-2">
                {(() => {
                  const joinState = getTelemedicineJoinState(viewingApt, nowMs);
                  if (joinState === 'available') {
                    return (
                      <button
                        type="button"
                        onClick={() => {
                          const target = viewingApt;
                          setViewingApt(null);
                          setTelemedicineApt(target);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer shadow-md transition-all hover:scale-105 active:scale-100"
                      >
                        <Video className="w-4 h-4 animate-pulse" />
                        <span>{t('portal.startVideoCall')}</span>
                      </button>
                    );
                  }
                  if (joinState === 'upcoming') {
                    return (
                      <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200 text-xs font-semibold">
                        <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                        <span>{t('portal.telemedicineScheduledNotice')}</span>
                      </span>
                    );
                  }
                  return null;
                })()}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer shadow-xs"
                >
                  <Printer className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'طباعة التذكرة' : 'Print Ticket'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadIcsCalendar(viewingApt)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold cursor-pointer"
                >
                  <CalendarPlus className="w-4 h-4 text-teal-600" />
                  <span>{lang === 'ar' ? 'تحميل التقويم' : 'Download iCal'}</span>
                </button>
                {isBeforeAppointmentTime(viewingApt) && (
                  <>
                    <button
                      type="button"
                      onClick={() => openRescheduleModal(viewingApt)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs font-bold cursor-pointer"
                    >
                      <CalendarClock className="w-4 h-4" />
                      <span>{lang === 'ar' ? 'تعديل الحجز' : 'Reschedule'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            lang === 'ar'
                              ? 'هل أنت متأكد من إلغاء هذا الحجز؟'
                              : 'Confirm cancelling this appointment?'
                          )
                        ) {
                          updateAppointmentStatus(viewingApt.id, AppointmentStatus.CANCELLED);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{t('portal.cancelBooking')}</span>
                    </button>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setViewingApt(null)}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold cursor-pointer"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PRINTABLE MODAL 2: REDESIGNED CLINICAL e-Rx PRESCRIPTION SHEET            */}
      {/* ========================================================================= */}
      {viewingRx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static">
          <div className="bg-white text-slate-900 rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto print:max-h-none print:overflow-visible shadow-2xl border-2 border-slate-200 print:shadow-none print:border-slate-300 relative overflow-hidden">
            {/* Top Clinical Letterhead Strip */}
            <div className="bg-[#0A192F] text-white p-5 sm:p-6 flex items-start justify-between gap-4 border-b-4 border-teal-500">
              <div className="space-y-1">
                <div className="text-lg font-extrabold tracking-tight">
                  {lang === 'ar' ? settings.hospitalNameAr : settings.hospitalNameEn}
                </div>
                <div className="text-xs font-bold text-teal-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {lang === 'ar'
                      ? 'وصفة علاجية رقمية معتمدة (e-Rx) — صالحة للصرف الطبي'
                      : 'Official Electronic Prescription Sheet (e-Rx)'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300">
                  {settings.contactPhone} · {lang === 'ar' ? settings.addressAr : settings.addressEn}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingRx(null)}
                className="p-2 rounded-lg text-slate-300 hover:bg-white/10 no-print cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              {/* Rx Serial & Validity Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-teal-50 border border-teal-200">
                <div>
                  <div className="text-[11px] font-bold text-teal-800 uppercase">
                    {lang === 'ar' ? 'رقم الوصفة المرجعي' : 'Prescription Serial'}
                  </div>
                  <div className="text-xl font-mono-num font-extrabold text-[#0A192F]">
                    {viewingRx.rxNumber}
                  </div>
                </div>
                <div className="text-xs text-slate-700 space-y-0.5 text-end">
                  <div>
                    {lang === 'ar' ? 'تاريخ التحرير: ' : 'Issued: '}
                    <span className="font-bold tabular-nums">
                      {formatDate(viewingRx.prescribedDate)}
                    </span>
                  </div>
                  <div>
                    {lang === 'ar' ? 'صالحة حتى: ' : 'Valid Until: '}
                    <span className="font-bold tabular-nums">
                      {formatDate(viewingRx.expiryDate)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Patient & Prescriber Split Table */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="text-slate-500 font-semibold">
                    {lang === 'ar' ? 'بيانات المريض' : 'Patient Information'}
                  </div>
                  <div className="font-extrabold text-sm text-slate-900 mt-0.5">
                    {profileName || user.displayName}
                  </div>
                  <div className="font-mono-num text-slate-600 mt-0.5">
                    ID: {patientRecord?.nationalId || '1000000001'}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="text-slate-500 font-semibold">
                    {lang === 'ar' ? 'الطبيب المعالج والقسم' : 'Prescribing Physician'}
                  </div>
                  <div className="font-extrabold text-sm text-slate-900 mt-0.5">
                    {lang === 'ar' ? viewingRx.doctorNameAr : viewingRx.doctorNameEn}
                  </div>
                  <div className="text-sky-700 font-semibold">
                    {lang === 'ar' ? viewingRx.departmentNameAr : viewingRx.departmentNameEn}
                  </div>
                </div>
              </div>

              {/* Signature Clinical Rx Card */}
              <div className="rounded-2xl border-2 border-teal-600/70 p-5 space-y-4 bg-white">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#0A192F] text-teal-300 flex items-center justify-center font-serif font-extrabold text-3xl shrink-0">
                    ℞
                  </div>
                  <div className="space-y-1 flex-1">
                    <div className="text-[11px] font-bold text-teal-700 uppercase">
                      {lang === 'ar' ? 'الدواء الموصوف' : 'Prescribed Medication'}
                    </div>
                    <div className="text-lg font-extrabold text-[#0A192F]">
                      {lang === 'ar' ? viewingRx.medicationAr : viewingRx.medicationEn}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200/70">
                  <div className="text-[11px] font-bold text-teal-800">
                    {lang === 'ar' ? 'الجرعة وطريقة الاستخدام (Sig):' : 'Dosage & Sig:'}
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    {lang === 'ar' ? viewingRx.dosageAr : viewingRx.dosageEn}
                  </div>
                </div>

                <div className="text-xs text-slate-700 leading-relaxed pt-1">
                  <span className="font-bold text-slate-900">
                    {lang === 'ar' ? 'تعليمات الصرف: ' : 'Dispensing Instructions: '}
                  </span>
                  {lang === 'ar' ? viewingRx.instructionsAr : viewingRx.instructionsEn}
                </div>
              </div>

              {/* Signature & Pharmacy Seal Footer */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-200 text-xs">
                <div>
                  <div className="font-bold text-slate-900">
                    {lang === 'ar' ? viewingRx.doctorNameAr : viewingRx.doctorNameEn}
                  </div>
                  <div className="text-slate-500">
                    {lang === 'ar' ? 'التوقيع الرقمي المعتمد' : 'Authorized Digital Signature'}
                  </div>
                </div>
                <div className="px-3 py-1.5 rounded-full border-2 border-teal-600 text-teal-800 font-extrabold text-[11px]">
                  {lang === 'ar'
                    ? `معتمد للصرف · إعادة الصرف: ${viewingRx.refillsLeft}`
                    : `PHARMACY SEAL · REFILLS: ${viewingRx.refillsLeft}`}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 no-print">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A192F] hover:opacity-90 text-white text-xs font-bold cursor-pointer shadow-xs"
                  >
                    <Printer className="w-4 h-4 text-teal-300" />
                    <span>{lang === 'ar' ? 'طباعة الوصفة' : 'Print Rx Sheet'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadPrescriptionSlip(viewingRx)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer shadow-xs"
                  >
                    <Download className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'تحميل صورة الوصفة' : 'Download Rx Image'}</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingRx(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  {lang === 'ar' ? 'إغلاق' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PRINTABLE MODAL 3: HOSPITAL PICKUP LAB & RADIOLOGY REPORT + EXAM IMAGE    */}
      {/* ========================================================================= */}
      {viewingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static">
          <div className="bg-white text-slate-900 rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto print:max-h-none print:overflow-visible shadow-2xl border-2 border-slate-200 print:shadow-none print:border-slate-300 relative overflow-hidden">
            {/* Official Hospital Print Letterhead */}
            <div className="bg-[#0A192F] text-white p-5 sm:p-6 flex items-start justify-between gap-4 border-b-4 border-teal-500">
              <div className="space-y-1">
                <div className="text-lg font-extrabold">
                  {lang === 'ar' ? settings.hospitalNameAr : settings.hospitalNameEn}
                </div>
                <div className="text-xs font-bold text-teal-300">
                  {viewingRecord.category === 'imaging'
                    ? lang === 'ar'
                      ? 'قسم الأشعة والتصوير التشخيصي — نموذج الطباعة والاستلام من المستشفى'
                      : 'Department of Radiology & Imaging — Official Hospital Printout'
                    : lang === 'ar'
                    ? 'إدارة المختبرات المركزية — نموذج الطباعة والاستلام من المستشفى'
                    : 'Central Clinical Pathology Lab — Official Hospital Printout'}
                </div>
                <div className="text-[11px] text-slate-300">
                  {lang === 'ar' ? settings.addressAr : settings.addressEn} · {settings.contactPhone}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingRecord(null)}
                className="p-2 rounded-lg text-slate-300 hover:bg-white/10 no-print cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              {/* Patient & Report Header Metadata */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-500 font-semibold">
                    {lang === 'ar' ? 'اسم المريض ورقم الهوية' : 'Patient & National ID'}
                  </div>
                  <div className="font-extrabold text-sm text-slate-900 mt-0.5">
                    {profileName || user.displayName}
                  </div>
                  <div className="font-mono-num text-slate-600">
                    ID: {patientRecord?.nationalId || '1000000001'} · File: {patientUid.slice(0, 12)}
                  </div>
                </div>
                <div className="sm:text-end">
                  <div className="text-slate-500 font-semibold">
                    {lang === 'ar' ? 'عنوان الفحص وتاريخ الاعتماد' : 'Exam & Verification Date'}
                  </div>
                  <div className="font-extrabold text-sm text-[#0A192F] mt-0.5">
                    {lang === 'ar' ? viewingRecord.titleAr : viewingRecord.titleEn}
                  </div>
                  <div className="text-teal-700 font-bold tabular-nums">
                    {formatDate(viewingRecord.recordedAt)} ·{' '}
                    {lang === 'ar' ? viewingRecord.statusAr : viewingRecord.statusEn}
                  </div>
                </div>
              </div>

              {/* Attached Exam / Radiology Scan Image with Zoom, Open & Download Controls */}
              {viewingRecord.imageUrl && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-teal-600" />
                      <span>
                        {viewingRecord.category === 'imaging'
                          ? lang === 'ar'
                            ? 'صورة الأشعة / الفحص التشخيصي المرفقة'
                            : 'Attached Diagnostic Radiology Scan'
                          : lang === 'ar'
                          ? 'مخطط وصورة نتائج الفحص المخبري'
                          : 'Attached Laboratory Biomarker Chart'}
                      </span>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5 no-print">
                      <button
                        type="button"
                        onClick={() =>
                          setRecordImageZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))
                        }
                        title={lang === 'ar' ? 'تصغير' : 'Zoom Out'}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRecordImageZoom(1)}
                        className="px-2 py-1 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[11px] font-mono-num text-slate-700 cursor-pointer"
                      >
                        {Math.round(recordImageZoom * 100)}%
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRecordImageZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))
                        }
                        title={lang === 'ar' ? 'تكبير' : 'Zoom In'}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 cursor-pointer"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                      <a
                        href={viewingRecord.imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-[11px] font-bold"
                      >
                        <ExternalLink className="w-3 h-3 text-teal-600" />
                        <span>{lang === 'ar' ? 'فتح الصورة' : 'Open Image'}</span>
                      </a>
                      <a
                        href={viewingRecord.imageUrl}
                        download={`${viewingRecord.id}-scan.png`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold"
                      >
                        <Download className="w-3 h-3" />
                        <span>{lang === 'ar' ? 'تحميل الصورة' : 'Download Scan'}</span>
                      </a>
                    </div>
                  </div>
                  <div className="rounded-xl overflow-auto border-2 border-slate-300 bg-slate-950 flex items-center justify-center max-h-88 p-2">
                    <img
                      src={viewingRecord.imageUrl}
                      alt={lang === 'ar' ? viewingRecord.titleAr : viewingRecord.titleEn}
                      style={{ transform: `scale(${recordImageZoom})` }}
                      className="max-h-80 object-contain transition-transform duration-200 origin-center"
                    />
                  </div>
                </div>
              )}

              {/* Findings Block */}
              <div className="p-4 rounded-xl border border-teal-200 bg-teal-50/50 space-y-1.5">
                <div className="text-xs font-bold text-teal-900 flex items-center gap-1.5">
                  <FlaskConical className="w-4 h-4 text-teal-700" />
                  <span>
                    {lang === 'ar'
                      ? 'النتائج والتقرير الطبي المعتمد:'
                      : 'Clinical Findings & Specialist Impression:'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                  {lang === 'ar' ? viewingRecord.resultSummaryAr : viewingRecord.resultSummaryEn}
                </p>
                {(viewingRecord.doctorNameAr || viewingRecord.modalityAr || viewingRecord.notesAr) && (
                  <div className="pt-2 border-t border-teal-200/70 text-[11px] text-slate-700 space-y-1">
                    {(viewingRecord.modalityAr || viewingRecord.modalityEn) && (
                      <div>
                        <strong>{lang === 'ar' ? 'نوع الفحص: ' : 'Modality: '}</strong>
                        {lang === 'ar' ? viewingRecord.modalityAr : viewingRecord.modalityEn}
                      </div>
                    )}
                    {(viewingRecord.doctorNameAr || viewingRecord.doctorNameEn) && (
                      <div>
                        <strong>{lang === 'ar' ? 'الطبيب المعتمد: ' : 'Reviewing Physician: '}</strong>
                        {lang === 'ar' ? viewingRecord.doctorNameAr : viewingRecord.doctorNameEn}
                      </div>
                    )}
                    {(viewingRecord.notesAr || viewingRecord.notesEn) && (
                      <div>
                        <strong>{lang === 'ar' ? 'ملاحظات إضافية: ' : 'Additional Notes: '}</strong>
                        {lang === 'ar' ? viewingRecord.notesAr : viewingRecord.notesEn}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Reference Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden text-xs">
                <div className="bg-slate-100 p-2.5 font-bold text-slate-900">
                  {lang === 'ar' ? 'القيم المرجعية للاختبار' : 'Reference Range Assessment'}
                </div>
                <div className="p-3 bg-white space-y-1.5 text-slate-700">
                  {viewingRecord.category === 'lab' ? (
                    <>
                      <div className="flex justify-between">
                        <span>Fasting Blood Glucose</span>
                        <span className="font-semibold tabular-nums text-emerald-700">
                          94 mg/dL [70 - 99] (Normal)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Total Cholesterol</span>
                        <span className="font-semibold tabular-nums text-emerald-700">
                          172 mg/dL [&lt; 200] (Optimal)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Triglycerides / Hemoglobin</span>
                        <span className="font-semibold tabular-nums text-emerald-700">
                          128 mg/dL / 14.2 g/dL (Normal)
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span>Ejection Fraction (LVEF)</span>
                        <span className="font-semibold tabular-nums text-emerald-700">
                          62% [55 - 70%] (Normal)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Left Ventricular Wall Motion</span>
                        <span className="font-semibold text-emerald-700">
                          Normokinetic (No regional defect)
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Hospital Pickup & Verification Block */}
              <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="font-extrabold text-[#0A192F]">
                    {lang === 'ar'
                      ? 'تعليمات الطباعة والاستلام من المستشفى:'
                      : 'Hospital Counter Pickup Instructions:'}
                  </div>
                  <p className="text-slate-600">
                    {lang === 'ar'
                      ? 'يرجى إبراز أصل الهوية الوطنية وهذا التقرير المطبوع عند مكتب التقارير الطبية والأشعة (الطابق الأرضي) لاستلام النسخة الورقية المختومة أو قرص الأشعة (CD).'
                      : 'Present original National ID and this printout at the Ground Floor Medical Records & Radiology Desk to collect stamped originals or imaging CD.'}
                  </p>
                </div>
                <div className="shrink-0 text-center px-4 py-2.5 rounded-xl border border-teal-600 bg-white">
                  <div className="font-extrabold text-teal-800 text-[11px]">
                    {lang === 'ar' ? 'ختم الاعتماد الطبي' : 'CLINICAL STAMP'}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
                    {lang === 'ar'
                      ? viewingRecord.doctorNameAr || 'استشاري التشخيص'
                      : viewingRecord.doctorNameEn || 'Diagnostic Lead'}
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 no-print">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A192F] hover:opacity-90 text-white text-xs font-bold cursor-pointer shadow-xs"
                  >
                    <Printer className="w-4 h-4 text-teal-300" />
                    <span>
                      {lang === 'ar' ? 'طباعة التقرير للمستشفى' : 'Print Hospital Report'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadDiagnosticReport(viewingRecord)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer shadow-xs"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {lang === 'ar' ? 'تحميل صورة التقرير' : 'Download Report Image'}
                    </span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingRecord(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  {lang === 'ar' ? 'إغلاق' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PRINTABLE MODAL 4: MEDICAL DOCUMENT PREVIEW                               */}
      {/* ========================================================================= */}
      {viewingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static">
          <div className="bg-[var(--bg-surface)] print:bg-white print:text-slate-900 rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-[var(--border-subtle)] print:shadow-none print:border-2 print:border-slate-300 relative">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
              <div>
                <BrandLogo variant="document" />
                <div className="text-xs text-[var(--text-muted)] print:text-slate-600 mt-1">
                  {lang === 'ar' ? 'وثيقة طبية رسمية' : 'Official Hospital Medical Document'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingDoc(null)}
                className="p-2 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] no-print cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 rounded-xl bg-[var(--bg-canvas)] print:bg-slate-50 border border-[var(--border-subtle)] print:border-slate-300 space-y-3">
              <div className="text-xs font-bold text-[var(--accent-teal)] print:text-teal-800">
                {getDeptName(viewingDoc.departmentId)}
              </div>
              <h3 className="text-lg font-bold text-[var(--text-primary)] print:text-slate-900">
                {lang === 'ar' ? viewingDoc.titleAr : viewingDoc.titleEn}
              </h3>
              <div className="text-xs text-[var(--text-muted)] print:text-slate-600 tabular-nums">
                {lang === 'ar' ? 'تاريخ الإصدار: ' : 'Issued on: '}
                {formatDate(viewingDoc.issuedAt)} · {profileName || user.displayName}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)] no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer shadow-xs"
              >
                <Printer className="w-4 h-4" />
                <span>{lang === 'ar' ? 'طباعة الوثيقة' : 'Print Document'}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingDoc(null)}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold cursor-pointer"
              >
                {lang === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Telemedicine Video Consultation Suite Modal */}
      {telemedicineApt && (
        <TelemedicineRoomModal
          appointment={telemedicineApt}
          doctorName={getDoctorName(telemedicineApt.doctorId)}
          doctorSpecialty={getDoctorSpecialty(telemedicineApt.doctorId)}
          doctorPhoto={doctors.find((d) => d.id === telemedicineApt.doctorId)?.photoUrl}
          departmentName={getDeptName(telemedicineApt.departmentId)}
          lang={lang}
          onClose={() => setTelemedicineApt(null)}
        />
      )}
    </div>
  );
};
