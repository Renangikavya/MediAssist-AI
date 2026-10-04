import { Link } from 'react-router-dom';
import { HeartPulse, Mail, MapPin, Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="page-container grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 font-bold text-primary-800">
            <HeartPulse className="h-6 w-6 text-primary-600" />
            MediAssist AI
          </div>
          <p className="mt-3 text-sm text-slate-600">
            Connected hospital care — appointments, records, prescriptions, and AI-assisted guidance in one trusted portal.
          </p>
        </div>
        <div>
          <h4 className="font-semibold text-slate-900">Quick links</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/doctors" className="hover:text-primary-700">Find a Doctor</Link></li>
            <li><Link to="/departments" className="hover:text-primary-700">Departments</Link></li>
            <li><Link to="/services" className="hover:text-primary-700">Services</Link></li>
            <li><Link to="/about" className="hover:text-primary-700">About</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-slate-900">Portals</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/login?role=patient" className="hover:text-primary-700">Patient portal</Link></li>
            <li><Link to="/login?role=doctor" className="hover:text-primary-700">Doctor portal</Link></li>
            <li><Link to="/login?role=admin" className="hover:text-primary-700">Admin portal</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-slate-900">Contact</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li className="flex items-center gap-2"><Phone className="h-4 w-4" /> 1800-123-4567</li>
            <li className="flex items-center gap-2"><Mail className="h-4 w-4" /> care@mediassist.ai</li>
            <li className="flex items-start gap-2"><MapPin className="h-4 w-4 shrink-0" /> MediAssist Health Campus, Hyderabad</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-500">
        © 2026 MediAssist AI · <Link to="/about" className="hover:underline">Privacy</Link> · <Link to="/about" className="hover:underline">Terms</Link>
      </div>
    </footer>
  );
}
