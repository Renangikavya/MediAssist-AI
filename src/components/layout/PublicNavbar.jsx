import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, HeartPulse } from 'lucide-react';
import Button from '../ui/Button';

const links = [
  { to: '/', label: 'Home' },
  { to: '/doctors', label: 'Doctors' },
  { to: '/departments', label: 'Departments' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function PublicNavbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur">
      <div className="page-container flex h-16 items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 font-bold text-primary-800">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white">
            <HeartPulse className="h-5 w-5" />
          </span>
          MediAssist AI
        </Link>
        <nav className="hidden items-center gap-6 lg:flex">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `text-sm font-medium ${isActive ? 'text-primary-700' : 'text-slate-600 hover:text-primary-700'}`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <Link to="/login">
            <Button variant="ghost" size="sm">
              Login
            </Button>
          </Link>
          <Link to="/register">
            <Button variant="secondary" size="sm">
              Register
            </Button>
          </Link>
          <Link to="/login?redirect=/patient/appointments">
            <Button size="sm">Book Appointment</Button>
          </Link>
        </div>
        <button type="button" className="rounded-lg p-2 lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="border-t border-slate-100 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-2">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                {l.label}
              </NavLink>
            ))}
            <Link to="/login" onClick={() => setOpen(false)}>
              <Button variant="secondary" className="w-full">
                Login
              </Button>
            </Link>
            <Link to="/register" onClick={() => setOpen(false)}>
              <Button className="w-full">Register</Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
