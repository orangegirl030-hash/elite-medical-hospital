import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Edit2,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Moon,
  Pill,
  Plus,
  Printer,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Star,
  Stethoscope,
  Sun,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';
import { useHospital } from '../contexts/HospitalContext';
import { HERO_IMAGE, ROLE_MATRIX } from '../data/demoSeed';
import { BrandLogo } from '../components/BrandLogo';
import { SkeletonPortal } from '../components/SkeletonLoader';
import { HOSPITAL_FLOORS } from '../components/Campus3DViewer';
import { MedicalPreloader, StaggerCard, StaggerGrid } from '../components/MotionEffects';
import {
  deleteFaqFeedback,
  FAQ_FEEDBACK_STORAGE_KEY,
  FaqFeedbackEntry,
  loadFaqFeedback,
  toggleFaqFeedbackReviewed,
} from '../utils/faqFeedback';
import {
  AdminModuleKey,
  Appointment,
  AppointmentStatus,
  BlogPost,
  Department,
  Doctor,
  DoctorSchedule,
  FaqItem,
  MedicalRecord,
  MedicalService,
  MessageStatus,
  PatientRecord,
  PatientReview,
  PrescriptionItem,
  SystemSettings,
  UserRole,
} from '../types/hospital';

const CHART_COLORS = ['#0284C7', '#0D9488', '#0A192F', '#6366F1', '#F59E0B', '#EC4899'];

const WEEKDAYS_AR = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function exportCsvFile(filename: string, headers: string[], rows: string[][]) {
  const escape = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const formatAuditAction = (action: string, lang: string): string => {
  if (lang !== 'ar') return action;
  const actionMap: Record<string, string> = {
    APPROVE_DEPARTMENT: 'اعتماد قسم طبي',
    CONFIRM_APPOINTMENT: 'تأكيد حجز موعد',
    CANCEL_APPOINTMENT: 'إلغاء حجز موعد',
    CREATE_APPOINTMENT: 'حجز موعد جديد',
    UPDATE_APPOINTMENT_STATUS: 'تحديث حالة الموعد',
    RESCHEDULE_APPOINTMENT: 'إعادة جدولة موعد',
    DELETE_MEDICAL_DOCUMENT: 'حذف وثيقة طبية',
    SAVE_DEPARTMENT: 'حفظ بيانات القسم',
    DELETE_DEPARTMENT: 'حذف قسم',
    SAVE_DOCTOR: 'حفظ بيانات الطبيب',
    DELETE_DOCTOR: 'حذف طبيب',
    UPDATE_SCHEDULE: 'تحديث جدول الأطباء',
    SAVE_SERVICE: 'حفظ خدمة طبية',
    DELETE_SERVICE: 'حذف خدمة طبية',
    SAVE_PATIENT: 'حفظ ملف مريض',
    SAVE_BLOG_POST: 'حفظ مقال طبي',
    DELETE_BLOG_POST: 'حذف مقال',
    SAVE_REVIEW: 'حفظ رأي المريض',
    DELETE_REVIEW: 'حذف رأي المريض',
    SAVE_FAQ: 'حفظ سؤال شائع',
    NEW_MESSAGE: 'استلام استفسار جديد',
    REPLY_MESSAGE: 'الرد على استفسار',
    UPDATE_SETTINGS: 'تحديث إعدادات النظام',
    APPROVE_USER: 'الموافقة على المستخدم',
    REJECT_USER: 'رفض حساب المستخدم',
    PRE_APPROVE_EMAIL: 'إضافة بريد إلكتروني معتمد',
    REMOVE_PRE_APPROVED_EMAIL: 'إزالة بريد إلكتروني معتمد',
    SYSTEM_STARTUP: 'بدء تشغيل النظام',
    AUTH_LOGIN: 'تسجيل دخول إلى النظام',
  };
  return actionMap[action] || action.replace(/_/g, ' ');
};

const formatAuditDetails = (details: string, action: string, lang: string): string => {
  if (lang !== 'ar' || !details) return details;

  if (details.includes('Approved Cardiology department for public visibility')) {
    return 'تم اعتماد قسم طب القلب للعرض في الموقع العام';
  }
  if (details.startsWith('Confirmed booking ')) {
    return `تم تأكيد الحجز رقم ${details.replace('Confirmed booking ', '')}`;
  }
  if (details.startsWith('Booked ')) {
    return `تم حجز موعد برقم ${details.replace('Booked ', '')}`;
  }
  if (details.startsWith('Set status -> ')) {
    const rawSt = details.replace('Set status -> ', '').trim();
    const stMap: Record<string, string> = {
      CONFIRMED: 'مؤكد',
      CANCELLED: 'ملغي',
      COMPLETED: 'مكتمل',
      PENDING: 'قيد الانتظار',
      CONFIRMED_ONLINE: 'مؤكد إلكترونياً',
    };
    return `تم تغيير الحالة إلى: ${stMap[rawSt] || rawSt}`;
  }
  if (details.startsWith('Status=')) {
    const rawSt = details.replace('Status=', '').trim();
    const stMap: Record<string, string> = {
      replied: 'تم الرد',
      read: 'مقروء',
      new: 'جديد',
    };
    return `تم تحديث الحالة: ${stMap[rawSt] || rawSt}`;
  }
  if (details.startsWith('Approved with role=')) {
    const rawRole = details.replace('Approved with role=', '').trim();
    const roleMap: Record<string, string> = {
      system_admin: 'مدير النظام',
      booking_officer: 'مسؤول حجوزات',
      doctor: 'طبيب',
      nurse: 'طاقم تمريض',
      patient: 'مريض',
    };
    return `تمت الموافقة بالصلاحية: ${roleMap[rawRole] || rawRole}`;
  }
  if (details.startsWith('Approved=')) {
    const val = details.replace('Approved=', '').trim();
    return val === 'true' ? 'تم تفعيل القسم واعتماده' : 'تم تعطيل تفعيل القسم';
  }
  if (details === 'Updated hospital settings') return 'تم تحديث إعدادات المستشفى العامة';
  if (details === 'Revoked/rejected user access') return 'تم إلغاء أو رفض وصول المستخدم';
  if (details === 'Removed allowlist entry') return 'تم حذف البريد من القائمة المعتمدة';
  if (details === 'Deleted department') return 'تم حذف القسم بنجاح';
  if (details === 'Removed doctor') return 'تمت إزالة الطبيب بنجاح';
  if (details === 'Removed service') return 'تمت إزالة الخدمة بنجاح';
  if (details === 'Deleted article') return 'تم حذف المقال بنجاح';

  return details;
};

export const AdminDashboardPage: React.FC<{ onNavigate: (path: string) => void }> = ({
  onNavigate,
}) => {
  const { lang, dir, toggleLang, t, formatDate, formatNumber } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const {
    user,
    isApproved,
    isStaff,
    authReady,
    logout,
    can,
    departments,
    doctors,
    schedules,
    services,
    appointments,
    patients,
    medicalRecords,
    prescriptions,
    messages,
    notifications,
    blogPosts,
    reviews,
    faqs,
    auditLogs,
    settings,
    userAccounts,
    approvedEmails,
    getAvailableSlots,
    updateAppointmentStatus,
    createAppointment,
    saveDepartment,
    deleteDepartment,
    saveDoctor,
    deleteDoctor,
    saveSchedule,
    saveService,
    deleteService,
    savePatient,
    savePrescription,
    deletePrescription,
    saveMedicalRecord,
    deleteMedicalRecord,
    saveBlogPost,
    deleteBlogPost,
    saveReview,
    deleteReview,
    saveFaq,
    updateMessageStatus,
    markNotificationRead,
    updateSettings,
    updateUserRole,
    approveUser,
    rejectUser,
    preApproveEmail,
    removePreApprovedEmail,
  } = useHospital();

  const [activeModule, setActiveModule] = useState<AdminModuleKey>('dashboard');
  const [deptFloorFilter, setDeptFloorFilter] = useState<string>('all');
  const [preApproveError, setPreApproveError] = useState('');
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [highlightedRecordId, setHighlightedRecordId] = useState<string | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const getRoleDisplayNameLabel = (role: UserRole): string => {
    if (role === UserRole.HOSPITAL_DIRECTOR) {
      return lang === 'ar' ? 'الاسم الكامل للمدير' : 'Director Full Name';
    }
    if (role === UserRole.DOCTOR) {
      return lang === 'ar' ? 'الاسم الكامل للطبيب' : 'Physician Full Name';
    }
    if (role === UserRole.PATIENT) {
      return lang === 'ar' ? 'الاسم الكامل للمريض' : 'Patient Full Name';
    }
    return lang === 'ar' ? 'الاسم الكامل للموظف' : 'Staff Full Name';
  };
  // Collapse the sidebar by default on small screens (mobile/tablet) so the
  // main content area is not squeezed to ~100px wide. On desktop (>=lg) it
  // starts expanded.
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth < 1024;
  });
  const [faqFeedbackList, setFaqFeedbackList] = useState<FaqFeedbackEntry[]>(() =>
    loadFaqFeedback()
  );

  useEffect(() => {
    setFaqFeedbackList(loadFaqFeedback());
    const onStorage = (e: StorageEvent) => {
      if (e.key === FAQ_FEEDBACK_STORAGE_KEY) {
        setFaqFeedbackList(loadFaqFeedback());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [activeModule]);

  const getDeptFloor = (floorLabelAr?: string, floorLabelEn?: string) =>
    HOSPITAL_FLOORS.find((f) =>
      f.matchKeywords.some(
        (kw) => floorLabelAr?.includes(kw) || floorLabelEn?.includes(kw)
      )
    );

  const renderFaqFeedbackCard = () => {
    const totalCount = faqFeedbackList.length;
    const yesCount = faqFeedbackList.filter((f) => f.helpful === 'yes').length;
    const noItems = faqFeedbackList.filter((f) => f.helpful === 'no');
    const noCount = noItems.length;

    return (
      <div className="elite-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[var(--accent-teal)] shrink-0" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {t('faqFeedback.adminTitle')}
            </h3>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              {t('faqFeedback.totalRatings')}
            </span>
            <span className="text-lg font-extrabold font-mono-num text-[var(--text-primary)]">
              {formatNumber(totalCount)}
            </span>
          </div>
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
              <ThumbsUp className="w-3.5 h-3.5 shrink-0" />
              <span>{t('faqFeedback.helpfulYes')}</span>
            </span>
            <span className="text-lg font-extrabold font-mono-num text-emerald-700 dark:text-emerald-300">
              {formatNumber(yesCount)}
            </span>
          </div>
          <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5">
              <ThumbsDown className="w-3.5 h-3.5 shrink-0" />
              <span>{t('faqFeedback.needsImprovement')}</span>
            </span>
            <span className="text-lg font-extrabold font-mono-num text-amber-700 dark:text-amber-300">
              {formatNumber(noCount)}
            </span>
          </div>
        </div>

        {/* Latest Improvement Notes */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-[var(--text-muted)]">
            {t('faqFeedback.latestNotes')}
          </div>
          {noItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 text-center text-xs text-[var(--text-muted)]">
              {t('faqFeedback.emptyNotes')}
            </div>
          ) : (
            <div className="space-y-2.5">
              {noItems.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className={`rounded-xl border p-4 space-y-2 text-xs transition-colors ${
                    item.reviewed
                      ? 'border-emerald-200/80 dark:border-emerald-800/50 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="font-bold text-[var(--text-primary)]">
                      {lang === 'ar' ? item.questionAr : item.questionEn}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.reviewed && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{t('faqFeedback.reviewedBadge')}</span>
                        </span>
                      )}
                      <span className="text-[11px] font-mono-num text-[var(--text-muted)]">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                  </div>

                  {item.note && (
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed bg-[var(--bg-surface)] rounded-lg border border-[var(--border-subtle)] p-2.5">
                      {item.note}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setFaqFeedbackList(toggleFaqFeedbackReviewed(item.id))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-emerald-500 text-[11px] font-semibold text-[var(--text-primary)] cursor-pointer transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        {item.reviewed
                          ? t('faqFeedback.reviewedBadge')
                          : t('faqFeedback.markReviewed')}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFaqFeedbackList(deleteFaqFeedback(item.id))}
                      aria-label={t('faqFeedback.deleteNote')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-[11px] font-semibold cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('faqFeedback.deleteNote')}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };
  const [globalSearch, setGlobalSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    if (!notifOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notifOpen]);

  // Module filters & modals
  const [aptStatusFilter, setAptStatusFilter] = useState<string>('all');
  const [aptModalOpen, setAptModalOpen] = useState(false);
  const [viewingAdminApt, setViewingAdminApt] = useState<Appointment | null>(null);
  const [newAptForm, setNewAptForm] = useState({
    departmentId: 'dept-cardiology',
    doctorId: 'doc-omar-fayed',
    date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    timeSlot: '10:30',
    patientName: '',
    patientPhone: '+967770000099',
    patientEmail: 'walkin@elitemedical-demo.example',
    notes: '',
  });
  const [aptModalError, setAptModalError] = useState('');

  const [selectedPatient, setSelectedPatient] = useState<PatientRecord | null>(null);
  const [patientModal, setPatientModal] = useState<PatientRecord | null>(null);
  const [rxModal, setRxModal] = useState<PrescriptionItem | null>(null);
  const [recordModal, setRecordModal] = useState<MedicalRecord | null>(null);
  const [deptModal, setDeptModal] = useState<Department | null>(null);
  const [doctorModal, setDoctorModal] = useState<Doctor | null>(null);
  const [serviceModal, setServiceModal] = useState<MedicalService | null>(null);
  const [scheduleEdit, setScheduleEdit] = useState<DoctorSchedule | null>(null);
  const [holidayInput, setHolidayInput] = useState('');
  const [cmsTab, setCmsTab] = useState<'blog' | 'faq' | 'reviews'>('blog');
  const [blogModal, setBlogModal] = useState<BlogPost | null>(null);
  const [faqModal, setFaqModal] = useState<FaqItem | null>(null);
  const [reviewModal, setReviewModal] = useState<PatientReview | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [settingsForm, setSettingsForm] = useState<SystemSettings>(settings);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Module 11: User approval & pre-approved email allowlist state
  const [pendingRoleDrafts, setPendingRoleDrafts] = useState<Record<string, UserRole>>({});
  const [preApproveForm, setPreApproveForm] = useState({
    email: '',
    displayName: '',
    role: UserRole.PATIENT as UserRole,
  });
  const [preApproveNotice, setPreApproveNotice] = useState('');

  const isStaffUser = Boolean(isApproved && isStaff);

  const navItems: Array<{
    id: AdminModuleKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: t('admin.modules.dashboard'), icon: LayoutDashboard },
    { id: 'appointments', label: t('admin.modules.appointments'), icon: Calendar },
    { id: 'patients', label: t('admin.modules.patients'), icon: Users },
    { id: 'doctors', label: t('admin.modules.doctors'), icon: Stethoscope },
    { id: 'departments', label: t('admin.modules.departments'), icon: Building2 },
    { id: 'services', label: t('admin.modules.services'), icon: Activity },
    { id: 'schedules', label: t('admin.modules.schedules'), icon: CalendarClock },
    { id: 'content', label: t('admin.modules.content'), icon: FileText },
    { id: 'messages', label: t('admin.modules.messages'), icon: MessageSquare },
    { id: 'reports', label: t('admin.modules.reports'), icon: BarChart3 },
    { id: 'users', label: t('admin.modules.users'), icon: UserCog },
    { id: 'notifications', label: t('admin.modules.notifications'), icon: Bell },
    { id: 'settings', label: t('admin.modules.settings'), icon: Settings },
  ];

  const authorizedModules = navItems.filter((item) => can(item.id, 'read'));

  const todayStr = new Date().toISOString().slice(0, 10);

  const dailyChartData = useMemo(() => {
    const labels = lang === 'ar' ? WEEKDAYS_AR : WEEKDAYS_EN;
    return [
      { day: labels[6], count: 14 },
      { day: labels[0], count: 22 },
      { day: labels[1], count: 19 },
      { day: labels[2], count: 26 },
      { day: labels[3], count: 24 },
      { day: labels[4], count: 18 },
      { day: labels[5], count: 8 },
    ];
  }, [lang]);

  const monthlyChartData = useMemo(
    () => [
      { month: lang === 'ar' ? 'يوليو' : 'Jul', bookings: 120, visits: 108 },
      { month: lang === 'ar' ? 'أغسطس' : 'Aug', bookings: 138, visits: 125 },
      { month: lang === 'ar' ? 'سبتمبر' : 'Sep', bookings: 152, visits: 141 },
      { month: lang === 'ar' ? 'أكتوبر' : 'Oct', bookings: 174, visits: 162 },
      {
        month: lang === 'ar' ? 'نوفمبر' : 'Nov',
        bookings: 185 + appointments.length,
        visits: 170,
      },
    ],
    [lang, appointments.length]
  );

  const deptDistData = useMemo(() => {
    return departments
      .filter((d) => d.isApproved)
      .slice(0, 5)
      .map((dept) => {
        const baseCount = appointments.filter((a) => a.departmentId === dept.id).length;
        return {
          name: lang === 'ar' ? dept.nameAr : dept.nameEn,
          value: baseCount + 4,
        };
      });
  }, [departments, appointments, lang]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] pt-4 space-y-4">
        <MedicalPreloader />
        <SkeletonPortal />
      </div>
    );
  }

  if (!user || !isStaffUser) {
    const isPending = user?.approvalStatus === 'pending';
    const isRejected = user?.approvalStatus === 'rejected';
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-4">
        <div className="max-w-lg w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center space-y-5 shadow-lg">
          <div className="w-14 h-14 rounded-2xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center justify-center mx-auto">
            <Shield className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
            {t('admin.title')}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {isPending
              ? t('auth.pendingDesc')
              : isRejected
              ? t('auth.rejectedDesc')
              : t('admin.accessRestrictedDesc')}
          </p>
          <div className="flex flex-wrap justify-center gap-2.5">
            {!user ? (
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="px-5 py-2.5 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
              >
                {t('nav.login')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => logout()}
                className="px-5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer"
              >
                {t('nav.logout')}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              {t('pages.backHome')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const getDeptName = (id: string) => {
    const d = departments.find((item) => item.id === id);
    return d ? (lang === 'ar' ? d.nameAr : d.nameEn) : id;
  };
  const getDoctorName = (id: string) => {
    const d = doctors.find((item) => item.id === id);
    return d ? (lang === 'ar' ? d.nameAr : d.nameEn) : id;
  };

  const q = globalSearch.trim().toLowerCase();
  const filteredAppointments = appointments.filter((a) => {
    if (aptStatusFilter !== 'all' && a.status !== aptStatusFilter) return false;
    if (!q) return true;
    return (
      a.referenceCode.toLowerCase().includes(q) ||
      a.patientName.toLowerCase().includes(q) ||
      getDoctorName(a.doctorId).toLowerCase().includes(q)
    );
  });

  const filteredPatients = patients.filter(
    (p) =>
      !q ||
      p.nameAr.toLowerCase().includes(q) ||
      p.nameEn.toLowerCase().includes(q) ||
      p.phone.includes(q) ||
      p.nationalId.includes(q)
  );

  const adminNotifications = useMemo(() => {
    const seen = new Set<string>();
    return notifications
      .filter((n) => {
        if (
          n.userId === 'demo-patient-1' ||
          n.userId.startsWith('patient-') ||
          n.userId.startsWith('demo-patient-')
        ) {
          return false;
        }
        const sig = `${n.titleAr}__${n.bodyAr}`;
        if (seen.has(sig) || seen.has(n.id)) return false;
        seen.add(sig);
        seen.add(n.id);
        return true;
      })
      .map((n) => {
        if (
          n.titleAr.includes('تم تأكيد موعدك') ||
          n.titleAr.includes('تم تأكيد موعد المريض')
        ) {
          return {
            ...n,
            titleAr: 'تم تأكيد موعد المريض في عيادة القلب مع د. عمر الفايد',
            titleEn: 'Patient Appointment Confirmed - Cardiology (Dr. Omar Al-Fayed)',
            bodyAr: 'تم تأكيد حجز المريض أحمد العتيبي في عيادة القلب مع د. عمر الفايد بتاريخ الغد الساعة 10:00.',
            bodyEn: 'Appointment for patient Ahmad Al-Otaibi is confirmed with Dr. Omar Al-Fayed for tomorrow at 10:00.',
          };
        }
        return n;
      });
  }, [notifications]);

  const unreadAdminNotifs = adminNotifications.filter((n) => !n.isRead).length;
  const CollapseIcon =
    dir === 'rtl'
      ? sidebarCollapsed
        ? ChevronLeft
        : ChevronRight
      : sidebarCollapsed
      ? ChevronRight
      : ChevronLeft;
  const HomeArrow = dir === 'rtl' ? ArrowRight : ArrowLeft;

  const handleDownloadJsonBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      hospital: settings,
      departments,
      doctors,
      schedules,
      services,
      appointments,
      patients,
      blogPosts,
      faqs,
      auditLogs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `elite-medical-hospital-backup-${todayStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateAdminAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setAptModalError('');
    if (!newAptForm.patientName.trim()) {
      setAptModalError(t('booking.validation.required'));
      return;
    }
    const res = await createAppointment(newAptForm);
    if (!res.ok) {
      setAptModalError(t('booking.conflictError'));
      return;
    }
    setAptModalOpen(false);
    setNewAptForm((p) => ({ ...p, patientName: '', notes: '' }));
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-hidden">
      {/* Collapsible Multi-Module Sidebar */}
      <aside
        className={`shrink-0 border-e border-[var(--border-subtle)] bg-[#0A192F] text-slate-200 flex flex-col transition-all duration-200 no-print ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="h-16 px-3 flex items-center justify-between border-b border-slate-800">
          {!sidebarCollapsed && (
            <BrandLogo variant="sidebar" />
          )}
          {sidebarCollapsed && (
            <BrandLogo variant="sidebar" compact className="mx-auto" />
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            title={
              sidebarCollapsed
                ? t('admin.expandSidebar')
                : t('admin.collapseSidebar')
            }
            className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 cursor-pointer mx-auto"
          >
            <CollapseIcon className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-2 space-y-1">
          {authorizedModules.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveModule(item.id)}
                title={item.label}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-500 text-slate-950 font-bold'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-2 border-t border-slate-800 space-y-1">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            <HomeArrow className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>{t('pages.backHome')}</span>}
          </button>
          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-rose-300 hover:bg-rose-950/50 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>{t('nav.logout')}</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 sm:px-6 flex items-center justify-between gap-4 no-print relative z-30">
          <div ref={searchContainerRef} className="flex items-center gap-3 flex-1 max-w-md relative">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={globalSearch}
                onFocus={() => setSearchDropdownOpen(true)}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  setSearchDropdownOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setSearchDropdownOpen(false);
                }}
                placeholder={t('admin.globalSearch')}
                className="w-full ps-9 pe-8 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setGlobalSearch('');
                    setSearchDropdownOpen(false);
                    setHighlightedRecordId(null);
                  }}
                  aria-label={lang === 'ar' ? 'مسح البحث' : 'Clear search'}
                  className="absolute top-1/2 -translate-y-1/2 end-2.5 p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Live Categorized Global Search Dropdown */}
            {searchDropdownOpen && globalSearch.trim().length > 0 && (() => {
              const queryLower = globalSearch.trim().toLowerCase();
              const matchedApts = appointments
                .filter(
                  (a) =>
                    a.referenceCode.toLowerCase().includes(queryLower) ||
                    a.patientName.toLowerCase().includes(queryLower) ||
                    (a.patientPhone || '').toLowerCase().includes(queryLower)
                )
                .slice(0, 4);
              const matchedPatients = patients
                .filter(
                  (p) =>
                    p.nameAr.toLowerCase().includes(queryLower) ||
                    p.nameEn.toLowerCase().includes(queryLower) ||
                    p.phone.toLowerCase().includes(queryLower) ||
                    p.nationalId.toLowerCase().includes(queryLower) ||
                    p.email.toLowerCase().includes(queryLower)
                )
                .slice(0, 4);
              const matchedDoctors = doctors
                .filter(
                  (d) =>
                    d.nameAr.toLowerCase().includes(queryLower) ||
                    d.nameEn.toLowerCase().includes(queryLower) ||
                    d.specialtyAr.toLowerCase().includes(queryLower) ||
                    d.specialtyEn.toLowerCase().includes(queryLower)
                )
                .slice(0, 4);
              const matchedUsers = userAccounts
                .filter(
                  (u) =>
                    u.displayName.toLowerCase().includes(queryLower) ||
                    u.email.toLowerCase().includes(queryLower)
                )
                .slice(0, 4);
              const hasAny =
                matchedApts.length > 0 ||
                matchedPatients.length > 0 ||
                matchedDoctors.length > 0 ||
                matchedUsers.length > 0;

              return (
                <div className="absolute top-full inset-x-0 mt-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl max-h-80 overflow-y-auto z-50 p-2 space-y-2 text-xs">
                  {!hasAny ? (
                    <div className="p-3 text-center text-[var(--text-muted)]">
                      {lang === 'ar' ? 'لا توجد نتائج مطابقة' : 'No matching results'}
                    </div>
                  ) : (
                    <>
                      {matchedApts.length > 0 && (
                        <div>
                          <div className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--text-muted)]">
                            {t('admin.modules.appointments')}
                          </div>
                          {matchedApts.map((a) => (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => {
                                setActiveModule('appointments');
                                setHighlightedRecordId(a.id);
                                setSearchDropdownOpen(false);
                              }}
                              className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-elevated)] flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <span className="font-bold text-[var(--text-primary)] truncate">
                                {a.patientName}
                              </span>
                              <span className="font-mono-num text-[11px] text-teal-600 dark:text-teal-400 shrink-0">
                                {a.referenceCode}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {matchedPatients.length > 0 && (
                        <div>
                          <div className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--text-muted)]">
                            {t('admin.modules.patients')}
                          </div>
                          {matchedPatients.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setActiveModule('patients');
                                setSelectedPatient(p);
                                setHighlightedRecordId(p.id);
                                setSearchDropdownOpen(false);
                              }}
                              className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-elevated)] flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <span className="font-bold text-[var(--text-primary)] truncate">
                                {lang === 'ar' ? p.nameAr : p.nameEn}
                              </span>
                              <span className="font-mono-num text-[11px] text-[var(--text-muted)] shrink-0" dir="ltr">
                                {p.phone}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {matchedDoctors.length > 0 && (
                        <div>
                          <div className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--text-muted)]">
                            {t('admin.modules.doctors')}
                          </div>
                          {matchedDoctors.map((d) => (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => {
                                setActiveModule('doctors');
                                setHighlightedRecordId(d.id);
                                setSearchDropdownOpen(false);
                              }}
                              className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-elevated)] flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <span className="font-bold text-[var(--text-primary)] truncate">
                                {lang === 'ar' ? d.nameAr : d.nameEn}
                              </span>
                              <span className="text-[11px] text-[var(--text-muted)] truncate">
                                {lang === 'ar' ? d.specialtyAr : d.specialtyEn}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {matchedUsers.length > 0 && (
                        <div>
                          <div className="px-2 py-1 text-[10px] font-bold uppercase text-[var(--text-muted)]">
                            {t('admin.modules.users')}
                          </div>
                          {matchedUsers.map((u) => (
                            <button
                              key={u.uid}
                              type="button"
                              onClick={() => {
                                setActiveModule('users');
                                setHighlightedRecordId(u.uid);
                                setSearchDropdownOpen(false);
                              }}
                              className="w-full text-start px-2.5 py-1.5 rounded-lg hover:bg-[var(--bg-elevated)] flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <span className="font-bold text-[var(--text-primary)] truncate">
                                {u.displayName}
                              </span>
                              <span className="text-[11px] text-[var(--text-muted)] truncate" dir="ltr">
                                {u.email}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })()}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'EN' : 'AR'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-[var(--border-subtle)] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-expanded={notifOpen}
                aria-label={t('admin.notificationsCenter')}
                className="p-2 rounded-lg border border-[var(--border-subtle)] relative cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadAdminNotifs > 0 && (
                  <span className="absolute -top-1 -end-1 w-4 h-4 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadAdminNotifs}
                  </span>
                )}
              </button>
              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="dialog"
                    aria-label={t('admin.notificationsCenter')}
                    className="absolute top-full mt-2 end-0 w-72 sm:w-80 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl p-3 space-y-2 z-50"
                  >
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--border-subtle)]">
                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        {t('admin.notificationsCenter')}
                      </div>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        aria-label={t('admin.close')}
                        title={t('admin.close')}
                        className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {adminNotifications.length === 0 ? (
                      <p className="text-[11px] text-[var(--text-muted)] py-2 text-center">
                        {t('common.empty')}
                      </p>
                    ) : (
                      adminNotifications.slice(0, 4).map((n) => (
                        <div
                          key={n.id}
                          onClick={() => markNotificationRead(n.id)}
                          className="p-2 rounded-lg bg-[var(--bg-canvas)] text-[11px] cursor-pointer hover:bg-[var(--bg-elevated)]"
                        >
                          <div className="font-bold">
                            {lang === 'ar' ? n.titleAr : n.titleEn}
                          </div>
                          <div className="text-[var(--text-muted)]">
                            {lang === 'ar' ? n.bodyAr : n.bodyEn}
                          </div>
                        </div>
                      ))
                    )}
                    <div className="pt-1 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveModule('notifications');
                          setNotifOpen(false);
                        }}
                        className="text-[11px] font-bold text-[var(--accent-teal)] hover:underline cursor-pointer"
                      >
                        {t('admin.modules.notifications')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] text-[11px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                      >
                        {t('admin.close')}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="hidden sm:flex flex-col text-end ps-2 border-s border-[var(--border-subtle)]">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                {user.displayName}
              </span>
              <span className="text-[11px] text-[var(--accent-teal)] font-semibold">
                {t(`auth.roles.${user.role}`)}
              </span>
            </div>
          </div>
        </header>

        {/* Breadcrumb Bar */}
        <div className="px-4 sm:px-6 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 flex items-center justify-between text-xs no-print">
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <span>{t('admin.breadcrumbsRoot')}</span>
            <span>/</span>
            <span className="font-bold text-[var(--text-primary)]">
              {t(`admin.modules.${activeModule}`)}
            </span>
          </div>
          <span className="text-amber-700 dark:text-amber-400 font-medium hidden md:inline">
            {t('brand.demoBanner')}
          </span>
        </div>

        {/* Main Workspace */}
        <main key={activeModule} className="flex-1 p-4 sm:p-6 space-y-6 overflow-x-hidden elite-fade-in">
          {!can(activeModule, 'read') ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center space-y-3">
              <Lock className="w-8 h-8 text-amber-600 mx-auto" />
              <p className="text-sm font-semibold">{t('admin.noPermission')}</p>
            </div>
          ) : (
            <>
              {/* MODULE 1: MAIN DASHBOARD */}
              {activeModule === 'dashboard' && (
                <div className="space-y-6">
                  {/* 9 KPI Cards */}
                  <StaggerGrid className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    {[
                      { label: t('admin.kpis.totalBookings'), value: appointments.length },
                      {
                        label: t('admin.kpis.newBookings'),
                        value: appointments.filter((a) => a.status === AppointmentStatus.PENDING).length,
                      },
                      {
                        label: t('admin.kpis.confirmed'),
                        value: appointments.filter((a) => a.status === AppointmentStatus.CONFIRMED).length,
                      },
                      {
                        label: t('admin.kpis.completed'),
                        value: appointments.filter((a) => a.status === AppointmentStatus.COMPLETED).length,
                      },
                      {
                        label: t('admin.kpis.cancelled'),
                        value: appointments.filter((a) => a.status === AppointmentStatus.CANCELLED).length,
                      },
                      { label: t('admin.kpis.totalPatients'), value: patients.length },
                      { label: t('admin.kpis.totalDoctors'), value: doctors.length },
                      {
                        label: t('admin.kpis.totalDepartments'),
                        value: departments.filter((d) => d.isApproved).length,
                      },
                      {
                        label: t('admin.kpis.todayAppointments'),
                        value: appointments.filter((a) => a.date === todayStr).length,
                      },
                    ].map((kpi) => (
                      <StaggerCard
                        key={kpi.label}
                        className="elite-card rounded-2xl p-4"
                      >
                        <div className="text-2xl font-extrabold font-mono-num text-[var(--text-primary)]">
                          {formatNumber(kpi.value)}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] mt-1">
                          {kpi.label}
                        </div>
                      </StaggerCard>
                    ))}
                  </StaggerGrid>

                  {/* Charts */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="elite-card rounded-2xl p-5">
                      <h3 className="text-sm font-bold mb-4">
                        {t('admin.charts.dailyBookings')}
                      </h3>
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={dailyChartData}>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                            <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 11 }} />
                            <Tooltip
                              formatter={(val: any, name: any) => {
                                const label =
                                  name === 'count' || name === (lang === 'ar' ? 'العدد' : 'Count')
                                    ? (lang === 'ar' ? 'العدد' : 'Count')
                                    : name;
                                return [formatNumber(Number(val) || 0), label];
                              }}
                              contentStyle={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                borderRadius: '0.75rem',
                                color: 'var(--text-primary)',
                                fontSize: '12px',
                              }}
                            />
                            <Bar
                              dataKey="count"
                              name={lang === 'ar' ? 'العدد' : 'Count'}
                              fill="#0D9488"
                              radius={[6, 6, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="elite-card rounded-2xl p-5">
                      <h3 className="text-sm font-bold mb-4">
                        {t('admin.charts.monthlyTrends')}
                      </h3>
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={monthlyChartData}>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 11 }} />
                            <Tooltip
                              formatter={(val: any, name: any) => {
                                const label =
                                  name === 'bookings' || name === (lang === 'ar' ? 'الحجوزات' : 'Bookings')
                                    ? (lang === 'ar' ? 'الحجوزات' : 'Bookings')
                                    : name === 'visits' || name === (lang === 'ar' ? 'الزيارات' : 'Visits')
                                    ? (lang === 'ar' ? 'الزيارات' : 'Visits')
                                    : name;
                                return [formatNumber(Number(val) || 0), label];
                              }}
                              contentStyle={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                borderRadius: '0.75rem',
                                color: 'var(--text-primary)',
                                fontSize: '12px',
                              }}
                            />
                            <Area
                              type="monotone"
                              dataKey="bookings"
                              name={lang === 'ar' ? 'الحجوزات' : 'Bookings'}
                              stroke="#0284C7"
                              fill="#0284C7"
                              fillOpacity={0.2}
                            />
                            <Area
                              type="monotone"
                              dataKey="visits"
                              name={lang === 'ar' ? 'الزيارات' : 'Visits'}
                              stroke="#0D9488"
                              fill="#0D9488"
                              fillOpacity={0.2}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="elite-card rounded-2xl p-5">
                      <h3 className="text-sm font-bold mb-4">
                        {t('admin.charts.departmentDist')}
                      </h3>
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={deptDistData}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={45}
                              outerRadius={75}
                            >
                              {deptDistData.map((_, i) => (
                                <Cell
                                  key={i}
                                  fill={CHART_COLORS[i % CHART_COLORS.length]}
                                />
                              ))}
                            </Pie>
                            <Tooltip
                              formatter={(val: any, name: any) => [
                                formatNumber(Number(val) || 0),
                                String(name || (lang === 'ar' ? 'القسم' : 'Department')),
                              ]}
                              contentStyle={{
                                backgroundColor: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                borderRadius: '0.75rem',
                                color: 'var(--text-primary)',
                                fontSize: '12px',
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* Hospital Floors Operational Overview */}
                  <div className="elite-card rounded-2xl p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                          <Layers className="w-4 h-4 text-[var(--accent-teal)]" />
                          <span>{t('admin.floorsOverviewTitle')}</span>
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          {t('admin.floorsOverviewSubtitle')}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      {HOSPITAL_FLOORS.map((floor) => {
                        const floorDepts = departments.filter((d) =>
                          floor.matchKeywords.some(
                            (kw) =>
                              d.floorLabelAr?.includes(kw) ||
                              d.floorLabelEn?.includes(kw)
                          )
                        );
                        const floorDeptIds = new Set(floorDepts.map((d) => d.id));
                        const floorSrvsCount = services.filter((s) =>
                          floorDeptIds.has(s.departmentId)
                        ).length;
                        return (
                          <div
                            key={floor.id}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-num text-xs font-extrabold px-2 py-0.5 rounded-md bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] border border-teal-500/20">
                                {floor.code}
                              </span>
                              <span className="text-[11px] font-mono-num text-[var(--text-muted)]">
                                {formatNumber(floorDepts.length)} {t('departments.doctorsCount').replace(/أطباء مرتبطون|physicians/, lang === 'ar' ? 'أقسام' : 'depts')}
                              </span>
                            </div>
                            <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                              {lang === 'ar' ? floor.nameAr : floor.nameEn}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] font-mono-num">
                              {formatNumber(floorSrvsCount)} {t('departments.servicesCount')}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Latest Bookings & Activity */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 elite-card rounded-2xl p-5 space-y-3">
                      <h3 className="text-sm font-bold">{t('admin.latestBookings')}</h3>
                      <div className="space-y-2">
                        {appointments.slice(0, 5).map((a) => (
                          <div
                            key={a.id}
                            className="p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-mono-num font-bold text-[var(--accent-teal)]">
                                {a.referenceCode}
                              </span>{' '}
                              · <span className="font-semibold">{a.patientName}</span>
                              <div className="text-[var(--text-muted)]">
                                {getDoctorName(a.doctorId)} · {a.date} {a.timeSlot}
                              </div>
                            </div>
                            <span className="font-bold">{t(`status.${a.status}`)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
                      <h3 className="text-sm font-bold">{t('admin.recentActivity')}</h3>
                      <div className="space-y-2">
                        {auditLogs.slice(0, 5).map((log) => (
                          <div
                            key={log.id}
                            className="p-3 rounded-xl bg-[var(--bg-canvas)] text-xs"
                          >
                            <div className="font-bold text-[var(--text-primary)]">
                              {formatAuditAction(log.action, lang)}
                            </div>
                            <div className="text-[var(--text-secondary)]">
                              {formatAuditDetails(log.details, log.action, lang)}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)]">
                              {log.actorName} · {formatDate(log.createdAt)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Patient FAQ Feedback Card */}
                  {renderFaqFeedbackCard()}
                </div>
              )}

              {/* MODULE 2: APPOINTMENTS MANAGEMENT */}
              {activeModule === 'appointments' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      {[
                        'all',
                        AppointmentStatus.PENDING,
                        AppointmentStatus.CONFIRMED,
                        AppointmentStatus.COMPLETED,
                        AppointmentStatus.CANCELLED,
                      ].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setAptStatusFilter(st)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                            aptStatusFilter === st
                              ? 'bg-[#0A192F] text-white dark:bg-teal-500 dark:text-slate-950'
                              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                          }`}
                        >
                          {st === 'all' ? t('common.all') : t(`status.${st}`)}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 no-print">
                      {can('appointments', 'create') && (
                        <button
                          type="button"
                          onClick={() => setAptModalOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{t('admin.add')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          exportCsvFile(
                            `elite-medical-appointments-${todayStr}.csv`,
                            ['Reference', 'Patient', 'Doctor', 'Department', 'Date', 'Time', 'Status'],
                            filteredAppointments.map((a) => [
                              a.referenceCode,
                              a.patientName,
                              getDoctorName(a.doctorId),
                              getDeptName(a.departmentId),
                              a.date,
                              a.timeSlot,
                              a.status,
                            ])
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>{t('admin.exportCsv')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{t('admin.printReport')}</span>
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-x-auto">
                    <table className="w-full text-start text-xs">
                      <thead className="bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                        <tr>
                          <th className="p-3.5 text-start">{t('booking.referenceCode')}</th>
                          <th className="p-3.5 text-start">{t('booking.patientName')}</th>
                          <th className="p-3.5 text-start">{t('booking.steps.2')}</th>
                          <th className="p-3.5 text-start">{t('booking.steps.1')}</th>
                          <th className="p-3.5 text-start">{t('booking.steps.3')}</th>
                          <th className="p-3.5 text-start">{t('booking.status')}</th>
                          <th className="p-3.5 text-start no-print">{t('admin.actions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {filteredAppointments.map((apt) => (
                          <tr key={apt.id}>
                            <td className="p-3.5 font-mono-num font-bold text-[var(--accent-teal)]">
                              {apt.referenceCode}
                            </td>
                            <td className="p-3.5 font-semibold">{apt.patientName}</td>
                            <td className="p-3.5">{getDoctorName(apt.doctorId)}</td>
                            <td className="p-3.5">{getDeptName(apt.departmentId)}</td>
                            <td className="p-3.5 tabular-nums">
                              {apt.date} · {apt.timeSlot}
                            </td>
                            <td className="p-3.5">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                  apt.status === AppointmentStatus.CONFIRMED
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                    : apt.status === AppointmentStatus.PENDING
                                    ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                                    : apt.status === AppointmentStatus.COMPLETED
                                    ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800'
                                    : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                                }`}
                              >
                                {t(`status.${apt.status}`)}
                              </span>
                            </td>
                            <td className="p-3.5 no-print">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setViewingAdminApt(apt)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] font-semibold text-[var(--text-primary)] cursor-pointer"
                                  title={lang === 'ar' ? 'عرض التذكرة' : 'View Ticket'}
                                >
                                  <Printer className="w-3 h-3 text-teal-600" />
                                  <span>{lang === 'ar' ? 'التذكرة' : 'Ticket'}</span>
                                </button>
                                {can('appointments', 'approve') &&
                                  apt.status === AppointmentStatus.PENDING && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateAppointmentStatus(
                                          apt.id,
                                          AppointmentStatus.CONFIRMED
                                        )
                                      }
                                      className="text-emerald-600 font-bold hover:underline cursor-pointer"
                                    >
                                      {t('admin.confirm')}
                                    </button>
                                  )}
                                {can('appointments', 'update') &&
                                  apt.status === AppointmentStatus.CONFIRMED && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateAppointmentStatus(
                                          apt.id,
                                          AppointmentStatus.COMPLETED
                                        )
                                      }
                                      className="text-sky-600 font-bold hover:underline cursor-pointer"
                                    >
                                      {t('status.completed')}
                                    </button>
                                  )}
                                {can('appointments', 'update') &&
                                  apt.status !== AppointmentStatus.CANCELLED && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateAppointmentStatus(
                                          apt.id,
                                          AppointmentStatus.CANCELLED
                                        )
                                      }
                                      className="text-rose-600 font-bold hover:underline cursor-pointer"
                                    >
                                      {t('admin.cancel')}
                                    </button>
                                  )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* MODULE 3: PATIENTS MANAGEMENT */}
              {activeModule === 'patients' && (
                <div className="space-y-4">
                  <div className="flex justify-end">
                    {can('patients', 'create') && (
                      <button
                        type="button"
                        onClick={() =>
                          setPatientModal({
                            id: `pat-${Date.now()}`,
                            nameAr: '',
                            nameEn: '',
                            email: '',
                            phone: '',
                            nationalId: '',
                            dateOfBirth: '1990-01-01',
                            gender: 'male',
                            insuranceProvider: '',
                            registeredAt: todayStr,
                            visitsCount: 0,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t('admin.add')}</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-x-auto">
                      <table className="w-full text-xs text-start">
                        <thead className="bg-[var(--bg-elevated)]">
                          <tr>
                            <th className="p-3.5 text-start">{t('booking.patientName')}</th>
                            <th className="p-3.5 text-start">{t('booking.patientPhone')}</th>
                            <th className="p-3.5 text-start">{t('nav.insurance')}</th>
                            <th className="p-3.5 text-start">{t('admin.actions')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                          {filteredPatients.map((p) => (
                            <tr key={p.id}>
                              <td className="p-3.5 font-bold">
                                {lang === 'ar' ? p.nameAr : p.nameEn}
                              </td>
                              <td className="p-3.5 tabular-nums" dir="ltr">
                                {p.phone}
                              </td>
                              <td className="p-3.5">{p.insuranceProvider}</td>
                              <td className="p-3.5 flex gap-3">
                                <button
                                  type="button"
                                  onClick={() => setSelectedPatient(p)}
                                  className="text-[var(--accent-blue)] font-semibold hover:underline cursor-pointer"
                                >
                                  {t('doctors.viewProfile')}
                                </button>
                                {can('patients', 'update') && (
                                  <button
                                    type="button"
                                    onClick={() => setPatientModal(p)}
                                    className="text-[var(--accent-teal)] font-semibold hover:underline cursor-pointer"
                                  >
                                    {t('admin.edit')}
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="lg:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                      {selectedPatient ? (
                        <div className="space-y-3 text-xs">
                          {/* Structured Patient Profile Summary Card */}
                          <div className="p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="text-sm font-extrabold text-[var(--text-primary)] truncate">
                                  {lang === 'ar'
                                    ? selectedPatient.nameAr
                                    : selectedPatient.nameEn}
                                </h3>
                                <div className="text-[11px] font-mono-num text-[var(--text-muted)] mt-0.5">
                                  {lang === 'ar' ? 'رقم الملف:' : 'File:'} {selectedPatient.id} ·{' '}
                                  {lang === 'ar' ? 'الهوية:' : 'ID:'} {selectedPatient.nationalId}
                                </div>
                              </div>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-[10px] font-bold shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                {lang === 'ar' ? 'ملف نشط' : 'Active'}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--border-subtle)] text-[11px]">
                              <div>
                                <span className="text-[var(--text-muted)] block">
                                  {lang === 'ar' ? 'العمر / الجنس' : 'Age / Gender'}
                                </span>
                                <span className="font-semibold text-[var(--text-primary)]">
                                  {(() => {
                                    const dob = new Date(selectedPatient.dateOfBirth);
                                    const age = Number.isNaN(dob.getTime())
                                      ? null
                                      : Math.max(0, new Date().getFullYear() - dob.getFullYear());
                                    const genderLabel =
                                      selectedPatient.gender === 'female'
                                        ? lang === 'ar'
                                          ? 'أنثى'
                                          : 'Female'
                                        : lang === 'ar'
                                        ? 'ذكر'
                                        : 'Male';
                                    return age !== null
                                      ? `${age} ${lang === 'ar' ? 'سنة' : 'yrs'} · ${genderLabel}`
                                      : genderLabel;
                                  })()}
                                </span>
                              </div>
                              <div>
                                <span className="text-[var(--text-muted)] block">
                                  {lang === 'ar' ? 'رقم التواصل' : 'Phone'}
                                </span>
                                <span
                                  className="font-semibold font-mono-num text-[var(--text-primary)]"
                                  dir="ltr"
                                >
                                  {selectedPatient.phone || '+967 770 000 000'}
                                </span>
                              </div>
                              <div className="col-span-2">
                                <span className="text-[var(--text-muted)] block">
                                  {lang === 'ar' ? 'التأمين / الملاحظات' : 'Insurance / Alerts'}
                                </span>
                                <span className="font-semibold text-[var(--text-primary)]">
                                  {selectedPatient.insuranceProvider ||
                                    (lang === 'ar' ? 'دفع مباشر' : 'Self-Pay')}{' '}
                                  · {lang === 'ar' ? 'الزيارات:' : 'Visits:'}{' '}
                                  {selectedPatient.visitsCount ?? 0}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="pt-1 border-t border-[var(--border-subtle)] font-bold">
                            {t('portal.tabs.appointments')}
                          </div>
                          {appointments
                            .filter((a) => a.patientId === selectedPatient.id)
                            .map((a) => (
                              <div
                                key={a.id}
                                className="p-2.5 rounded-lg bg-[var(--bg-canvas)]"
                              >
                                <div className="font-mono-num font-bold">
                                  {a.referenceCode}
                                </div>
                                <div>
                                  {a.date} · {t(`status.${a.status}`)}
                                </div>
                              </div>
                            ))}

                          {/* Manage Patient Prescriptions */}
                          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold flex items-center gap-1.5 text-[var(--text-primary)]">
                                <Pill className="w-3.5 h-3.5 text-teal-600" />
                                <span>
                                  {lang === 'ar' ? 'إدارة وصفات المريض' : 'Patient Prescriptions'}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setRxModal({
                                    id: `rx-${Date.now()}`,
                                    patientId: selectedPatient.id,
                                    rxNumber: `RX-${Math.floor(100000 + Math.random() * 900000)}`,
                                    medicationAr: '',
                                    medicationEn: '',
                                    dosageAr: '',
                                    dosageEn: '',
                                    instructionsAr: '',
                                    instructionsEn: '',
                                    doctorNameAr: doctors[0]?.nameAr || '',
                                    doctorNameEn: doctors[0]?.nameEn || '',
                                    departmentNameAr: departments[0]?.nameAr || '',
                                    departmentNameEn: departments[0]?.nameEn || '',
                                    prescribedDate: todayStr,
                                    expiryDate: todayStr,
                                    status: 'active',
                                    refillsLeft: 2,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>{lang === 'ar' ? 'إضافة وصفة' : 'Add Rx'}</span>
                              </button>
                            </div>
                            <div className="space-y-1.5 max-h-48 overflow-y-auto">
                              {prescriptions
                                .filter((rx) => rx.patientId === selectedPatient.id)
                                .map((rx) => (
                                  <div
                                    key={rx.id}
                                    className="p-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-start justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <div className="font-bold text-[var(--text-primary)] truncate">
                                        {lang === 'ar' ? rx.medicationAr : rx.medicationEn}
                                      </div>
                                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                                        {lang === 'ar' ? rx.dosageAr : rx.dosageEn} ·{' '}
                                        {lang === 'ar' ? rx.doctorNameAr : rx.doctorNameEn}
                                      </div>
                                      <div className="text-[10px] text-[var(--text-muted)] tabular-nums">
                                        {lang === 'ar' ? 'إعادة الصرف:' : 'Refills:'} {rx.refillsLeft} ·{' '}
                                        {lang === 'ar' ? 'ينتهي:' : 'Exp:'} {rx.expiryDate}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => setRxModal(rx)}
                                        className="text-[var(--accent-teal)] hover:underline cursor-pointer"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => deletePrescription(rx.id)}
                                        className="text-rose-600 hover:underline cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                            </div>
                          </div>

                          {/* Manage Lab & Radiology Reports + Upload Scan Image */}
                          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold flex items-center gap-1.5 text-[var(--text-primary)]">
                                <FlaskConical className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                                <span>
                                  {lang === 'ar'
                                    ? 'تقارير الفحوصات والأشعة'
                                    : 'Lab & Radiology Reports'}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setRecordModal({
                                    id: `rec-${Date.now()}`,
                                    patientId: selectedPatient.id,
                                    titleAr: '',
                                    titleEn: '',
                                    category: 'imaging',
                                    modalityAr: '',
                                    modalityEn: '',
                                    doctorNameAr: doctors[0]?.nameAr || '',
                                    doctorNameEn: doctors[0]?.nameEn || '',
                                    resultSummaryAr: '',
                                    resultSummaryEn: '',
                                    notesAr: '',
                                    notesEn: '',
                                    statusAr: 'معتمد وجاهز',
                                    statusEn: 'Verified & Ready',
                                    recordedAt: todayStr,
                                    imageUrl: '',
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>{lang === 'ar' ? 'إضافة تقرير / أشعة' : 'Add Report'}</span>
                              </button>
                            </div>
                            <div className="space-y-1.5 max-h-48 overflow-y-auto">
                              {medicalRecords
                                .filter((rec) => rec.patientId === selectedPatient.id)
                                .map((rec) => (
                                  <div
                                    key={rec.id}
                                    className="p-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      {rec.imageUrl && (
                                        <img
                                          src={rec.imageUrl}
                                          alt={lang === 'ar' ? rec.titleAr : rec.titleEn}
                                          className="w-9 h-9 rounded object-cover border border-[var(--border-subtle)] shrink-0"
                                        />
                                      )}
                                      <div className="min-w-0">
                                        <div className="font-bold text-[var(--text-primary)] truncate">
                                          {lang === 'ar' ? rec.titleAr : rec.titleEn}
                                        </div>
                                        <div className="text-[10px] text-[var(--text-muted)]">
                                          {rec.category === 'imaging'
                                            ? lang === 'ar'
                                              ? 'أشعة تشخيصية'
                                              : 'Radiology'
                                            : lang === 'ar'
                                            ? 'مختبر'
                                            : 'Lab'}{' '}
                                          · {rec.recordedAt}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => setRecordModal(rec)}
                                        className="text-[var(--accent-teal)] hover:underline cursor-pointer"
                                      >
                                        <Edit2 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => deleteMedicalRecord(rec.id)}
                                        className="text-rose-600 hover:underline cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-[var(--text-muted)]">
                          {lang === 'ar'
                            ? 'اختر مريضاً من الجدول لاستعراض ملفه.'
                            : 'Select a patient row to inspect their summary.'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 4: DOCTORS MANAGEMENT */}
              {activeModule === 'doctors' && (
                <div className="space-y-4">
                  <div className="flex justify-end">
                    {can('doctors', 'create') && (
                      <button
                        type="button"
                        onClick={() =>
                          setDoctorModal({
                            id: `doc-${Date.now()}`,
                            nameAr: '',
                            nameEn: '',
                            specialtyAr: '',
                            specialtyEn: '',
                            qualificationsAr: '',
                            qualificationsEn: '',
                            experienceSummaryAr: '',
                            experienceSummaryEn: '',
                            bioAr: '',
                            bioEn: '',
                            departmentId: departments[0]?.id || 'dept-cardiology',
                            photoUrl: HERO_IMAGE,
                            isAvailable: true,
                            isApproved: true,
                            consultationFee: 300,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t('admin.add')}</span>
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {doctors.map((doc) => (
                      <div
                        key={doc.id}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-sm">
                              {lang === 'ar' ? doc.nameAr : doc.nameEn}
                            </h3>
                            <div className="text-xs text-[var(--accent-blue)]">
                              {lang === 'ar' ? doc.specialtyAr : doc.specialtyEn}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)]">
                              {getDeptName(doc.departmentId)}
                            </div>
                          </div>
                          <span
                            className={`text-[11px] font-bold ${
                              doc.isApproved ? 'text-emerald-600' : 'text-amber-600'
                            }`}
                          >
                            {doc.isApproved
                              ? t('status.approved')
                              : t('status.draft')}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border-subtle)] text-xs">
                          {can('doctors', 'update') && (
                            <button
                              type="button"
                              onClick={() =>
                                saveDoctor({ ...doc, isAvailable: !doc.isAvailable })
                              }
                              className="text-[var(--accent-teal)] font-semibold hover:underline cursor-pointer"
                            >
                              {doc.isAvailable
                                ? t('doctors.available')
                                : t('doctors.unavailable')}
                            </button>
                          )}
                          {can('doctors', 'update') && (
                            <button
                              type="button"
                              onClick={() => setDoctorModal(doc)}
                              className="font-semibold hover:underline cursor-pointer"
                            >
                              {t('admin.edit')}
                            </button>
                          )}
                          {can('doctors', 'delete') && (
                            <button
                              type="button"
                              onClick={() => deleteDoctor(doc.id)}
                              className="text-rose-600 ms-auto cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* MODULE 5: DEPARTMENTS MANAGEMENT (WITH PUBLIC APPROVAL GATE) */}
              {activeModule === 'departments' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-[var(--text-secondary)]">
                      {t('departments.onlyApprovedNote')}
                    </p>
                    {can('departments', 'create') && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeptModal({
                            id: `dept-${Date.now()}`,
                            nameAr: '',
                            nameEn: '',
                            descriptionAr: '',
                            descriptionEn: '',
                            iconKey: 'Stethoscope',
                            imageUrl: HERO_IMAGE,
                            isApproved: false,
                            isActive: true,
                            floorLabelAr: 'الطابق الثالث',
                            floorLabelEn: 'Floor 3',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer self-start sm:self-auto"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t('admin.add')}</span>
                      </button>
                    )}
                  </div>

                  {/* Floor Filter Bar */}
                  <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => setDeptFloorFilter('all')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        deptFloorFilter === 'all'
                          ? 'bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 shadow-xs'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('admin.allFloors')}</span>
                    </button>
                    {HOSPITAL_FLOORS.map((floor) => {
                      const active = deptFloorFilter === floor.id;
                      return (
                        <button
                          key={floor.id}
                          type="button"
                          onClick={() => setDeptFloorFilter(floor.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            active
                              ? 'bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 shadow-xs'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]'
                          }`}
                        >
                          <span className="font-mono-num text-[10px] opacity-85">{floor.code}</span>
                          <span>{lang === 'ar' ? floor.nameAr : floor.nameEn}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {departments
                      .filter((dept) => {
                        if (deptFloorFilter === 'all') return true;
                        const matched = getDeptFloor(dept.floorLabelAr, dept.floorLabelEn);
                        return matched?.id === deptFloorFilter;
                      })
                      .map((dept) => {
                        const floorMeta = getDeptFloor(dept.floorLabelAr, dept.floorLabelEn);
                        return (
                      <div
                        key={dept.id}
                        className="elite-card rounded-2xl p-4 flex flex-col justify-between space-y-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                            <span
                              className={`font-bold ${
                                dept.isApproved
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {dept.isApproved
                                ? t('status.approved')
                                : t('status.draft')}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-muted)] max-w-[65%]">
                              {floorMeta && (
                                <span className="font-mono-num font-bold text-[var(--accent-teal)] shrink-0">
                                  {floorMeta.code}
                                </span>
                              )}
                              <MapPin className="w-3 h-3 text-[var(--accent-blue)] shrink-0" />
                              <span className="truncate">
                                {lang === 'ar' ? dept.floorLabelAr : dept.floorLabelEn}
                              </span>
                            </span>
                          </div>
                          <h3 className="font-bold text-sm text-[var(--text-primary)]">
                            {lang === 'ar' ? dept.nameAr : dept.nameEn}
                          </h3>
                          <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2 leading-relaxed">
                            {lang === 'ar' ? dept.descriptionAr : dept.descriptionEn}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 pt-3 border-t border-[var(--border-subtle)] text-xs">
                          {can('departments', 'approve') && (
                            <button
                              type="button"
                              onClick={() =>
                                saveDepartment({
                                  ...dept,
                                  isApproved: !dept.isApproved,
                                  isActive: !dept.isApproved ? true : dept.isActive,
                                })
                              }
                              className="inline-flex items-center gap-1 font-bold text-[var(--accent-teal)] hover:underline cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>
                                {dept.isApproved
                                  ? t('status.draft')
                                  : t('admin.approve')}
                              </span>
                            </button>
                          )}
                          {can('departments', 'update') && (
                            <button
                              type="button"
                              onClick={() => setDeptModal(dept)}
                              className="font-semibold hover:underline cursor-pointer"
                            >
                              {t('admin.edit')}
                            </button>
                          )}
                          {can('departments', 'delete') && (
                            <button
                              type="button"
                              onClick={() => deleteDepartment(dept.id)}
                              className="text-rose-600 ms-auto cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* MODULE 6: MEDICAL SERVICES */}
              {activeModule === 'services' && (
                <div className="space-y-4">
                  <div className="flex justify-end">
                    {can('services', 'create') && (
                      <button
                        type="button"
                        onClick={() =>
                          setServiceModal({
                            id: `srv-${Date.now()}`,
                            titleAr: '',
                            titleEn: '',
                            descriptionAr: '',
                            descriptionEn: '',
                            departmentId: departments[0]?.id || 'dept-internal',
                            imageUrl: HERO_IMAGE,
                            iconKey: 'Stethoscope',
                            approvedPrice: 250,
                            isApproved: true,
                            isAvailable: true,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t('admin.add')}</span>
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {services.map((srv) => (
                      <div
                        key={srv.id}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--accent-teal)] font-semibold">
                            {getDeptName(srv.departmentId)}
                          </span>
                          <span className="tabular-nums font-bold">
                            {srv.approvedPrice
                              ? `${srv.approvedPrice} ${t('common.currency')}`
                              : ''}
                          </span>
                        </div>
                        <h3 className="font-bold text-sm">
                          {lang === 'ar' ? srv.titleAr : srv.titleEn}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {lang === 'ar' ? srv.descriptionAr : srv.descriptionEn}
                        </p>
                        <div className="flex items-center gap-3 pt-2 border-t border-[var(--border-subtle)] text-xs">
                          {can('services', 'update') && (
                            <button
                              type="button"
                              onClick={() => setServiceModal(srv)}
                              className="font-semibold hover:underline cursor-pointer"
                            >
                              {t('admin.edit')}
                            </button>
                          )}
                          {can('services', 'delete') && (
                            <button
                              type="button"
                              onClick={() => deleteService(srv.id)}
                              className="text-rose-600 ms-auto cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* MODULE 7: DOCTOR SCHEDULES & CONFLICT PREVENTION */}
              {activeModule === 'schedules' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-3">
                    {doctors.map((doc) => {
                      const sch = schedules.find((s) => s.doctorId === doc.id);
                      return (
                        <div
                          key={doc.id}
                          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-center justify-between gap-4"
                        >
                          <div>
                            <div className="font-bold text-sm">
                              {lang === 'ar' ? doc.nameAr : doc.nameEn}
                            </div>
                            {sch ? (
                              <div className="text-xs text-[var(--text-secondary)] mt-1 tabular-nums">
                                {sch.startHour} – {sch.endHour} · {t('doctors.breakTime')}:{' '}
                                {sch.breakStart}–{sch.breakEnd} ({sch.slotDurationMinutes}{' '}
                                {t('common.minutes')})
                              </div>
                            ) : (
                              <div className="text-xs text-amber-600 mt-1">
                                {lang === 'ar' ? 'لا يوجد جدول محدد' : 'No schedule set'}
                              </div>
                            )}
                          </div>
                          {can('schedules', 'update') && (
                            <button
                              type="button"
                              onClick={() =>
                                setScheduleEdit(
                                  sch || {
                                    id: `sch-${doc.id}`,
                                    doctorId: doc.id,
                                    workDays: [0, 1, 2, 3, 4],
                                    startHour: '09:00',
                                    endHour: '17:00',
                                    breakStart: '13:00',
                                    breakEnd: '14:00',
                                    slotDurationMinutes: 30,
                                    holidays: [],
                                  }
                                )
                              }
                              className="px-3 py-1.5 rounded-lg bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
                            >
                              {t('admin.edit')}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                    {scheduleEdit ? (
                      <div className="space-y-4 text-xs">
                        <h3 className="text-sm font-bold">
                          {getDoctorName(scheduleEdit.doctorId)}
                        </h3>
                        <div className="flex flex-wrap gap-1.5">
                          {(lang === 'ar' ? WEEKDAYS_AR : WEEKDAYS_EN).map((lbl, idx) => {
                            const active = scheduleEdit.workDays.includes(idx);
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() =>
                                  setScheduleEdit({
                                    ...scheduleEdit,
                                    workDays: active
                                      ? scheduleEdit.workDays.filter((d) => d !== idx)
                                      : [...scheduleEdit.workDays, idx].sort(),
                                  })
                                }
                                className={`px-2.5 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                                  active
                                    ? 'bg-teal-600 text-white border-teal-600'
                                    : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]'
                                }`}
                              >
                                {lbl}
                              </button>
                            );
                          })}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <label className="space-y-1">
                            <span>Start</span>
                            <input
                              type="time"
                              value={scheduleEdit.startHour}
                              onChange={(e) =>
                                setScheduleEdit({
                                  ...scheduleEdit,
                                  startHour: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                            />
                          </label>
                          <label className="space-y-1">
                            <span>End</span>
                            <input
                              type="time"
                              value={scheduleEdit.endHour}
                              onChange={(e) =>
                                setScheduleEdit({
                                  ...scheduleEdit,
                                  endHour: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                            />
                          </label>
                          <label className="space-y-1">
                            <span>Break Start</span>
                            <input
                              type="time"
                              value={scheduleEdit.breakStart}
                              onChange={(e) =>
                                setScheduleEdit({
                                  ...scheduleEdit,
                                  breakStart: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                            />
                          </label>
                          <label className="space-y-1">
                            <span>Break End</span>
                            <input
                              type="time"
                              value={scheduleEdit.breakEnd}
                              onChange={(e) =>
                                setScheduleEdit({
                                  ...scheduleEdit,
                                  breakEnd: e.target.value,
                                })
                              }
                              className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                            />
                          </label>
                        </div>

                        <div className="space-y-2">
                          <div className="font-semibold">
                            {lang === 'ar' ? 'إضافة تاريخ إجازة' : 'Add Leave Date'}
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="date"
                              value={holidayInput}
                              onChange={(e) => setHolidayInput(e.target.value)}
                              className="flex-1 px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  holidayInput &&
                                  !scheduleEdit.holidays.includes(holidayInput)
                                ) {
                                  setScheduleEdit({
                                    ...scheduleEdit,
                                    holidays: [...scheduleEdit.holidays, holidayInput],
                                  });
                                  setHolidayInput('');
                                }
                              }}
                              className="px-3 py-2 rounded-lg bg-[var(--bg-elevated)] font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {scheduleEdit.holidays.map((h) => (
                              <button
                                key={h}
                                type="button"
                                onClick={() =>
                                  setScheduleEdit({
                                    ...scheduleEdit,
                                    holidays: scheduleEdit.holidays.filter((x) => x !== h),
                                  })
                                }
                                className="px-2 py-1 rounded bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 cursor-pointer"
                              >
                                {h} ×
                              </button>
                            ))}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={async () => {
                            await saveSchedule(scheduleEdit);
                            setScheduleEdit(null);
                          }}
                          className="w-full py-2.5 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
                        >
                          {t('admin.save')}
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-[var(--text-muted)]">
                        {lang === 'ar'
                          ? 'اختر طبيباً لتعديل ساعات الدوام والراحة والإجازات.'
                          : 'Select a physician to edit work hours, break windows, and leave days.'}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* MODULE 8: SITE CONTENT CMS */}
              {activeModule === 'content' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-2">
                      {(['blog', 'faq', 'reviews'] as const).map((tabKey) => (
                        <button
                          key={tabKey}
                          type="button"
                          onClick={() => setCmsTab(tabKey)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                            cmsTab === tabKey
                              ? 'bg-[#0A192F] text-white dark:bg-teal-500 dark:text-slate-950'
                              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                          }`}
                        >
                          {tabKey === 'blog'
                            ? t('nav.blog')
                            : tabKey === 'faq'
                            ? t('nav.faq')
                            : t('home.reviewsTitle')}
                        </button>
                      ))}
                    </div>

                    {cmsTab === 'blog' && can('content', 'create') && (
                      <button
                        type="button"
                        onClick={() =>
                          setBlogModal({
                            id: `blog-${Date.now()}`,
                            titleAr: '',
                            titleEn: '',
                            excerptAr: '',
                            excerptEn: '',
                            contentAr: '',
                            contentEn: '',
                            categoryAr: 'تثقيف صحي',
                            categoryEn: 'Health Education',
                            authorAr: 'فريق التحرير',
                            authorEn: 'Editorial Team',
                            publishedAt: todayStr,
                            readMinutes: 3,
                            imageUrl: HERO_IMAGE,
                            isPublished: true,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t('admin.add')}</span>
                      </button>
                    )}

                    {cmsTab === 'faq' && can('content', 'create') && (
                      <button
                        type="button"
                        onClick={() =>
                          setFaqModal({
                            id: `faq-${Date.now()}`,
                            questionAr: '',
                            questionEn: '',
                            answerAr: '',
                            answerEn: '',
                            category: 'appointments',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t('admin.add')}</span>
                      </button>
                    )}

                    {cmsTab === 'reviews' && can('content', 'create') && (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewModal({
                            id: `rev-${Date.now()}`,
                            authorAr: '',
                            authorEn: '',
                            departmentAr: '',
                            departmentEn: '',
                            quoteAr: '',
                            quoteEn: '',
                            rating: 5,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'إضافة تجربة أو رأي جديد' : 'Add Review'}</span>
                      </button>
                    )}
                  </div>

                  {cmsTab === 'blog' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {blogPosts.map((post) => (
                        <div
                          key={post.id}
                          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="text-xs text-[var(--accent-teal)] font-semibold">
                              {lang === 'ar' ? post.categoryAr : post.categoryEn} ·{' '}
                              {post.publishedAt}
                            </div>
                            <h3 className="font-bold text-sm mt-1">
                              {lang === 'ar' ? post.titleAr : post.titleEn}
                            </h3>
                          </div>
                          <div className="flex gap-3 text-xs">
                            {can('content', 'update') && (
                              <button
                                type="button"
                                onClick={() => setBlogModal(post)}
                                className="font-semibold hover:underline cursor-pointer"
                              >
                                {t('admin.edit')}
                              </button>
                            )}
                            {can('content', 'delete') && (
                              <button
                                type="button"
                                onClick={() => deleteBlogPost(post.id)}
                                className="text-rose-600 ms-auto cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {cmsTab === 'faq' && (
                    <div className="space-y-6">
                      {renderFaqFeedbackCard()}
                      <div className="space-y-3">
                        {faqs.map((f) => (
                          <div
                            key={f.id}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-start justify-between gap-4 text-xs"
                          >
                            <div>
                              <div className="font-bold text-sm">
                                {lang === 'ar' ? f.questionAr : f.questionEn}
                              </div>
                              <p className="text-[var(--text-secondary)] mt-1">
                                {lang === 'ar' ? f.answerAr : f.answerEn}
                              </p>
                            </div>
                            {can('content', 'update') && (
                              <button
                                type="button"
                                onClick={() => setFaqModal(f)}
                                className="font-semibold hover:underline shrink-0 cursor-pointer"
                              >
                                {t('admin.edit')}
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {cmsTab === 'reviews' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {reviews.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-xs flex flex-col justify-between gap-3 shadow-xs"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1 text-amber-500">
                                {Array.from({ length: r.rating || 5 }).map((_, idx) => (
                                  <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                                ))}
                                <span className="text-[11px] font-bold text-[var(--text-muted)] ms-1">
                                  ({r.rating || 5}/5)
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                {can('content', 'update') && (
                                  <button
                                    type="button"
                                    onClick={() => setReviewModal(r)}
                                    className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                    title={t('admin.edit')}
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {can('content', 'delete') && (
                                  <button
                                    type="button"
                                    onClick={() => deleteReview(r.id)}
                                    className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-600 cursor-pointer"
                                    title={t('admin.delete')}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="text-sm text-[var(--text-secondary)] leading-relaxed italic">
                              "{lang === 'ar' ? r.quoteAr : r.quoteEn}"
                            </p>
                          </div>

                          <div className="pt-3 border-t border-[var(--border-subtle)]">
                            <div className="font-bold text-[var(--text-primary)]">
                              {lang === 'ar' ? r.authorAr : r.authorEn}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)]">
                              {lang === 'ar' ? r.departmentAr : r.departmentEn}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* MODULE 9: MESSAGES & INQUIRIES */}
              {activeModule === 'messages' && (
                <div className="space-y-4">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-sm text-[var(--text-primary)]">
                            {m.subject}
                          </span>
                          <span className="text-[var(--text-muted)] ms-2">
                            ({m.senderName} · {m.email})
                          </span>
                        </div>
                        <span className="font-bold text-[var(--accent-teal)]">
                          {t(`status.${m.status}`)}
                        </span>
                      </div>
                      <p className="text-sm text-[var(--text-secondary)]">{m.body}</p>
                      {m.replyText && (
                        <div className="p-3 rounded-xl bg-[var(--bg-elevated)]">
                          <strong>{lang === 'ar' ? 'الرد:' : 'Reply:'} </strong>
                          {m.replyText}
                        </div>
                      )}
                      {can('messages', 'update') && (
                        <div className="flex flex-wrap items-center gap-2 pt-2">
                          <input
                            type="text"
                            value={replyDrafts[m.id] ?? ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [m.id]: e.target.value,
                              }))
                            }
                            placeholder={t('admin.replyPlaceholder')}
                            className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              updateMessageStatus(
                                m.id,
                                MessageStatus.RESOLVED,
                                replyDrafts[m.id] || m.replyText
                              );
                            }}
                            className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
                          >
                            {t('status.resolved')}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* MODULE 10: REPORTS & ANALYTICS */}
              {activeModule === 'reports' && (
                <div className="space-y-6">
                  <div className="hidden print:flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
                    <BrandLogo variant="document" />
                    <span className="text-xs font-semibold text-[var(--text-muted)]">
                      {t('admin.modules.reports')} · {todayStr}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 no-print">
                    <button
                      type="button"
                      onClick={() =>
                        exportCsvFile(
                          `elite-medical-report-${todayStr}.csv`,
                          ['Department', 'Doctors', 'Services', 'Approved'],
                          departments.map((d) => [
                            d.nameEn,
                            String(doctors.filter((x) => x.departmentId === d.id).length),
                            String(services.filter((x) => x.departmentId === d.id).length),
                            String(d.isApproved),
                          ])
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>{t('admin.exportCsv')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-bold cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>{t('admin.printReport')}</span>
                    </button>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
                    <h3 className="text-base font-bold mb-4">
                      {t('admin.charts.monthlyTrends')}
                    </h3>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={monthlyChartData}>
                          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                          <XAxis dataKey="month" />
                          <YAxis />
                          <Tooltip
                            formatter={(val: any, name: any) => {
                              const label =
                                name === 'bookings' || name === (lang === 'ar' ? 'الحجوزات' : 'Bookings')
                                  ? (lang === 'ar' ? 'الحجوزات' : 'Bookings')
                                  : name === 'visits' || name === (lang === 'ar' ? 'الزيارات' : 'Visits')
                                  ? (lang === 'ar' ? 'الزيارات' : 'Visits')
                                  : name;
                              return [formatNumber(Number(val) || 0), label];
                            }}
                            contentStyle={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-subtle)',
                              borderRadius: '0.75rem',
                              color: 'var(--text-primary)',
                              fontSize: '12px',
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="bookings"
                            name={lang === 'ar' ? 'الحجوزات' : 'Bookings'}
                            stroke="#0284C7"
                            fill="#0284C7"
                            fillOpacity={0.25}
                          />
                          <Area
                            type="monotone"
                            dataKey="visits"
                            name={lang === 'ar' ? 'الزيارات' : 'Visits'}
                            stroke="#0D9488"
                            fill="#0D9488"
                            fillOpacity={0.25}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}

              {/* MODULE 11: USERS, APPROVAL WORKFLOW & 7-ROLE RBAC PERMISSIONS MATRIX */}
              {activeModule === 'users' && (
                <div className="space-y-6">
                  {/* Pending Access Requests Queue */}
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-sm font-bold flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-500" />
                        <span>{t('admin.pendingApprovals')}</span>
                      </h3>
                      <span className="text-xs font-mono-num font-bold px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)]">
                        {userAccounts.filter((u) => u.approvalStatus === 'pending').length}
                      </span>
                    </div>

                    {userAccounts.filter((u) => u.approvalStatus === 'pending').length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        {t('admin.noPendingRequests')}
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {userAccounts
                          .filter((u) => u.approvalStatus === 'pending')
                          .map((acc) => {
                            const draftRole = pendingRoleDrafts[acc.uid] || acc.role || UserRole.PATIENT;
                            return (
                              <div
                                key={acc.uid}
                                className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                              >
                                <div>
                                  <div className="font-bold text-sm text-[var(--text-primary)]">
                                    {acc.displayName}
                                  </div>
                                  <div className="text-[var(--text-muted)]" dir="ltr">
                                    {acc.email}
                                  </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <select
                                    value={draftRole}
                                    onChange={(e) =>
                                      setPendingRoleDrafts({
                                        ...pendingRoleDrafts,
                                        [acc.uid]: e.target.value as UserRole,
                                      })
                                    }
                                    className="px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs"
                                  >
                                    {Object.values(UserRole).map((r) => (
                                      <option key={r} value={r}>
                                        {t(`auth.roles.${r}`)}
                                      </option>
                                    ))}
                                  </select>
                                  {can('users', 'approve') && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => approveUser(acc.uid, draftRole)}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 cursor-pointer"
                                      >
                                        <UserCheck className="w-3.5 h-3.5" />
                                        <span>{t('admin.approveUser')}</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => rejectUser(acc.uid)}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                                      >
                                        <XCircle className="w-3.5 h-3.5" />
                                        <span>{t('admin.rejectUser')}</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>

                  {/* Pre-Approve Specific Email Allowlist */}
                  {can('users', 'create') && (
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
                      <h3 className="text-sm font-bold flex items-center gap-2">
                        <UserPlus className="w-4 h-4 text-[var(--accent-teal)]" />
                        <span>{t('admin.preApproveTitle')}</span>
                      </h3>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          setPreApproveNotice('');
                          setPreApproveError('');
                          try {
                            const res = await preApproveEmail(
                              preApproveForm.email,
                              preApproveForm.role,
                              preApproveForm.displayName
                            );
                            if (res.ok) {
                              setPreApproveForm({
                                email: '',
                                displayName: '',
                                role: UserRole.PATIENT,
                              });
                              setPreApproveNotice(
                                res.updated
                                  ? lang === 'ar'
                                    ? 'البريد مسجل مسبقاً — تم تحديث الاسم والدور وحالة الاعتماد بنجاح.'
                                    : 'Existing account updated with the selected name, role, and approved status.'
                                  : lang === 'ar'
                                  ? 'تمت إضافة الحساب إلى القائمة المعتمدة وجدول المستخدمين بنجاح.'
                                  : t('portal.savedSuccess')
                              );
                              setTimeout(() => setPreApproveNotice(''), 3500);
                            } else {
                              setPreApproveError(
                                res.error === 'INVALID_EMAIL'
                                  ? lang === 'ar'
                                    ? 'يرجى إدخال بريد إلكتروني صحيح.'
                                    : 'Please enter a valid email address.'
                                  : lang === 'ar'
                                  ? 'تعذر إضافة الحساب. تأكد من صلاحياتك.'
                                  : 'Could not add account. Please verify permissions.'
                              );
                            }
                          } catch {
                            setPreApproveError(
                              lang === 'ar'
                                ? 'حدث خطأ أثناء حفظ الحساب. يرجى المحاولة مرة أخرى.'
                                : 'An error occurred while saving the account.'
                            );
                          }
                        }}
                        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end text-xs"
                      >
                        <div className="space-y-1.5">
                          <label className="block font-semibold text-[var(--text-secondary)]">
                            {t('auth.emailLabel')} <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="email"
                            required
                            dir="ltr"
                            value={preApproveForm.email}
                            onChange={(e) =>
                              setPreApproveForm({ ...preApproveForm, email: e.target.value })
                            }
                            placeholder={t('admin.preApproveEmailPlaceholder')}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block font-semibold text-[var(--text-secondary)]">
                            {getRoleDisplayNameLabel(preApproveForm.role)}{' '}
                            <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={preApproveForm.displayName}
                            onChange={(e) =>
                              setPreApproveForm({
                                ...preApproveForm,
                                displayName: e.target.value,
                              })
                            }
                            placeholder={t('admin.preApproveNamePlaceholder')}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="block font-semibold text-[var(--text-secondary)]">
                            {lang === 'ar' ? 'الدور / الصلاحية' : 'Role / Permission'}
                          </label>
                          <select
                            value={preApproveForm.role}
                            onChange={(e) =>
                              setPreApproveForm({
                                ...preApproveForm,
                                role: e.target.value as UserRole,
                              })
                            }
                            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] focus:outline-none focus:ring-2 focus:ring-teal-500/20 cursor-pointer"
                          >
                            {Object.values(UserRole)
                              .filter((r) => r !== UserRole.SYSTEM_ADMIN)
                              .map((r) => (
                                <option key={r} value={r}>
                                  {t(`auth.roles.${r}`)}
                                </option>
                              ))}
                          </select>
                        </div>
                        <div>
                          <button
                            type="submit"
                            className="w-full px-4 py-2.5 rounded-xl bg-[#0A192F] dark:bg-teal-500 text-white dark:text-slate-950 font-bold hover:opacity-90 transition-opacity cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <Plus className="w-4 h-4" />
                            <span>{t('admin.preApproveBtn')}</span>
                          </button>
                        </div>
                      </form>

                      {preApproveNotice && (
                        <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          {preApproveNotice}
                        </div>
                      )}
                      {preApproveError && (
                        <div className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                          {preApproveError}
                        </div>
                      )}

                      {approvedEmails.length > 0 && (
                        <div className="pt-2">
                          <div className="text-xs font-semibold text-[var(--text-muted)] mb-2">
                            {t('admin.preApprovedList')}
                          </div>
                          <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-xl overflow-hidden text-xs">
                            {approvedEmails.map((inv) => (
                              <div
                                key={inv.id}
                                className="p-3 bg-[var(--bg-canvas)] flex flex-wrap items-center justify-between gap-3"
                              >
                                <div>
                                  <span className="font-bold">{inv.displayName}</span>{' '}
                                  <span className="text-[var(--text-muted)]" dir="ltr">
                                    ({inv.email})
                                  </span>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="font-semibold text-[var(--accent-teal)]">
                                    {t(`auth.roles.${inv.role}`)}
                                  </span>
                                  {can('users', 'delete') && (
                                    <button
                                      type="button"
                                      onClick={() => removePreApprovedEmail(inv.id)}
                                      className="text-rose-600 hover:text-rose-700 cursor-pointer"
                                      title={t('admin.delete')}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* All Registered Users Table */}
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-xs">
                    <div className="p-4 border-b border-[var(--border-subtle)] font-bold text-sm text-[var(--text-primary)]">
                      {t('admin.allRegisteredUsers')}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-start min-w-[760px]">
                        <thead className="bg-[var(--bg-elevated)]">
                          <tr>
                            <th className="px-4 py-3.5 text-start font-bold">{t('admin.preApproveNamePlaceholder')}</th>
                            <th className="px-4 py-3.5 text-start font-bold">{t('auth.emailLabel')}</th>
                            <th className="px-4 py-3.5 text-start font-bold">{t('admin.approvalStatus')}</th>
                            <th className="px-4 py-3.5 text-start font-bold">{lang === 'ar' ? 'الدور الوظيفي' : 'Role'}</th>
                            <th className="px-4 py-3.5 text-start font-bold">{t('admin.actions')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                          {userAccounts.map((acc) => {
                            const isSelf = acc.uid === user?.uid;
                            return (
                              <tr
                                key={acc.uid}
                                className={`hover:bg-[var(--bg-elevated)]/50 transition-colors ${
                                  highlightedRecordId === acc.uid
                                    ? 'bg-teal-50/80 dark:bg-teal-950/40 ring-1 ring-inset ring-teal-500/40'
                                    : ''
                                }`}
                              >
                                <td className="px-4 py-3.5 font-bold whitespace-nowrap">{acc.displayName}</td>
                                <td className="px-4 py-3.5 text-[var(--text-muted)] whitespace-nowrap" dir="ltr">
                                  {acc.email}
                                </td>
                                <td className="px-4 py-3.5 whitespace-nowrap">
                                  <span
                                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                      acc.approvalStatus === 'approved'
                                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                                        : acc.approvalStatus === 'rejected'
                                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                                    }`}
                                  >
                                    {t(`auth.approvalStatuses.${acc.approvalStatus}`)}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 whitespace-nowrap">
                                  <select
                                    disabled={!can('users', 'update') || isSelf}
                                    value={acc.role}
                                    onChange={(e) =>
                                      updateUserRole(acc.uid, e.target.value as UserRole)
                                    }
                                    className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs disabled:opacity-60 cursor-pointer"
                                  >
                                    {Object.values(UserRole).map((r) => (
                                      <option key={r} value={r}>
                                        {t(`auth.roles.${r}`)}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="px-4 py-3.5 whitespace-nowrap">
                                  {can('users', 'approve') && (
                                    <div className="flex items-center gap-2">
                                      {acc.approvalStatus !== 'approved' && (
                                        <button
                                          type="button"
                                          onClick={() => approveUser(acc.uid, acc.role)}
                                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer transition-colors"
                                        >
                                          {t('admin.approveUser')}
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => rejectUser(acc.uid)}
                                        className="px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-bold cursor-pointer transition-colors"
                                      >
                                        {t('admin.revokeAccess')}
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="elite-card rounded-2xl p-5 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        {t('admin.permissionsMatrix')}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)] bg-[var(--bg-canvas)] px-3 py-2 rounded-xl border border-[var(--border-subtle)]">
                        <span className="font-bold text-[var(--text-primary)]">
                          {t('admin.legendLabel')}
                        </span>
                        {[
                          {
                            code: 'R',
                            label: t('admin.permR'),
                            cls: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25',
                          },
                          {
                            code: 'C',
                            label: t('admin.permC'),
                            cls: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
                          },
                          {
                            code: 'U',
                            label: t('admin.permU'),
                            cls: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
                          },
                          {
                            code: 'D',
                            label: t('admin.permD'),
                            cls: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25',
                          },
                          {
                            code: 'A',
                            label: t('admin.permA'),
                            cls: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
                          },
                        ].map((item) => (
                          <span key={item.code} className="inline-flex items-center gap-1.5">
                            <span
                              className={`font-mono-num w-5 h-5 rounded-md border inline-flex items-center justify-center text-[10px] font-bold ${item.cls}`}
                            >
                              {item.code}
                            </span>
                            <span>{item.label}</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                      <table className="w-full text-xs text-start min-w-[980px] border-collapse">
                        <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)]">
                          <tr>
                            <th className="sticky start-0 z-20 bg-[var(--bg-elevated)] px-4 py-3 text-start font-extrabold text-[var(--text-primary)] whitespace-nowrap border-e border-[var(--border-subtle)] min-w-[170px]">
                              {t('admin.roleColumn')}
                            </th>
                            {navItems.map((m) => (
                              <th
                                key={m.id}
                                className="px-3 py-3 text-center font-bold text-[var(--text-secondary)] whitespace-nowrap min-w-[92px]"
                              >
                                {m.label}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                          {Object.values(UserRole)
                            .filter((r) => r !== UserRole.PATIENT)
                            .map((roleKey) => (
                              <tr
                                key={roleKey}
                                className="group hover:bg-[var(--bg-elevated)]/60 transition-colors"
                              >
                                <td className="sticky start-0 z-10 bg-[var(--bg-surface)] group-hover:bg-[var(--bg-elevated)] px-4 py-3 font-bold text-[var(--text-primary)] whitespace-nowrap border-e border-[var(--border-subtle)] transition-colors">
                                  {t(`auth.roles.${roleKey}`)}
                                </td>
                                {navItems.map((m) => {
                                  const perm = ROLE_MATRIX[roleKey]?.[m.id];
                                  const badges = [
                                    perm?.read && {
                                      code: 'R',
                                      label: t('admin.permR'),
                                      cls: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25',
                                    },
                                    perm?.create && {
                                      code: 'C',
                                      label: t('admin.permC'),
                                      cls: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
                                    },
                                    perm?.update && {
                                      code: 'U',
                                      label: t('admin.permU'),
                                      cls: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
                                    },
                                    perm?.delete && {
                                      code: 'D',
                                      label: t('admin.permD'),
                                      cls: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25',
                                    },
                                    perm?.approve && {
                                      code: 'A',
                                      label: t('admin.permA'),
                                      cls: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
                                    },
                                  ].filter(Boolean) as Array<{
                                    code: string;
                                    label: string;
                                    cls: string;
                                  }>;
                                  return (
                                    <td
                                      key={m.id}
                                      className="px-2.5 py-3 text-center whitespace-nowrap"
                                    >
                                      {badges.length > 0 ? (
                                        <div className="inline-flex items-center justify-center gap-1">
                                          {badges.map((b) => (
                                            <span
                                              key={b.code}
                                              title={b.label}
                                              className={`font-mono-num w-5 h-5 rounded-md border inline-flex items-center justify-center text-[10px] font-bold ${b.cls}`}
                                            >
                                              {b.code}
                                            </span>
                                          ))}
                                        </div>
                                      ) : (
                                        <span className="text-[var(--text-muted)] font-mono-num">
                                          —
                                        </span>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
              </div>
            )}

              {/* MODULE 12: NOTIFICATIONS & IMMUTABLE AUDIT LOGS */}
              {activeModule === 'notifications' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                      <h3 className="text-sm font-bold">{t('admin.notificationsCenter')}</h3>
                      <button
                        type="button"
                        onClick={() => setActiveModule('dashboard')}
                        aria-label={t('admin.close')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>{t('admin.close')}</span>
                      </button>
                    </div>
                    {adminNotifications.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs flex justify-between gap-2"
                      >
                        <div>
                          <div className="font-bold">
                            {lang === 'ar' ? n.titleAr : n.titleEn}
                          </div>
                          <div className="text-[var(--text-muted)]">
                            {lang === 'ar' ? n.bodyAr : n.bodyEn}
                          </div>
                        </div>
                        {!n.isRead && (
                          <button
                            type="button"
                            onClick={() => markNotificationRead(n.id)}
                            className="text-[var(--accent-teal)] font-bold shrink-0 cursor-pointer"
                          >
                            {t('portal.markRead')}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3 overflow-x-auto">
                    <h3 className="text-sm font-bold">
                      {lang === 'ar' ? 'سجل العمليات الإدارية' : 'Audit Logs'}
                    </h3>
                    <table className="w-full text-xs text-start">
                      <thead className="bg-[var(--bg-elevated)]">
                        <tr>
                          <th className="p-2.5 text-start">{lang === 'ar' ? 'العملية' : 'Action'}</th>
                          <th className="p-2.5 text-start">{lang === 'ar' ? 'المستخدم' : 'Actor'}</th>
                          <th className="p-2.5 text-start">{lang === 'ar' ? 'التفاصيل' : 'Details'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {auditLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="p-2.5 font-bold">
                              {formatAuditAction(log.action, lang)}
                            </td>
                            <td className="p-2.5">{log.actorName}</td>
                            <td className="p-2.5 text-[var(--text-secondary)]">
                              {formatAuditDetails(log.details, log.action, lang)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* MODULE 13: SYSTEM SETTINGS & JSON BACKUP */}
              {activeModule === 'settings' && (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-6 max-w-3xl">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-bold">{t('admin.modules.settings')}</h2>
                    <button
                      type="button"
                      onClick={handleDownloadJsonBackup}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>{t('admin.backupDownload')}</span>
                    </button>
                  </div>

                  {settingsSaved && (
                    <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-200">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t('portal.savedSuccess')}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <label className="space-y-1">
                      <span className="font-semibold">Hospital Name (AR)</span>
                      <input
                        type="text"
                        value={settingsForm.hospitalNameAr}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            hospitalNameAr: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold">Hospital Name (EN)</span>
                      <input
                        type="text"
                        value={settingsForm.hospitalNameEn}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            hospitalNameEn: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold">Phone</span>
                      <input
                        type="text"
                        dir="ltr"
                        value={settingsForm.contactPhone}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            contactPhone: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="font-semibold">Email</span>
                      <input
                        type="email"
                        dir="ltr"
                        value={settingsForm.contactEmail}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            contactEmail: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                      />
                    </label>
                    <label className="space-y-1 sm:col-span-2">
                      <span className="font-semibold">Working Hours (AR)</span>
                      <input
                        type="text"
                        value={settingsForm.workingHoursAr}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            workingHoursAr: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                      />
                    </label>
                    <label className="space-y-1 sm:col-span-2">
                      <span className="font-semibold">Privacy Notice (AR)</span>
                      <textarea
                        rows={2}
                        value={settingsForm.privacyNoticeAr}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            privacyNoticeAr: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                      />
                    </label>
                  </div>

                  {can('settings', 'update') && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateSettings(settingsForm);
                        setSettingsSaved(true);
                        setTimeout(() => setSettingsSaved(false), 3000);
                      }}
                      className="px-6 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
                    >
                      {t('admin.save')}
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* MODALS */}
      {aptModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateAdminAppointment}
            className="w-full max-w-lg rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-4 text-xs shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
              <div>
                <div className="text-[11px] font-bold text-[var(--accent-teal)]">
                  {lang === 'ar' ? settings.hospitalNameAr : settings.hospitalNameEn} ·{' '}
                  {lang === 'ar' ? 'إدارة المواعيد والاستقبال' : 'Scheduling Desk'}
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)] mt-0.5">
                  {lang === 'ar' ? 'تسجيل موعد جديد للمراجع' : 'Register New Patient Appointment'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAptModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {aptModalError && (
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold">
                {aptModalError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-[var(--text-secondary)]">
                  {t('booking.patientName')} *
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('booking.patientName')}
                  value={newAptForm.patientName}
                  onChange={(e) =>
                    setNewAptForm({ ...newAptForm, patientName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-[var(--text-secondary)]">
                  {t('booking.patientPhone')}
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={newAptForm.patientPhone}
                  onChange={(e) =>
                    setNewAptForm({ ...newAptForm, patientPhone: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] font-mono-num"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-[var(--text-secondary)]">
                  {t('booking.steps.1')}
                </label>
                <select
                  value={newAptForm.departmentId}
                  onChange={(e) => {
                    const nextDeptId = e.target.value;
                    const firstAvailDoc = doctors.find(
                      (d) => d.departmentId === nextDeptId && d.isApproved && d.isAvailable
                    );
                    setNewAptForm({
                      ...newAptForm,
                      departmentId: nextDeptId,
                      doctorId: firstAvailDoc?.id || '',
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                >
                  {departments
                    .filter((d) => d.isApproved && d.isActive)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {lang === 'ar' ? d.nameAr : d.nameEn}
                      </option>
                    ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-[var(--text-secondary)]">
                  {t('booking.steps.2')} ({t('doctors.availableOnly')})
                </label>
                <select
                  value={newAptForm.doctorId}
                  onChange={(e) =>
                    setNewAptForm({
                      ...newAptForm,
                      doctorId: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                >
                  {doctors
                    .filter(
                      (d) =>
                        d.isApproved &&
                        d.isAvailable &&
                        d.departmentId === newAptForm.departmentId
                    )
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {lang === 'ar' ? d.nameAr : d.nameEn}
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-[var(--text-secondary)]">
                  {t('booking.steps.3')}
                </label>
                <input
                  type="date"
                  value={newAptForm.date}
                  onChange={(e) =>
                    setNewAptForm({ ...newAptForm, date: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                />
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-[var(--text-secondary)]">
                  {t('booking.steps.4')}
                </label>
                {(() => {
                  const openSlots = newAptForm.doctorId
                    ? getAvailableSlots(newAptForm.doctorId, newAptForm.date).filter(
                        (s) => !s.occupied
                      )
                    : [];
                  return openSlots.length > 0 ? (
                    <select
                      value={newAptForm.timeSlot}
                      onChange={(e) =>
                        setNewAptForm({ ...newAptForm, timeSlot: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] font-mono-num"
                    >
                      {openSlots.map((s) => (
                        <option key={s.time} value={s.time}>
                          {s.time}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="time"
                      value={newAptForm.timeSlot}
                      onChange={(e) =>
                        setNewAptForm({ ...newAptForm, timeSlot: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                    />
                  );
                })()}
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold cursor-pointer shadow-xs"
            >
              {t('admin.save')}
            </button>
          </form>
        </div>
      )}

      {viewingAdminApt && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 print:p-0 print:bg-white print:static">
          <div className="w-full max-w-xl rounded-2xl bg-[var(--bg-surface)] print:bg-white print:text-slate-900 border border-[var(--border-subtle)] print:border-2 print:border-slate-300 p-6 space-y-5 shadow-2xl print:shadow-none">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
              <div>
                <BrandLogo variant="document" />
                <div className="text-xs font-bold text-[var(--accent-teal)] mt-1">
                  {lang === 'ar'
                    ? `${settings.hospitalNameAr} · تذكرة مراجعة صادرة من إدارة المواعيد`
                    : `${settings.hospitalNameEn} · Administration Booking Ticket`}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {lang === 'ar' ? settings.addressAr : settings.addressEn} · {settings.contactPhone}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingAdminApt(null)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] no-print cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 rounded-xl bg-[var(--bg-canvas)] print:bg-slate-50 border border-[var(--border-subtle)] flex items-center justify-between">
              <div>
                <div className="text-[11px] text-[var(--text-muted)]">{t('booking.referenceCode')}</div>
                <div className="text-xl font-mono-num font-extrabold text-[var(--accent-teal)]">
                  {viewingAdminApt.referenceCode}
                </div>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                {t(`status.${viewingAdminApt.status}`)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-[var(--border-subtle)]">
                <div className="text-[var(--text-muted)]">{t('booking.patientName')}</div>
                <div className="font-bold mt-0.5">{viewingAdminApt.patientName}</div>
              </div>
              <div className="p-3 rounded-xl border border-[var(--border-subtle)]">
                <div className="text-[var(--text-muted)]">{t('booking.steps.2')}</div>
                <div className="font-bold mt-0.5">{getDoctorName(viewingAdminApt.doctorId)}</div>
              </div>
              <div className="p-3 rounded-xl border border-[var(--border-subtle)]">
                <div className="text-[var(--text-muted)]">{t('booking.steps.1')}</div>
                <div className="font-bold mt-0.5">{getDeptName(viewingAdminApt.departmentId)}</div>
              </div>
              <div className="p-3 rounded-xl border border-[var(--border-subtle)]">
                <div className="text-[var(--text-muted)]">{t('booking.steps.3')}</div>
                <div className="font-bold mt-0.5 tabular-nums">
                  {viewingAdminApt.date} · {viewingAdminApt.timeSlot}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[var(--border-subtle)] no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>{t('booking.printTicket')}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingAdminApt(null)}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold cursor-pointer"
              >
                {t('admin.close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {deptModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold">{t('admin.modules.departments')}</h3>
              <button type="button" onClick={() => setDeptModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Name (AR)"
              value={deptModal.nameAr}
              onChange={(e) =>
                setDeptModal({ ...deptModal, nameAr: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <input
              type="text"
              placeholder="Name (EN)"
              value={deptModal.nameEn}
              onChange={(e) =>
                setDeptModal({ ...deptModal, nameEn: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <textarea
              rows={2}
              placeholder="Description (AR)"
              value={deptModal.descriptionAr}
              onChange={(e) =>
                setDeptModal({ ...deptModal, descriptionAr: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={deptModal.isApproved}
                onChange={(e) =>
                  setDeptModal({ ...deptModal, isApproved: e.target.checked })
                }
              />
              <span>{t('admin.approve')}</span>
            </label>
            <button
              type="button"
              onClick={async () => {
                await saveDepartment(deptModal);
                setDeptModal(null);
              }}
              className="w-full py-2.5 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
            >
              {t('admin.save')}
            </button>
          </div>
        </div>
      )}

      {doctorModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold">{t('admin.modules.doctors')}</h3>
              <button type="button" onClick={() => setDoctorModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Name (AR)"
              value={doctorModal.nameAr}
              onChange={(e) =>
                setDoctorModal({ ...doctorModal, nameAr: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <input
              type="text"
              placeholder="Name (EN)"
              value={doctorModal.nameEn}
              onChange={(e) =>
                setDoctorModal({ ...doctorModal, nameEn: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <input
              type="text"
              placeholder="Specialty (AR)"
              value={doctorModal.specialtyAr}
              onChange={(e) =>
                setDoctorModal({ ...doctorModal, specialtyAr: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <select
              value={doctorModal.departmentId}
              onChange={(e) =>
                setDoctorModal({ ...doctorModal, departmentId: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {lang === 'ar' ? d.nameAr : d.nameEn}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={async () => {
                await saveDoctor(doctorModal);
                setDoctorModal(null);
              }}
              className="w-full py-2.5 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
            >
              {t('admin.save')}
            </button>
          </div>
        </div>
      )}

      {serviceModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold">{t('admin.modules.services')}</h3>
              <button type="button" onClick={() => setServiceModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Title (AR)"
              value={serviceModal.titleAr}
              onChange={(e) =>
                setServiceModal({ ...serviceModal, titleAr: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <input
              type="text"
              placeholder="Title (EN)"
              value={serviceModal.titleEn}
              onChange={(e) =>
                setServiceModal({ ...serviceModal, titleEn: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <input
              type="number"
              placeholder="Fee"
              value={serviceModal.approvedPrice || 0}
              onChange={(e) =>
                setServiceModal({
                  ...serviceModal,
                  approvedPrice: Number(e.target.value),
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <button
              type="button"
              onClick={async () => {
                await saveService(serviceModal);
                setServiceModal(null);
              }}
              className="w-full py-2.5 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
            >
              {t('admin.save')}
            </button>
          </div>
        </div>
      )}

      {patientModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold">{t('admin.modules.patients')}</h3>
              <button type="button" onClick={() => setPatientModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Name (AR)"
              value={patientModal.nameAr}
              onChange={(e) =>
                setPatientModal({
                  ...patientModal,
                  nameAr: e.target.value,
                  nameEn: patientModal.nameEn || e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <input
              type="tel"
              placeholder="Phone"
              value={patientModal.phone}
              onChange={(e) =>
                setPatientModal({ ...patientModal, phone: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <input
              type="text"
              placeholder="Insurance"
              value={patientModal.insuranceProvider}
              onChange={(e) =>
                setPatientModal({
                  ...patientModal,
                  insuranceProvider: e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <button
              type="button"
              onClick={async () => {
                await savePatient(patientModal);
                setPatientModal(null);
              }}
              className="w-full py-2.5 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
            >
              {t('admin.save')}
            </button>
          </div>
        </div>
      )}

      {/* Prescription Add / Edit Modal */}
      {rxModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold flex items-center gap-2">
                <Pill className="w-4 h-4 text-teal-600" />
                <span>
                  {lang === 'ar' ? 'إضافة / تعديل وصفة طبية' : 'Add / Edit Patient Prescription'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setRxModal(null)}
                className="cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder={lang === 'ar' ? 'اسم الدواء (عربي)' : 'Medication Name (AR)'}
                value={rxModal.medicationAr}
                onChange={(e) =>
                  setRxModal({
                    ...rxModal,
                    medicationAr: e.target.value,
                    medicationEn: rxModal.medicationEn || e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              />
              <input
                type="text"
                placeholder={lang === 'ar' ? 'اسم الدواء (إنجليزي)' : 'Medication Name (EN)'}
                value={rxModal.medicationEn}
                onChange={(e) => setRxModal({ ...rxModal, medicationEn: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              />
              <input
                type="text"
                placeholder={lang === 'ar' ? 'الجرعة (عربي)' : 'Dosage (AR)'}
                value={rxModal.dosageAr}
                onChange={(e) =>
                  setRxModal({
                    ...rxModal,
                    dosageAr: e.target.value,
                    dosageEn: rxModal.dosageEn || e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              />
              <input
                type="text"
                placeholder={lang === 'ar' ? 'الجرعة (إنجليزي)' : 'Dosage (EN)'}
                value={rxModal.dosageEn}
                onChange={(e) => setRxModal({ ...rxModal, dosageEn: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              />
            </div>

            <input
              type="text"
              placeholder={lang === 'ar' ? 'تعليمات الاستخدام (عربي)' : 'Usage Instructions (AR)'}
              value={rxModal.instructionsAr}
              onChange={(e) =>
                setRxModal({
                  ...rxModal,
                  instructionsAr: e.target.value,
                  instructionsEn: rxModal.instructionsEn || e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <input
              type="text"
              placeholder={lang === 'ar' ? 'تعليمات الاستخدام (إنجليزي)' : 'Usage Instructions (EN)'}
              value={rxModal.instructionsEn}
              onChange={(e) => setRxModal({ ...rxModal, instructionsEn: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={doctors.find((d) => d.nameAr === rxModal.doctorNameAr)?.id || ''}
                onChange={(e) => {
                  const doc = doctors.find((d) => d.id === e.target.value);
                  if (doc) {
                    const dept = departments.find((dp) => dp.id === doc.departmentId);
                    setRxModal({
                      ...rxModal,
                      doctorNameAr: doc.nameAr,
                      doctorNameEn: doc.nameEn,
                      departmentNameAr: dept?.nameAr || rxModal.departmentNameAr,
                      departmentNameEn: dept?.nameEn || rxModal.departmentNameEn,
                    });
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              >
                <option value="">
                  {lang === 'ar' ? 'اختر الطبيب المعالج' : 'Select Treating Doctor'}
                </option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {lang === 'ar' ? d.nameAr : d.nameEn}
                  </option>
                ))}
              </select>

              <select
                value={rxModal.status}
                onChange={(e) =>
                  setRxModal({
                    ...rxModal,
                    status: e.target.value as PrescriptionItem['status'],
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              >
                <option value="active">{lang === 'ar' ? 'نشطة' : 'Active'}</option>
                <option value="refill_ready">
                  {lang === 'ar' ? 'جاهزة لإعادة الصرف' : 'Refill Ready'}
                </option>
                <option value="completed">{lang === 'ar' ? 'مكتملة' : 'Completed'}</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                  {lang === 'ar' ? 'عدد مرات إعادة الصرف' : 'Refills Left'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={12}
                  value={rxModal.refillsLeft}
                  onChange={(e) =>
                    setRxModal({ ...rxModal, refillsLeft: Number(e.target.value) || 0 })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
                  {lang === 'ar' ? 'تاريخ الصلاحية' : 'Expiry Date'}
                </label>
                <input
                  type="date"
                  value={rxModal.expiryDate}
                  onChange={(e) => setRxModal({ ...rxModal, expiryDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                if (!rxModal.medicationAr.trim() && !rxModal.medicationEn.trim()) return;
                await savePrescription(rxModal);
                setRxModal(null);
              }}
              className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
            >
              {t('admin.save')}
            </button>
          </div>
        </div>
      )}

      {/* Lab & Radiology Report Add / Edit + Image Upload Modal */}
      {recordModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-indigo-600" />
                <span>
                  {lang === 'ar'
                    ? 'إضافة / تعديل تقرير فحص أو أشعة'
                    : 'Add / Edit Lab or Radiology Report'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setRecordModal(null)}
                className="cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={recordModal.category}
                onChange={(e) =>
                  setRecordModal({
                    ...recordModal,
                    category: e.target.value as 'lab' | 'imaging',
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              >
                <option value="imaging">
                  {lang === 'ar' ? 'فحص أشعة تشخيصية' : 'Diagnostic Radiology'}
                </option>
                <option value="lab">
                  {lang === 'ar' ? 'تحليل مخبري' : 'Laboratory Test'}
                </option>
              </select>
              <input
                type="date"
                value={recordModal.recordedAt}
                onChange={(e) => setRecordModal({ ...recordModal, recordedAt: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder={lang === 'ar' ? 'عنوان الفحص (عربي)' : 'Exam Title (AR)'}
                value={recordModal.titleAr}
                onChange={(e) =>
                  setRecordModal({
                    ...recordModal,
                    titleAr: e.target.value,
                    titleEn: recordModal.titleEn || e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              />
              <input
                type="text"
                placeholder={lang === 'ar' ? 'عنوان الفحص (إنجليزي)' : 'Exam Title (EN)'}
                value={recordModal.titleEn}
                onChange={(e) => setRecordModal({ ...recordModal, titleEn: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder={
                  lang === 'ar'
                    ? 'نوع الأشعة/الفحص (مثل: أشعة سينية / CBC)'
                    : 'Modality / Test Type (e.g., X-Ray / CBC)'
                }
                value={recordModal.modalityAr || ''}
                onChange={(e) =>
                  setRecordModal({
                    ...recordModal,
                    modalityAr: e.target.value,
                    modalityEn: recordModal.modalityEn || e.target.value,
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              />
              <select
                value={doctors.find((d) => d.nameAr === recordModal.doctorNameAr)?.id || ''}
                onChange={(e) => {
                  const doc = doctors.find((d) => d.id === e.target.value);
                  if (doc) {
                    const dept = departments.find((dp) => dp.id === doc.departmentId);
                    setRecordModal({
                      ...recordModal,
                      doctorNameAr: doc.nameAr,
                      doctorNameEn: doc.nameEn,
                      departmentNameAr: dept?.nameAr || recordModal.departmentNameAr,
                      departmentNameEn: dept?.nameEn || recordModal.departmentNameEn,
                    });
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              >
                <option value="">
                  {lang === 'ar' ? 'اختر الطبيب المسؤول' : 'Select Reviewing Physician'}
                </option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {lang === 'ar' ? d.nameAr : d.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={2}
              placeholder={lang === 'ar' ? 'خلاصة النتائج السريرية (عربي)' : 'Clinical Findings (AR)'}
              value={recordModal.resultSummaryAr}
              onChange={(e) =>
                setRecordModal({
                  ...recordModal,
                  resultSummaryAr: e.target.value,
                  resultSummaryEn: recordModal.resultSummaryEn || e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <textarea
              rows={2}
              placeholder={
                lang === 'ar' ? 'خلاصة النتائج السريرية (إنجليزي)' : 'Clinical Findings (EN)'
              }
              value={recordModal.resultSummaryEn}
              onChange={(e) => setRecordModal({ ...recordModal, resultSummaryEn: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <input
              type="text"
              placeholder={
                lang === 'ar'
                  ? 'ملاحظات الطبيب الإضافية (اختياري)'
                  : 'Additional Physician Notes (Optional)'
              }
              value={recordModal.notesAr || ''}
              onChange={(e) =>
                setRecordModal({
                  ...recordModal,
                  notesAr: e.target.value,
                  notesEn: recordModal.notesEn || e.target.value,
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />

            {/* Upload / Attach Radiology Scan Image */}
            <div className="p-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                  <span>
                    {lang === 'ar'
                      ? 'إرفاق صورة تقرير الأشعة / الفحص'
                      : 'Attach Radiology / Scan Image'}
                  </span>
                </span>
                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer">
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const dataUrl = String(reader.result || '');
                        if (dataUrl) {
                          setRecordModal((prev) => (prev ? { ...prev, imageUrl: dataUrl } : prev));
                        }
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                  <span>{lang === 'ar' ? 'رفع صورة' : 'Upload Image'}</span>
                </label>
              </div>
              {recordModal.imageUrl && (
                <div className="relative rounded-lg overflow-hidden border border-[var(--border-subtle)] bg-slate-950 max-h-36 flex items-center justify-center">
                  <img
                    src={recordModal.imageUrl}
                    alt="Scan preview"
                    className="max-h-36 object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setRecordModal({ ...recordModal, imageUrl: '' })}
                    className="absolute top-1.5 end-1.5 p-1 rounded-md bg-rose-600 text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={async () => {
                if (!recordModal.titleAr.trim() && !recordModal.titleEn.trim()) return;
                await saveMedicalRecord(recordModal);
                setRecordModal(null);
              }}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
            >
              {t('admin.save')}
            </button>
          </div>
        </div>
      )}

      {blogModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold">{t('nav.blog')}</h3>
              <button type="button" onClick={() => setBlogModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Title (AR)"
              value={blogModal.titleAr}
              onChange={(e) =>
                setBlogModal({ ...blogModal, titleAr: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <input
              type="text"
              placeholder="Title (EN)"
              value={blogModal.titleEn}
              onChange={(e) =>
                setBlogModal({ ...blogModal, titleEn: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <textarea
              rows={3}
              placeholder="Content (AR)"
              value={blogModal.contentAr}
              onChange={(e) =>
                setBlogModal({ ...blogModal, contentAr: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <button
              type="button"
              onClick={async () => {
                await saveBlogPost(blogModal);
                setBlogModal(null);
              }}
              className="w-full py-2.5 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
            >
              {t('admin.save')}
            </button>
          </div>
        </div>
      )}

      {faqModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold">{t('nav.faq')}</h3>
              <button type="button" onClick={() => setFaqModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Question (AR)"
              value={faqModal.questionAr}
              onChange={(e) =>
                setFaqModal({ ...faqModal, questionAr: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <textarea
              rows={2}
              placeholder="Answer (AR)"
              value={faqModal.answerAr}
              onChange={(e) =>
                setFaqModal({ ...faqModal, answerAr: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
            />
            <button
              type="button"
              onClick={async () => {
                await saveFaq(faqModal);
                setFaqModal(null);
              }}
              className="w-full py-2.5 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
            >
              {t('admin.save')}
            </button>
          </div>
        </div>
      )}

      {reviewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 space-y-4 text-xs shadow-xl">
            <div className="flex justify-between items-center pb-2 border-b border-[var(--border-subtle)]">
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                {lang === 'ar' ? 'إضافة / تعديل تجربة مريض' : 'Add / Edit Patient Review'}
              </h3>
              <button
                type="button"
                onClick={() => setReviewModal(null)}
                className="p-1 rounded-lg hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <X className="w-4 h-4 text-[var(--text-muted)]" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="font-semibold text-[var(--text-secondary)]">
                  {lang === 'ar' ? 'اسم المريض' : 'Patient Name'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={lang === 'ar' ? 'مثال: فيصل الشمري' : 'e.g. Faisal Al-Shammari'}
                  value={reviewModal.authorAr}
                  onChange={(e) =>
                    setReviewModal({
                      ...reviewModal,
                      authorAr: e.target.value,
                      authorEn: reviewModal.authorEn || e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[var(--text-secondary)]">
                  {lang === 'ar' ? 'التخصص أو الخدمة الطبية' : 'Department or Service'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={lang === 'ar' ? 'مثال: قسم القلب والقسطرة التداخلية' : 'e.g. Cardiology Department'}
                  value={reviewModal.departmentAr}
                  onChange={(e) =>
                    setReviewModal({
                      ...reviewModal,
                      departmentAr: e.target.value,
                      departmentEn: reviewModal.departmentEn || e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[var(--text-secondary)]">
                  {lang === 'ar' ? 'نص التجربة أو الرأي' : 'Review Text / Experience'}
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder={lang === 'ar' ? 'اكتب رأي المريض وتجربته مع المستشفى والطاقم الطبي...' : 'Patient feedback and experience...'}
                  value={reviewModal.quoteAr}
                  onChange={(e) =>
                    setReviewModal({
                      ...reviewModal,
                      quoteAr: e.target.value,
                      quoteEn: reviewModal.quoteEn || e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[var(--text-secondary)]">
                  {lang === 'ar' ? 'التقييم (اختياري)' : 'Rating (Optional)'}
                </label>
                <select
                  value={reviewModal.rating || 5}
                  onChange={(e) =>
                    setReviewModal({
                      ...reviewModal,
                      rating: Number(e.target.value),
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                >
                  <option value={5}>⭐⭐⭐⭐⭐ 5 / 5 ({lang === 'ar' ? 'ممتاز جداً' : 'Excellent'})</option>
                  <option value={4}>⭐⭐⭐⭐ 4 / 5 ({lang === 'ar' ? 'جيد جداً' : 'Very Good'})</option>
                  <option value={3}>⭐⭐⭐ 3 / 5 ({lang === 'ar' ? 'جيد' : 'Good'})</option>
                  <option value={2}>⭐⭐ 2 / 5 ({lang === 'ar' ? 'مقبول' : 'Fair'})</option>
                  <option value={1}>⭐ 1 / 5 ({lang === 'ar' ? 'ضعيف' : 'Poor'})</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewModal(null)}
                className="px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] font-semibold cursor-pointer"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                disabled={!reviewModal.authorAr.trim() || !reviewModal.quoteAr.trim()}
                onClick={async () => {
                  const toSave: PatientReview = {
                    ...reviewModal,
                    authorEn: reviewModal.authorEn || reviewModal.authorAr,
                    departmentEn: reviewModal.departmentEn || reviewModal.departmentAr,
                    quoteEn: reviewModal.quoteEn || reviewModal.quoteAr,
                    rating: reviewModal.rating || 5,
                  };
                  await saveReview(toSave);
                  setReviewModal(null);
                }}
                className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {t('admin.save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
