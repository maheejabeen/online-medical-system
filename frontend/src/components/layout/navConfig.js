// Sidebar navigation for each role (one data structure, one Sidebar component).
import {
  LayoutDashboard, CalendarDays, CalendarPlus, History, Heart, FileText, Pill, User, HeartPulse, Star, Bell, Settings, LifeBuoy,
  Search, ClipboardList, CalendarClock, Clock, Users, NotebookPen, BarChart3, UserCheck, Stethoscope, Shapes, Megaphone, Ticket, Activity, ShieldCheck, UserCog,
} from 'lucide-react';

export const NAV = {
  patient: [
    { group: 'Overview', items: [
      { to: '/patient/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/patient/doctors', label: 'Find Doctors', icon: Search },
      { to: '/patient/book', label: 'Book Appointment', icon: CalendarPlus },
    ] },
    { group: 'Appointments', items: [
      { to: '/patient/appointments', label: 'My Appointments', icon: CalendarDays, badgeKey: 'pending' },
      { to: '/patient/history', label: 'History', icon: History },
      { to: '/patient/favorites', label: 'Favourite Doctors', icon: Heart },
    ] },
    { group: 'Health', items: [
      { to: '/patient/records', label: 'Medical Records', icon: FileText },
      { to: '/patient/prescriptions', label: 'Prescriptions', icon: Pill },
      { to: '/patient/health', label: 'Health Information', icon: HeartPulse },
      { to: '/patient/reviews', label: 'Reviews & Ratings', icon: Star },
    ] },
    { group: 'Account', items: [
      { to: '/patient/notifications', label: 'Notifications', icon: Bell, badgeKey: 'unread' },
      { to: '/patient/profile', label: 'Profile', icon: User },
      { to: '/patient/settings', label: 'Settings', icon: Settings },
      { to: '/patient/support', label: 'Help & Support', icon: LifeBuoy },
    ] },
  ],
  doctor: [
    { group: 'Overview', items: [
      { to: '/doctor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/doctor/analytics', label: 'Analytics', icon: BarChart3 },
    ] },
    { group: 'Appointments', items: [
      { to: '/doctor/appointments', label: 'Appointments', icon: CalendarDays },
      { to: '/doctor/requests', label: 'Requests', icon: ClipboardList, badgeKey: 'pending' },
      { to: '/doctor/notes', label: 'Consultation Notes', icon: NotebookPen },
    ] },
    { group: 'Practice', items: [
      { to: '/doctor/schedule', label: 'Schedule', icon: CalendarClock },
      { to: '/doctor/availability', label: 'Availability', icon: Clock },
      { to: '/doctor/patients', label: 'Patients', icon: Users },
      { to: '/doctor/reviews', label: 'Reviews', icon: Star },
    ] },
    { group: 'Account', items: [
      { to: '/doctor/notifications', label: 'Notifications', icon: Bell, badgeKey: 'unread' },
      { to: '/doctor/profile', label: 'Profile', icon: User },
      { to: '/doctor/settings', label: 'Settings', icon: Settings },
      { to: '/doctor/support', label: 'Help & Support', icon: LifeBuoy },
    ] },
  ],
  admin: [
    { group: 'Overview', items: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
      { to: '/admin/activity', label: 'Audit Activity', icon: Activity },
    ] },
    { group: 'People', items: [
      { to: '/admin/users', label: 'User Management', icon: UserCog },
      { to: '/admin/doctors', label: 'Doctor Management', icon: Stethoscope },
      { to: '/admin/verification', label: 'Doctor Verification', icon: UserCheck, badgeKey: 'pendingApprovals' },
      { to: '/admin/patients', label: 'Patient Management', icon: Users },
    ] },
    { group: 'Platform', items: [
      { to: '/admin/appointments', label: 'Appointments', icon: CalendarDays },
      { to: '/admin/specialties', label: 'Specialties', icon: Shapes },
      { to: '/admin/reviews', label: 'Reviews', icon: Star },
      { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
      { to: '/admin/support', label: 'Support Tickets', icon: Ticket },
    ] },
    { group: 'Account', items: [
      { to: '/admin/notifications', label: 'Notifications', icon: Bell, badgeKey: 'unread' },
      { to: '/admin/profile', label: 'Admin Profile', icon: ShieldCheck },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ] },
  ],
};

// Where the top-bar search sends each role
export const SEARCH_TARGET = {
  patient: { path: '/patient/doctors', placeholder: 'Search doctors or specialties…' },
  doctor: { path: '/doctor/patients', placeholder: 'Search your patients…' },
  admin: { path: '/admin/users', placeholder: 'Search users by name or email…' },
};

export const PUBLIC_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/doctors', label: 'Find Doctors' },
  { to: '/specialties', label: 'Specialties' },
  { to: '/about', label: 'About' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];
