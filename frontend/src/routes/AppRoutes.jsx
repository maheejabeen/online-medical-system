// All application routes. Pages are lazy-loaded (code splitting):
// each page becomes its own JavaScript file, loaded only when visited.
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { PublicLayout } from '../components/layout/PublicLayout.jsx';
import { DashboardLayout } from '../components/layout/DashboardLayout.jsx';
import { ProtectedRoute, RoleRoute, GuestRoute } from './ProtectedRoute.jsx';
import { PageLoader } from '../components/ui/index.js';

// ---------- Public ----------
const Home = lazy(() => import('../pages/public/HomePage.jsx'));
const About = lazy(() => import('../pages/public/AboutPage.jsx'));
const FindDoctors = lazy(() => import('../pages/public/FindDoctorsPage.jsx'));
const DoctorDetails = lazy(() => import('../pages/public/DoctorDetailsPage.jsx'));
const Specialties = lazy(() => import('../pages/public/SpecialtiesPage.jsx'));
const Contact = lazy(() => import('../pages/public/ContactPage.jsx'));
const Faq = lazy(() => import('../pages/public/FaqPage.jsx'));
const Privacy = lazy(() => import('../pages/public/PrivacyPage.jsx'));
const Terms = lazy(() => import('../pages/public/TermsPage.jsx'));
const Unauthorized = lazy(() => import('../pages/public/UnauthorizedPage.jsx'));
const NotFound = lazy(() => import('../pages/public/NotFoundPage.jsx'));

// ---------- Auth ----------
const Login = lazy(() => import('../pages/auth/LoginPage.jsx'));
const Register = lazy(() => import('../pages/auth/RegisterPage.jsx'));
const ForgotPassword = lazy(() => import('../pages/auth/ForgotPasswordPage.jsx'));
const ResetPassword = lazy(() => import('../pages/auth/ResetPasswordPage.jsx'));

// ---------- Shared portal pages ----------
const Notifications = lazy(() => import('../pages/shared/NotificationsPage.jsx'));
const Settings = lazy(() => import('../pages/shared/SettingsPage.jsx'));
const Support = lazy(() => import('../pages/shared/SupportPage.jsx'));
const AppointmentDetails = lazy(() => import('../pages/shared/AppointmentDetailsPage.jsx'));
const PatientDetails = lazy(() => import('../pages/shared/PatientDetailsPage.jsx'));

// ---------- Patient ----------
const PatientDashboard = lazy(() => import('../pages/patient/PatientDashboard.jsx'));
const MyAppointments = lazy(() => import('../pages/patient/MyAppointmentsPage.jsx'));
const BookAppointment = lazy(() => import('../pages/patient/BookAppointmentPage.jsx'));
const AppointmentHistory = lazy(() => import('../pages/patient/AppointmentHistoryPage.jsx'));
const Favorites = lazy(() => import('../pages/patient/FavoritesPage.jsx'));
const MedicalRecords = lazy(() => import('../pages/patient/MedicalRecordsPage.jsx'));
const Prescriptions = lazy(() => import('../pages/patient/PrescriptionsPage.jsx'));
const PatientProfile = lazy(() => import('../pages/patient/PatientProfilePage.jsx'));
const HealthInfo = lazy(() => import('../pages/patient/HealthInfoPage.jsx'));
const PatientReviews = lazy(() => import('../pages/patient/ReviewsPage.jsx'));

// ---------- Doctor ----------
const DoctorDashboard = lazy(() => import('../pages/doctor/DoctorDashboard.jsx'));
const DoctorAppointments = lazy(() => import('../pages/doctor/DoctorAppointmentsPage.jsx'));
const AppointmentRequests = lazy(() => import('../pages/doctor/AppointmentRequestsPage.jsx'));
const Schedule = lazy(() => import('../pages/doctor/SchedulePage.jsx'));
const Availability = lazy(() => import('../pages/doctor/AvailabilityPage.jsx'));
const PatientList = lazy(() => import('../pages/doctor/PatientListPage.jsx'));
const ConsultationNotes = lazy(() => import('../pages/doctor/ConsultationNotesPage.jsx'));
const DoctorProfile = lazy(() => import('../pages/doctor/DoctorProfilePage.jsx'));
const DoctorReviews = lazy(() => import('../pages/doctor/DoctorReviewsPage.jsx'));
const DoctorAnalytics = lazy(() => import('../pages/doctor/DoctorAnalyticsPage.jsx'));

// ---------- Admin ----------
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard.jsx'));
const UserManagement = lazy(() => import('../pages/admin/UserManagementPage.jsx'));
const DoctorManagement = lazy(() => import('../pages/admin/DoctorManagementPage.jsx'));
const DoctorVerification = lazy(() => import('../pages/admin/DoctorVerificationPage.jsx'));
const PatientManagement = lazy(() => import('../pages/admin/PatientManagementPage.jsx'));
const AppointmentManagement = lazy(() => import('../pages/admin/AppointmentManagementPage.jsx'));
const SpecialtyManagement = lazy(() => import('../pages/admin/SpecialtyManagementPage.jsx'));
const ReviewsManagement = lazy(() => import('../pages/admin/ReviewsManagementPage.jsx'));
const Reports = lazy(() => import('../pages/admin/ReportsPage.jsx'));
const Announcements = lazy(() => import('../pages/admin/AnnouncementsPage.jsx'));
const SupportTickets = lazy(() => import('../pages/admin/SupportTicketsPage.jsx'));
const AuditActivity = lazy(() => import('../pages/admin/AuditActivityPage.jsx'));
const AdminSettings = lazy(() => import('../pages/admin/AdminSettingsPage.jsx'));
const AdminProfile = lazy(() => import('../pages/admin/AdminProfilePage.jsx'));

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public website */}
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="doctors" element={<FindDoctors />} />
          <Route path="doctors/:id" element={<DoctorDetails />} />
          <Route path="specialties" element={<Specialties />} />
          <Route path="contact" element={<Contact />} />
          <Route path="faq" element={<Faq />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="terms" element={<Terms />} />
          <Route path="unauthorized" element={<Unauthorized />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Auth pages (guests only) */}
        <Route element={<GuestRoute />}>
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
        </Route>

        {/* Patient portal */}
        <Route path="patient" element={<ProtectedRoute><RoleRoute allow={['patient']}><DashboardLayout role="patient" /></RoleRoute></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<PatientDashboard />} />
          <Route path="doctors" element={<FindDoctors embedded />} />
          <Route path="book" element={<BookAppointment />} />
          <Route path="appointments" element={<MyAppointments />} />
          <Route path="appointments/:id" element={<AppointmentDetails role="patient" />} />
          <Route path="history" element={<AppointmentHistory />} />
          <Route path="favorites" element={<Favorites />} />
          <Route path="records" element={<MedicalRecords />} />
          <Route path="prescriptions" element={<Prescriptions />} />
          <Route path="profile" element={<PatientProfile />} />
          <Route path="health" element={<HealthInfo />} />
          <Route path="reviews" element={<PatientReviews />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
          <Route path="support" element={<Support />} />
          <Route path="*" element={<NotFound inPortal />} />
        </Route>

        {/* Doctor portal */}
        <Route path="doctor" element={<ProtectedRoute><RoleRoute allow={['doctor']}><DashboardLayout role="doctor" /></RoleRoute></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DoctorDashboard />} />
          <Route path="appointments" element={<DoctorAppointments />} />
          <Route path="appointments/:id" element={<AppointmentDetails role="doctor" />} />
          <Route path="requests" element={<AppointmentRequests />} />
          <Route path="schedule" element={<Schedule />} />
          <Route path="availability" element={<Availability />} />
          <Route path="patients" element={<PatientList />} />
          <Route path="patients/:id" element={<PatientDetails role="doctor" />} />
          <Route path="notes" element={<ConsultationNotes />} />
          <Route path="profile" element={<DoctorProfile />} />
          <Route path="reviews" element={<DoctorReviews />} />
          <Route path="analytics" element={<DoctorAnalytics />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
          <Route path="support" element={<Support />} />
          <Route path="*" element={<NotFound inPortal />} />
        </Route>

        {/* Admin portal */}
        <Route path="admin" element={<ProtectedRoute><RoleRoute allow={['admin']}><DashboardLayout role="admin" /></RoleRoute></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="doctors" element={<DoctorManagement />} />
          <Route path="verification" element={<DoctorVerification />} />
          <Route path="patients" element={<PatientManagement />} />
          <Route path="patients/:id" element={<PatientDetails role="admin" />} />
          <Route path="appointments" element={<AppointmentManagement />} />
          <Route path="appointments/:id" element={<AppointmentDetails role="admin" />} />
          <Route path="specialties" element={<SpecialtyManagement />} />
          <Route path="reviews" element={<ReviewsManagement />} />
          <Route path="reports" element={<Reports />} />
          <Route path="announcements" element={<Announcements />} />
          <Route path="support" element={<SupportTickets />} />
          <Route path="activity" element={<AuditActivity />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="profile" element={<AdminProfile />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="*" element={<NotFound inPortal />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
