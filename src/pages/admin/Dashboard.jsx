import Card from '../../components/ui/Card';
import { patients } from '../../data/patients';
import { doctors } from '../../data/doctors';
import { appointments } from '../../data/appointments';
import { reports } from '../../data/reports';
import { deliveries } from '../../data/deliveries';

export default function AdminDashboard() {
  const stats = [
    { label: 'Total Patients', value: patients.length },
    { label: 'Total Doctors', value: doctors.length },
    { label: "Today's Appointments", value: appointments.filter((a) => a.type === 'today').length },
    { label: 'Pending Reports', value: reports.filter((r) => r.status === 'processing' || r.status === 'uploaded').length },
    { label: 'Medicine Requests', value: 4 },
    { label: 'Pending Deliveries', value: deliveries.filter((d) => d.status !== 'delivered').length },
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Admin dashboard</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <p className="text-sm text-slate-500">{s.label}</p>
            <p className="mt-1 text-3xl font-bold text-primary-700">{s.value}</p>
          </Card>
        ))}
      </div>
      <Card>
        <h3 className="font-semibold">Operations overview</h3>
        <p className="mt-2 text-sm text-slate-600">
          Monitor appointments, report verification, medicine stock, and delivery workflows from the sidebar modules.
        </p>
      </Card>
    </div>
  );
}
