import {
  LayoutDashboard,
  Users,
  Stethoscope,
  Building2,
  Calendar,
  FileText,
  Pill,
  Truck,
  Bell,
  ScrollText,
} from 'lucide-react';
import PortalSidebar from './PortalSidebar';

const links = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/patients', label: 'Patients', icon: Users },
  { to: '/admin/doctors', label: 'Doctors', icon: Stethoscope },
  { to: '/admin/departments', label: 'Departments', icon: Building2 },
  { to: '/admin/appointments', label: 'Appointments', icon: Calendar },
  { to: '/admin/reports', label: 'Reports', icon: FileText },
  { to: '/admin/medicines', label: 'Medicines', icon: Pill },
  { to: '/admin/deliveries', label: 'Deliveries', icon: Truck },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
];

export default function AdminSidebar(props) {
  return <PortalSidebar title="Admin Portal" subtitle="Hospital operations" links={links} {...props} />;
}
