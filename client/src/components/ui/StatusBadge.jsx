const styles = {
  success: 'bg-emerald-100 text-emerald-800',
  warning: 'bg-amber-100 text-amber-800',
  danger: 'bg-red-100 text-red-800',
  info: 'bg-sky-100 text-sky-800',
  neutral: 'bg-slate-100 text-slate-700',
  primary: 'bg-primary-100 text-primary-800',
};

export default function StatusBadge({ status, label }) {
  const text = label || String(status || '').replace(/_/g, ' ');
  const key = typeof status === 'string' ? status.toLowerCase().replace(/\s+/g, '_') : 'neutral';
  const style = styles[key] || styles.neutral;
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${style}`}>
      {text}
    </span>
  );
}
