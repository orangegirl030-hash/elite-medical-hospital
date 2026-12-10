export type Language = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';

export enum UserRole {
  PATIENT = 'patient',
  SYSTEM_ADMIN = 'system_admin',
  HOSPITAL_DIRECTOR = 'hospital_director',
  RECEPTIONIST = 'receptionist',
  BOOKING_OFFICER = 'booking_officer',
  DOCTOR = 'doctor',
  CONTENT_MANAGER = 'content_manager',
  ADMIN_STAFF = 'admin_staff',
}

export enum AppointmentStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum MessageStatus {
  NEW = 'new',
  IN_PROGRESS = 'in_progress',
  RESOLVED = 'resolved',
}

export interface RolePermissionSet {
  read: boolean;
  create: boolean;
  update: boolean;
  delete: boolean;
  approve: boolean;
}

export type AdminModuleKey =
  | 'dashboard'
  | 'appointments'
  | 'patients'
  | 'doctors'
  | 'departments'
  | 'services'
  | 'schedules'
  | 'content'
  | 'messages'
  | 'reports'
  | 'users'
  | 'notifications'
  | 'settings';

export type RoleMatrix = Record<UserRole, Partial<Record<AdminModuleKey, RolePermissionSet>>>;

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  approvalStatus: ApprovalStatus;
  approvedBy?: string;
  approvedAt?: string;
  createdAt?: string;
  preferredLanguage?: Language;
  preferredTheme?: ThemeMode;
  photoURL?: string;
}

export interface ApprovedEmailInvite {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  addedBy: string;
  isActive: boolean;
  createdAt: string;
}

export interface PatientPii {
  email: string;
  phone: string;
  nationalId: string;
  dateOfBirth: string;
  address: string;
  insuranceProvider: string;
  bloodType?: string;
}

export interface PatientRecord {
  id: string;
  nameAr: string;
  nameEn: string;
  email: string;
  phone: string;
  nationalId: string;
  dateOfBirth: string;
  gender: 'male' | 'female';
  insuranceProvider: string;
  registeredAt: string;
  visitsCount: number;
}

export interface Department {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  iconKey: string;
  imageUrl: string;
  isApproved: boolean;
  isActive: boolean;
  floorLabelAr: string;
  floorLabelEn: string;
}

export interface Doctor {
  id: string;
  nameAr: string;
  nameEn: string;
  specialtyAr: string;
  specialtyEn: string;
  qualificationsAr: string;
  qualificationsEn: string;
  experienceSummaryAr: string;
  experienceSummaryEn: string;
  bioAr: string;
  bioEn: string;
  departmentId: string;
  photoUrl: string;
  isAvailable: boolean;
  isApproved: boolean;
  consultationFee?: number;
}

export interface DoctorSchedule {
  id: string;
  doctorId: string;
  workDays: number[]; // 0=Sun ... 6=Sat
  startHour: string; // "09:00"
  endHour: string; // "17:00"
  breakStart: string; // "13:00"
  breakEnd: string; // "14:00"
  slotDurationMinutes: number;
  holidays: string[]; // ISO dates "YYYY-MM-DD"
}

export interface MedicalService {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  departmentId: string;
  imageUrl: string;
  iconKey: string;
  approvedPrice?: number;
  isApproved: boolean;
  isAvailable: boolean;
}

export interface Appointment {
  id: string;
  referenceCode: string;
  patientId: string;
  patientName: string;
  patientPhone?: string;
  patientEmail?: string;
  doctorId: string;
  departmentId: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // HH:mm
  slotId: string; // ${doctorId}_${date}_${timeSlot}
  status: AppointmentStatus;
  notes?: string;
  preparationGuideKey?: string; // departmentId used as prep-guide lookup key (persisted at booking time)
  appointmentType?: 'in_person' | 'telemedicine';
  preferredLanguage?: 'ar' | 'en';
  createdAt: string;
  updatedAt?: string;
}

export interface Visit {
  id: string;
  patientId: string;
  doctorId: string;
  departmentId: string;
  visitDate: string;
  summaryAr: string;
  summaryEn: string;
  vitals: string;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  titleAr: string;
  titleEn: string;
  category: 'lab' | 'imaging' | 'prescription';
  resultSummaryAr: string;
  resultSummaryEn: string;
  statusAr: string;
  statusEn: string;
  recordedAt: string;
  imageUrl?: string;
  modalityAr?: string;
  modalityEn?: string;
  doctorNameAr?: string;
  doctorNameEn?: string;
  departmentNameAr?: string;
  departmentNameEn?: string;
  notesAr?: string;
  notesEn?: string;
}

export interface PrescriptionItem {
  id: string;
  patientId: string;
  rxNumber: string;
  medicationAr: string;
  medicationEn: string;
  dosageAr: string;
  dosageEn: string;
  instructionsAr: string;
  instructionsEn: string;
  doctorNameAr: string;
  doctorNameEn: string;
  departmentNameAr: string;
  departmentNameEn: string;
  prescribedDate: string;
  expiryDate: string;
  status: 'active' | 'refill_ready' | 'completed';
  refillsLeft: number;
}

export interface MedicalDocument {
  id: string;
  patientId: string;
  titleAr: string;
  titleEn: string;
  docType: 'pdf_summary' | 'lab_report' | 'discharge';
  issuedAt: string;
  departmentId: string;
}

export interface ContactMessage {
  id: string;
  senderId?: string;
  senderName: string;
  email: string;
  category: 'general' | 'appointment' | 'medical_records' | 'insurance';
  subject: string;
  body: string;
  status: MessageStatus;
  replyText?: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  type: 'appointment_new' | 'appointment_confirmed' | 'appointment_cancelled' | 'admin_alert';
  isRead: boolean;
  createdAt: string;
}

export interface BlogPost {
  id: string;
  titleAr: string;
  titleEn: string;
  excerptAr: string;
  excerptEn: string;
  contentAr: string;
  contentEn: string;
  categoryAr: string;
  categoryEn: string;
  authorAr: string;
  authorEn: string;
  publishedAt: string;
  readMinutes: number;
  imageUrl: string;
  isPublished: boolean;
}

export interface PatientReview {
  id: string;
  authorAr: string;
  authorEn: string;
  departmentAr: string;
  departmentEn: string;
  quoteAr: string;
  quoteEn: string;
  rating: number;
}

export interface FaqItem {
  id: string;
  questionAr: string;
  questionEn: string;
  answerAr: string;
  answerEn: string;
  category: 'appointments' | 'insurance' | 'portal' | 'facilities';
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetCollection: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface SystemSettings {
  hospitalNameAr: string;
  hospitalNameEn: string;
  taglineAr: string;
  taglineEn: string;
  workingHoursAr: string;
  workingHoursEn: string;
  emergencyNoteAr: string;
  emergencyNoteEn: string;
  contactPhone: string;
  contactEmail: string;
  addressAr: string;
  addressEn: string;
  primaryColor: string;
  accentColor: string;
  bookingEnabled: boolean;
  maxAdvanceDays: number;
  privacyNoticeAr: string;
  privacyNoticeEn: string;
}

export interface HospitalBranch {
  id: string;
  nameAr: string;
  nameEn: string;
  addressAr: string;
  addressEn: string;
  hoursAr: string;
  hoursEn: string;
  lat: number;
  lng: number;
  type: 'main' | 'clinic';
}
