import { medicineStock } from '../../data/medicines';
import Table from '../../components/Table';
import StatusBadge from '../../components/ui/StatusBadge';

export default function AdminMedicines() {
  const columns = [
    { key: 'name', label: 'Medicine' },
    { key: 'stock', label: 'Stock', render: (r) => `Stock: ${r.stock}` },
    {
      key: 'status',
      label: 'Status',
      render: (r) => {
        const map = { available: 'success', low_stock: 'warning', out_of_stock: 'danger' };
        const label = r.status === 'low_stock' ? 'Low Stock' : r.status === 'out_of_stock' ? 'Out of Stock' : 'Available';
        return <StatusBadge status={map[r.status]} label={label} />;
      },
    },
  ];

  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Medicine management</h2>
      <Table columns={columns} data={medicineStock} />
    </div>
  );
}
