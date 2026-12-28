import { Calendar, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from './ui/Button';
import Card from './ui/Card';

export default function DoctorCard({ doctor, onViewProfile, onBook }) {
  return (
    <Card className="flex h-full flex-col transition-shadow hover:shadow-md">
      <div className="flex gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-accent-600 text-lg font-bold text-white">
          {doctor.avatar}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-slate-900">{doctor.name}</h3>
          <p className="text-sm text-primary-700">{doctor.specialization}</p>
          <p className="text-sm text-slate-500">{doctor.department}</p>
          <p className="mt-1 text-xs text-slate-500">{doctor.experience} experience</p>
        </div>
      </div>
      <div className="mt-4 space-y-1 text-sm text-slate-600">
        <p className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-primary-500" />
          {doctor.availableDays.join(', ')}
        </p>
        <p className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-primary-500" />
          {doctor.availableTime}
        </p>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onViewProfile?.(doctor)}>
          View Profile
        </Button>
        {onBook ? (
          <Button size="sm" onClick={() => onBook(doctor)}>
            Book Appointment
          </Button>
        ) : (
          <Link to={`/login?redirect=/patient/appointments&doctor=${doctor.id}`}>
            <Button size="sm">Book Appointment</Button>
          </Link>
        )}
      </div>
    </Card>
  );
}
