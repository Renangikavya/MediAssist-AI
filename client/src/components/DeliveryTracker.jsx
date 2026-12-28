import { Check } from 'lucide-react';
import StatusBadge from './ui/StatusBadge';

export default function DeliveryTracker({ type, status, steps = [] }) {
  const allSteps = type === 'medicine'
    ? ['requested', 'approved', 'preparing', 'out_for_delivery', 'delivered']
    : ['requested', 'verified', 'dispatched', 'out_for_delivery', 'delivered'];

  const currentIndex = allSteps.indexOf(status);

  return (
    <div>
      <StatusBadge status="info" label={status.replace(/_/g, ' ')} />
      <ol className="mt-4 flex flex-col gap-0 sm:flex-row sm:items-center sm:justify-between">
        {allSteps.map((step, i) => {
          const done = steps.includes(step) || i <= currentIndex;
          return (
            <li key={step} className="relative flex flex-1 items-center gap-2 pb-4 sm:flex-col sm:pb-0 sm:text-center">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  done ? 'bg-primary-600 text-white' : 'bg-slate-200 text-slate-500'
                }`}
              >
                {done ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <span className="text-xs capitalize text-slate-600 sm:mt-2">{step.replace(/_/g, ' ')}</span>
              {i < allSteps.length - 1 && (
                <div className={`hidden h-0.5 flex-1 sm:block ${done ? 'bg-primary-300' : 'bg-slate-200'}`} />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
