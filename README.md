# K&Z Hospital — Integrated Healthcare Web Platform

منصة طبية إلكترونية متكاملة ثنائية اللغة (**العربية RTL** افتراضياً مع التبديل إلى **English LTR**) وتدعم الوضع الفاتح والداكن.

## Core Systems
1. **Public Hospital Website**: Home, About, Approved Departments & Detail views, Physician Directory & Profiles, Medical Services, 8-Step Conflict-Free Appointment Booking Wizard, Insurance, Medical Blog, FAQ, Contact + Google Maps Branch Locator & Routing, 3D Three.js Campus Explorer, Privacy Policy, Terms, Platform Search, and 404.
2. **Patient Portal (`/portal`)**: Strictly isolated patient workspace (upcoming appointments, booking management, visit history, authorized lab/imaging results, printable medical documents, staff messaging, notifications, and profile preferences).
3. **Enterprise 13-Module Admin Console (`/admin`)**: Collapsible sidebar, RBAC permission matrix across 7 staff roles (`system_admin`, `hospital_director`, `receptionist`, `booking_officer`, `doctor`, `content_manager`, `admin_staff`), department approval gate, schedule/break/holiday conflict engine, Recharts operational analytics, CSV/Print exports, immutable audit logs, and JSON backup.
4. **Backend (`server.ts`) & Persistence**: Express server on port `3000` with Gemini AI Smart Navigator (`/api/ai/chat`, `/api/ai/tts`), Google Maps Routes proxy (`/api/maps/route`), and Firebase Firestore + Firebase Auth integration.

## Local Windows Setup
1. Install **Node.js 20+** and **npm**.
2. Clone or extract the repository folder and open PowerShell / Command Prompt in the project root.
3. Install dependencies:
   ```powershell
   npm install
   ```
4. Copy `.env.example` to `.env` and populate keys as needed:
   - `GEMINI_API_KEY` (for server-side AI Medical Navigator & TTS)
   - `VITE_GOOGLE_MAPS_API_KEY` / `GOOGLE_MAPS_API_KEY` (for Google Maps branch map & directions)
5. Ensure `firebase-applet-config.json` contains your Firebase Web configuration if connecting to a custom Firebase project.
6. Start the full-stack development server on port `3000`:
   ```powershell
   npm run dev
   ```
7. Build for production:
   ```powershell
   npm run build
   ```
