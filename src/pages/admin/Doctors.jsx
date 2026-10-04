import { useMemo, useState } from 'react';
import { doctors as initial } from '../../data/doctors';
import Table from '../../components/Table';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import SearchBar from '../../components/ui/SearchBar';
import ProfileAvatar from '../../components/ProfileAvatar';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { filterByQuery } from '../../utils/searchFilter';

export default function AdminDoctors() {
  const [list, setList] = useState(initial);
  const [addOpen, setAddOpen] = useState(false);
  const [editDoctor, setEditDoctor] = useState(null);
  const [search, setSearch] = useState('');
  const { showToast } = useToast();
  const { getProfilePhoto, setDoctorProfilePhotoAdmin } = useAuth();

  const filtered = useMemo(
    () => filterByQuery(list, search, (d) => [d.name, d.department, d.specialization].join(' ')),
    [list, search],
  );

  const handleAdminPhoto = (doctorId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setDoctorProfilePhotoAdmin(doctorId, reader.result);
      showToast('Doctor profile photo updated', 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const columns = [
    {
      key: 'name',
      label: 'Doctor',
      render: (r) => (
        <div className="flex items-center gap-2">
          <ProfileAvatar name={r.name} imageUrl={getProfilePhoto(r.id)} size="sm" />
          {r.name}
        </div>
      ),
    },
    { key: 'department', label: 'Department' },
    { key: 'specialization', label: 'Specialization' },
    { key: 'availableTime', label: 'Availability' },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status === 'active' ? 'success' : 'neutral'} label={r.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          <Button size="sm" variant="ghost">View</Button>
          <Button size="sm" variant="secondary" onClick={() => setEditDoctor(r)}>Edit</Button>
          <Button
            size="sm"
            onClick={() => {
              setList((prev) => prev.map((d) => (d.id === r.id ? { ...d, status: d.status === 'active' ? 'inactive' : 'active' } : d)));
              showToast('Doctor status updated', 'success');
            }}
          >
            {r.status === 'active' ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Doctor management</h2>
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <SearchBar value={search} onChange={setSearch} placeholder="Search doctors..." className="w-full sm:w-64" />
          <Button onClick={() => setAddOpen(true)}>Add Doctor</Button>
        </div>
      </div>
      <Table columns={columns} data={filtered} emptyMessage="No doctors match your search." />
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add doctor">
        <Input label="Name" />
        <Input label="Department" className="mt-3" />
        <Button className="mt-4" onClick={() => { setAddOpen(false); showToast('Doctor added (demo)', 'success'); }}>Save</Button>
      </Modal>
      <Modal open={!!editDoctor} onClose={() => setEditDoctor(null)} title="Edit doctor">
        {editDoctor && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <ProfileAvatar name={editDoctor.name} imageUrl={getProfilePhoto(editDoctor.id)} size="lg" />
              <div>
                <p className="font-semibold">{editDoctor.name}</p>
                <label className="mt-2 inline-block cursor-pointer text-sm font-medium text-primary-700 hover:underline">
                  Update profile photo (admin)
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => handleAdminPhoto(editDoctor.id, e)}
                  />
                </label>
              </div>
            </div>
            <Input label="Department" defaultValue={editDoctor.department} />
            <Button onClick={() => { setEditDoctor(null); showToast('Doctor details saved (demo)', 'success'); }}>Save</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
