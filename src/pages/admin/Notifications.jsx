import { notifications } from '../../data/notifications';
import NotificationCard from '../../components/NotificationCard';

export default function AdminNotifications() {
  const items = notifications.filter((n) => n.role === 'admin' || n.role === 'doctor');

  return (
    <div className="max-w-3xl space-y-4">
      <h2 className="text-2xl font-bold">Notifications</h2>
      {items.map((n) => (
        <NotificationCard key={n.id} notification={n} />
      ))}
    </div>
  );
}
