const BUSINESS_TIME_ZONE = 'Asia/Kolkata';
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function dateKeyInKolkata(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BUSINESS_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function addDaysToDateKey(dateKey, days) {
  const date = new Date(`${dateKey}T12:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function nextAvailableDate(availableDays, fromDate = dateKeyInKolkata()) {
  if (!Array.isArray(availableDays) || availableDays.length === 0) return null;
  const daySet = new Set(availableDays || []);
  for (let offset = 1; offset <= 7; offset += 1) {
    const candidate = addDaysToDateKey(fromDate, offset);
    const weekday = WEEKDAYS[new Date(`${candidate}T12:00:00.000Z`).getUTCDay()];
    if (daySet.has(weekday)) return candidate;
  }
  return null;
}
