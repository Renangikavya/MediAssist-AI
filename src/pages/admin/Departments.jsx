import { departments } from '../../data/departments';
import Card from '../../components/ui/Card';

export default function AdminDepartments() {
  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Departments</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {departments.map((d) => (
          <Card key={d.id}>
            <h3 className="font-semibold">{d.name}</h3>
            <p className="mt-2 text-sm text-slate-600">{d.description}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
