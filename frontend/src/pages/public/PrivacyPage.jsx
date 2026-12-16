import { LegalPage } from './LegalPages.jsx';

const SECTIONS = [
  ['1. What we collect', ['Account details: name, email, phone number.', 'Appointment details you enter, such as the reason for a visit.', 'Optional health information you add to your profile (demo data only).']],
  ['2. How we use it', ['To book and manage appointments.', 'To send in-app notifications about your appointments.', 'To let doctors you booked see the details they need for the consultation.']],
  ['3. Who can see your information', ['You can see and edit your own profile.', 'Doctors can see patients who booked with them.', 'Administrators manage accounts but cannot open medical records.']],
  ['4. Browser storage', 'We store your theme, preferences, favourite doctor IDs and your login token in your browser. Booking progress is kept in session storage and removed when the tab closes. We do not store medical details in the browser.'],
  ['5. Security', 'Passwords are hashed on the server, all input is validated and cleaned, and every request checks your role. This is still a student project and must not be used for real health data.'],
  ['6. Your choices', 'You can update your profile, change notification preferences, or ask support to deactivate your account.'],
  ['7. Contact', 'Questions? Use the Contact page.'],
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy policy" sections={SECTIONS} />;
}
