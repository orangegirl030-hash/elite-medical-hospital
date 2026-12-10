# K&Z Hospital — Integrated Bilingual Digital Healthcare Platform

An end-to-end, bilingual (Arabic RTL default & English LTR) medical platform with Light and Dark themes uniting a public hospital website, multi-step conflict-free appointment booking, an isolated patient portal, a 13-module role-based admin dashboard, a multimodal Gemini medical assistant, Google Maps navigation, and an interactive 3D hospital campus explorer.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **Confirmed Phase 1 Decisions & Execution Prerequisites**
> All architectural and integration choices confirmed during clarification are locked in below. During implementation, interactive setup dialogs will appear in sequence to provision Firebase, Google Maps Platform, and paid Gemini models (`gemini-4-argon` / `gemini-4-carbon`) before code generation begins.

- **Confirmed Persistence & Auth Architecture**: **Firebase Firestore + Firebase Auth (Google Sign-In)** for real-time persistent clinical/operational data and identity, paired with an **Express.js backend** acting as the secure server proxy for Gemini AI calls, Google Maps server-assisted queries, conflict-checked booking transactions, and audit enforcement.
- **Confirmed Core Integrations**:
  - **Gemini Multimodal Medical Assistant**: Multi-turn chat (`gemini-4-hydrogen` with Google Search grounding), medical document/image analysis (`gemini-4-argon`), deep clinical/administrative reasoning mode (`gemini-4-carbon` with `ThinkingLevel.HIGH`), and bilingual Voice TTS (`gemini-3.8-flash-lite-tts` / `gemini-3.8-flash-tts`).
  - **Google Maps Platform**: Interactive hospital campus & satellite clinic locator with `AdvancedMarkerElement`, branch details, and route/travel-time directions.
  - **Three.js 3D Hospital Campus**: Procedural multi-part 3D architectural model of K&Z Hospital wings (Emergency, Surgery, Diagnostics, Outpatient Pavilion, Helipad) with interactive wing inspection, camera presets, and Studio PBR lighting.
- **Confirmed Visual Direction**: Luxury Medical Identity built on pure white/off-white canvases (`#FFFFFF` / `#F8FAFC`), deep clinical navy (`#0A192F`), medical blue (`#0284C7`), and surgical turquoise (`#0D9488`) with high WCAG AA contrast across Light and Dark modes.
- **Confirmed Access & Testing Experience**: Real Firebase Auth sign-in alongside ready-to-test Demo Role Profiles covering the Patient Portal and all 7 Admin Roles (System Admin, Hospital Director, Receptionist, Booking Officer, Doctor, Content Manager, Administrative Staff), clearly marked as demo/test data where sample records are displayed.

---

## 1. Overview & Core Concept

### What It Does
K&Z Hospital is a unified digital healthcare ecosystem divided into four synchronized systems:
1. **Public Hospital Website**: Showcases verified hospital departments, doctor directories, medical services, insurance partners, medical blog & research articles, FAQs, interactive Google Maps locator, 3D campus tour, and a conflict-free 8-step appointment booking engine.
2. **Patient Portal**: A private, authenticated space where patients view upcoming appointments, visit history, authorized lab results and medical documents, direct clinic inquiries, notifications, and profile settings—strictly isolated per patient.
3. **13-Module Hospital Admin Dashboard**: An enterprise HIS-grade console featuring collapsible multi-level RTL/LTR navigation, global search, notification center, interactive analytics charts, appointment conflict prevention, doctor shift/break/leave scheduling, CMS content management, 7-role RBAC permissions, audit trails, and CSV/print reporting.
4. **Express & Firebase Backend**: Enforces server-side RBAC, transactional appointment slot locking (preventing double-booking), audit log recording, and secure server-side Gemini AI orchestration.

### Target Audience & Key Value
- **Patients & Visitors**: Book verified doctor slots in under 60 seconds, ask the AI assistant about departments/symptoms (with clear emergency triage guidance and zero medical diagnosis claims), explore the campus in 3D, get directions via Google Maps, and securely track records.
- **Hospital Staff & Leadership**: Manage capacity, doctor schedules, approvals, patient inquiries, website content, and operational KPIs from one bilingual, dark/light-capable control center without relying on static templates or disconnected spreadsheets.

---

## 2. User Experience & Visual Design

### Key User Flows

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        K&Z HOSPITAL USER JOURNEYS                          │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│  [Public Visitor] ──► Browse Depts / Doctors / 3D Campus / Maps            │
│         │                                                                  │
│         ├──► [Floating AI Assistant] ──► Search Doctor / Upload Lab Photo  │
│         │                                 / Voice TTS / Triage Guidance    │
│         └──► [8-Step Booking Wizard]                                       │
│                   1. Select Approved Dept ──► 2. Select Doctor             │
│                   3. Pick Date ──► 4. Live Available Slots (No Conflicts)  │
│                   5. Patient Details ──► 6. Review ──► 7. Submit           │
│                   8. Confirmed Booking Reference + Status Tracking         │
│                                                                            │
│  [Authenticated User] ──► Google Sign-In / Role-Based Portal Entry         │
│         │                                                                  │
│         ├──► [Patient Portal] ──► Upcoming Visits, Labs, Docs, Messages    │
│         └──► [Admin Console]  ──► 13 Modules Governed by 7-Role RBAC       │
└────────────────────────────────────────────────────────────────────────────┘
```

### Visual Identity & Theme Architecture
- **Aesthetic Direction**: Clinical Swiss Luxury — calm architectural precision, generous whitespace, hairline dividers (`1px`), single-level elevation cards, and zero clutter.
- **Color System (60-30-10 Allocation via Semantic CSS Variables & Tailwind v4 `@custom-variant dark`)**:
  - **Light Mode**:
    - `--bg-canvas` (60%): `#F8FAFC` / `#FFFFFF` pure clinical canvas
    - `--bg-surface` (30%): `#FFFFFF` cards with `#E2E8F0` hairline borders and `#0F172A` / `#475569` typography
    - `--accent-primary` (10%): Deep Clinical Navy `#0B2545`, Medical Blue `#0369A1`, and Surgical Turquoise `#0D9488`
  - **Dark Mode**:
    - `--bg-canvas` (60%): `#07111E` deep midnight navy (never pure `#000000` black)
    - `--bg-surface` (30%): `#0F1E33` elevated slate-navy cards with `#1E3A5F` subtle borders and `#F1F5F9` / `#94A3B8` optical-compensated text
    - `--accent-primary` (10%): Luminous Medical Cyan `#38BDF8` and Surgical Teal `#2DD4BF`
  - **Semantic States** (always paired with explicit text + icon, never hue-only): Confirmed (`#0D9488` / `#2DD4BF`), Pending (`#D97706` / `#FBBF24`), Cancelled/Urgent (`#DC2626` / `#F87171`).
- **Typography & Bilingual RTL/LTR**:
  - **Arabic (`dir="rtl"`, Default)**: `Cairo` / `IBM Plex Sans Arabic` paired with `Arial` fallback for crisp clinical legibility across headings and dense data tables.
  - **English (`dir="ltr"`)**: `Plus Jakarta Sans` paired with `Arial` fallback; `JetBrains Mono` with `tabular-nums` for booking IDs, medical metrics, dates, and financial/operational KPIs.
  - **Independent State Persistence**: Language (`ar` | `en`) and Theme (`light` | `dark`) are stored independently so switching language preserves theme and vice versa, with an early inline boot script preventing dark-mode flash on reload.
- **Navigation & Anti-Slop Discipline**:
  - **Public Header**: Crisp single-line navigation (`whitespace-nowrap shrink-0`) with Brand wordmark, concise primary nav links (with a structured dropdown for secondary pages like Insurance, Blog, FAQ, Contact, 3D Campus), compact Language + Theme toggles, Portal/Admin entry, and primary "Book Appointment" CTA.
  - **Zero-Pill Metadata**: Dates, specialties, reading times, and counts use quiet inline text separated by `·` or `/`. No pill badge sandwiches, no `border-l-4` accent bars, no decorative pulsing dots, and no fake telemetry tickers.
  - **High-Fidelity Medical Media**: Bespoke generated photography for the hospital architectural exterior/atrium, diagnostic imaging/MRI suite, laboratory, surgical center, and medical leadership portraits with resilient fallback frames.

### Interactive Feedback & Motion
- Smooth GPU-composited transitions (`transform`, `opacity`, settling in `<= 200ms`).
- Skeleton loaders matching table/card dimensions during Firestore queries.
- Explicit empty, loading, success, and error states on every form, table, and AI/Map/3D viewport.
- Dedicated collapsible bottom control dock for the 3D Campus viewer (`<= 15%` viewport footprint, no `backdrop-filter` over WebGL).

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Dual Persistence + Server Proxy (`Firebase Firestore/Auth` + `Express.js`)**
  - *Chosen Approach*: Store core hospital records (departments, doctors, schedules, appointments, patients, visits, medical documents, messages, CMS content, audit logs, settings) in Firebase Firestore governed by strict ABAC/RBAC `firestore.rules`, while routing Gemini AI, Google Maps server utilities, and sensitive multi-step validations through Express `/api/*` endpoints.
  - *Why*: Satisfies HIPAA-inspired data separation and real-time multi-device updates via Firestore while keeping `GEMINI_API_KEY` and AI orchestration strictly server-side.
  - *Alternatives Considered*: Local SQLite only (would lack real-time Firebase Auth & cloud persistence requested in Phase 1).

- **Decision 2: Strict Appointment Conflict Prevention & Approved-Only Public Visibility**
  - *Chosen Approach*: Public Departments, Doctors, and Services views filter strictly by `isApproved === true && isActive === true`. The 8-step booking wizard computes live available slots from the doctor's `DoctorSchedules` (working days, hours, breaks, holidays) minus existing non-cancelled `Appointments`, and locks the chosen `(doctorId, date, timeSlot)` atomically via a deterministic slot lock document ID (`${doctorId}_${date}_${timeSlot}`) in a Firestore transaction.
  - *Why*: Mathematically prevents double-booking even under concurrent submissions and ensures unapproved draft departments/services never appear as live offerings.
  - *Alternatives Considered*: Client-side array filtering only (vulnerable to race conditions).

- **Decision 3: Ready-to-Test Role Sandbox + Real Firebase Auth**
  - *Chosen Approach*: Users sign in via Firebase Google Sign-In (`signInWithPopup`) for real cloud persistence, and an optional clearly labeled **Demo Sandbox Mode** allows instant switching between the Patient profile and all 7 Admin Roles (System Admin, Hospital Director, Receptionist, Booking Officer, Doctor, Content Manager, Administrative Staff) with live server/UI permission enforcement so reviewers can test every RBAC capability immediately.
  - *Why*: Meets both strict Firebase authentication requirements and the need to test all 7 hospital roles seamlessly without manual database edits.

- **Decision 4: Bilingual Central i18n Engine (`ar.json` & `en.json`) with Directional Layout Adaptation**
  - *Chosen Approach*: All UI copy, validation errors, appointment statuses, chart labels, date/number formatters (`Intl.DateTimeFormat`), and AI system prompts read from centralized `ar.json` / `en.json` dictionaries and an `I18nContext` that updates `<html dir="rtl|ltr" lang="ar|en">` dynamically. Sidebars, drawers, directional icons, and tables adapt explicitly to `rtl`/`ltr`.
  - *Why*: Guarantees zero untranslated screens across all 4 systems without hardcoding strings or breaking layout geometry.

---

## 4. Technical Architecture & Data Strategy

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        CLIENT APPLICATION (React + Vite)                    │
│  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────────────────┐  │
│  │  Public Website  │  │  Patient Portal  │  │   13-Module Admin Suite   │  │
│  │  • Home & About  │  │  • Dashboard     │  │   • KPIs & Recharts/SVG   │  │
│  │  • Depts/Doctors │  │  • Appointments  │  │   • Booking/Slot Manager  │  │
│  │  • 8-Step Book   │  │  • Labs & Docs   │  │   • Patients/Doctors/CMS  │  │
│  │  • Maps & 3D Tour│  │  • Messages      │  │   • 7-Role RBAC & Audits  │  │
│  └────────┬─────────┘  └────────┬─────────┘  └─────────────┬─────────────┘  │
│           └─────────────────────┼──────────────────────────┘                │
│                                 ▼                                           │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │ Shared Contexts: I18n (ar.json/en.json RTL/LTR) · Theme (Light/Dark)  │  │
│  │ Auth & RBAC Guard · Floating Gemini Medical Assistant · Error Boundary │  │
│  └───────────────┬───────────────────────────────┬───────────────────────┘  │
└──────────────────┼───────────────────────────────┼──────────────────────────┘
                   │ Firebase SDK (Auth + DB)      │ REST API (/api/*)
                   ▼                               ▼
┌──────────────────────────────────┐  ┌───────────────────────────────────────┐
│     FIREBASE CLOUD PLATFORM      │  │         EXPRESS.JS SERVER             │
│  • Google Sign-In Auth           │  │  • /api/ai/chat (Search + Thinking)   │
│  • Firestore (Hardened Rules)    │  │  • /api/ai/analyze-image (Vision)     │
│  • Transactional Slot Locks      │  │  • /api/ai/tts (Audio Briefing)       │
│  • Split Public/Private PII Data │  │  • /api/maps/* (Routes/Places Proxy)  │
└──────────────────────────────────┘  └───────────────────────────────────────┘
```

### Data Model & Firestore Collections (Blueprint Entities)
All collections will be formally modeled in `firebase-blueprint.json` and secured in `firestore.rules`:
1. **`users` & `users/{uid}/private/pii`**: Role assignment (`patient`, `system_admin`, `hospital_director`, `receptionist`, `booking_officer`, `doctor`, `content_manager`, `admin_staff`), preferred language/theme, and strictly isolated PII (`email`, `phone`, `nationalId`, `dateOfBirth`).
2. **`departments`**: Multilingual name/description (`ar`/`en`), icon key, image URL, `isApproved`, `isActive`, linked services count.
3. **`doctors` & `doctor_schedules`**: Multilingual name, specialty, qualifications, bio, portrait, `departmentId`, `isApproved`, `isAvailable`; schedules storing working days, shift hours, break windows, and holiday exceptions.
4. **`services`**: Multilingual title/description, `departmentId`, image, optional approved price, `isApproved`, `isAvailable`.
5. **`appointments` & `appointment_slots`**: Reference code (`KZ-YYYYMMDD-XXXX`), `patientId`, `doctorId`, `departmentId`, `date`, `timeSlot`, `status` (`pending`, `confirmed`, `completed`, `cancelled`), notes, timestamps, paired with atomic `appointment_slots` lock documents (`${doctorId}_${date}_${timeSlot}`).
6. **`visits`, `medical_records`, & `medical_documents`**: Patient-owned clinical summaries, vitals, authorized lab results, and document metadata (isolated strictly to `patientId == request.auth.uid` or authorized clinical/admin roles).
7. **`messages` & `notifications`**: Contact/patient inquiries with category, status (`new`, `in_progress`, `resolved`), and staff replies; per-user and admin notification feeds.
8. **`blog_posts`, `reviews`, & `faqs`**: Bilingual CMS-managed medical articles, patient testimonials, and FAQs.
9. **`audit_logs` & `system_settings`**: Immutable operational trail (actor, role, action, target entity, timestamp) and configurable hospital metadata (hospital name, emergency notice, working hours, booking lead rules, theme/brand colors, JSON backup export).

### Interactive Component & State Mapping
- **Language & Theme Controllers**: Mutate `I18nContext` and `ThemeContext`, update `document.documentElement.dir` (`rtl`/`ltr`), `.dark` class, and `localStorage`, and persist to the user's Firestore preference document when signed in.
- **8-Step Booking Wizard**: Validates step-by-step inputs, queries live `doctor_schedules` + `appointment_slots` to disable occupied/break/holiday slots, creates the appointment + slot lock atomically, triggers confirmation notification + audit entry, and surfaces the printable booking ticket.
- **Admin RBAC Guard & Data Grid**: Evaluates the active role's permission matrix (`read`, `create`, `update`, `delete`, `approve`) before rendering action buttons and validates on the backend/Firestore rules; supports live search, multi-column filtering, inline status transitions, modals for CRUD, and CSV/Print export.
- **Floating Gemini Medical Assistant**: Maintains multi-turn conversation state in React, forwards prompts + optional uploaded lab/prescription image + optional "Deep Reasoning" toggle to `/api/ai/chat` or `/api/ai/analyze-image`, streams or renders structured bilingual answers with Google Search citations, plays spoken responses via `/api/ai/tts`, and enforces medical safety disclaimers + emergency care routing.
- **Google Maps & 3D Campus Viewers**: Maps view renders `@vis.gl/react-google-maps` with `AdvancedMarkerElement` pins for K&Z Main Campus & Satellite Clinics and fetches route/travel-time estimates via `/api/maps/routes`; 3D Campus mounts Three.js in an isolated `useRef` canvas with `RoomEnvironment` PBR lighting, `OrbitControls` with exponential damping, raycast wing selection, and a collapsible bottom control dock.
