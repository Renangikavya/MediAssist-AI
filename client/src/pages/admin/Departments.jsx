import { useEffect, useState } from 'react';
import Card from '../../components/ui/Card';
import { fetchAdminDepartments } from '../../services/adminService';

export default function AdminDepartments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAdminDepartments()
      .then(setDepartments)
      .catch((requestError) => setError(requestError.response?.data?.error?.message || 'Unable to load departments'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Departments</h2>
      {loading && <p role="status" className="mb-4 text-sm text-slate-500">Loading departments...</p>}
      {error && <p role="alert" className="mb-4 text-sm text-red-700">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {!loading && !error && departments.map((d) => (
          <Card key={d.id}>
            <h3 className="font-semibold">{d.name}</h3>
            <p className="mt-2 text-sm text-slate-600">{d.description}</p>
            <p className="mt-3 text-xs text-slate-500">{d._count?.doctors ?? 0} doctors</p>
          </Card>
        ))}
      </div>
      {!loading && !error && departments.length === 0 && <p className="py-8 text-center text-sm text-slate-500">No departments are configured.</p>}
    </div>
  );
}
