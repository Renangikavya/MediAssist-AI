import { Calendar, FileText, Pill, Bot, Truck, Stethoscope } from 'lucide-react';
import Card from '../../components/ui/Card';

const services = [
  { icon: Calendar, title: 'Online appointments', desc: 'Book, reschedule, or cancel visits with confirmation IDs.' },
  { icon: FileText, title: 'Digital medical records', desc: 'Timeline view of consultations, tests, and prescriptions.' },
  { icon: Pill, title: 'Prescription reminders', desc: 'Medicine schedules generated from doctor-issued prescriptions only.' },
  { icon: FileText, title: 'Report access', desc: 'View and download lab and imaging reports when available.' },
  { icon: Truck, title: 'Home delivery', desc: 'Track medicine refills and physical report deliveries.' },
  { icon: Bot, title: 'MediAssist AI', desc: 'Informational assistance — not a substitute for medical advice.' },
  { icon: Stethoscope, title: 'Specialist care', desc: 'Multi-department hospital services under one portal.' },
];

export default function Services() {
  return (
    <div className="page-container py-12">
      <h1 className="text-3xl font-bold text-slate-900">Hospital services</h1>
      <p className="mt-2 text-slate-600">Comprehensive care pathways supported by the MediAssist AI platform.</p>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => (
          <Card key={s.title} className="flex flex-col">
            <s.icon className="h-8 w-8 text-primary-600" />
            <h2 className="mt-4 font-semibold text-slate-900">{s.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{s.desc}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
