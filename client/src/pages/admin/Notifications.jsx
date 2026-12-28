import { useEffect, useState } from 'react';
import NotificationCard from '../../components/NotificationCard';
import { fetchAdminNotifications } from '../../services/adminService';

export default function AdminNotifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAdminNotifications()
      .then(setItems)
      .catch((requestError) => setError(requestError.response?.data?.error?.message || 'Unable to load notifications'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-3xl space-y-4">
      <h2 className="text-2xl font-bold">Notifications</h2>
      {loading && <p role="status" className="text-sm text-slate-500">Loading notifications...</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!loading && !error && items.map((n) => <NotificationCard key={n.id} notification={n} />)}
      {!loading && !error && items.length === 0 && <p className="text-sm text-slate-500">No notifications.</p>}
    </div>
  );
}
