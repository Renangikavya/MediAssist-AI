import { Download, Eye, Truck } from 'lucide-react';
import Card from './ui/Card';
import Button from './ui/Button';
import StatusBadge from './ui/StatusBadge';
import { formatDate } from '../utils/formatDate';
import { reportStatusColors } from '../utils/statusHelpers';

export default function ReportCard({ report, doctorName, onView, onDownload, onDelivery, deliveryRequested = false }) {
  const badgeKey = reportStatusColors[report.status] || 'neutral';
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-slate-900">{report.type}</h3>
          <p className="text-sm text-slate-500">{formatDate(report.date)}</p>
          {doctorName && <p className="text-sm text-slate-600">{doctorName}</p>}
        </div>
        <StatusBadge status={badgeKey} label={report.status} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={onView} disabled={report.status === 'processing'}>
          <Eye className="h-4 w-4" /> View
        </Button>
        <Button variant="ghost" size="sm" onClick={onDownload} disabled={report.status !== 'available' || !report.hasFile} title={!report.hasFile ? 'The report file has not been uploaded' : ''}>
          <Download className="h-4 w-4" /> Download
        </Button>
        <Button size="sm" onClick={onDelivery} disabled={report.status !== 'available' || deliveryRequested}>
          <Truck className="h-4 w-4" /> {deliveryRequested ? 'Delivery Requested' : 'Request Physical Delivery'}
        </Button>
      </div>
      {report.status === 'available' && !report.hasFile && (
        <p className="mt-2 text-xs text-slate-500">The report file has not been uploaded yet.</p>
      )}
    </Card>
  );
}
