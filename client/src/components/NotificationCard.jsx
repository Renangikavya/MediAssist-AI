import { Bell } from 'lucide-react';
import Card from './ui/Card';
import { formatDateTime } from '../utils/formatDate';

export default function NotificationCard({ notification, onMarkRead }) {
  return (
    <Card className={`${notification.read ? 'opacity-75' : 'border-primary-100 ring-1 ring-primary-50'}`}>
      <div className="flex gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${notification.read ? 'bg-slate-100' : 'bg-primary-100'}`}>
          <Bell className={`h-5 w-5 ${notification.read ? 'text-slate-400' : 'text-primary-600'}`} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="font-medium text-slate-900">{notification.title}</h3>
            <span className="text-xs text-slate-400">{formatDateTime(notification.date)}</span>
          </div>
          <p className="mt-1 text-sm text-slate-600">{notification.message}</p>
          {!notification.read && onMarkRead && (
            <button type="button" onClick={() => onMarkRead?.(notification.id)} className="mt-2 text-sm font-medium text-primary-700 hover:underline">
              Mark as read
            </button>
          )}
        </div>
      </div>
    </Card>
  );
}
