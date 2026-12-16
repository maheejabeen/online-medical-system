# Online Medical System

A full-stack web application for booking doctors and managing appointments, built as a **Frontend Development academic project**.

> ⚠️ **Demonstration project.** All doctors, patients and medical data are **fictional**. This application does **not** give medical advice, diagnosis, treatment or emergency services. **In an emergency, call your local emergency number (112 in India).** It is not certified under HIPAA or any other health-data standard.

---

## 1. Project overview

The Online Medical System is a virtual healthcare management platform. It connects three kinds of users through one website:

| Role | What they can do |
|---|---|
| **Patient** | Search doctors, book / reschedule / cancel appointments, see records and prescriptions, write reviews, manage profile and health information, get notifications, contact support |
| **Doctor** | Confirm or decline requests, manage weekly hours, holidays and blocked time, see patients, write consultation notes, see reviews and analytics |
| **Administrator** | Manage users, doctors, patients, appointments, specialties, reviews, announcements and support tickets; approve doctor applications; view reports and the audit log |

## 2. Problem statement

Booking a doctor often needs phone calls, long waits and paper records. Patients cannot see free times, doctors manage schedules by hand, and nobody has one clear view of appointments.

## 3. Objectives

- Let patients find a suitable doctor and book a real free time slot in a few steps.
- Prevent double booking and invalid bookings (past dates, holidays, outside working hours).
- Give doctors simple tools to manage requests and availability.
- Give administrators control over accounts, doctor verification and platform content.
- Demonstrate the full Frontend Development syllabus (HTML5, CSS3, JavaScript ES6+, React, Redux Toolkit, Node.js, Express, testing, Git) in a realistic project.

## 4. Features

**Public website (15 pages):** Home, About, Find Doctors (search, 7 filters, sort, grid/list, pagination), Doctor Details, Specialties, Contact, FAQ, Login, Register (patient + doctor application), Forgot Password, Reset Password, Unauthorized (403), Not Found (404), Privacy Policy, Terms.

**Patient portal (14 pages):** Dashboard, My Appointments (tabs, search, sort), 7-step Booking with confirmation and reference number, Appointment Details (with "Add to calendar" .ics file), History, Favourite Doctors, Medical Records (demo upload), Prescriptions, Profile, Health Information, Reviews & Ratings, Notifications, Settings, Help & Support.

**Doctor portal (15 pages):** Dashboard, Appointments, Requests (confirm / decline with reason / reschedule), Appointment Details with consultation notes, Schedule (weekly calendar + daily slot view + holidays / blocked hours), Availability (weekly hours, slot length, breaks, advance booking), Patients, Patient Details, Consultation Notes, Profile, Reviews, Analytics, Notifications, Settings, Help & Support.

**Admin portal (16 pages):** Dashboard with charts, User Management, Doctor Management, Doctor Verification, Patient Management, Patient Details, Appointment Management, Appointment Details, Specialty Management, Reviews Management, Reports & Analytics (CSV export), Announcements, Support Tickets, Audit Activity, Settings (incl. reset demo data), Admin Profile, Notifications.

**Everywhere:** warm beige/brown design system, light/dark theme, text-size setting, toasts, loading skeletons, empty states, error states with retry, confirmation dialogs, responsive layout from 320px to large desktops, keyboard and screen-reader support.

## 5. Technology stack

| Area | Technology |
|---|---|
| Frontend | HTML5, CSS3 (variables, Flexbox, Grid, media/feature queries, animations, CSS Modules), JavaScript ES6+, **React 19** (functional components + hooks), **Vite**, **React Router DOM 7**, **Redux Toolkit**, Context API, custom hooks, Fetch API, **Lucide React** icons |
| Backend | A small API: **Node.js**, npm, **Express 5**, REST, **Helmet**, CORS, dotenv, middleware (logging, sanitizing, validation, login check, role check, errors), Node `crypto` (password hashing, signed tokens), `fs/promises` |
| Testing | **Vitest** + **React Testing Library** (frontend), Node's built-in test runner `node --test` (backend), Postman collection |
| Tools | VS Code, Git, GitHub, Chrome DevTools, Postman |
| Deployment | Vercel or Netlify (frontend), Render / Railway (backend) |

JavaScript only (no TypeScript). No database server is needed: the backend uses a small JSON data store (see *Limitations*).

## 6. Project architecture

```
Browser (React SPA)                         Node.js server
┌───────────────────────────────┐           ┌─────────────────────────────────────┐
│ Pages  →  Components (atomic)  │           │ Express app (server.js)              │
│   │                            │  fetch()  │  helmet → cors → json → logger →     │
│   ├── Context: Auth, Theme,    │ ───────►  │  sanitize → routes → 404 → errors    │
│   │   Toast                    │  /api/... │                                      │
│   ├── Redux: doctors,          │ ◄───────  │ routes.js → logic.js → db.js         │
│   │   appointments,            │   JSON    │               (JSON file: db.json)   │
│   │   notifications, admin     │           │                                      │
│   └── services/apiClient.js    │           └─────────────────────────────────────┘
└───────────────────────────────┘
```

**Atomic design** in `frontend/src/components`:
- **Atoms:** Button, Input, Badge, Avatar, Spinner (`ui/`)
- **Molecules:** SearchInput, FormField, DoctorCard, StatCard, AppointmentCard (`common/`, `cards/`)
- **Organisms:** Sidebar, Topbar, DataTable, booking form, modals, charts (`layout/`, `tables/`, `modals/`, `charts/`)
- **Templates:** PublicLayout, DashboardLayout (patient/doctor/admin)
- **Pages:** `pages/public`, `pages/auth`, `pages/patient`, `pages/doctor`, `pages/admin`, `pages/shared`

**State management — the right tool for each job:**
- `useState` → modals, form inputs, filters, calendar selection, tabs.
- **Context API** → login session (`AuthContext`), theme & preferences (`ThemeContext`), toasts (`ToastContext`).
- **Redux Toolkit** → shared server data: doctors & specialties, appointments, notifications, admin dashboard. Uses `createSlice`, `createAsyncThunk`, memoized selectors (`createSelector`) and a global reset on logout.

## 7. Folder structure

```
online-medical-system/
├── package.json            # root scripts: dev, test, build, seed
├── scripts/dev.js          # runs backend + frontend together (child_process)
├── docs/                   # Postman collection
├── backend/                # small Express API
│   ├── server.js           # creates the Express app, middleware order, starts the server
│   ├── src/
│   │   ├── routes.js       # every REST endpoint, grouped by feature
│   │   ├── middleware.js   # passwords, tokens, login + role check, validation, sanitize, logger, errors
│   │   ├── logic.js        # business rules: time slots, status changes, notifications
│   │   ├── db.js           # JSON "database" (load / save with fs/promises)
│   │   └── dates.js        # date & time helpers
│   ├── data/seed.js        # fictional demo data
│   ├── examples/http-server.js   # core "http" module learning example
│   └── tests/api.test.js   # 25 API tests (node --test)
└── frontend/
    ├── index.html
    ├── vite.config.js      # dev proxy, code splitting, Vitest config
    └── src/
        ├── main.jsx, App.jsx
        ├── routes/         # AppRoutes (lazy pages), ProtectedRoute, RoleRoute
        ├── context/        # AuthContext, ThemeContext, ToastContext
        ├── store/          # Redux store + reset action
        ├── features/       # Redux slices (doctors, appointments, notifications, admin)
        ├── hooks/          # useAuth, useTheme, useDebounce, useLocalStorage, useFetch, useForm...
        ├── services/       # apiClient (Fetch) + API functions per feature
        ├── components/     # ui, common, layout, cards, tables, charts, modals, forms
        ├── pages/          # public, auth, patient, doctor, admin, shared
        ├── utils/          # validation, dates, format, filters, appointments, storage, csv
        ├── data/           # static website content (FAQ, features)
        ├── styles/         # variables, base, layout, components, pages, utilities
        └── test/           # test setup + helpers
```

## 8. Prerequisites

- **Node.js 18 or newer** (tested with Node 22) and npm
- Git
- A modern browser (Chrome recommended for DevTools)
- Optional: Postman, VS Code

## 9. Installation

```bash
git clone <your-repo-url> online-medical-system
cd online-medical-system
npm run install:all          # installs backend and frontend packages
```

## 10. Environment variables

Copy the example files (never commit the real `.env` files):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env      # optional in development
```

**backend/.env**

| Variable | Meaning | Default |
|---|---|---|
| `PORT` | API port | `5000` |
| `CLIENT_ORIGIN` | Allowed frontend URL(s) for CORS, comma separated | `http://localhost:5173` |
| `TOKEN_SECRET` | Secret used to sign login tokens — **set a long random value in production** | dev value |
| `TOKEN_TTL_HOURS` | How long a login lasts | `12` |
| `DATA_FILE` | Where the JSON data is saved | `./data-store/db.json` |
| `NODE_ENV` | `development` / `production` / `test` | `development` |

**frontend/.env**

| Variable | Meaning | Default |
|---|---|---|
| `VITE_API_URL` | Backend API base URL. Keep `/api` in development (Vite forwards it to port 5000). In production use the full URL, e.g. `https://oms-api.onrender.com/api` | `/api` |

## 11. Run the backend

```bash
cd backend
npm run dev        # auto-restarts on code changes (node --watch)   → http://localhost:5000/api/health
# or: npm start
npm run seed       # recreate fresh demo data (stop the server first)
```

## 12. Run the frontend

```bash
cd frontend
npm run dev        # → http://localhost:5173
```

## 13. Run both together

```bash
npm run dev        # from the project root (uses scripts/dev.js)
```

Open **http://localhost:5173**.

## 14. Demo accounts

These are **fictional demonstration accounts**. The login page also has one-click demo buttons.

| Role | Email | Password |
|---|---|---|
| Patient | `patient@example.com` | `Patient@123` |
| Doctor | `doctor@example.com` | `Doctor@123` |
| Admin | `admin@example.com` | `Admin@123` |

Other fictional patients and doctors use the same password for their role. Pending doctor applications (e.g. `harish.chandra@oms-demo.example`) cannot log in until an admin approves them. To undo all changes: **Admin → Settings → Reset demo data**, or `npm run seed`.

## 15. API documentation

Base URL: `http://localhost:5000/api`. All responses are JSON: `{ "success": true, "data": ..., "message": ... }` or `{ "success": false, "message": ..., "errors": { field: message } }`.
Protected routes need the header `Authorization: Bearer <token>` (from `/auth/login`).

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health` | public | Server status |
| GET | `/public/stats` | public | Home page numbers (calculated from data) |
| POST | `/contact` | public | Contact form |
| POST | `/auth/register` | public | Patient registration |
| POST | `/auth/register-doctor` | public | Doctor application (pending until approved) |
| POST | `/auth/login` | public | Returns token + user |
| POST | `/auth/logout` | logged in | Revokes the token |
| GET / PUT | `/auth/me` | logged in | Current user / update name & phone |
| POST | `/auth/change-password` | logged in | Change password |
| GET | `/doctors` | public | Search, filter (`specialty, city, minExperience, minRating, mode, maxFee, availableOn`), sort, paginate |
| GET | `/doctors/specialties` | public | Active specialties with doctor counts |
| GET | `/doctors/:id` | public | Doctor profile with reviews |
| GET | `/doctors/:id/availability?date=` | public | Time slots for a date |
| GET | `/appointments` | logged in | Own appointments (patient/doctor) or all (admin); filters `status, scope, search, date, from, to, sort` |
| GET | `/appointments/:id` | owner/admin | Details |
| POST | `/appointments` | patient | Book (checks slot, holidays, working hours, double booking) |
| PUT | `/appointments/:id` | owner/admin | Reschedule |
| PATCH | `/appointments/:id/status` | role rules | confirm / reject (reason required) / cancel / complete |
| DELETE | `/appointments/:id` | admin | Delete |
| POST / PUT | `/appointments/:id/notes[/:noteId]` | treating doctor | Consultation notes |
| GET | `/patients` | doctor (own patients) / admin | Patient list |
| GET / PUT | `/patients/:id` (`me` for self) | self / doctor / admin | Patient profile (admins do not receive health details) |
| GET / PUT | `/doctor/profile` | doctor | Own profile |
| GET / PUT | `/doctor/schedule` | doctor | Weekly hours, slot length, breaks |
| POST / PUT / DELETE | `/doctor/availability[/:id]` | doctor | Holidays & blocked time (overlaps rejected) |
| GET | `/doctor/stats` | doctor | Numbers for dashboard and analytics |
| GET / POST / DELETE | `/medical-records[/:id]` | patient / treating doctor | Records (upload is simulated) |
| GET | `/prescriptions` | patient / treating doctor | Prescription history |
| GET / POST / PUT / DELETE | `/reviews[/:id]` | patient / doctor (own) / admin | Reviews (only after completed visits); admin hide/unhide |
| GET | `/notifications` | logged in | List + unread count |
| PATCH | `/notifications/:id/read`, `/notifications/read-all` | logged in | Mark as read |
| DELETE | `/notifications/:id` | logged in | Delete |
| GET | `/announcements` | logged in | Published announcements for your role |
| GET / POST / PATCH | `/support/tickets[/:id]` | owner / admin | Support tickets |
| GET | `/admin/dashboard`, `/admin/reports?type=`, `/admin/activity` | admin | Statistics, reports, audit log |
| GET / POST / PUT / DELETE | `/admin/users[/:id]` | admin | Users (users with history cannot be deleted) |
| GET / PUT | `/admin/doctors[/:id]` | admin | Doctors |
| PATCH | `/admin/doctors/:id/verification` | admin | Approve / reject (reason required) |
| CRUD | `/admin/specialties` | admin | Specialties (in-use cannot be deleted) |
| CRUD | `/admin/announcements` | admin | Announcements (publishing sends notifications) |
| GET / PUT | `/admin/settings` | admin | Platform settings |
| POST | `/admin/reset-demo` | admin | Reset demo data |

**HTTP status codes used:** 200 OK, 201 Created, 400 validation error, 401 not logged in / expired, 403 wrong role, 404 not found, 409 conflict (slot taken, duplicate email, overlapping block), 413 body too large, 500 server error (safe message only).

**Postman:** import `docs/online-medical-system.postman_collection.json`. Run *Login as patient/doctor/admin* first — the token is saved automatically into the collection variable.

## 16. Syllabus map — where each topic is used

| Topic | Where to look |
|---|---|
| **HTML5 semantics** | `header/nav/main/section/article/aside/footer/address/figure` in layouts and pages; `fieldset/legend` in profile & registration forms; `dl/dt/dd` info lists; `index.html` meta tags |
| **Form attributes & input types** | `required, pattern, maxLength, min/max, autoComplete, autoFocus`; types `email, password, tel, date, time, number, search, checkbox, radio, file` |
| **Accessibility** | labels linked by `htmlFor`, `aria-invalid`, `aria-describedby`, `aria-current`, `aria-expanded`, roles for tabs/dialog/radiogroup, skip link, focus trap in `Modal`, sr-only chart tables |
| **CSS** | `styles/variables.css` (custom properties, dark theme), `layout.css` (Grid, Flexbox, `sticky/fixed/absolute/relative` positioning, breakpoints 1440/1200/1024/768/640/425/375/320), `base.css` (box-sizing, `@supports`, `@media print`, keyframes, reduced motion), `components.css` (transitions, hover/focus/active), CSS Modules in `cards/*.module.css` |
| **JS basics** | `let/const`, arrow functions, template literals, destructuring, spread/rest, modules — everywhere |
| **Array methods** | `utils/doctorFilters.js` (`filter`, `sort` comparators, `slice`), `utils/appointments.js` (`reduce`, `some`, `map`) |
| **Map & Set** | `uniqueSpecialties` (Set), `buildDoctorMap` (Map), `SPECIALTY_ICONS` (Map), favourites lookup |
| **Date** | `utils/dates.js` (calendar grid, week dates, .ics), `utils/format.js` (`Intl.DateTimeFormat`, `RelativeTimeFormat`) |
| **Promises, async/await, try/catch, Fetch** | `services/apiClient.js`, Redux thunks, page submit handlers |
| **JSON** | request bodies, `utils/storage.js`, backend data store |
| **Classes** | `ApiError` (frontend), `ErrorBoundary` |
| **DOM & events** | `useClickOutside`, keyboard handling in `Tabs`/`Modal`, file drag & drop in `FileUpload`, CSV download via `document.createElement('a')` |
| **localStorage / sessionStorage** | theme & preferences, favourites, login token ("remember me"), booking draft in sessionStorage |
| **React** | JSX, props, state, conditional & list rendering with keys, controlled forms, lifting state up (filters → results), component communication via callbacks |
| **Hooks** | `useState, useEffect (with cleanup), useMemo, useCallback, useRef, useContext, useId`; custom hooks in `hooks/index.js` and `hooks/useForm.js` |
| **Router** | `routes/AppRoutes.jsx` — nested layouts, route params (`/doctors/:id`), `Navigate` redirects, 404, `useSearchParams`, protected + role routes, lazy loading |
| **Redux Toolkit** | `features/*Slice.js`, `store/index.js` |
| **Error boundaries & code splitting** | `components/common/ErrorBoundary.jsx`, `React.lazy` + `Suspense`, `manualChunks` in `vite.config.js` |
| **Node.js** | `server.js`, `fs/promises`, `crypto`, `child_process` (`scripts/dev.js`), core `http` example in `backend/examples/` |
| **Express & middleware** | `backend/server.js` (middleware order), `backend/src/middleware.js`, `express.Router()` in `backend/src/routes.js` |

### Node.js event loop and non-blocking I/O (for the viva)

Node.js runs JavaScript on **one main thread**. Slow work such as reading files or network calls is handed to the system; Node does not wait. When the work finishes, its callback (or resolved promise) is placed in a queue, and the **event loop** runs it when the main thread is free.

In this project:
- `saveNow()` in `db.js` uses `fs.promises.writeFile` — saving data does not block other requests.
- `save()` **debounces** writes (`setTimeout`), so many quick changes cause one write.
- Try `npm run example:http` in `/backend`: a timer fires while the server is still waiting for requests — the event loop handles both.

## 17. Security & privacy

- Passwords hashed with **scrypt + salt**; tokens are **HMAC-signed** with an expiry; logout revokes the token.
- **Helmet** security headers, **CORS** limited to the frontend origin, 100 KB body limit.
- **Validation on the server** for every write route (`validate()` in `middleware.js`), plus HTML + JavaScript validation in the browser.
- **Sanitization middleware** strips HTML tags and blocks `__proto__` keys. React escapes output; no `dangerouslySetInnerHTML` is used.
- **Role checks on the backend** for every protected route — the frontend guards only improve the user experience.
- Doctors see only their own patients; administrators do not receive health details or medical records.
- Logs contain method, path, status and time only — **no bodies, passwords or medical data**.
- Generic login error ("Incorrect email or password"); 500 errors never show internals.
- CSV export escapes values to prevent spreadsheet formula injection.
- No medical data is stored in the browser.

## 18. Git workflow

Suggested branches for this project:

```
main ← development ← feature/backend-api
                    ← feature/frontend-foundation
                    ← feature/public-pages
                    ← feature/authentication
                    ← feature/patient-portal
                    ← feature/doctor-portal
                    ← feature/admin-portal
                    ← feature/testing
```

Build each feature on its own branch, merge it into `development` with `--no-ff` (so the merge stays visible in history), and merge `development` into `main` when it is stable. View the history with `git log --oneline --graph --all`.

## 19. Git commands — practical guide

```bash
git init                                  # start a repository
git status                                # what changed?
git add .                                 # stage all changes (or: git add path/to/file)
git commit -m "feat: add booking flow"    # save a snapshot
git log --oneline --graph --all           # see history and branches

git branch                                # list branches
git switch -c feature/reviews             # create + move to a new branch (old style: git checkout -b)
git switch development                    # move to another branch
git merge --no-ff feature/reviews         # merge a feature into development

git remote add origin https://github.com/<you>/online-medical-system.git
git push -u origin main                   # upload a branch
git pull                                  # download + merge new commits
git clone <url>                           # copy a repository

git revert <commit>                       # safe undo: makes a NEW commit that reverses one
git reset --soft HEAD~1                   # undo last commit, keep changes staged (local only)
git reset --hard HEAD~1                   # ⚠ delete last commit AND changes (never on shared branches)
```

**Resolving a merge conflict**
1. `git merge feature/x` reports `CONFLICT in src/file.js`.
2. Open the file. Git marks both versions:
   ```
   <<<<<<< HEAD
   your version
   =======
   their version
   >>>>>>> feature/x
   ```
3. Keep the correct code, delete the markers.
4. `git add src/file.js` then `git commit` to finish the merge.

**revert vs reset:** `revert` is safe for shared history (adds a new commit). `reset` rewrites history — use only on your own unpushed commits.

## 20. Testing

```bash
npm test                 # from the root: backend + frontend
cd backend && npm test   # 25 API tests (auth, validation, roles, booking, schedule, admin)
cd frontend && npm test  # 50 tests (utilities, API client, Redux slices, components, routes, forms)
```

What is tested (behaviour, not just "it renders"):
- Validation rules, doctor search/filter/sort, appointment status rules and statistics, CSV escaping, storage.
- API client: headers, query strings, field errors, retry on network failure, `auth:expired` on 401.
- Redux slices: loading/success/error, upsert after status change, logout reset.
- Components: DataTable sorting/pagination/empty/error, Tabs keyboard, Accordion, ConfirmDialog, RatingInput, Avatar fallback, DoctorCard, `useForm` duplicate-submit protection.
- Routes: guests redirected to login, patient blocked from admin, doctor blocked from patient pages, login validation and demo login.
- Backend: double booking (409), past dates, role restrictions, overlapping blocks, rejection reason required, dashboard numbers match data.

Manual checks performed: every page for all three roles at 1366, 768, 375 and 320px wide (no console errors, no failed API calls, no horizontal scrolling), plus browser walkthroughs of registration, booking, cancel, reschedule, review, doctor decline/confirm, schedule overlap, admin approval and CSV export.

## 21. Deployment

**Backend (Render, Railway or similar Node host)**
1. Create a new *Web Service* from the repository, root directory `backend`.
2. Build command `npm install`, start command `npm start`.
3. Environment variables: `NODE_ENV=production`, `TOKEN_SECRET=<long random text>`, `CLIENT_ORIGIN=https://<your-frontend-domain>`.
4. Note: free hosts may reset the disk, so the demo data returns to the seed state after a restart.

**Frontend (Vercel or Netlify)**
1. Import the repository, root directory `frontend`.
2. Build command `npm run build`, output directory `dist`.
3. Environment variable `VITE_API_URL=https://<your-backend-domain>/api`.
4. SPA routing is already configured (`vercel.json` and `public/_redirects`).

## 22. Screenshots

Add your screenshots to a `docs/screenshots/` folder and link them here, for example:

| Page | Screenshot |
|---|---|
| Home | `docs/screenshots/home.png` |
| Patient dashboard | `docs/screenshots/patient-dashboard.png` |
| Booking (time slots) | `docs/screenshots/booking.png` |
| Doctor schedule | `docs/screenshots/doctor-schedule.png` |
| Admin dashboard (dark) | `docs/screenshots/admin-dark.png` |
| Mobile | `docs/screenshots/mobile.png` |

## 23. Limitations

- **JSON file storage, not a database.** Data is kept in memory and saved to `backend/data-store/db.json`. It is fine for a demo but not for many users or real data.
- Logout revokes tokens in memory only; a server restart forgets revoked tokens (they still expire after `TOKEN_TTL_HOURS`).
- Emails, SMS, video calls, payments and file uploads are **simulated**. Uploads store only the file name and size.
- Forgot / reset password is simulated in the browser (no email is sent; demo passwords do not change).
- Language selection is a demonstration setting (English text only).
- Doctor photos use initials avatars (no real people's photos); the `image` field supports URLs with automatic fallback.
- Web fonts load from Google Fonts; without internet the app falls back to system fonts.

## 24. Medical disclaimer

This software is for **educational demonstration only**. It is not intended to provide medical advice, diagnosis, treatment, prescriptions or emergency services, and must not be used with real patient information. **In a medical emergency, contact your local emergency services immediately (112 in India).**

## 25. Future enhancements

- Real database (PostgreSQL or MongoDB) and file storage.
- Email/SMS reminders, real video consultations, online payments.
- Refresh tokens with httpOnly cookies, rate limiting and two-factor login.
- Real multi-language support (i18n) and a PWA/offline mode.
- End-to-end tests in CI (GitHub Actions) and Lighthouse accessibility checks.
