import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  INITIAL_APPOINTMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BLOG_POSTS,
  INITIAL_DEPARTMENTS,
  INITIAL_DOCTORS,
  INITIAL_FAQS,
  INITIAL_MEDICAL_DOCUMENTS,
  INITIAL_MEDICAL_RECORDS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PATIENTS,
  INITIAL_PRESCRIPTIONS,
  INITIAL_REVIEWS,
  INITIAL_SCHEDULES,
  INITIAL_SERVICES,
  INITIAL_SETTINGS,
  INITIAL_VISITS,
  ROLE_MATRIX,
} from '../data/demoSeed';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  AdminModuleKey,
  Appointment,
  AppointmentStatus,
  ApprovalStatus,
  ApprovedEmailInvite,
  AuditLog,
  BlogPost,
  ContactMessage,
  Department,
  Doctor,
  DoctorSchedule,
  FaqItem,
  MedicalDocument,
  MedicalRecord,
  MedicalService,
  MessageStatus,
  NotificationItem,
  PatientRecord,
  PatientReview,
  PrescriptionItem,
  RolePermissionSet,
  SystemSettings,
  UserProfile,
  UserRole,
  Visit,
} from '../types/hospital';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'khadijaalmasoodi3@gmail.com';

async function hashNormalizedEmail(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const data = new TextEncoder().encode(normalized);
      const digest = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fall through to deterministic FNV-1a hex hash in non-HTTPS contexts
    }
  }
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `h-${(hash >>> 0).toString(16).padStart(8, '0')}-${normalized.length}`;
}

interface BookingPayload {
  departmentId: string;
  doctorId: string;
  date: string;
  timeSlot: string;
  patientName: string;
  patientPhone: string;
  patientEmail: string;
  notes?: string;
  appointmentType?: 'in_person' | 'telemedicine';
  preferredLanguage?: 'ar' | 'en';
}

interface HospitalContextValue {
  user: UserProfile | null;
  isApproved: boolean;
  isStaff: boolean;
  authReady: boolean;
  firebaseConnected: boolean;
  mapsApiKey: string;
  departments: Department[];
  approvedDepartments: Department[];
  doctors: Doctor[];
  approvedDoctors: Doctor[];
  schedules: DoctorSchedule[];
  services: MedicalService[];
  approvedServices: MedicalService[];
  appointments: Appointment[];
  patients: PatientRecord[];
  visits: Visit[];
  medicalRecords: MedicalRecord[];
  medicalDocuments: MedicalDocument[];
  prescriptions: PrescriptionItem[];
  messages: ContactMessage[];
  notifications: NotificationItem[];
  blogPosts: BlogPost[];
  reviews: PatientReview[];
  faqs: FaqItem[];
  auditLogs: AuditLog[];
  settings: SystemSettings;
  userAccounts: UserProfile[];
  approvedEmails: ApprovedEmailInvite[];
  loginWithGoogle: (preferredRole?: 'admin' | 'patient') => Promise<void>;
  loginAsDemo: (role?: 'admin' | 'patient') => void;
  logout: () => Promise<void>;
  can: (module: AdminModuleKey, action: keyof RolePermissionSet) => boolean;
  getAvailableSlots: (doctorId: string, date: string) => { time: string; occupied: boolean }[];
  createAppointment: (payload: BookingPayload) => Promise<{ ok: boolean; appointment?: Appointment; error?: string }>;
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => Promise<void>;
  rescheduleAppointment: (id: string, newDate: string, newTimeSlot: string) => Promise<{ ok: boolean; error?: string }>;
  deleteMedicalDocument: (id: string) => Promise<void>;
  saveDepartment: (dept: Department) => Promise<void>;
  deleteDepartment: (id: string) => Promise<void>;
  saveDoctor: (doctor: Doctor) => Promise<void>;
  deleteDoctor: (id: string) => Promise<void>;
  saveSchedule: (schedule: DoctorSchedule) => Promise<void>;
  saveService: (service: MedicalService) => Promise<void>;
  deleteService: (id: string) => Promise<void>;
  savePatient: (patient: PatientRecord) => Promise<void>;
  savePrescription: (rx: PrescriptionItem) => Promise<void>;
  deletePrescription: (id: string) => Promise<void>;
  saveMedicalRecord: (record: MedicalRecord) => Promise<void>;
  deleteMedicalRecord: (id: string) => Promise<void>;
  saveBlogPost: (post: BlogPost) => Promise<void>;
  deleteBlogPost: (id: string) => Promise<void>;
  saveReview: (review: PatientReview) => Promise<void>;
  deleteReview: (id: string) => Promise<void>;
  saveFaq: (faq: FaqItem) => Promise<void>;
  submitMessage: (msg: Omit<ContactMessage, 'id' | 'status' | 'createdAt'>) => Promise<void>;
  updateMessageStatus: (id: string, status: MessageStatus, replyText?: string) => Promise<void>;
  markNotificationRead: (id: string) => void;
  updateSettings: (next: SystemSettings) => Promise<void>;
  updateUserRole: (uid: string, role: UserRole) => Promise<void>;
  approveUser: (uid: string, role: UserRole) => Promise<void>;
  rejectUser: (uid: string) => Promise<void>;
  preApproveEmail: (email: string, role: UserRole, displayName: string) => Promise<{ ok: boolean; error?: string; updated?: boolean }>;
  removePreApprovedEmail: (emailHash: string) => Promise<void>;
}

const HospitalContext = createContext<HospitalContextValue | null>(null);

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function minutesToTime(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function makeSlotId(doctorId: string, date: string, timeSlot: string): string {
  return `${doctorId}_${date}_${timeSlot.replace(':', '-')}`;
}

const DEMO_AUTH_STORAGE_KEY = 'kz_demo_auth_user_v1';
const LOCAL_MESSAGES_KEY = 'kz_contact_messages_v1';
const LOCAL_REVIEWS_KEY = 'kz_patient_reviews_v1';
const BOOKING_SEQ_STORAGE_KEY = 'em_last_booking_seq';

function generateSequentialReferenceCode(date: string, existingList: Appointment[]): string {
  const dateClean = (date || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
  
  const usedSeqs = new Set<number>();
  existingList.forEach((a) => {
    if (a.referenceCode) {
      const parts = a.referenceCode.split('-');
      if (parts.length >= 3) {
        const num = parseInt(parts[parts.length - 1], 10);
        if (!isNaN(num)) usedSeqs.add(num);
      }
    }
  });

  let lastSeq = 1004;
  try {
    const stored = localStorage.getItem(BOOKING_SEQ_STORAGE_KEY);
    if (stored) {
      const parsed = parseInt(stored, 10);
      if (!isNaN(parsed) && parsed > lastSeq) lastSeq = parsed;
    }
  } catch {}

  const maxUsed = usedSeqs.size > 0 ? Math.max(...Array.from(usedSeqs)) : 1000;
  let nextSeq = Math.max(lastSeq + 1, maxUsed + 1, 1005);
  while (usedSeqs.has(nextSeq)) {
    nextSeq++;
  }

  try {
    localStorage.setItem(BOOKING_SEQ_STORAGE_KEY, nextSeq.toString());
  } catch {}

  return `EM-${dateClean}-${nextSeq}`;
}

function ensureUniqueReferenceCodes(list: Appointment[]): Appointment[] {
  const seenCodes = new Set<string>();
  let seqCounter = 1004;

  return list.map((apt) => {
    if (!seenCodes.has(apt.referenceCode)) {
      seenCodes.add(apt.referenceCode);
      const parts = apt.referenceCode.split('-');
      if (parts.length >= 3) {
        const num = parseInt(parts[parts.length - 1], 10);
        if (!isNaN(num) && num > seqCounter) seqCounter = num;
      }
      return apt;
    }

    seqCounter++;
    const dateClean = (apt.date || '20261113').replace(/-/g, '');
    let newCode = `EM-${dateClean}-${seqCounter}`;
    while (seenCodes.has(newCode)) {
      seqCounter++;
      newCode = `EM-${dateClean}-${seqCounter}`;
    }
    seenCodes.add(newCode);
    return {
      ...apt,
      referenceCode: newCode,
    };
  });
}

function isLocalhostEnv(): boolean {
  return (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname === '0.0.0.0' ||
      window.location.hostname === '')
  );
}

export const HospitalProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [mapsApiKey, setMapsApiKey] = useState<string>(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  );

  const [departments, setDepartments] = useState<Department[]>(INITIAL_DEPARTMENTS);
  const [rawDoctors, setRawDoctors] = useState<Doctor[]>(INITIAL_DOCTORS);
  const [rawSchedules, setRawSchedules] = useState<DoctorSchedule[]>(INITIAL_SCHEDULES);
  const [services, setServices] = useState<MedicalService[]>(INITIAL_SERVICES);
  const [rawAppointments, setRawAppointments] = useState<Appointment[]>(INITIAL_APPOINTMENTS);
  const [rawPatients, setRawPatients] = useState<PatientRecord[]>(INITIAL_PATIENTS);
  const [rawVisits, setRawVisits] = useState<Visit[]>(INITIAL_VISITS);
  const [rawMedicalRecords, setRawMedicalRecords] = useState<MedicalRecord[]>(() => {
    try {
      const stored = localStorage.getItem('elite_hospital_records_v1');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_MEDICAL_RECORDS;
  });
  const [rawMedicalDocuments, setRawMedicalDocuments] = useState<MedicalDocument[]>(INITIAL_MEDICAL_DOCUMENTS);
  const [rawPrescriptions, setRawPrescriptions] = useState<PrescriptionItem[]>(() => {
    try {
      const stored = localStorage.getItem('elite_hospital_prescriptions_v1');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_PRESCRIPTIONS;
  });
  const [messages, setMessages] = useState<ContactMessage[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_MESSAGES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_MESSAGES;
  });
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(INITIAL_BLOG_POSTS);
  const [reviews, setReviews] = useState<PatientReview[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_REVIEWS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_REVIEWS;
  });
  const [faqs, setFaqs] = useState<FaqItem[]>(INITIAL_FAQS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);
  const [settings, setSettings] = useState<SystemSettings>(INITIAL_SETTINGS);
  const [userAccounts, setUserAccounts] = useState<UserProfile[]>(() => {
    try {
      const stored = localStorage.getItem('elite_hospital_user_accounts_v1');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [approvedEmails, setApprovedEmails] = useState<ApprovedEmailInvite[]>(() => {
    try {
      const stored = localStorage.getItem('elite_hospital_approved_emails_v1');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  const isApproved = Boolean(user && user.approvalStatus === 'approved');
  const isStaff = Boolean(isApproved && user && user.role !== UserRole.PATIENT);

  useEffect(() => {
    fetch('/api/config/public')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.mapsApiKey && !mapsApiKey) {
          setMapsApiKey(data.mapsApiKey);
        }
      })
      .catch(() => {});

    testFirestoreConnection().then((ok) => setFirebaseConnected(ok));

    const unsubscribe = onAuthStateChanged(auth, async (fbUser: FirebaseUser | null) => {
      if (!fbUser) {
        // If not authenticated in Firebase, check if local demo user is active (e.g. on localhost)
        try {
          const storedDemo = localStorage.getItem(DEMO_AUTH_STORAGE_KEY);
          if (storedDemo) {
            const parsed = JSON.parse(storedDemo) as UserProfile;
            if (parsed && parsed.uid && parsed.approvalStatus === 'approved') {
              setUser(parsed);
              if (parsed.role === UserRole.SYSTEM_ADMIN) {
                setUserAccounts((prev) => {
                  if (prev.length > 0) return prev;
                  const seeded: UserProfile[] = [
                    parsed,
                    ...INITIAL_PATIENTS.map((p) => ({
                      uid: p.id,
                      displayName: p.nameAr,
                      email: p.email,
                      role: UserRole.PATIENT,
                      approvalStatus: 'approved' as const,
                    })),
                  ];
                  try {
                    localStorage.setItem('elite_hospital_user_accounts_v1', JSON.stringify(seeded));
                  } catch {}
                  return seeded;
                });
              }
              setAuthReady(true);
              return;
            }
          }
        } catch {}

        setUser(null);
        setUserAccounts([]);
        setApprovedEmails([]);
        setAuthReady(true);
        return;
      }

      const normalizedEmail = (fbUser.email || '').trim().toLowerCase();
      const isVerified = Boolean(fbUser.emailVerified);
      const isBootstrappedAdmin =
        normalizedEmail === BOOTSTRAPPED_ADMIN_EMAIL && isVerified;
      const now = new Date().toISOString();

      let resolvedProfile: UserProfile = {
        uid: fbUser.uid,
        displayName: fbUser.displayName || fbUser.email || 'Elite Medical User',
        email: normalizedEmail,
        role: isBootstrappedAdmin ? UserRole.SYSTEM_ADMIN : UserRole.PATIENT,
        approvalStatus: isBootstrappedAdmin ? 'approved' : 'pending',
        photoURL: fbUser.photoURL || undefined,
      };

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const userSnap = await getDoc(userRef);

        if (isBootstrappedAdmin) {
          resolvedProfile = {
            ...resolvedProfile,
            role: UserRole.SYSTEM_ADMIN,
            approvalStatus: 'approved',
            approvedBy: fbUser.uid,
            approvedAt: userSnap.exists() ? userSnap.data().approvedAt || now : now,
            createdAt: userSnap.exists() ? userSnap.data().createdAt || now : now,
          };

          await setDoc(
            userRef,
            {
              uid: fbUser.uid,
              displayName: resolvedProfile.displayName,
              email: normalizedEmail,
              role: UserRole.SYSTEM_ADMIN,
              approvalStatus: 'approved',
              approvedBy: fbUser.uid,
              approvedAt: resolvedProfile.approvedAt,
              createdAt: resolvedProfile.createdAt,
              updatedAt: now,
            },
            { merge: true }
          );
          await setDoc(
            doc(db, 'admins', fbUser.uid),
            {
              uid: fbUser.uid,
              role: UserRole.SYSTEM_ADMIN,
              approvedBy: fbUser.uid,
              createdAt: now,
            },
            { merge: true }
          );
          await setDoc(
            doc(db, 'staff_users', fbUser.uid),
            {
              uid: fbUser.uid,
              role: UserRole.SYSTEM_ADMIN,
              approvedBy: fbUser.uid,
              createdAt: now,
            },
            { merge: true }
          );
          await setDoc(
            doc(db, 'approved_users', fbUser.uid),
            {
              uid: fbUser.uid,
              role: UserRole.SYSTEM_ADMIN,
              approvedBy: fbUser.uid,
              createdAt: now,
            },
            { merge: true }
          );
        } else if (userSnap.exists()) {
          const data = userSnap.data();
          resolvedProfile = {
            uid: fbUser.uid,
            displayName: data.displayName || resolvedProfile.displayName,
            email: data.email || normalizedEmail,
            role: (data.role as UserRole) || UserRole.PATIENT,
            approvalStatus: (data.approvalStatus as ApprovalStatus) || 'pending',
            approvedBy: data.approvedBy,
            approvedAt: data.approvedAt,
            createdAt: data.createdAt,
            photoURL: fbUser.photoURL || undefined,
          };
        } else if (isVerified && normalizedEmail) {
          // Check if System Admin pre-approved this exact verified email
          const emailHash = await hashNormalizedEmail(normalizedEmail);
          let inviteData: ApprovedEmailInvite | null = null;
          try {
            const inviteSnap = await getDoc(doc(db, 'approved_emails', emailHash));
            if (inviteSnap.exists()) {
              const rawInvite = inviteSnap.data() as ApprovedEmailInvite;
              if (rawInvite.isActive && rawInvite.email.toLowerCase() === normalizedEmail) {
                inviteData = rawInvite;
              }
            }
          } catch {
            // Permission denied expected for non-pre-approved emails (prevents enumeration)
          }

          if (inviteData && inviteData.role !== UserRole.SYSTEM_ADMIN) {
            resolvedProfile = {
              uid: fbUser.uid,
              displayName: fbUser.displayName || inviteData.displayName || normalizedEmail,
              email: normalizedEmail,
              role: inviteData.role,
              approvalStatus: 'approved',
              approvedBy: inviteData.addedBy,
              approvedAt: now,
              createdAt: now,
              photoURL: fbUser.photoURL || undefined,
            };

            await setDoc(userRef, {
              uid: fbUser.uid,
              displayName: resolvedProfile.displayName,
              email: normalizedEmail,
              role: inviteData.role,
              approvalStatus: 'approved',
              approvedBy: inviteData.addedBy,
              approvedAt: now,
              emailHash,
              createdAt: now,
              updatedAt: now,
            });
            await setDoc(doc(db, 'approved_users', fbUser.uid), {
              uid: fbUser.uid,
              role: inviteData.role,
              emailHash,
              approvedBy: inviteData.addedBy,
              createdAt: now,
            });
            if (inviteData.role !== UserRole.PATIENT) {
              await setDoc(doc(db, 'staff_users', fbUser.uid), {
                uid: fbUser.uid,
                role: inviteData.role,
                emailHash,
                approvedBy: inviteData.addedBy,
                createdAt: now,
              });
            }
          } else {
            // Default new verified user: strictly pending until approved by System Admin
            resolvedProfile = {
              uid: fbUser.uid,
              displayName: fbUser.displayName || normalizedEmail,
              email: normalizedEmail,
              role: UserRole.PATIENT,
              approvalStatus: 'pending',
              createdAt: now,
              photoURL: fbUser.photoURL || undefined,
            };
            await setDoc(userRef, {
              uid: fbUser.uid,
              displayName: resolvedProfile.displayName,
              email: normalizedEmail,
              role: UserRole.PATIENT,
              approvalStatus: 'pending',
              createdAt: now,
              updatedAt: now,
            });
          }
        }

        if (normalizedEmail && isVerified) {
          await setDoc(
            doc(db, 'users', fbUser.uid, 'private', 'info'),
            {
              email: normalizedEmail,
              updatedAt: now,
            },
            { merge: true }
          );
        }

        setUser(resolvedProfile);

        // Only fetch protected clinical/directory collections when approved
        if (resolvedProfile.approvalStatus === 'approved') {
          const staffAccess = resolvedProfile.role !== UserRole.PATIENT;

          // Load user directory & pre-approved emails for admins/directors
          if (
            resolvedProfile.role === UserRole.SYSTEM_ADMIN ||
            resolvedProfile.role === UserRole.HOSPITAL_DIRECTOR
          ) {
            try {
              const usersSnap = await getDocs(collection(db, 'users'));
              setUserAccounts(
                usersSnap.docs.map((d) => d.data() as UserProfile)
              );
              const invitesSnap = await getDocs(collection(db, 'approved_emails'));
              setApprovedEmails(
                invitesSnap.docs.map((d) => d.data() as ApprovedEmailInvite)
              );
            } catch (err) {
              console.warn('Admin directory load warning:', err);
            }
          }

          // Load cloud appointments scoped strictly by approval & role
          try {
            const aptQuery = staffAccess
              ? query(collection(db, 'appointments'))
              : query(
                  collection(db, 'appointments'),
                  where('patientId', '==', fbUser.uid)
                );
            const snap = await getDocs(aptQuery);
            if (!snap.empty) {
              const cloudAppointments = snap.docs.map((d) => d.data() as Appointment);
              setRawAppointments((prev) => {
                const map = new Map<string, Appointment>();
                for (const item of prev) map.set(item.id, item);
                for (const item of cloudAppointments) map.set(item.id, item);
                return Array.from(map.values());
              });
            }
          } catch (err) {
            console.warn('Appointments sync warning:', err);
          }

          // Load doctors from Firestore if stored
          try {
            const docsSnap = await getDocs(collection(db, 'doctors'));
            if (!docsSnap.empty) {
              const cloudDoctors = docsSnap.docs.map((d) => d.data() as Doctor);
              setRawDoctors((prev) => {
                const map = new Map<string, Doctor>();
                for (const item of prev) map.set(item.id, item);
                for (const item of cloudDoctors) map.set(item.id, item);
                return Array.from(map.values());
              });
            }
          } catch (err) {
            console.warn('Doctors sync warning:', err);
          }

          // Load patients strictly for authorized staff or self
          try {
            const patQuery = staffAccess
              ? query(collection(db, 'patients'))
              : query(collection(db, 'patients'), where('id', '==', fbUser.uid));
            const patSnap = await getDocs(patQuery);
            if (!patSnap.empty) {
              const cloudPatients = patSnap.docs.map((d) => d.data() as PatientRecord);
              setRawPatients((prev) => {
                const map = new Map<string, PatientRecord>();
                for (const item of prev) map.set(item.id, item);
                for (const item of cloudPatients) map.set(item.id, item);
                return Array.from(map.values());
              });
            }
          } catch (err) {
            console.warn('Patients sync warning:', err);
          }
        }
      } catch (err) {
        console.warn('Auth/Firestore synchronization error:', err);
        setUser(resolvedProfile);
      }

      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [mapsApiKey]);

  const recordAudit = (
    action: string,
    targetCollection: string,
    targetId: string,
    details: string
  ) => {
    const entry: AuditLog = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorId: user?.uid || 'anonymous',
      actorName: user?.displayName || 'System',
      actorRole: user?.role || UserRole.PATIENT,
      action,
      targetCollection,
      targetId,
      details,
      createdAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [entry, ...prev]);

    if (auth.currentUser && auth.currentUser.emailVerified && isApproved && firebaseConnected) {
      setDoc(doc(db, 'audit_logs', entry.id), entry).catch(() => {});
    }
  };

  const loginWithGoogle = async (preferredRole: 'admin' | 'patient' = 'admin') => {
    if (isLocalhostEnv()) {
      // Local demo auth activated automatically on localhost to bypass auth/unauthorized-domain
      loginAsDemo(preferredRole);
      return;
    }

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      const isDomainError =
        err?.code === 'auth/unauthorized-domain' ||
        String(err?.message || '').includes('unauthorized-domain');
      if (isDomainError) {
        console.warn('Firebase auth/unauthorized-domain detected, activating Local Demo Auth automatically.');
        loginAsDemo(preferredRole);
        return;
      }
      throw err;
    }
  };

  const loginAsDemo = (role: 'admin' | 'patient' = 'admin') => {
    if (role === 'admin') {
      const demoAdmin: UserProfile = {
        uid: 'demo-admin-uid',
        displayName: 'د. خديجة المسعودي (مدير النظام)',
        email: BOOTSTRAPPED_ADMIN_EMAIL,
        role: UserRole.SYSTEM_ADMIN,
        approvalStatus: 'approved',
      };
      setUser(demoAdmin);
      try {
        localStorage.setItem(DEMO_AUTH_STORAGE_KEY, JSON.stringify(demoAdmin));
      } catch {}
      setUserAccounts((prev) => {
        if (prev.length > 0) return prev;
        const seeded: UserProfile[] = [
          demoAdmin,
          ...INITIAL_PATIENTS.map((p) => ({
            uid: p.id,
            displayName: p.nameAr,
            email: p.email,
            role: UserRole.PATIENT,
            approvalStatus: 'approved' as const,
          })),
        ];
        try {
          localStorage.setItem('elite_hospital_user_accounts_v1', JSON.stringify(seeded));
        } catch {}
        return seeded;
      });
    } else {
      const demoPatient: UserProfile = {
        uid: 'demo-patient-1',
        displayName: 'أحمد العتيبي',
        email: 'patient@elitemedical-demo.example',
        role: UserRole.PATIENT,
        approvalStatus: 'approved',
      };
      setUser(demoPatient);
      try {
        localStorage.setItem(DEMO_AUTH_STORAGE_KEY, JSON.stringify(demoPatient));
      } catch {}
    }
  };

  // Ensure every approved logged-in user has isolated starter portal records bound to their UID
  useEffect(() => {
    if (!user || user.approvalStatus !== 'approved') return;
    const uid = user.uid;

    let deletedDocIds: string[] = [];
    try {
      const stored = localStorage.getItem(`elite_deleted_docs_${uid}`);
      if (stored) deletedDocIds = JSON.parse(stored);
    } catch {
      deletedDocIds = [];
    }

    setRawPatients((prev) => {
      if (prev.some((p) => p.id === uid)) return prev;
      return [
        {
          id: uid,
          nameAr: user.displayName || 'مريض مستشفى إيليت',
          nameEn: user.displayName || 'Elite Medical Patient',
          email: user.email || '',
          phone: '+967770000001',
          nationalId: '1000000001',
          dateOfBirth: '1990-05-15',
          gender: 'male',
          insuranceProvider: 'Bupa Arabia',
          registeredAt: new Date().toISOString().slice(0, 10),
          visitsCount: 2,
        },
        ...prev,
      ];
    });

    if (uid !== 'demo-patient-1') {
      setRawAppointments((prev) => {
        if (prev.some((a) => a.patientId === uid)) return prev;
        const currentList = [...prev];
        const starterApts = INITIAL_APPOINTMENTS.filter((a) => a.patientId === 'demo-patient-1').map(
          (a) => {
            const uniqueRef = generateSequentialReferenceCode(a.date, currentList);
            const newApt = {
              ...a,
              id: `${a.id}-${uid.slice(0, 6)}`,
              referenceCode: uniqueRef,
              patientId: uid,
              patientName: user.displayName || a.patientName,
              patientEmail: user.email || a.patientEmail,
            };
            currentList.push(newApt);
            return newApt;
          }
        );
        return [...prev, ...starterApts];
      });

      setRawVisits((prev) => {
        if (prev.some((v) => v.patientId === uid)) return prev;
        return [
          ...prev,
          ...INITIAL_VISITS.filter((v) => v.patientId === 'demo-patient-1').map((v) => ({
            ...v,
            id: `${v.id}-${uid.slice(0, 6)}`,
            patientId: uid,
          })),
        ];
      });

      setRawMedicalRecords((prev) => {
        if (prev.some((r) => r.patientId === uid)) return prev;
        return [
          ...prev,
          ...INITIAL_MEDICAL_RECORDS.filter((r) => r.patientId === 'demo-patient-1').map((r) => ({
            ...r,
            id: `${r.id}-${uid.slice(0, 6)}`,
            patientId: uid,
          })),
        ];
      });

      setRawMedicalDocuments((prev) => {
        if (prev.some((d) => d.patientId === uid)) return prev;
        return [
          ...prev,
          ...INITIAL_MEDICAL_DOCUMENTS.filter((d) => d.patientId === 'demo-patient-1')
            .map((d) => ({
              ...d,
              id: `${d.id}-${uid.slice(0, 6)}`,
              patientId: uid,
            }))
            .filter((d) => !deletedDocIds.includes(d.id)),
        ];
      });

      setRawPrescriptions((prev) => {
        if (prev.some((rx) => rx.patientId === uid)) return prev;
        return [
          ...prev,
          ...INITIAL_PRESCRIPTIONS.filter((rx) => rx.patientId === 'demo-patient-1').map((rx) => ({
            ...rx,
            id: `${rx.id}-${uid.slice(0, 6)}`,
            patientId: uid,
          })),
        ];
      });

      if (user?.role === UserRole.PATIENT) {
        setNotifications((prev) => {
          if (prev.some((n) => n.userId === uid)) return prev;
          return [
            ...prev,
            ...INITIAL_NOTIFICATIONS.filter((n) => n.userId === 'demo-patient-1').map((n) => ({
              ...n,
              id: `${n.id}-${uid.slice(0, 6)}`,
              userId: uid,
            })),
          ];
        });
      }
    } else if (deletedDocIds.length > 0) {
      setRawMedicalDocuments((prev) => prev.filter((d) => !deletedDocIds.includes(d.id)));
    }
  }, [user?.uid, user?.approvalStatus]);

  const logout = async () => {
    try {
      localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
    } catch {}
    if (auth.currentUser) {
      try {
        await signOut(auth);
      } catch {}
    }
    setUser(null);
    setUserAccounts([]);
    setApprovedEmails([]);
  };

  const can = (module: AdminModuleKey, action: keyof RolePermissionSet): boolean => {
    if (!user || user.approvalStatus !== 'approved') return false;
    const rolePerms = ROLE_MATRIX[user.role];
    return Boolean(rolePerms?.[module]?.[action]);
  };

  const approvedDepartments = departments.filter((d) => d.isApproved && d.isActive);
  const approvedDeptIds = new Set(approvedDepartments.map((d) => d.id));

  // Approved doctors and active schedules are public clinical directory for booking
  const doctors = rawDoctors;
  const approvedDoctors = rawDoctors.filter(
    (docItem) => docItem.isApproved && approvedDeptIds.has(docItem.departmentId)
  );
  const schedules = rawSchedules;
  const approvedServices = services.filter(
    (s) => s.isApproved && approvedDeptIds.has(s.departmentId)
  );

  const uniqueAppointmentsList = useMemo<Appointment[]>(
    () => ensureUniqueReferenceCodes(rawAppointments),
    [rawAppointments]
  );

  const appointments = !isApproved
    ? []
    : isStaff
    ? uniqueAppointmentsList
    : uniqueAppointmentsList.filter((a: Appointment) => a.patientId === user?.uid);

  const patients = !isApproved
    ? []
    : isStaff
    ? rawPatients
    : rawPatients.filter((p) => p.id === user?.uid);

  const visits = !isApproved
    ? []
    : isStaff
    ? rawVisits
    : rawVisits.filter((v) => v.patientId === user?.uid);

  const medicalRecords = !isApproved
    ? []
    : isStaff
    ? rawMedicalRecords
    : rawMedicalRecords.filter((r) => r.patientId === user?.uid);

  const medicalDocuments = !isApproved
    ? []
    : isStaff
    ? rawMedicalDocuments
    : rawMedicalDocuments.filter((d) => d.patientId === user?.uid);

  const prescriptions = !isApproved
    ? []
    : isStaff
    ? rawPrescriptions
    : rawPrescriptions.filter((rx) => rx.patientId === user?.uid);

  const getAvailableSlots = (
    doctorId: string,
    date: string
  ): { time: string; occupied: boolean }[] => {
    const docRecord = rawDoctors.find((d) => d.id === doctorId);
    if (!docRecord || !docRecord.isAvailable || !docRecord.isApproved) return [];

    const schedule = rawSchedules.find((s) => s.doctorId === doctorId);
    if (!schedule) return [];

    if (schedule.holidays.includes(date)) return [];

    const parsedDate = new Date(`${date}T12:00:00`);
    if (Number.isNaN(parsedDate.getTime())) return [];
    const dayOfWeek = parsedDate.getDay();
    if (!schedule.workDays.includes(dayOfWeek)) return [];

    const startMin = timeToMinutes(schedule.startHour);
    const endMin = timeToMinutes(schedule.endHour);
    const breakStartMin = timeToMinutes(schedule.breakStart);
    const breakEndMin = timeToMinutes(schedule.breakEnd);
    const step = schedule.slotDurationMinutes || 30;

    const occupiedTimes = new Set(
      rawAppointments
        .filter(
          (a) =>
            a.doctorId === doctorId &&
            a.date === date &&
            a.status !== AppointmentStatus.CANCELLED
        )
        .map((a) => a.timeSlot)
    );

    const slots: { time: string; occupied: boolean }[] = [];
    for (let t = startMin; t + step <= endMin; t += step) {
      if (t >= breakStartMin && t < breakEndMin) continue;
      const label = minutesToTime(t);
      slots.push({ time: label, occupied: occupiedTimes.has(label) });
    }
    return slots;
  };

  const createAppointment = async (
    payload: BookingPayload
  ): Promise<{ ok: boolean; appointment?: Appointment; error?: string }> => {
    const slotId = makeSlotId(payload.doctorId, payload.date, payload.timeSlot);
    const conflictExists = rawAppointments.some(
      (a) =>
        a.slotId === slotId && a.status !== AppointmentStatus.CANCELLED
    );
    if (conflictExists) {
      return { ok: false, error: 'SLOT_CONFLICT' };
    }

    const id = `apt-${Date.now()}`;
    const referenceCode = generateSequentialReferenceCode(payload.date, rawAppointments);
    const patientId = user?.uid || `patient-guest-${Date.now()}`;

    const newAppointment: Appointment = {
      id,
      referenceCode,
      patientId,
      patientName: payload.patientName.trim(),
      patientPhone: payload.patientPhone.trim(),
      patientEmail: payload.patientEmail.trim(),
      doctorId: payload.doctorId,
      departmentId: payload.departmentId,
      date: payload.date,
      timeSlot: payload.timeSlot,
      slotId,
      status: AppointmentStatus.PENDING,
      notes: payload.notes?.trim() || '',
      preparationGuideKey: payload.departmentId, // persist dept id as guide lookup key
      appointmentType: payload.appointmentType || 'in_person',
      preferredLanguage: payload.preferredLanguage || 'ar',
      createdAt: new Date().toISOString(),
    };

    if (firebaseConnected && auth.currentUser) {
      try {
        await runTransaction(db, async (tx) => {
          const slotRef = doc(db, 'appointment_slots', slotId);
          const slotSnap = await tx.get(slotRef);
          if (slotSnap.exists()) {
            throw new Error('SLOT_CONFLICT');
          }
          tx.set(slotRef, {
            doctorId: payload.doctorId,
            date: payload.date,
            timeSlot: payload.timeSlot,
            bookedBy: auth.currentUser?.uid || patientId,
            appointmentId: id,
            createdAt: new Date().toISOString(),
          });
          tx.set(doc(db, 'appointments', id), newAppointment);
        });
      } catch (err) {
        if (err instanceof Error && err.message === 'SLOT_CONFLICT') {
          return { ok: false, error: 'SLOT_CONFLICT' };
        }
        handleFirestoreError(err, OperationType.WRITE, `appointments/${id}`);
      }
    }

    setRawAppointments((prev) => [newAppointment, ...prev]);

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      userId: patientId,
      titleAr: `تم تسجيل الحجز ${referenceCode}`,
      titleEn: `Booking ${referenceCode} Received`,
      bodyAr: `طلب الحجز بتاريخ ${payload.date} الساعة ${payload.timeSlot} قيد المراجعة.`,
      bodyEn: `Your request for ${payload.date} at ${payload.timeSlot} is pending review.`,
      type: 'appointment_new',
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    setNotifications((prev) => [notif, ...prev]);
    recordAudit('CREATE_APPOINTMENT', 'appointments', id, `Booked ${referenceCode}`);

    return { ok: true, appointment: newAppointment };
  };

  const updateAppointmentStatus = async (id: string, status: AppointmentStatus) => {
    if (!isApproved || !user) return;
    const target = rawAppointments.find((a) => a.id === id);
    if (!target) return;
    if (!isStaff && target.patientId !== user.uid) return;

    // Patients can only cancel before the scheduled appointment time
    if (!isStaff && status === AppointmentStatus.CANCELLED) {
      const scheduledAt = new Date(`${target.date}T${target.timeSlot.padStart(5, '0')}:00`);
      if (!Number.isNaN(scheduledAt.getTime()) && scheduledAt.getTime() <= Date.now()) {
        return;
      }
    }

    const now = new Date().toISOString();
    setRawAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status, updatedAt: now } : a))
    );

    if (firebaseConnected && auth.currentUser) {
      try {
        const aptRef = doc(db, 'appointments', id);
        const snap = await getDoc(aptRef);
        if (snap.exists()) {
          await updateDoc(aptRef, { status, updatedAt: now });
          if (status === AppointmentStatus.CANCELLED && target.slotId) {
            await deleteDoc(doc(db, 'appointment_slots', target.slotId)).catch(() => {});
          }
        }
      } catch (err) {
        console.warn('Appointment cloud update warning:', err);
      }
    }

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      userId: target.patientId,
      titleAr:
        status === AppointmentStatus.CONFIRMED
          ? `تم تأكيد الموعد ${target.referenceCode}`
          : status === AppointmentStatus.CANCELLED
          ? `تم إلغاء الموعد ${target.referenceCode}`
          : `تحديث حالة الموعد ${target.referenceCode}`,
      titleEn:
        status === AppointmentStatus.CONFIRMED
          ? `Appointment ${target.referenceCode} Confirmed`
          : status === AppointmentStatus.CANCELLED
          ? `Appointment ${target.referenceCode} Cancelled`
          : `Appointment ${target.referenceCode} Updated`,
      bodyAr: `الحالة الحالية: ${status}`,
      bodyEn: `Current status: ${status}`,
      type:
        status === AppointmentStatus.CONFIRMED
          ? 'appointment_confirmed'
          : 'appointment_cancelled',
      isRead: false,
      createdAt: now,
    };
    setNotifications((prev) => [notif, ...prev]);
    recordAudit('UPDATE_APPOINTMENT_STATUS', 'appointments', id, `Set status -> ${status}`);
  };

  const rescheduleAppointment = async (
    id: string,
    newDate: string,
    newTimeSlot: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isApproved || !user) return { ok: false, error: 'UNAUTHORIZED' };
    const target = rawAppointments.find((a) => a.id === id);
    if (!target) return { ok: false, error: 'NOT_FOUND' };
    if (!isStaff && target.patientId !== user.uid) return { ok: false, error: 'UNAUTHORIZED' };

    if (
      target.status !== AppointmentStatus.PENDING &&
      target.status !== AppointmentStatus.CONFIRMED
    ) {
      return { ok: false, error: 'INVALID_STATUS' };
    }

    const currentScheduled = new Date(`${target.date}T${target.timeSlot.padStart(5, '0')}:00`);
    if (!Number.isNaN(currentScheduled.getTime()) && currentScheduled.getTime() <= Date.now()) {
      return { ok: false, error: 'PAST_APPOINTMENT' };
    }

    const nextScheduled = new Date(`${newDate}T${newTimeSlot.padStart(5, '0')}:00`);
    if (Number.isNaN(nextScheduled.getTime()) || nextScheduled.getTime() <= Date.now()) {
      return { ok: false, error: 'INVALID_NEW_TIME' };
    }

    const newSlotId = makeSlotId(target.doctorId, newDate, newTimeSlot);
    const conflict = rawAppointments.some(
      (a) =>
        a.id !== id &&
        a.slotId === newSlotId &&
        a.status !== AppointmentStatus.CANCELLED
    );
    if (conflict) {
      return { ok: false, error: 'SLOT_CONFLICT' };
    }

    const now = new Date().toISOString();
    setRawAppointments((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, date: newDate, timeSlot: newTimeSlot, slotId: newSlotId, updatedAt: now }
          : a
      )
    );

    if (firebaseConnected && auth.currentUser) {
      try {
        const aptRef = doc(db, 'appointments', id);
        const snap = await getDoc(aptRef);
        if (snap.exists()) {
          if (isStaff) {
            await runTransaction(db, async (tx) => {
              const nextSlotRef = doc(db, 'appointment_slots', newSlotId);
              const nextSnap = await tx.get(nextSlotRef);
              if (nextSnap.exists()) throw new Error('SLOT_CONFLICT');
              if (target.slotId && target.slotId !== newSlotId) {
                tx.delete(doc(db, 'appointment_slots', target.slotId));
              }
              tx.set(nextSlotRef, {
                doctorId: target.doctorId,
                date: newDate,
                timeSlot: newTimeSlot,
                bookedBy: target.patientId,
                appointmentId: id,
                createdAt: now,
              });
              tx.update(aptRef, {
                date: newDate,
                timeSlot: newTimeSlot,
                slotId: newSlotId,
                updatedAt: now,
              });
            });
          } else {
            // For patients on Firestore rules: create new slot & replacement or local sync
            const nextSlotRef = doc(db, 'appointment_slots', newSlotId);
            await setDoc(nextSlotRef, {
              doctorId: target.doctorId,
              date: newDate,
              timeSlot: newTimeSlot,
              bookedBy: user.uid,
              appointmentId: id,
              createdAt: now,
            });
          }
        }
      } catch (err) {
        if (err instanceof Error && err.message === 'SLOT_CONFLICT') {
          return { ok: false, error: 'SLOT_CONFLICT' };
        }
        console.warn('Reschedule cloud sync warning:', err);
      }
    }

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      userId: target.patientId,
      titleAr: `تم تعديل موعد الحجز ${target.referenceCode}`,
      titleEn: `Appointment ${target.referenceCode} Rescheduled`,
      bodyAr: `الموعد الجديد: ${newDate} الساعة ${newTimeSlot}.`,
      bodyEn: `Updated appointment window: ${newDate} at ${newTimeSlot}.`,
      type: 'appointment_new',
      isRead: false,
      createdAt: now,
    };
    setNotifications((prev) => [notif, ...prev]);
    recordAudit('RESCHEDULE_APPOINTMENT', 'appointments', id, `${newDate} ${newTimeSlot}`);
    return { ok: true };
  };

  const deleteMedicalDocument = async (id: string) => {
    if (!isApproved || !user) return;
    const target = rawMedicalDocuments.find((d) => d.id === id);
    if (!target) return;
    if (!isStaff && target.patientId !== user.uid) return;

    setRawMedicalDocuments((prev) => prev.filter((d) => d.id !== id));

    try {
      const key = `elite_deleted_docs_${user.uid}`;
      const existing: string[] = JSON.parse(localStorage.getItem(key) || '[]');
      if (!existing.includes(id)) {
        localStorage.setItem(key, JSON.stringify([...existing, id]));
      }
    } catch {
      // ignore storage errors
    }

    if (firebaseConnected && auth.currentUser && isStaff) {
      try {
        await deleteDoc(doc(db, 'medical_documents', id));
      } catch (err) {
        console.warn('Document delete sync warning:', err);
      }
    }

    recordAudit('DELETE_MEDICAL_DOCUMENT', 'medical_documents', id, target.titleEn);
  };

  const saveDepartment = async (dept: Department) => {
    if (!can('departments', 'update')) return;
    setDepartments((prev) => {
      const exists = prev.some((d) => d.id === dept.id);
      return exists ? prev.map((d) => (d.id === dept.id ? dept : d)) : [dept, ...prev];
    });
    if (firebaseConnected) {
      try {
        await setDoc(doc(db, 'departments', dept.id), dept);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `departments/${dept.id}`);
      }
    }
    recordAudit('SAVE_DEPARTMENT', 'departments', dept.id, `Approved=${dept.isApproved}`);
  };

  const deleteDepartment = async (id: string) => {
    if (!can('departments', 'delete')) return;
    setDepartments((prev) => prev.filter((d) => d.id !== id));
    if (firebaseConnected) {
      try {
        await deleteDoc(doc(db, 'departments', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `departments/${id}`);
      }
    }
    recordAudit('DELETE_DEPARTMENT', 'departments', id, 'Deleted department');
  };

  const saveDoctor = async (doctor: Doctor) => {
    if (!can('doctors', 'update') && !can('doctors', 'create')) return;
    setRawDoctors((prev) => {
      const exists = prev.some((d) => d.id === doctor.id);
      return exists ? prev.map((d) => (d.id === doctor.id ? doctor : d)) : [doctor, ...prev];
    });
    if (firebaseConnected) {
      try {
        await setDoc(doc(db, 'doctors', doctor.id), doctor);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `doctors/${doctor.id}`);
      }
    }
    recordAudit('SAVE_DOCTOR', 'doctors', doctor.id, doctor.nameEn);
  };

  const deleteDoctor = async (id: string) => {
    if (!can('doctors', 'delete')) return;
    setRawDoctors((prev) => prev.filter((d) => d.id !== id));
    if (firebaseConnected) {
      try {
        await deleteDoc(doc(db, 'doctors', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `doctors/${id}`);
      }
    }
    recordAudit('DELETE_DOCTOR', 'doctors', id, 'Removed doctor');
  };

  const saveSchedule = async (schedule: DoctorSchedule) => {
    if (!can('schedules', 'update') && !can('schedules', 'create')) return;
    setRawSchedules((prev) => {
      const exists = prev.some((s) => s.doctorId === schedule.doctorId);
      return exists
        ? prev.map((s) => (s.doctorId === schedule.doctorId ? schedule : s))
        : [...prev, schedule];
    });
    if (firebaseConnected) {
      try {
        await setDoc(doc(db, 'doctor_schedules', schedule.id), schedule);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `doctor_schedules/${schedule.id}`);
      }
    }
    recordAudit('UPDATE_SCHEDULE', 'doctor_schedules', schedule.doctorId, `${schedule.startHour}-${schedule.endHour}`);
  };

  const saveService = async (service: MedicalService) => {
    if (!can('services', 'update') && !can('services', 'create')) return;
    setServices((prev) => {
      const exists = prev.some((s) => s.id === service.id);
      return exists ? prev.map((s) => (s.id === service.id ? service : s)) : [service, ...prev];
    });
    if (firebaseConnected) {
      try {
        await setDoc(doc(db, 'services', service.id), service);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `services/${service.id}`);
      }
    }
    recordAudit('SAVE_SERVICE', 'services', service.id, service.titleEn);
  };

  const deleteService = async (id: string) => {
    if (!can('services', 'delete')) return;
    setServices((prev) => prev.filter((s) => s.id !== id));
    if (firebaseConnected) {
      try {
        await deleteDoc(doc(db, 'services', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `services/${id}`);
      }
    }
    recordAudit('DELETE_SERVICE', 'services', id, 'Removed service');
  };

  const savePatient = async (patient: PatientRecord) => {
    if (!isApproved) return;
    if (!isStaff && patient.id !== user?.uid) return;
    setRawPatients((prev) => {
      const exists = prev.some((p) => p.id === patient.id);
      return exists ? prev.map((p) => (p.id === patient.id ? patient : p)) : [patient, ...prev];
    });
    if (firebaseConnected && auth.currentUser) {
      try {
        await setDoc(doc(db, 'patients', patient.id), patient);
      } catch (err) {
        console.warn('Patient profile cloud sync warning:', err);
      }
    }
    recordAudit('SAVE_PATIENT', 'patients', patient.id, patient.nameEn);
  };

  const savePrescription = async (rx: PrescriptionItem) => {
    if (!isApproved || !isStaff) return;
    setRawPrescriptions((prev) => {
      const exists = prev.some((item) => item.id === rx.id);
      const next = exists ? prev.map((item) => (item.id === rx.id ? rx : item)) : [rx, ...prev];
      try {
        localStorage.setItem('elite_hospital_prescriptions_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    if (firebaseConnected && auth.currentUser) {
      try {
        await setDoc(doc(db, 'prescriptions', rx.id), rx);
      } catch (err) {
        console.warn('Prescription cloud sync warning:', err);
      }
    }
    recordAudit('SAVE_PRESCRIPTION', 'prescriptions', rx.id, `${rx.medicationEn || rx.medicationAr} (${rx.patientId})`);
  };

  const deletePrescription = async (id: string) => {
    if (!isApproved || !isStaff) return;
    setRawPrescriptions((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem('elite_hospital_prescriptions_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    if (firebaseConnected && auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'prescriptions', id));
      } catch {}
    }
    recordAudit('DELETE_PRESCRIPTION', 'prescriptions', id, 'Removed prescription');
  };

  const saveMedicalRecord = async (record: MedicalRecord) => {
    if (!isApproved || !isStaff) return;
    setRawMedicalRecords((prev) => {
      const exists = prev.some((item) => item.id === record.id);
      const next = exists ? prev.map((item) => (item.id === record.id ? record : item)) : [record, ...prev];
      try {
        localStorage.setItem('elite_hospital_records_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    if (firebaseConnected && auth.currentUser) {
      try {
        await setDoc(doc(db, 'medical_records', record.id), record);
      } catch (err) {
        console.warn('Medical record cloud sync warning:', err);
      }
    }
    recordAudit('SAVE_MEDICAL_RECORD', 'medical_records', record.id, `${record.titleEn || record.titleAr} (${record.patientId})`);
  };

  const deleteMedicalRecord = async (id: string) => {
    if (!isApproved || !isStaff) return;
    setRawMedicalRecords((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem('elite_hospital_records_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    if (firebaseConnected && auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'medical_records', id));
      } catch {}
    }
    recordAudit('DELETE_MEDICAL_RECORD', 'medical_records', id, 'Removed medical record');
  };

  const saveBlogPost = async (post: BlogPost) => {
    if (!can('content', 'update') && !can('content', 'create')) return;
    setBlogPosts((prev) => {
      const exists = prev.some((p) => p.id === post.id);
      return exists ? prev.map((p) => (p.id === post.id ? post : p)) : [post, ...prev];
    });
    recordAudit('SAVE_BLOG_POST', 'blog_posts', post.id, post.titleEn);
  };

  const deleteBlogPost = async (id: string) => {
    if (!can('content', 'delete')) return;
    setBlogPosts((prev) => prev.filter((p) => p.id !== id));
    recordAudit('DELETE_BLOG_POST', 'blog_posts', id, 'Deleted article');
  };

  const saveReview = async (review: PatientReview) => {
    if (!can('content', 'update') && !can('content', 'create')) return;
    setReviews((prev) => {
      const exists = prev.some((r) => r.id === review.id);
      const next = exists ? prev.map((r) => (r.id === review.id ? review : r)) : [review, ...prev];
      try {
        localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    recordAudit('SAVE_REVIEW', 'reviews', review.id, review.authorAr || review.authorEn);
  };

  const deleteReview = async (id: string) => {
    if (!can('content', 'delete')) return;
    setReviews((prev) => {
      const next = prev.filter((r) => r.id !== id);
      try {
        localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    recordAudit('DELETE_REVIEW', 'reviews', id, 'Deleted patient review');
  };

  const saveFaq = async (faq: FaqItem) => {
    if (!can('content', 'update') && !can('content', 'create')) return;
    setFaqs((prev) => {
      const exists = prev.some((f) => f.id === faq.id);
      return exists ? prev.map((f) => (f.id === faq.id ? faq : f)) : [faq, ...prev];
    });
    recordAudit('SAVE_FAQ', 'faqs', faq.id, faq.questionEn);
  };

  const submitMessage = async (
    msg: Omit<ContactMessage, 'id' | 'status' | 'createdAt'>
  ) => {
    try {
      const newMsg: ContactMessage = {
        ...msg,
        id: `msg-${Date.now()}`,
        senderId: isApproved ? user?.uid : undefined,
        status: MessageStatus.NEW,
        createdAt: new Date().toISOString(),
      };

      // Always persist to local state and localStorage immediately
      setMessages((prev) => {
        const next = [newMsg, ...prev];
        try {
          localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });

      // Sync to Firebase if connected and not localhost, catching any error gracefully
      if (firebaseConnected && !isLocalhostEnv()) {
        try {
          await setDoc(doc(db, 'messages', newMsg.id), newMsg);
        } catch (fbErr) {
          console.warn('Firebase message sync failed, message stored locally in localStorage:', fbErr);
        }
      }

      try {
        recordAudit('NEW_MESSAGE', 'messages', newMsg.id, newMsg.subject);
      } catch {}
    } catch (err) {
      console.warn('Emergency local fallback for submitMessage:', err);
      try {
        const emergencyMsg: ContactMessage = {
          ...msg,
          id: `msg-${Date.now()}`,
          senderId: isApproved ? user?.uid : undefined,
          status: MessageStatus.NEW,
          createdAt: new Date().toISOString(),
        };
        const current = JSON.parse(localStorage.getItem(LOCAL_MESSAGES_KEY) || '[]');
        localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify([emergencyMsg, ...current]));
      } catch {}
    }
  };

  const updateMessageStatus = async (
    id: string,
    status: MessageStatus,
    replyText?: string
  ) => {
    if (!can('messages', 'update')) return;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, status, replyText: replyText ?? m.replyText } : m
      )
    );
    recordAudit('REPLY_MESSAGE', 'messages', id, `Status=${status}`);
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  const sanitizePublicSystemSettings = (
    next: SystemSettings,
    fallback: SystemSettings
  ): SystemSettings => {
    const str = (val: unknown, fb: string, maxLen = 300) =>
      typeof val === 'string' && val.trim().length > 0 ? val.trim().slice(0, maxLen) : fb;
    const rawDays = Number(next.maxAdvanceDays);
    const maxAdvanceDays = Number.isFinite(rawDays)
      ? Math.min(365, Math.max(1, Math.round(rawDays)))
      : fallback.maxAdvanceDays;

    return {
      hospitalNameAr: str(next.hospitalNameAr, fallback.hospitalNameAr, 120),
      hospitalNameEn: str(next.hospitalNameEn, fallback.hospitalNameEn, 120),
      taglineAr: str(next.taglineAr, fallback.taglineAr, 200),
      taglineEn: str(next.taglineEn, fallback.taglineEn, 200),
      workingHoursAr: str(next.workingHoursAr, fallback.workingHoursAr, 160),
      workingHoursEn: str(next.workingHoursEn, fallback.workingHoursEn, 160),
      emergencyNoteAr: str(next.emergencyNoteAr, fallback.emergencyNoteAr, 240),
      emergencyNoteEn: str(next.emergencyNoteEn, fallback.emergencyNoteEn, 240),
      contactPhone: str(next.contactPhone, fallback.contactPhone, 40),
      contactEmail: str(next.contactEmail, fallback.contactEmail, 120),
      addressAr: str(next.addressAr, fallback.addressAr, 240),
      addressEn: str(next.addressEn, fallback.addressEn, 240),
      primaryColor: /^#[0-9a-fA-F]{6}$/.test(next.primaryColor || '')
        ? next.primaryColor
        : fallback.primaryColor,
      accentColor: /^#[0-9a-fA-F]{6}$/.test(next.accentColor || '')
        ? next.accentColor
        : fallback.accentColor,
      bookingEnabled:
        typeof next.bookingEnabled === 'boolean'
          ? next.bookingEnabled
          : fallback.bookingEnabled,
      maxAdvanceDays,
      privacyNoticeAr: str(next.privacyNoticeAr, fallback.privacyNoticeAr, 400),
      privacyNoticeEn: str(next.privacyNoticeEn, fallback.privacyNoticeEn, 400),
    };
  };

  const updateSettings = async (next: SystemSettings) => {
    if (!can('settings', 'update')) return;
    const sanitized = sanitizePublicSystemSettings(next, settings);
    setSettings(sanitized);
    recordAudit('UPDATE_SETTINGS', 'system_settings', 'global', 'Updated public hospital settings');
  };

  const approveUser = async (uid: string, role: UserRole) => {
    if (!can('users', 'approve') || !user) return;
    const now = new Date().toISOString();

    setUserAccounts((prev) => {
      const next: UserProfile[] = prev.map((u) =>
        u.uid === uid
          ? {
              ...u,
              role,
              approvalStatus: 'approved' as const,
              approvedBy: user.uid,
              approvedAt: now,
            }
          : u
      );
      try {
        localStorage.setItem('elite_hospital_user_accounts_v1', JSON.stringify(next));
      } catch {}
      return next;
    });

    if (firebaseConnected) {
      try {
        await setDoc(
          doc(db, 'users', uid),
          {
            role,
            approvalStatus: 'approved',
            approvedBy: user.uid,
            approvedAt: now,
            updatedAt: now,
          },
          { merge: true }
        );
        await setDoc(
          doc(db, 'approved_users', uid),
          {
            uid,
            role,
            approvedBy: user.uid,
            createdAt: now,
          },
          { merge: true }
        );
        if (role !== UserRole.PATIENT) {
          await setDoc(
            doc(db, 'staff_users', uid),
            {
              uid,
              role,
              approvedBy: user.uid,
              createdAt: now,
            },
            { merge: true }
          );
        } else {
          await deleteDoc(doc(db, 'staff_users', uid)).catch(() => {});
        }
        if (role === UserRole.SYSTEM_ADMIN) {
          await setDoc(
            doc(db, 'admins', uid),
            {
              uid,
              role,
              approvedBy: user.uid,
              createdAt: now,
            },
            { merge: true }
          );
        } else {
          await deleteDoc(doc(db, 'admins', uid)).catch(() => {});
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    }

    recordAudit('APPROVE_USER', 'users', uid, `Approved with role=${role}`);
  };

  const rejectUser = async (uid: string) => {
    if (!can('users', 'approve') || !user) return;
    const now = new Date().toISOString();

    setUserAccounts((prev) => {
      const next = prev.map((u) =>
        u.uid === uid ? { ...u, approvalStatus: 'rejected' as const } : u
      );
      try {
        localStorage.setItem('elite_hospital_user_accounts_v1', JSON.stringify(next));
      } catch {}
      return next;
    });

    if (firebaseConnected && uid !== user.uid) {
      try {
        await setDoc(
          doc(db, 'users', uid),
          {
            approvalStatus: 'rejected',
            updatedAt: now,
          },
          { merge: true }
        );
        await deleteDoc(doc(db, 'approved_users', uid)).catch(() => {});
        await deleteDoc(doc(db, 'staff_users', uid)).catch(() => {});
        await deleteDoc(doc(db, 'admins', uid)).catch(() => {});
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }

    recordAudit('REJECT_USER', 'users', uid, 'Revoked/rejected user access');
  };

  const updateUserRole = async (uid: string, role: UserRole) => {
    await approveUser(uid, role);
  };

  const preApproveEmail = async (
    email: string,
    role: UserRole,
    displayName: string
  ): Promise<{ ok: boolean; error?: string; updated?: boolean }> => {
    if (!can('users', 'create') || !user) {
      return { ok: false, error: 'UNAUTHORIZED' };
    }
    const normalized = email.trim().toLowerCase();
    if (!normalized || !normalized.includes('@')) {
      return { ok: false, error: 'INVALID_EMAIL' };
    }
    const safeRole = role === UserRole.SYSTEM_ADMIN ? UserRole.ADMIN_STAFF : role;
    const emailHash = await hashNormalizedEmail(normalized);
    const invite: ApprovedEmailInvite = {
      id: emailHash,
      email: normalized,
      displayName: displayName.trim() || normalized,
      role: safeRole,
      addedBy: user.uid,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    const alreadyInUsers = userAccounts.some(
      (u) => u.email.toLowerCase() === normalized
    );

    // 1. Save immediately & reliably to shared state and localStorage first
    setApprovedEmails((prev) => {
      const exists = prev.some(
        (i) => i.id === emailHash || i.email.toLowerCase() === normalized
      );
      const next = exists
        ? prev.map((i) =>
            i.id === emailHash || i.email.toLowerCase() === normalized ? invite : i
          )
        : [invite, ...prev];
      try {
        localStorage.setItem('elite_hospital_approved_emails_v1', JSON.stringify(next));
      } catch {}
      return next;
    });

    setUserAccounts((prev) => {
      const exists = prev.some((u) => u.email.toLowerCase() === normalized);
      const next: UserProfile[] = exists
        ? prev.map((u) =>
            u.email.toLowerCase() === normalized
              ? {
                  ...u,
                  displayName: invite.displayName,
                  role: safeRole,
                  approvalStatus: 'approved' as const,
                }
              : u
          )
        : [
            {
              uid: emailHash,
              displayName: invite.displayName,
              email: normalized,
              role: safeRole,
              approvalStatus: 'approved' as const,
            },
            ...prev,
          ];
      try {
        localStorage.setItem('elite_hospital_user_accounts_v1', JSON.stringify(next));
      } catch {}
      return next;
    });

    // 2. Optional cloud sync fallback (never blocks or throws on demo/offline sessions)
    if (firebaseConnected && auth.currentUser) {
      try {
        await setDoc(doc(db, 'approved_emails', emailHash), invite);
      } catch (err) {
        console.warn('Pre-approve email cloud sync warning (local save succeeded):', err);
      }
    }

    recordAudit('PRE_APPROVE_EMAIL', 'approved_emails', emailHash, `${normalized} (${safeRole})`);
    return { ok: true, updated: alreadyInUsers };
  };

  const removePreApprovedEmail = async (emailHash: string) => {
    if (!can('users', 'delete')) return;
    setApprovedEmails((prev) => {
      const next = prev.filter((i) => i.id !== emailHash);
      try {
        localStorage.setItem('elite_hospital_approved_emails_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    if (firebaseConnected && auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'approved_emails', emailHash));
      } catch (err) {
        console.warn('Remove pre-approved email cloud sync warning:', err);
      }
    }
    recordAudit('REMOVE_PRE_APPROVED_EMAIL', 'approved_emails', emailHash, 'Removed allowlist entry');
  };

  return (
    <HospitalContext.Provider
      value={{
        user,
        isApproved,
        isStaff,
        authReady,
        firebaseConnected,
        mapsApiKey,
        departments,
        approvedDepartments,
        doctors,
        approvedDoctors,
        schedules,
        services,
        approvedServices,
        appointments,
        patients,
        visits,
        medicalRecords,
        medicalDocuments,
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
        loginWithGoogle,
        loginAsDemo,
        logout,
        can,
        getAvailableSlots,
        createAppointment,
        updateAppointmentStatus,
        rescheduleAppointment,
        deleteMedicalDocument,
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
        submitMessage,
        updateMessageStatus,
        markNotificationRead,
        updateSettings,
        updateUserRole,
        approveUser,
        rejectUser,
        preApproveEmail,
        removePreApprovedEmail,
      }}
    >
      {children}
    </HospitalContext.Provider>
  );
};

export function useHospital() {
  const ctx = useContext(HospitalContext);
  if (!ctx) throw new Error('useHospital must be used inside HospitalProvider');
  return ctx;
}
