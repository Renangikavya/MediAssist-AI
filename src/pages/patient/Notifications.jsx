import { useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useMockData } from '../../context/MockDataContext';
import NotificationCard from '../../components/NotificationCard';
import Button from '../../components/ui/Button';

export default function Notifications() {
  const { user } = useAuth();
  const patientKey = user?.id || 'pat-1';
  const { notifications, setNotifications } = useMockData();

  const display = useMemo(
    () => notifications.filter((n) => n.role === 'patient' && n.userId === patientKey),
    [notifications, patientKey],
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-slate-900">Notifications</h2>
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            setNotifications((prev) =>
              prev.map((n) => (n.role === 'patient' && n.userId === patientKey ? { ...n, read: true } : n)),
            )
          }
        >
          Mark all as read
        </Button>
      </div>
      <div className="space-y-3">
        {display.map((n) => (
          <NotificationCard
            key={n.id}
            notification={n}
            onMarkRead={(id) =>
              setNotifications((prev) => prev.map((x) => (x.id === id ? { ...x, read: true } : x)))
            }
          />
        ))}
      </div>
    </div>
  );
}
