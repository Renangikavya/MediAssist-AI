import { useMockData } from '../../context/MockDataContext';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/ui/Card';
import DeliveryTracker from '../../components/DeliveryTracker';
import { formatDate } from '../../utils/formatDate';

export default function Deliveries() {
  const { user } = useAuth();
  const patientKey = user?.id || 'pat-1';
  const { deliveries } = useMockData();
  const medicine = deliveries.filter((d) => d.patientId === patientKey && d.type === 'medicine');
  const report = deliveries.filter((d) => d.patientId === patientKey && d.type === 'report');

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <h2 className="text-2xl font-bold text-slate-900">Deliveries</h2>
      <section>
        <h3 className="mb-4 font-semibold">Medicine deliveries</h3>
        <div className="space-y-4">
          {medicine.map((d) => (
            <Card key={d.id}>
              <p className="font-medium">{d.item}</p>
              <p className="text-sm text-slate-500">{d.deliveryId} · {formatDate(d.date)}</p>
              <div className="mt-4">
                <DeliveryTracker type="medicine" status={d.status} steps={d.steps} />
              </div>
            </Card>
          ))}
        </div>
      </section>
      <section>
        <h3 className="mb-4 font-semibold">Medical report deliveries</h3>
        <div className="space-y-4">
          {report.map((d) => (
            <Card key={d.id}>
              <p className="font-medium">{d.item}</p>
              <p className="text-sm text-slate-500">{d.deliveryId} · {formatDate(d.date)}</p>
              <div className="mt-4">
                <DeliveryTracker type="report" status={d.status} steps={d.steps} />
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
