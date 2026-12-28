import Card from '../../components/ui/Card';
import { useCareData } from '../../context/CareDataContext';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

export default function AdminDashboard() {
  const { adminDashboardCounts, careLoading, careError } = useCareData();
  const counts = adminDashboardCounts || {};
  const stats = [
    { label: 'Total Patients', value: counts.patients ?? 0 },
    { label: 'Total Doctors', value: counts.doctors ?? 0 },
    { label: "Today's Appointments", value: counts.appointmentsToday ?? 0 },
    { label: 'Pending Reports', value: counts.pendingReports ?? 0 },
    { label: 'Medicine Requests', value: counts.medicineRequests ?? 0 },
    { label: 'Pending Deliveries', value: counts.pendingDeliveries ?? 0 },
  ];

  if (careLoading) return <LoadingSpinner message="Loading operations overview..." />;
  if (careError) return <p role="alert" className="text-sm text-red-700">{careError}</p>;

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
