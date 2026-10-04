import { useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { doctors } from '../../data/doctors';
import { departments } from '../../data/departments';
import DoctorCard from '../../components/DoctorCard';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';

export default function Doctors() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { role } = useAuth();
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState(params.get('department') || '');
  const [specialization, setSpecialization] = useState('');
  const [availability, setAvailability] = useState('');
  const [profile, setProfile] = useState(null);

  const specs = useMemo(() => [...new Set(doctors.map((d) => d.specialization))], []);

  const filtered = doctors.filter((d) => {
    if (department && d.departmentId !== department) return false;
    if (specialization && d.specialization !== specialization) return false;
    if (availability === 'today' && !d.availableDays.includes('Thu')) return false;
    if (search && !d.name.toLowerCase().includes(search.toLowerCase())) return false;
    return d.status === 'active';
  });

  const book = (doc) => {
    if (role === 'patient') navigate('/patient/appointments', { state: { doctorId: doc.id } });
    else navigate(`/login?redirect=/patient/appointments&doctor=${doc.id}`);
  };

  return (
    <div className="page-container py-12">
      <h1 className="text-3xl font-bold text-slate-900">Find the Right Doctor</h1>
      <div className="mt-8 grid gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:grid-cols-4">
        <Select
          label="Department"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          options={[{ value: '', label: 'All departments' }, ...departments.map((d) => ({ value: d.id, label: d.name }))]}
        />
        <Select
          label="Specialization"
          value={specialization}
          onChange={(e) => setSpecialization(e.target.value)}
          options={[{ value: '', label: 'All' }, ...specs.map((s) => ({ value: s, label: s }))]}
        />
        <Select
          label="Availability"
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          options={[
            { value: '', label: 'Any' },
            { value: 'today', label: 'Available this week' },
          ]}
        />
        <Input label="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Doctor name" />
      </div>
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((doc) => (
          <DoctorCard key={doc.id} doctor={doc} onViewProfile={setProfile} onBook={book} />
        ))}
      </div>
      {filtered.length === 0 && <p className="py-12 text-center text-slate-500">No doctors match your filters.</p>}

      <Modal open={!!profile} onClose={() => setProfile(null)} title={profile?.name} size="lg">
        {profile && (
          <div className="space-y-4 text-sm text-slate-600">
            <p><strong>Specialization:</strong> {profile.specialization}</p>
            <p><strong>Experience:</strong> {profile.experience}</p>
            <p><strong>Education:</strong> {profile.education}</p>
            <p><strong>About:</strong> {profile.about}</p>
            <p><strong>Consultation:</strong> {profile.availableDays.join(', ')} · {profile.availableTime}</p>
            <div>
              <p className="font-medium text-slate-800">Sample appointment slots</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {profile.slots.map((s) => (
                  <span key={s} className="rounded-lg bg-slate-100 px-2 py-1 text-xs">{s}</span>
                ))}
              </div>
            </div>
            <Button onClick={() => { book(profile); setProfile(null); }}>Book Appointment</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
