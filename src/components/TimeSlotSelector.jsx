import { getSlotStates } from '../services/appointmentService';
import { SLOT_BOOKING_CAPACITY } from '../utils/appointmentUtils';

export default function TimeSlotSelector({
  doctorId,
  date,
  appointments,
  availability,
  value,
  onChange,
}) {
  const slots = getSlotStates({ doctorId, date, appointments, availability });

  if (!date) {
    return <p className="text-sm text-slate-500">Select a date to view available slots.</p>;
  }

  if (!slots.length) {
    return <p className="text-sm text-slate-500">No slots available on this day for this doctor.</p>;
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-slate-700">
        Time slots (30 minutes each · up to {SLOT_BOOKING_CAPACITY} patients per slot)
      </p>
      <ul className="space-y-2">
        {slots.map((slot) => {
          const isFull = slot.status === 'full';
          const selected = value === slot.time;
          return (
            <li
              key={slot.time}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                isFull ? 'border-slate-100 bg-slate-50' : selected ? 'border-primary-500 bg-primary-50' : 'border-slate-200 bg-white'
              }`}
            >
              <div>
                <p className={`text-sm font-medium ${isFull ? 'text-slate-400' : 'text-slate-800'}`}>
                  {slot.timeRangeLabel}
                </p>
                <p className="text-xs text-slate-500">
                  {isFull
                    ? 'Slots filled'
                    : `${slot.remaining} of ${slot.capacity} registrations available`}
                </p>
              </div>
              <button
                type="button"
                disabled={isFull}
                onClick={() => onChange(slot.time)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                  isFull
                    ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                    : selected
                      ? 'bg-primary-600 text-white'
                      : 'bg-primary-100 text-primary-800 hover:bg-primary-200'
                }`}
              >
                {isFull ? 'Full' : selected ? 'Selected' : 'Select'}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
