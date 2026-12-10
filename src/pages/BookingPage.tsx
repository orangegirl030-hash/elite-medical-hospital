import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  IdCard,
  Info,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Printer,
  QrCode,
  Search,
  ShieldCheck,
  Stethoscope,
  User,
  Video,
} from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { useHospital } from '../contexts/HospitalContext';
import { Appointment } from '../types/hospital';
import { DepartmentIcon, MedicalImage } from '../components/IconRegistry';
import { BrandLogo } from '../components/BrandLogo';
import { PreVisitPreparationCard } from '../components/PreVisitPreparationCard';
import { HOSPITAL_FLOORS } from '../components/Campus3DViewer';
import { SkeletonCard, SkeletonGrid } from '../components/SkeletonLoader';
import { RevealUp } from '../components/MotionEffects';

interface FieldErrors {
  name?: string;
  nationalId?: string;
  phone?: string;
  email?: string;
}


export const BookingPage: React.FC<{
  initialDeptId?: string;
  initialDoctorId?: string;
  onNavigate: (path: string) => void;
}> = ({ initialDeptId = '', initialDoctorId = '', onNavigate }) => {
  const { lang, dir, t, formatDate, formatNumber } = useI18n();
  const {
    user,
    isApproved,
    authReady,
    approvedDepartments,
    approvedDoctors,
    getAvailableSlots,
    createAppointment,
    settings,
    patients,
  } = useHospital();

  const initialDoctorRecord = initialDoctorId
    ? approvedDoctors.find((d) => d.id === initialDoctorId && d.isAvailable)
    : undefined;

  const resolvedInitialDept =
    initialDeptId || initialDoctorRecord?.departmentId || '';

  const [step, setStep] = useState<number>(1);
  const [departmentId, setDepartmentId] = useState(resolvedInitialDept);
  const [doctorId, setDoctorId] = useState(initialDoctorRecord?.id || '');
  const [date, setDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [timeSlot, setTimeSlot] = useState('');
  const [appointmentType, setAppointmentType] = useState<'in_person' | 'telemedicine'>(() => {
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      if (searchParams.get('type') === 'telemedicine') {
        return 'telemedicine';
      }
    }
    return 'in_person';
  });
  const [preferredLanguage, setPreferredLanguage] = useState<'ar' | 'en'>(lang === 'en' ? 'en' : 'ar');
  const [patientName, setPatientName] = useState(user?.displayName || '');
  const [patientNationalId, setPatientNationalId] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientEmail, setPatientEmail] = useState(user?.email || '');
  const [notes, setNotes] = useState('');
  const [deptSearch, setDeptSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmedApt, setConfirmedApt] = useState<Appointment | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [calendarMenuOpen, setCalendarMenuOpen] = useState(false);

  // Auto-fill from patient profile if available
  useEffect(() => {
    if (user?.uid) {
      const pRecord = patients.find((p) => p.id === user.uid);
      if (pRecord) {
        if (!patientName && (pRecord.nameAr || pRecord.nameEn)) {
          setPatientName(lang === 'ar' ? pRecord.nameAr : pRecord.nameEn);
        }
        if (!patientNationalId && pRecord.nationalId) {
          setPatientNationalId(pRecord.nationalId);
        }
        if (!patientPhone && pRecord.phone) {
          setPatientPhone(pRecord.phone);
        }
        if (!patientEmail && pRecord.email) {
          setPatientEmail(pRecord.email);
        }
      }
    }
  }, [user?.uid, patients, lang]);

  const selectedDept = approvedDepartments.find((d) => d.id === departmentId);
  const getDeptFloor = (floorLabelAr?: string, floorLabelEn?: string) =>
    HOSPITAL_FLOORS.find((f) =>
      f.matchKeywords.some(
        (kw) => floorLabelAr?.includes(kw) || floorLabelEn?.includes(kw)
      )
    );
  const selectedDeptFloor = selectedDept
    ? getDeptFloor(selectedDept.floorLabelAr, selectedDept.floorLabelEn)
    : undefined;
  const filteredBookingDepts = approvedDepartments.filter((d) => {
    const q = deptSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      d.nameAr.toLowerCase().includes(q) ||
      d.nameEn.toLowerCase().includes(q) ||
      d.descriptionAr.toLowerCase().includes(q) ||
      d.descriptionEn.toLowerCase().includes(q) ||
      (d.floorLabelAr || '').toLowerCase().includes(q) ||
      (d.floorLabelEn || '').toLowerCase().includes(q)
    );
  });
  const deptDoctors = approvedDoctors.filter(
    (d) => d.departmentId === departmentId && d.isAvailable
  );
  const selectedDoctor = approvedDoctors.find((d) => d.id === doctorId);

  const slots = useMemo(() => {
    if (!doctorId || !date) return [];
    return getAvailableSlots(doctorId, date);
  }, [doctorId, date, getAvailableSlots]);

  const minDate = new Date().toISOString().slice(0, 10);
  const maxDate = new Date(
    Date.now() + (settings.maxAdvanceDays || 30) * 86400000
  )
    .toISOString()
    .slice(0, 10);

  const NextIcon = dir === 'rtl' ? ChevronLeft : ChevronRight;
  const PrevIcon = dir === 'rtl' ? ChevronRight : ChevronLeft;

  // Validation function
  const validatePatientFields = (
    name: string,
    idNum: string,
    ph: string,
    em: string
  ): FieldErrors => {
    const errors: FieldErrors = {};

    // Patient Name
    const trimmedName = name.trim();
    if (!trimmedName) {
      errors.name =
        lang === 'ar'
          ? 'الاسم الكامل للمريض مطلوب.'
          : 'Patient full name is required.';
    } else if (trimmedName.length < 3) {
      errors.name =
        lang === 'ar'
          ? 'الاسم يجب أن يتكون من 3 أحرف على الأقل.'
          : 'Name must contain at least 3 characters.';
    }

    // National ID / Iqama: 10 numeric digits
    const cleanId = idNum.replace(/\s+/g, '');
    if (!cleanId) {
      errors.nationalId =
        lang === 'ar'
          ? 'رقم الهوية الوطنية أو الإقامة مطلوب.'
          : 'National ID or Iqama number is required.';
    } else if (!/^\d{10}$/.test(cleanId)) {
      errors.nationalId =
        lang === 'ar'
          ? 'رقم الهوية / الإقامة يجب أن يتكون من 10 أرقام (مثال: 1000000001).'
          : 'National ID / Iqama must be exactly 10 numeric digits.';
    }

    // Phone Number: Yemeni or international 9-15 digits
    const cleanPhone = ph.replace(/[\s\-\(\)]/g, '');
    if (!cleanPhone) {
      errors.phone =
        lang === 'ar'
          ? 'رقم الهاتف مطلوب لتأكيد الحجز.'
          : 'Phone number is required for booking confirmation.';
    } else if (!/^(\+?[0-9]{9,15})$/.test(cleanPhone)) {
      errors.phone =
        lang === 'ar'
          ? 'رقم هاتف غير صالح. يرجى إدخال رقم صحيح (مثال: 77xxxxxxx أو +96777xxxxxxx).'
          : 'Invalid phone number format (e.g. +967 77x xxx xxx).';
    }

    // Email
    const trimmedEmail = em.trim();
    if (!trimmedEmail) {
      errors.email =
        lang === 'ar'
          ? 'البريد الإلكتروني مطلوب لإرسال تذكرة الموعد.'
          : 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(trimmedEmail)) {
      errors.email =
        lang === 'ar'
          ? 'صيغة البريد الإلكتروني غير صحيحة.'
          : 'Please enter a valid email address.';
    }

    return errors;
  };

  const handleFieldBlur = (field: keyof FieldErrors) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
    const currentErrors = validatePatientFields(
      patientName,
      patientNationalId,
      patientPhone,
      patientEmail
    );
    setFieldErrors(currentErrors);
  };

  const handleFieldChange = (
    field: keyof FieldErrors,
    value: string,
    setter: (v: string) => void
  ) => {
    setter(value);
    if (touchedFields[field]) {
      const nextValues = {
        name: field === 'name' ? value : patientName,
        idNum: field === 'nationalId' ? value : patientNationalId,
        ph: field === 'phone' ? value : patientPhone,
        em: field === 'email' ? value : patientEmail,
      };
      const currentErrors = validatePatientFields(
        nextValues.name,
        nextValues.idNum,
        nextValues.ph,
        nextValues.em
      );
      setFieldErrors(currentErrors);
      if (errorMsg) setErrorMsg('');
    }
  };

  const validateAndNext = () => {
    setErrorMsg('');
    if (step === 1 && !departmentId) {
      setErrorMsg(t('booking.validation.required'));
      return;
    }
    if (step === 2 && !doctorId) {
      setErrorMsg(t('booking.validation.required'));
      return;
    }
    if (step === 3 && !date) {
      setErrorMsg(t('booking.validation.required'));
      return;
    }
    if (step === 4 && !timeSlot) {
      setErrorMsg(t('booking.validation.required'));
      return;
    }
    if (step === 5) {
      const errors = validatePatientFields(
        patientName,
        patientNationalId,
        patientPhone,
        patientEmail
      );
      setTouchedFields({
        name: true,
        nationalId: true,
        phone: true,
        email: true,
      });
      setFieldErrors(errors);
      const firstError = Object.values(errors)[0];
      if (firstError) {
        setErrorMsg(firstError);
        return;
      }
    }
    setStep((s) => Math.min(7, s + 1));
  };

  const handleConfirmSubmit = async () => {
    setErrorMsg('');
    setSubmitting(true);
    const combinedNotes = [
      patientNationalId ? `[ID: ${patientNationalId.trim()}]` : '',
      notes.trim(),
    ]
      .filter(Boolean)
      .join(' ');

    const res = await createAppointment({
      departmentId,
      doctorId,
      date,
      timeSlot,
      patientName: patientName.trim(),
      patientPhone: patientPhone.trim(),
      patientEmail: patientEmail.trim(),
      notes: combinedNotes,
      appointmentType,
      preferredLanguage,
    });
    setSubmitting(false);

    if (!res.ok || !res.appointment) {
      setErrorMsg(
        res.error === 'SLOT_CONFLICT'
          ? t('booking.conflictError')
          : t('booking.validation.required')
      );
      if (res.error === 'SLOT_CONFLICT') {
        setTimeSlot('');
        setStep(4);
      }
      return;
    }

    setConfirmedApt(res.appointment);
    setStep(8);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // Fallback
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    }
  };

  // Google Calendar URL Generator
  const getGoogleCalendarUrl = () => {
    if (!confirmedApt) return '#';
    const [h = '09', m = '00'] = confirmedApt.timeSlot.split(':');
    const pad = (n: number) => String(n).padStart(2, '0');
    const startDate = new Date(
      `${confirmedApt.date}T${h.padStart(2, '0')}:${m.padStart(2, '0')}:00`
    );
    const endDate = new Date(startDate.getTime() + 30 * 60 * 1000);

    const formatUtc = (d: Date) =>
      `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
        d.getUTCHours()
      )}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

    const docName = selectedDoctor
      ? lang === 'ar'
        ? selectedDoctor.nameAr
        : selectedDoctor.nameEn
      : 'Specialist Physician';
    const depName = selectedDept
      ? lang === 'ar'
        ? selectedDept.nameAr
        : selectedDept.nameEn
      : 'Elite Medical Hospital';

    const title = encodeURIComponent(
      `Medical Consultation: ${docName} (${confirmedApt.referenceCode})`
    );
    const details = encodeURIComponent(
      `Elite Medical Hospital Outpatient Consultation\n` +
        `Reference Code: ${confirmedApt.referenceCode}\n` +
        `Physician: ${docName}\n` +
        `Department: ${depName}\n` +
        `Date & Time: ${confirmedApt.date} at ${confirmedApt.timeSlot}\n` +
        `Location: Elite Medical Hospital, Sana'a, Yemen`
    );
    const loc = encodeURIComponent("Elite Medical Hospital, Sana'a, Yemen");
    const dates = `${formatUtc(startDate)}/${formatUtc(endDate)}`;

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${loc}`;
  };

  // Download .ics file
  const downloadIcsCalendar = () => {
    if (!confirmedApt) return;
    const [h = '09', m = '00'] = confirmedApt.timeSlot.split(':');
    const pad = (n: number) => String(n).padStart(2, '0');
    const startDate = new Date(
      `${confirmedApt.date}T${h.padStart(2, '0')}:${m.padStart(2, '0')}:00`
    );
    const endDate = new Date(startDate.getTime() + 30 * 60 * 1000);

    const formatUtc = (d: Date) =>
      `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
        d.getUTCHours()
      )}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

    const docName = selectedDoctor
      ? lang === 'ar'
        ? selectedDoctor.nameAr
        : selectedDoctor.nameEn
      : 'Physician';
    const depName = selectedDept
      ? lang === 'ar'
        ? selectedDept.nameAr
        : selectedDept.nameEn
      : 'Department';

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Elite Medical Hospital//Appointment System//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:apt-${confirmedApt.referenceCode}-${Date.now()}@elitemedical.hospital`,
      `DTSTAMP:${formatUtc(new Date())}`,
      `DTSTART:${formatUtc(startDate)}`,
      `DTEND:${formatUtc(endDate)}`,
      `SUMMARY:Medical Consultation: ${docName} (${confirmedApt.referenceCode})`,
      `DESCRIPTION:Elite Medical Hospital Appointment\\nReference: ${confirmedApt.referenceCode}\\nPhysician: ${docName}\\nDepartment: ${depName}\\nTime: ${confirmedApt.timeSlot}`,
      "LOCATION:Elite Medical Hospital\\, Sana'a\\, Yemen",
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], {
      type: 'text/calendar;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Appointment-${confirmedApt.referenceCode}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setCalendarMenuOpen(false);
  };

  const resetWizard = () => {
    setConfirmedApt(null);
    setDepartmentId('');
    setDoctorId('');
    setTimeSlot('');
    setNotes('');
    setFieldErrors({});
    setTouchedFields({});
    setErrorMsg('');
    setStep(1);
  };

  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <SkeletonCard lines={2} />
        <SkeletonGrid count={6} columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" />
      </div>
    );
  }

  return (
    <RevealUp className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="no-print">
        <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">
          {t('booking.title')}
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1.5">
          {t('booking.subtitle')}
        </p>
        {!user && (
          <p className="mt-2 text-xs text-sky-700 dark:text-sky-400">
            {t('booking.authRequiredNote')}
          </p>
        )}
      </div>

      {/* 8-Step Progress Bar */}
      <div className="elite-card rounded-2xl p-4 no-print">
        <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] mb-2.5">
          <span>
            {t('booking.stepLabel')} {step} {t('booking.of')} 8
          </span>
          <span className="text-[var(--accent-teal)] font-semibold flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-[var(--accent-teal)] animate-pulse motion-reduce:animate-none" />
            {t(`booking.steps.${step}`)}
          </span>
        </div>
        {/* Animated Stepper Connector Track */}
        <div
          aria-hidden="true"
          className="w-full h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden mb-3"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-teal-500 via-emerald-500 to-sky-500 transition-all duration-500 ease-out motion-reduce:transition-none"
            style={{ width: `${Math.min(100, Math.max(12.5, (step / 8) * 100))}%` }}
          />
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
            const done = step > n || (step === 8 && n === 8);
            const current = step === n;
            return (
              <div
                key={n}
                className={`rounded-lg px-2 py-1.5 text-center text-[11px] font-semibold transition-all duration-300 motion-reduce:transition-none ${
                  current
                    ? 'bg-[#0A192F] text-white dark:bg-teal-500 dark:text-slate-950 shadow-sm ring-2 ring-teal-500/35'
                    : done
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                }`}
              >
                <span className="tabular-nums">{n}.</span> {t(`booking.steps.${n}`)}
              </div>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-center gap-2.5 text-sm text-rose-800 dark:text-rose-200 no-print animate-fade-in">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Wizard Card */}
      <div className="elite-card rounded-2xl p-6 sm:p-8">
        {/* Step 1: Select Approved Department & Appointment Mode */}
        {step === 1 && (
          <div className="space-y-6">
            {/* Consultation Mode & Communication Language Selection */}
            <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">
                    {lang === 'ar' ? 'طريقة الاستشارة ونوع الموعد' : 'Consultation Mode & Appointment Type'}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    {lang === 'ar'
                      ? 'متاح لجميع الأقسام: اختر الحضور للمستشفى أو الاستشارة المرئية عن بُعد'
                      : 'Available for all departments: Choose in-hospital visit or remote video consultation'}
                  </p>
                </div>

                {/* Preferred Language Toggle */}
                <div className="flex items-center gap-1.5 self-start sm:self-auto bg-[var(--bg-surface)] p-1 rounded-xl border border-[var(--border-subtle)] shadow-2xs">
                  <Globe className="w-3.5 h-3.5 text-[var(--accent-teal)] ms-1.5" />
                  <span className="text-[11px] font-semibold text-[var(--text-muted)] me-1">
                    {lang === 'ar' ? 'لغة التواصل:' : 'Language:'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('ar')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      preferredLanguage === 'ar'
                        ? 'bg-teal-600 text-white shadow-2xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    العربية
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreferredLanguage('en')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      preferredLanguage === 'en'
                        ? 'bg-teal-600 text-white shadow-2xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setAppointmentType('in_person')}
                  className={`p-3.5 rounded-xl border text-start transition-all cursor-pointer flex items-start gap-3 ${
                    appointmentType === 'in_person'
                      ? 'border-teal-600 bg-[var(--accent-teal-soft)] ring-2 ring-teal-500/20'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-teal-500/50'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      appointmentType === 'in_person'
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-bold text-[var(--text-primary)]">
                        {lang === 'ar' ? 'زيارة حضورية في المستشفى' : 'In-Person Hospital Visit'}
                      </div>
                      {appointmentType === 'in_person' && (
                        <Check className="w-4 h-4 text-teal-600 shrink-0" />
                      )}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-1">
                      {lang === 'ar'
                        ? 'فحص سريري كامل في عيادات مستشفى إيليت الطبية'
                        : 'Comprehensive physical examination at hospital outpatient clinics'}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setAppointmentType('telemedicine')}
                  className={`p-3.5 rounded-xl border text-start transition-all cursor-pointer flex items-start gap-3 ${
                    appointmentType === 'telemedicine'
                      ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/40 ring-2 ring-sky-500/20'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-sky-500/50'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      appointmentType === 'telemedicine'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-[var(--bg-canvas)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                    }`}
                  >
                    <Video className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                        <span>{lang === 'ar' ? 'استشارة فيديو عن بُعد' : 'Telemedicine Video'}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300">
                          {lang === 'ar' ? 'عن بُعد' : 'Virtual'}
                        </span>
                      </div>
                      {appointmentType === 'telemedicine' && (
                        <Check className="w-4 h-4 text-sky-600 shrink-0" />
                      )}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-1">
                      {lang === 'ar'
                        ? 'مكالمة مرئية مباشرة مع الطبيب وترجمة فورية عربي ⇄ إنجليزي'
                        : 'Live HD video consultation with real-time AR ⇄ EN medical translation'}
                    </div>
                  </div>
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-[var(--text-primary)]">
                  {t('booking.selectDepartment')}
                </h2>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    value={deptSearch}
                    onChange={(e) => setDeptSearch(e.target.value)}
                    placeholder={t('booking.searchDepartmentPlaceholder')}
                    className="w-full ps-10 pe-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              {filteredBookingDepts.length === 0 ? (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-8 text-center text-sm text-[var(--text-muted)]">
                  {t('departments.noResults')}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredBookingDepts.map((dept) => {
                    const active = departmentId === dept.id;
                    const floorMeta = getDeptFloor(dept.floorLabelAr, dept.floorLabelEn);
                    const availableDocsInDept = approvedDoctors.filter(
                      (d) => d.departmentId === dept.id && d.isAvailable
                    ).length;
                    return (
                      <button
                        key={dept.id}
                        type="button"
                        onClick={() => {
                          setDepartmentId(dept.id);
                          setDoctorId('');
                          setTimeSlot('');
                          setErrorMsg('');
                        }}
                        className={`elite-card text-start rounded-2xl p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                          active
                            ? 'border-teal-600 bg-[var(--accent-teal-soft)] ring-2 ring-teal-500/30'
                            : 'hover:border-[var(--accent-blue)]'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-2.5">
                            <div className="w-9 h-9 rounded-lg bg-[var(--bg-elevated)] text-[var(--accent-teal)] flex items-center justify-center border border-[var(--border-subtle)] shrink-0">
                              <DepartmentIcon iconKey={dept.iconKey} className="w-4 h-4" />
                            </div>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] max-w-[72%]">
                              {floorMeta && (
                                <span className="font-mono-num font-bold text-[var(--accent-teal)] shrink-0">
                                  {floorMeta.code}
                                </span>
                              )}
                              <span className="truncate">
                                {lang === 'ar' ? dept.floorLabelAr : dept.floorLabelEn}
                              </span>
                            </span>
                          </div>
                          <div className="font-bold text-sm text-[var(--text-primary)]">
                            {lang === 'ar' ? dept.nameAr : dept.nameEn}
                          </div>
                          <p className="text-xs text-[var(--text-muted)] line-clamp-2 mt-1 leading-relaxed">
                            {lang === 'ar' ? dept.descriptionAr : dept.descriptionEn}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] text-[var(--text-muted)] font-mono-num">
                          <span>
                            {formatNumber(availableDocsInDept)} {t('booking.availableDoctorsInDept')}
                          </span>
                          {active && <Check className="w-4 h-4 text-[var(--accent-teal)] shrink-0" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Selected Department Floor & Location Helper */}
              {selectedDept && (
                <div className="rounded-2xl border border-teal-500/30 bg-[var(--bg-canvas)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center justify-center shrink-0 font-mono-num font-bold text-xs border border-teal-500/20">
                      {selectedDeptFloor ? selectedDeptFloor.code : <MapPin className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[var(--accent-teal)]">
                        {t('booking.selectedLocationLabel')}
                      </div>
                      <div className="text-sm font-bold text-[var(--text-primary)]">
                        {lang === 'ar' ? selectedDept.nameAr : selectedDept.nameEn} ·{' '}
                        <span className="text-[var(--accent-blue)]">
                          {lang === 'ar' ? selectedDept.floorLabelAr : selectedDept.floorLabelEn}
                        </span>
                      </div>
                      {selectedDeptFloor && (
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                          {lang === 'ar' ? selectedDeptFloor.descAr : selectedDeptFloor.descEn}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Dynamic Pre-Visit Preparation Checklist for the selected department & mode */}
            {departmentId && (
              <div className="pt-2">
                <PreVisitPreparationCard
                  departmentId={departmentId}
                  deptName={
                    selectedDept
                      ? lang === 'ar'
                        ? selectedDept.nameAr
                        : selectedDept.nameEn
                      : undefined
                  }
                  lang={lang}
                  appointmentType={appointmentType}
                />
              </div>
            )}
          </div>
        )}

        {/* Step 2: Select Available Doctor */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-xl font-bold text-[var(--text-primary)]">
                {t('booking.selectDoctor')}
              </h2>
              {selectedDept && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)]">
                  <MapPin className="w-3.5 h-3.5 text-[var(--accent-teal)] shrink-0" />
                  <span>{lang === 'ar' ? selectedDept.nameAr : selectedDept.nameEn}</span>
                  {selectedDeptFloor && (
                    <span className="font-mono-num text-[var(--accent-blue)]">
                      ({selectedDeptFloor.code})
                    </span>
                  )}
                </span>
              )}
            </div>
            {deptDoctors.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                {t('doctors.noDoctors')}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {deptDoctors.map((doc) => {
                  const active = doctorId === doc.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setDoctorId(doc.id);
                        setTimeSlot('');
                        setErrorMsg('');
                      }}
                      className={`elite-card text-start rounded-2xl p-4 flex items-center gap-4 transition-all cursor-pointer ${
                        active
                          ? 'border-teal-600 bg-[var(--accent-teal-soft)] ring-2 ring-teal-500/30'
                          : 'hover:border-[var(--accent-blue)]'
                      }`}
                    >
                      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-[var(--border-subtle)]">
                        <MedicalImage src={doc.photoUrl} alt={doc.nameEn} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-bold text-sm text-[var(--text-primary)] truncate">
                            {lang === 'ar' ? doc.nameAr : doc.nameEn}
                          </div>
                          {active && <Check className="w-4 h-4 text-[var(--accent-teal)] shrink-0" />}
                        </div>
                        <div className="text-xs text-[var(--accent-blue)] font-medium truncate">
                          {lang === 'ar' ? doc.specialtyAr : doc.specialtyEn}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                          {lang === 'ar' ? doc.qualificationsAr : doc.qualificationsEn}
                        </div>
                        {doc.consultationFee && (
                          <div className="text-xs text-[var(--accent-teal)] font-bold mt-1 font-mono-num">
                            {formatNumber(doc.consultationFee)} {t('common.currency')}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Step 3: Select Date */}
        {step === 3 && (
          <div className="space-y-5 max-w-md">
            <h2 className="text-xl font-bold text-[var(--text-primary)]">
              {t('booking.selectDate')}
            </h2>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[var(--accent-teal)]" />
                <span>{t('booking.steps.3')}</span>
              </label>
              <input
                type="date"
                min={minDate}
                max={maxDate}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setTimeSlot('');
                }}
                className="w-full px-4 py-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] tabular-nums cursor-pointer"
              />
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-secondary)]">
              {slots.filter((s) => !s.occupied).length > 0 ? (
                <span className="text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {formatNumber(slots.filter((s) => !s.occupied).length)}{' '}
                  {t('booking.slotAvailable')} ({formatDate(date)})
                </span>
              ) : (
                <span className="text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  {t('booking.noSlotsForDate')}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Step 4: Select Open Time Slot */}
        {step === 4 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-[var(--text-primary)]">
                {t('booking.selectTime')}
              </h2>
              <span className="text-xs font-semibold text-[var(--text-muted)] bg-[var(--bg-elevated)] px-3 py-1 rounded-lg">
                {formatDate(date)}
              </span>
            </div>

            {slots.length === 0 ? (
              <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-5 text-sm text-amber-800 dark:text-amber-200">
                {t('booking.noSlotsForDate')}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {slots.map((slot) => {
                  const active = timeSlot === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={slot.occupied}
                      onClick={() => {
                        setTimeSlot(slot.time);
                        setErrorMsg('');
                      }}
                      className={`px-3 py-3 rounded-xl border text-center transition-all tabular-nums ${
                        slot.occupied
                          ? 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-muted)] line-through opacity-50 cursor-not-allowed'
                          : active
                          ? 'bg-teal-600 border-teal-600 text-white font-bold cursor-pointer shadow-xs'
                          : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-teal-500 cursor-pointer'
                      }`}
                    >
                      <div className="text-sm font-bold">{slot.time}</div>
                      <div className="text-[10px] mt-0.5">
                        {slot.occupied
                          ? t('booking.slotOccupied')
                          : t('booking.slotAvailable')}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Step 5: Patient Information with Input Validation */}
        {step === 5 && (
          <div className="space-y-5 max-w-xl">
            <div>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">
                {t('booking.patientDetails')}
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                {lang === 'ar'
                  ? 'يرجى التأكد من دقة البيانات لإصدار تذكرة الموعد والتواصل الطبي.'
                  : 'Please ensure accurate patient details for booking voucher and medical verification.'}
              </p>
            </div>

            <div className="space-y-4">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  {t('booking.patientName')} *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 start-0 ps-3.5 flex items-center pointer-events-none text-[var(--text-muted)]">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={patientName}
                    onChange={(e) =>
                      handleFieldChange('name', e.target.value, setPatientName)
                    }
                    onBlur={() => handleFieldBlur('name')}
                    placeholder={
                      lang === 'ar'
                        ? 'الاسم الكامل ثلاثي أو رباعي'
                        : 'Full patient legal name'
                    }
                    className={`w-full ps-10 pe-4 py-2.5 rounded-xl border text-sm text-[var(--text-primary)] bg-[var(--bg-canvas)] transition-colors ${
                      touchedFields.name && fieldErrors.name
                        ? 'border-rose-400 dark:border-rose-700 bg-rose-50/30'
                        : 'border-[var(--border-subtle)] focus:border-teal-500'
                    }`}
                  />
                </div>
                {touchedFields.name && fieldErrors.name && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{fieldErrors.name}</span>
                  </p>
                )}
              </div>

              {/* National ID / Iqama */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5 flex items-center justify-between">
                  <span>
                    {lang === 'ar'
                      ? 'رقم الهوية الوطنية / الإقامة'
                      : 'National ID / Iqama Number'}{' '}
                    *
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] font-normal">
                    {lang === 'ar' ? '10 أرقام' : '10 digits'}
                  </span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 start-0 ps-3.5 flex items-center pointer-events-none text-[var(--text-muted)]">
                    <IdCard className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    dir="ltr"
                    value={patientNationalId}
                    onChange={(e) =>
                      handleFieldChange(
                        'nationalId',
                        e.target.value,
                        setPatientNationalId
                      )
                    }
                    onBlur={() => handleFieldBlur('nationalId')}
                    placeholder="1000000001"
                    className={`w-full ps-10 pe-4 py-2.5 rounded-xl border text-sm text-[var(--text-primary)] bg-[var(--bg-canvas)] font-mono-num transition-colors ${
                      touchedFields.nationalId && fieldErrors.nationalId
                        ? 'border-rose-400 dark:border-rose-700 bg-rose-50/30'
                        : 'border-[var(--border-subtle)] focus:border-teal-500'
                    }`}
                  />
                </div>
                {touchedFields.nationalId && fieldErrors.nationalId ? (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{fieldErrors.nationalId}</span>
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {lang === 'ar'
                      ? 'مطلوب للمطابقة الرسمية عند الاستقبال في المستشفى.'
                      : 'Required for clinical verification at hospital reception desk.'}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Phone Number */}
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    {t('booking.patientPhone')} *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 start-0 ps-3.5 flex items-center pointer-events-none text-[var(--text-muted)]">
                      <Phone className="w-4 h-4" />
                    </div>
                    <input
                      type="tel"
                      dir="ltr"
                      value={patientPhone}
                      onChange={(e) =>
                        handleFieldChange(
                          'phone',
                          e.target.value,
                          setPatientPhone
                        )
                      }
                      onBlur={() => handleFieldBlur('phone')}
                      placeholder="+967 770 000 000"
                      className={`w-full ps-10 pe-4 py-2.5 rounded-xl border text-sm text-[var(--text-primary)] bg-[var(--bg-canvas)] font-mono-num transition-colors ${
                        touchedFields.phone && fieldErrors.phone
                          ? 'border-rose-400 dark:border-rose-700 bg-rose-50/30'
                          : 'border-[var(--border-subtle)] focus:border-teal-500'
                      }`}
                    />
                  </div>
                  {touchedFields.phone && fieldErrors.phone && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{fieldErrors.phone}</span>
                    </p>
                  )}
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                    {t('booking.patientEmail')} *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 start-0 ps-3.5 flex items-center pointer-events-none text-[var(--text-muted)]">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      dir="ltr"
                      value={patientEmail}
                      onChange={(e) =>
                        handleFieldChange(
                          'email',
                          e.target.value,
                          setPatientEmail
                        )
                      }
                      onBlur={() => handleFieldBlur('email')}
                      placeholder="patient@example.com"
                      className={`w-full ps-10 pe-4 py-2.5 rounded-xl border text-sm text-[var(--text-primary)] bg-[var(--bg-canvas)] font-mono-num transition-colors ${
                        touchedFields.email && fieldErrors.email
                          ? 'border-rose-400 dark:border-rose-700 bg-rose-50/30'
                          : 'border-[var(--border-subtle)] focus:border-teal-500'
                      }`}
                    />
                  </div>
                  {touchedFields.email && fieldErrors.email && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{fieldErrors.email}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  {t('booking.notes')}
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? 'اكتب أي أعراض رئيسية، تاريخ طبي سابق، أو استفسار خاص بالطبيب...'
                      : 'State any symptoms, medical history, or specific questions for the physician...'
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 6: Review Summary */}
        {step === 6 && (
          <div className="space-y-5">
            <h2 className="text-xl font-bold text-[var(--text-primary)]">
              {t('booking.reviewTitle')}
            </h2>
            {/* Hospital Administration Header & Official Badge */}
            <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-[var(--accent-teal)] shrink-0" />
                <div className="text-xs">
                  <div className="font-bold text-[var(--text-primary)]">
                    {lang === 'ar' ? settings.hospitalNameAr : settings.hospitalNameEn} —{' '}
                    {lang === 'ar'
                      ? 'إدارة العيادات الخارجية والمواعيد'
                      : 'Hospital Outpatient & Scheduling Management'}
                  </div>
                  <div className="text-[var(--text-muted)] mt-0.5 flex flex-wrap gap-x-2">
                    <span>{lang === 'ar' ? settings.addressAr : settings.addressEn}</span>
                    <span>·</span>
                    <span dir="ltr">{settings.contactPhone}</span>
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] shrink-0 self-start sm:self-auto">
                {lang === 'ar' ? 'تأكيد فوري مباشر' : 'Live Verification'}
              </span>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                  <Stethoscope className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
                  <span>{t('booking.steps.1')}</span>
                </div>
                <div className="font-bold text-[var(--text-primary)] mt-1">
                  {selectedDept
                    ? lang === 'ar'
                      ? selectedDept.nameAr
                      : selectedDept.nameEn
                    : '-'}
                </div>
                {selectedDept && (
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">
                    {lang === 'ar'
                      ? selectedDept.floorLabelAr
                      : selectedDept.floorLabelEn}
                  </div>
                )}
              </div>

              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
                  <span>{t('booking.steps.2')}</span>
                </div>
                <div className="font-bold text-[var(--text-primary)] mt-1">
                  {selectedDoctor
                    ? lang === 'ar'
                      ? selectedDoctor.nameAr
                      : selectedDoctor.nameEn
                    : '-'}
                </div>
                {selectedDoctor && (
                  <div className="text-xs text-[var(--accent-blue)] mt-0.5">
                    {lang === 'ar'
                      ? selectedDoctor.specialtyAr
                      : selectedDoctor.specialtyEn}
                  </div>
                )}
              </div>

              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
                  <span>
                    {t('booking.steps.3')} · {t('booking.steps.4')}
                  </span>
                </div>
                <div className="font-bold text-[var(--accent-teal)] tabular-nums mt-1">
                  {formatDate(date)} · {timeSlot}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">
                  {lang === 'ar' ? 'مدة الجلسة: 30 دقيقة' : 'Duration: 30 minutes'}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                  <IdCard className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
                  <span>{t('booking.patientName')}</span>
                </div>
                <div className="font-bold text-[var(--text-primary)] mt-1">
                  {patientName}
                </div>
                <div
                  className="text-xs font-mono-num text-[var(--text-muted)] mt-0.5"
                  dir="ltr"
                >
                  ID: {patientNationalId} · {patientPhone}
                </div>
              </div>

              {/* Consultation Mode & Language in Review */}
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                  {appointmentType === 'telemedicine' ? (
                    <Video className="w-3.5 h-3.5 text-sky-600" />
                  ) : (
                    <Building2 className="w-3.5 h-3.5 text-teal-600" />
                  )}
                  <span>
                    {lang === 'ar' ? 'نوع الموعد ولغة التواصل' : 'Visit Type & Language'}
                  </span>
                </div>
                <div className="text-sm font-bold text-[var(--text-primary)] mt-1 flex items-center gap-2">
                  <span>
                    {appointmentType === 'telemedicine'
                      ? lang === 'ar'
                        ? 'استشارة فيديو عن بُعد'
                        : 'Telemedicine Video Consultation'
                      : lang === 'ar'
                      ? 'زيارة حضورية بالمستشفى'
                      : 'In-Person Hospital Visit'}
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    {preferredLanguage === 'ar' ? 'العربية' : 'English'}
                  </span>
                </div>
              </div>

              {notes && (
                <div className="sm:col-span-2 p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                  <div className="text-xs text-[var(--text-muted)]">
                    {t('booking.notes')}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-1">
                    {notes}
                  </div>
                </div>
              )}
            </div>

            {/* Pre-Visit Clinical Preparation Checklist Reminder */}
            <div className="pt-1">
              <PreVisitPreparationCard
                departmentId={departmentId}
                deptName={
                  selectedDept
                    ? lang === 'ar'
                      ? selectedDept.nameAr
                      : selectedDept.nameEn
                    : undefined
                }
                lang={lang}
                appointmentType={appointmentType}
              />
            </div>
          </div>
        )}

        {/* Step 7: Final Confirmation Action */}
        {step === 7 && (
          <div className="space-y-5 text-center py-6 max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center justify-center mx-auto shadow-xs">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-extrabold text-[var(--text-primary)]">
              {t('booking.confirmTitle')}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {selectedDoctor
                ? lang === 'ar'
                  ? selectedDoctor.nameAr
                  : selectedDoctor.nameEn
                : ''}{' '}
              · {formatDate(date)} ·{' '}
              <span className="tabular-nums font-semibold">{timeSlot}</span>
            </p>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-secondary)] font-mono-num">
              {patientName} · ID: {patientNationalId}
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmSubmit}
              className="elite-btn-shine inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-teal-600 text-white font-bold text-sm hover:bg-teal-700 disabled:opacity-60 cursor-pointer shadow-md"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t('booking.submitting')}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t('booking.submit')}</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Step 8: Confirmed Reference Ticket Voucher with Print & Calendar Triggers */}
        {step === 8 && confirmedApt && (
          <div className="space-y-6">
            {/* Voucher Container - optimized for on-screen & print */}
            <div className="rounded-2xl border-2 border-teal-600/40 dark:border-teal-500/40 bg-[var(--bg-canvas)] print:bg-white print:text-slate-900 p-6 sm:p-8 space-y-6 shadow-md print:shadow-none relative overflow-hidden">
              {/* Decorative top bar */}
              <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-teal-500 via-sky-500 to-indigo-600" />

              {/* Header with Brand Logo, Hospital Administration Info & Official Badge */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
                <div className="space-y-1">
                  <BrandLogo variant="document" />
                  <div className="text-xs font-bold text-[var(--accent-teal)] mt-1">
                    {lang === 'ar'
                      ? `${settings.hospitalNameAr} · إدارة العيادات الخارجية وحجز المواعيد`
                      : `${settings.hospitalNameEn} · Outpatient & Scheduling Administration`}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] flex flex-wrap gap-x-3 gap-y-0.5">
                    <span>{lang === 'ar' ? settings.addressAr : settings.addressEn}</span>
                    <span>·</span>
                    <span dir="ltr">{settings.contactPhone}</span>
                    <span>·</span>
                    <span>{lang === 'ar' ? settings.workingHoursAr : settings.workingHoursEn}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold border border-emerald-300 dark:border-emerald-800">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'ar'
                        ? 'تذكرة موعد موثقة ومعتمدة'
                        : 'Verified Digital Voucher'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Reference Code & Status Hero Banner */}
              <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-muted)]">
                    {t('booking.referenceCode')}
                  </div>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-2xl sm:text-3xl font-mono-num font-extrabold text-[var(--accent-teal)] tracking-wider">
                      {confirmedApt.referenceCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(confirmedApt.referenceCode)}
                      title={lang === 'ar' ? 'نسخ رقم الحجز' : 'Copy code'}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-primary)] hover:border-teal-500 cursor-pointer no-print"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-600 font-bold">
                            {lang === 'ar' ? 'تم النسخ' : 'Copied'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'نسخ' : 'Copy'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="text-start sm:text-end">
                  <div className="text-xs font-semibold text-[var(--text-muted)]">
                    {t('booking.status')}
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mt-1 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    <span>{t(`status.${confirmedApt.status}`)}</span>
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-1">
                    {lang === 'ar' ? 'تاريخ الإصدار: ' : 'Issued: '}
                    {formatDate(confirmedApt.createdAt || confirmedApt.date)}
                  </div>
                </div>
              </div>

              {/* Voucher Detail Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                {/* Department & Location */}
                <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                  <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                    <Stethoscope className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
                    <span>{t('booking.steps.1')}</span>
                  </div>
                  <div className="font-bold text-base text-[var(--text-primary)]">
                    {selectedDept
                      ? lang === 'ar'
                        ? selectedDept.nameAr
                        : selectedDept.nameEn
                      : '-'}
                  </div>
                  {selectedDept && (
                    <div className="text-xs text-[var(--accent-teal)] flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? selectedDept.floorLabelAr
                          : selectedDept.floorLabelEn}
                      </span>
                    </div>
                  )}
                </div>

                {/* Doctor */}
                <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                  <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
                    <span>{t('booking.steps.2')}</span>
                  </div>
                  <div className="font-bold text-base text-[var(--text-primary)]">
                    {selectedDoctor
                      ? lang === 'ar'
                        ? selectedDoctor.nameAr
                        : selectedDoctor.nameEn
                      : '-'}
                  </div>
                  {selectedDoctor && (
                    <div className="text-xs text-[var(--accent-blue)]">
                      {lang === 'ar'
                        ? selectedDoctor.specialtyAr
                        : selectedDoctor.specialtyEn}
                    </div>
                  )}
                </div>

                {/* Date & Time */}
                <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                  <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
                    <span>
                      {t('booking.steps.3')} · {t('booking.steps.4')}
                    </span>
                  </div>
                  <div className="font-bold text-base text-[var(--text-primary)] tabular-nums">
                    {formatDate(confirmedApt.date)}
                  </div>
                  <div className="text-xs font-semibold text-[var(--accent-teal)] tabular-nums">
                    {confirmedApt.timeSlot} ·{' '}
                    <span>{lang === 'ar' ? '30 دقيقة' : '30 min'}</span>
                  </div>
                </div>

                {/* Patient Profile & ID */}
                <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
                  <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                    <IdCard className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
                    <span>{t('booking.patientName')}</span>
                  </div>
                  <div className="font-bold text-sm text-[var(--text-primary)] truncate">
                    {confirmedApt.patientName || patientName}
                  </div>
                  <div
                    className="text-xs font-mono-num text-[var(--text-muted)]"
                    dir="ltr"
                  >
                    ID: {patientNationalId || 'Verified'}
                  </div>
                </div>
              </div>

              {/* Instructions and QR Verification block */}
              <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <PreVisitPreparationCard
                    departmentId={confirmedApt.departmentId}
                    deptName={
                      selectedDept
                        ? lang === 'ar'
                          ? selectedDept.nameAr
                          : selectedDept.nameEn
                        : undefined
                    }
                    lang={lang}
                    appointmentType={confirmedApt.appointmentType || appointmentType}
                  />
                </div>

                {/* Simulated Verification Stamp / QR */}
                <div className="shrink-0 flex items-center gap-3 p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-center">
                  <div className="w-16 h-16 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent-teal)]">
                    <QrCode className="w-12 h-12" />
                  </div>
                  <div className="text-start">
                    <div className="text-[10px] font-bold text-[var(--text-primary)]">
                      {lang === 'ar' ? 'رمز الدخول السريع' : 'Fast-Track Pass'}
                    </div>
                    <div className="text-[9px] text-[var(--text-muted)] font-mono-num mt-0.5">
                      {confirmedApt.referenceCode}
                    </div>
                    <div className="text-[9px] text-teal-700 dark:text-teal-400 font-medium mt-0.5">
                      {lang === 'ar' ? 'معتمد تلقائياً' : 'Auto-Verified'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Action Toolbar with Print & Calendar Triggers */}
            <div className="flex flex-wrap items-center gap-3 pt-2 no-print">
              {/* Print Ticket Trigger */}
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-bold text-[var(--text-primary)] cursor-pointer shadow-xs transition-colors"
              >
                <Printer className="w-4 h-4 text-teal-600" />
                <span>{t('booking.printTicket')}</span>
              </button>

              {/* Add to Calendar Trigger with Dropdown Options */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setCalendarMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer shadow-xs transition-all"
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>
                    {lang === 'ar' ? 'إضافة إلى التقويم' : 'Add to Calendar'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                </button>

                {calendarMenuOpen && (
                  <div className="absolute z-20 mt-2 w-56 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-lg space-y-1">
                    <a
                      href={getGoogleCalendarUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setCalendarMenuOpen(false)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-sky-600" />
                        <span>Google Calendar</span>
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    </a>
                    <button
                      type="button"
                      onClick={downloadIcsCalendar}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors text-start cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <CalendarPlus className="w-4 h-4 text-teal-600" />
                        <span>
                          {lang === 'ar'
                            ? 'تحميل ملف (Apple / Outlook)'
                            : 'Download iCal / Outlook (.ics)'}
                        </span>
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* Go to Portal */}
              <button
                type="button"
                onClick={() => onNavigate('/portal')}
                className="px-5 py-2.5 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer shadow-xs hover:opacity-90 transition-opacity"
              >
                {t('booking.goToPortal')}
              </button>

              {/* Book Another */}
              <button
                type="button"
                onClick={resetWizard}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[var(--accent-blue)] hover:underline cursor-pointer"
              >
                {t('booking.bookAnother')}
              </button>
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        {step < 8 && (
          <div className="mt-8 pt-5 border-t border-[var(--border-subtle)] flex items-center justify-between no-print">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => {
                setErrorMsg('');
                setStep((s) => Math.max(1, s - 1));
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
            >
              <PrevIcon className="w-4 h-4" />
              <span>{t('booking.previous')}</span>
            </button>

            {step < 7 && (
              <button
                type="button"
                onClick={validateAndNext}
                className="elite-btn-shine inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer shadow-xs hover:opacity-95"
              >
                <span>{t('booking.next')}</span>
                <NextIcon className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </RevealUp>
  );
};
