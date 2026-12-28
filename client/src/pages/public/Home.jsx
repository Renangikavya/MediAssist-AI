import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  FileText,
  Pill,
  Stethoscope,
  Bot,
  ClipboardList,
  Heart,
  UserCircle,
  ArrowRight,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { fetchDepartments } from '../../services/catalogService';

const quickServices = [
  { icon: Stethoscope, label: 'Find a Doctor', to: '/doctors' },
  { icon: Calendar, label: 'Book Appointment', to: '/login?redirect=/patient/appointments' },
  { icon: FileText, label: 'Medical Records', to: '/login?role=patient' },
  { icon: ClipboardList, label: 'Prescriptions', to: '/login?role=patient' },
  { icon: FileText, label: 'Medical Reports', to: '/login?role=patient' },
  { icon: Bot, label: 'AI Assistant', to: '/login?role=patient' },
];

const whyItems = [
  'Easy Online Appointments',
  'Personalized Patient ID',
  'Digital Medical Records',
  'Prescription-Based Medicine Reminders',
  'Digital Report Access',
  'AI Healthcare Assistance',
];

const steps = ['Book', 'Consult', 'Receive Prescription', 'Access Reports', 'Get AI Assistance', 'Manage Follow-up Care'];

export default function Home() {
  const [departments, setDepartments] = useState([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [departmentError, setDepartmentError] = useState('');

  useEffect(() => {
    let active = true;
    fetchDepartments()
      .then((items) => { if (active) setDepartments(items); })
      .catch(() => { if (active) setDepartmentError('Department information is temporarily unavailable.'); })
      .finally(() => { if (active) setDepartmentsLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-50 via-white to-accent-50">
        <div className="page-container grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary-600">MediAssist AI Hospital Network</p>
            <h1 className="mt-3 text-4xl font-bold leading-tight text-slate-900 sm:text-5xl">
              Your Healthcare, Connected and Simplified
            </h1>
            <p className="mt-5 text-lg text-slate-600">
              Book appointments, manage prescriptions, access medical reports and receive personalized healthcare assistance in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login?redirect=/patient/appointments">
                <Button size="lg">Book an Appointment</Button>
              </Link>
              <Link to="/login?role=patient&redirect=/patient/ai-assistant">
                <Button variant="secondary" size="lg">
                  Talk to MediAssist AI
                </Button>
              </Link>
            </div>
          </div>
          <div className="relative">
            <div className="rounded-3xl bg-white p-8 shadow-card ring-1 ring-primary-100">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-600 text-white">
                  <Heart className="h-7 w-7" />
                </div>
                <div>
                  <p className="font-semibold text-slate-900">Care that feels close to home</p>
                  <p className="text-sm text-slate-500">Trusted specialists · Digital records · 24/7 guidance</p>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-4">
                {departments.slice(0, 4).map((department) => (
                  <div key={department.id} className="rounded-xl bg-slate-50 p-4 text-center text-sm font-medium text-slate-700">
                    {department.name}
                  </div>
                ))}
              </div>
              <p className="mt-6 text-center text-xs text-slate-400">Department names load from the live catalog.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="page-container py-16">
        <h2 className="text-center text-2xl font-bold text-slate-900">Quick services</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickServices.map((s) => (
            <Link key={s.label} to={s.to}>
              <Card className="flex items-center gap-4 transition hover:border-primary-200 hover:shadow-md">
                <s.icon className="h-8 w-8 text-primary-600" />
                <span className="font-medium text-slate-800">{s.label}</span>
                <ArrowRight className="ml-auto h-4 w-4 text-slate-300" />
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="page-container">
          <h2 className="text-2xl font-bold text-slate-900">Why MediAssist AI?</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {whyItems.map((item) => (
              <div key={item} className="flex items-start gap-3 rounded-xl border border-slate-100 p-4">
                <UserCircle className="mt-0.5 h-5 w-5 shrink-0 text-accent-600" />
                <p className="text-slate-700">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="page-container py-16">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold text-slate-900">Popular departments</h2>
          <Link to="/departments" className="text-sm font-medium text-primary-700 hover:underline">
            View all
          </Link>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {departments.slice(0, 6).map((d) => (
            <Card key={d.id}>
              <h3 className="font-semibold text-primary-800">{d.name}</h3>
              <p className="mt-2 text-sm text-slate-600 line-clamp-2">{d.description}</p>
              <Link to={`/doctors?department=${d.id}`} className="mt-4 inline-block text-sm font-medium text-primary-700 hover:underline">
                View doctors
              </Link>
            </Card>
          ))}
        </div>
        {departmentsLoading && <p role="status" className="mt-4 text-sm text-slate-500">Loading departments...</p>}
        {departmentError && <p role="status" className="mt-4 text-sm text-slate-500">{departmentError}</p>}
      </section>

      <section className="bg-primary-900 py-16 text-white">
        <div className="page-container">
          <h2 className="text-2xl font-bold">How MediAssist AI Works</h2>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-600 font-bold">
                  {i + 1}
                </span>
                <div>
                  <p className="font-semibold">{step}</p>
                  <p className="mt-1 text-sm text-primary-200">Seamless steps from booking to follow-up care.</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="page-container py-16 text-center">
        <h2 className="text-2xl font-bold text-slate-900">Ready to experience connected care?</h2>
        <p className="mx-auto mt-3 max-w-xl text-slate-600">Register for your MediAssist Patient ID or sign in to manage your health journey.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/register">
            <Button size="lg">Create Patient Account</Button>
          </Link>
          <Link to="/contact">
            <Button variant="secondary" size="lg">
              Contact Us
            </Button>
          </Link>
        </div>
      </section>
    </>
  );
}
