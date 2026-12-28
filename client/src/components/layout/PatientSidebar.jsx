import {
  LayoutDashboard,
  Calendar,
  Stethoscope,
  FileText,
  Pill,
  ClipboardList,
  Package,
  Truck,
  Bell,
  Bot,
  User,
} from 'lucide-react';
import PortalSidebar from './PortalSidebar';

const links = [
  { to: '/patient/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/patient/appointments', label: 'Appointments', icon: Calendar },
  { to: '/patient/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/patient/records', label: 'Medical Records', icon: FileText },
  { to: '/patient/prescriptions', label: 'Prescriptions', icon: ClipboardList },
  { to: '/patient/reports', label: 'Reports', icon: FileText },
  { to: '/patient/medicines', label: 'Medicines', icon: Pill },
  { to: '/patient/deliveries', label: 'Deliveries', icon: Truck },
  { to: '/patient/ai-assistant', label: 'AI Assistant', icon: Bot },
  { to: '/patient/notifications', label: 'Notifications', icon: Bell },
  { to: '/patient/profile', label: 'Profile', icon: User },
];

export default function PatientSidebar(props) {
  return <PortalSidebar title="Patient Portal" subtitle="MediAssist AI Care" links={links} {...props} />;
}
