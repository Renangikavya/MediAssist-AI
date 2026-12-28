import { useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useCareData } from '../../context/CareDataContext';
import NotificationCard from '../../components/NotificationCard';
import Button from '../../components/ui/Button';

export default function Notifications() {
  const { user } = useAuth();
  const patientKey = user?.id;
  const { notifications, notificationsLoading, notificationsError, markNotificationReadById, markAllNotificationsReadByUser } = useCareData();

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
          onClick={markAllNotificationsReadByUser}
        >
          Mark all as read
        </Button>
      </div>
      {notificationsLoading && <p role="status" className="text-sm text-slate-500">Loading notifications...</p>}
      {notificationsError && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{notificationsError}</p>}
      <div className="space-y-3">
        {!notificationsLoading && !notificationsError && display.map((n) => (
          <NotificationCard
            key={n.id}
            notification={n}
            onMarkRead={markNotificationReadById}
          />
        ))}
      </div>
      {!notificationsLoading && !notificationsError && display.length === 0 && <p className="text-sm text-slate-500">No notifications yet.</p>}
    </div>
  );
}
