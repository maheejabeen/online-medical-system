// Static website content (fictional / demonstration).
import { Search, CalendarCheck, Video, ShieldCheck, Clock, FileText, Bell, HeartHandshake, Users, Smartphone } from 'lucide-react';

export const HOW_IT_WORKS = [
  { icon: Search, title: 'Find the right doctor', text: 'Search by name, specialty, city, fee or rating, and read verified profiles.' },
  { icon: CalendarCheck, title: 'Pick a time that suits you', text: 'See real free slots and book in a few steps. No phone calls needed.' },
  { icon: Video, title: 'Consult your way', text: 'Visit the clinic, or choose a video or phone consultation when offered.' },
  { icon: FileText, title: 'Keep everything in one place', text: 'Your appointments, records and prescriptions stay organised in your portal.' },
];

export const FEATURES = [
  { icon: Clock, title: 'Live availability', text: 'Slots update as soon as someone books, so double booking is prevented.' },
  { icon: Bell, title: 'Reminders & updates', text: 'Get notified when a doctor confirms, reschedules or cancels.' },
  { icon: ShieldCheck, title: 'Role-based privacy', text: 'Patients, doctors and admins only see what their role allows.' },
  { icon: HeartHandshake, title: 'Verified doctors', text: 'Every doctor profile is reviewed by an administrator before it goes live.' },
  { icon: Smartphone, title: 'Works on any device', text: 'A responsive design for phones, tablets and desktops.' },
  { icon: Users, title: 'Made for everyone', text: 'Clear language, keyboard support and a comfortable reading experience.' },
];

// Clearly labelled as demonstration content
export const TESTIMONIALS = [
  { name: 'Sample patient A', role: 'Demo testimonial', text: 'Booking took less than two minutes and the reminder made sure I did not forget.' },
  { name: 'Sample patient B', role: 'Demo testimonial', text: 'I liked seeing the doctor\'s free times before booking. Very clear and calm design.' },
  { name: 'Sample doctor C', role: 'Demo testimonial', text: 'Managing my weekly hours and holidays in one place saves me a lot of time.' },
];

export const FAQS = [
  { category: 'Appointments', question: 'How do I book an appointment?', answer: 'Log in as a patient, open "Book Appointment", choose a doctor, consultation type, date and a free time, add your reason and confirm. You will get a reference number.' },
  { category: 'Appointments', question: 'Can I reschedule or cancel?', answer: 'Yes. Open the appointment and choose "Reschedule" or "Cancel". Pending and confirmed appointments that are not in the past can be changed. A reschedule needs the doctor to confirm again.' },
  { category: 'Appointments', question: 'Why are some time slots crossed out?', answer: 'Those times are already booked, have passed, or the doctor has blocked them. The system does not allow double booking.' },
  { category: 'Account', question: 'Is this a real medical service?', answer: 'No. This is an academic demonstration project. All doctors, patients and medical data are fictional. Do not use it for real medical decisions.' },
  { category: 'Account', question: 'I forgot my password. What can I do?', answer: 'Use "Forgot password" on the login page. In this demo, the reset link is shown on screen instead of being emailed.' },
  { category: 'Account', question: 'How do doctors join the platform?', answer: 'Doctors apply from the Register page. An administrator reviews the application and approves or rejects it with a reason.' },
  { category: 'Privacy', question: 'Who can see my medical records?', answer: 'You, and doctors you have an appointment with. Administrators manage accounts but cannot open medical records.' },
  { category: 'Privacy', question: 'What is saved in my browser?', answer: 'Only your theme, preferences, favourite doctor IDs and your login token. Booking progress is kept in session storage and is removed when you close the tab. No medical details are stored in the browser.' },
  { category: 'Consultations', question: 'What consultation types are available?', answer: 'In-person, video call and phone call — depending on what each doctor offers. Video and phone calls are simulated in this demo.' },
  { category: 'Consultations', question: 'What should I do in an emergency?', answer: 'Do not use this website. Call your local emergency number (112 in India) or go to the nearest hospital.' },
];

export const TEAM = [
  { name: 'Project Developer', role: 'Frontend & backend development' },
  { name: 'Faculty Guide', role: 'Academic supervision' },
  { name: 'Design Reviewer', role: 'UI/UX feedback' },
  { name: 'QA Volunteer', role: 'Testing & accessibility checks' },
];
