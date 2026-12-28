import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as Icons from 'lucide-react';
import Card from '../../components/ui/Card';
import { fetchDepartments } from '../../services/catalogService';

export default function Departments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchDepartments()
      .then((items) => { if (active) setDepartments(items); })
      .catch((requestError) => { if (active) setError(requestError.response?.data?.error?.message || 'Unable to load departments.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <div className="page-container py-12">
      <h1 className="text-3xl font-bold text-slate-900">Departments</h1>
      <p className="mt-2 text-slate-600">Specialized care across key medical disciplines.</p>
      {loading && <p className="mt-6 text-sm text-slate-500">Loading departments...</p>}
      {error && <p role="alert" className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {!loading && !error && departments.map((d) => {
          const Icon = Icons[d.icon] || Icons.Building2;
          return (
            <Card key={d.id} className="flex h-full flex-col">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
                <Icon className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-semibold text-slate-900">{d.name}</h2>
              <p className="mt-2 flex-1 text-sm text-slate-600">{d.description}</p>
              <Link to={`/doctors?department=${d.id}`} className="mt-4 text-sm font-medium text-primary-700 hover:underline">
                View Doctors
              </Link>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
