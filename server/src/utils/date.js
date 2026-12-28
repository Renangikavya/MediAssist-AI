const BUSINESS_TIME_ZONE = 'Asia/Kolkata';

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

export function dateInKolkata(date = new Date()) {
  return new Date(`${dateKeyInKolkata(date)}T00:00:00.000Z`);
}
