import { LayoutDashboard, Calendar, Users, ClipboardList, FileText, User } from 'lucide-react';
import PortalSidebar from './PortalSidebar';

const links = [
  { to: '/doctor/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/doctor/appointments', label: 'Appointments', icon: Calendar },
  { to: '/doctor/patients', label: 'Patients', icon: Users },
  { to: '/doctor/prescriptions', label: 'Prescriptions', icon: ClipboardList },
  { to: '/doctor/reports', label: 'Reports', icon: FileText },
  { to: '/doctor/profile', label: 'Profile', icon: User },
];

export default function DoctorSidebar(props) {
  return <PortalSidebar title="Doctor Portal" subtitle="Clinical workspace" links={links} {...props} />;
}
