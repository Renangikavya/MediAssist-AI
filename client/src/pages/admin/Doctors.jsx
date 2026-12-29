import { useEffect, useMemo, useState } from 'react';
import Table from '../../components/Table';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import SearchBar from '../../components/ui/SearchBar';
import ProfileAvatar from '../../components/ProfileAvatar';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { filterByQuery } from '../../utils/searchFilter';
import {
  createAdminDoctor,
  fetchAdminDoctors,
  fetchAdminDepartments,
  updateAdminDoctor,
  updateAdminDoctorStatus,
} from '../../services/adminService';

const emptyDoctorForm = { name: '', email: '', password: '', departmentId: '', specialization: '' };

export default function AdminDoctors() {
  const [list, setList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [addOpen, setAddOpen] = useState(false);
  const [editDoctor, setEditDoctor] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [doctorForm, setDoctorForm] = useState(emptyDoctorForm);
  const [editForm, setEditForm] = useState({ departmentId: '', specialization: '' });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const { showToast } = useToast();
  const { getProfilePhoto, setDoctorProfilePhotoAdmin } = useAuth();

  useEffect(() => {
    let active = true;
    Promise.all([fetchAdminDoctors(), fetchAdminDepartments()])
      .then(([doctors, nextDepartments]) => {
        if (!active) return;
        setList(doctors);
        setDepartments(nextDepartments);
      })
      .catch((error) => {
        if (active) setLoadError(error.response?.data?.error?.message || 'Unable to load doctors and departments');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(
    () => filterByQuery(list, search, (doctor) => [doctor.name, doctor.department, doctor.specialization].join(' ')),
    [list, search],
  );

  const handleAdminPhoto = async (doctorId, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      showToast('Choose a JPEG or PNG image up to 5 MB', 'error');
      event.target.value = '';
      return;
    }
    try {
      await setDoctorProfilePhotoAdmin(doctorId, file);
      showToast('Doctor profile photo updated', 'success');
    } catch (error) {
      showToast(error.response?.data?.error?.message || 'Unable to update profile photo', 'error');
    }
    event.target.value = '';
  };

  const saveNewDoctor = async () => {
    try {
      const created = await createAdminDoctor(doctorForm);
      setList((previous) => [...previous, created]);
      setDoctorForm(emptyDoctorForm);
      setAddOpen(false);
      showToast('Doctor added', 'success');
    } catch (error) {
      showToast(error.response?.data?.error?.message || 'Unable to add doctor', 'error');
    }
  };

  const saveDoctorEdits = async () => {
    try {
      const updated = await updateAdminDoctor(editDoctor.id, editForm);
      setList((previous) => previous.map((doctor) => (doctor.id === updated.id ? updated : doctor)));
      setEditDoctor(null);
      showToast('Doctor details updated', 'success');
    } catch (error) {
      showToast(error.response?.data?.error?.message || 'Unable to update doctor', 'error');
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Doctor',
      render: (doctor) => (
        <div className="flex items-center gap-2">
          <ProfileAvatar name={doctor.name} imageUrl={getProfilePhoto(doctor.id) || doctor.profilePhotoUrl} size="sm" />
          {doctor.name}
        </div>
      ),
    },
    { key: 'department', label: 'Department' },
    { key: 'specialization', label: 'Specialization' },
    { key: 'availableTime', label: 'Availability' },
    { key: 'status', label: 'Status', render: (doctor) => <StatusBadge status={doctor.status === 'active' ? 'success' : 'neutral'} label={doctor.status} /> },
    {
      key: 'actions',
      label: 'Actions',
      render: (doctor) => (
        <div className="flex flex-wrap gap-1">
          <Button size="sm" variant="ghost" onClick={() => setSelectedDoctor(doctor)}>View</Button>
          <Button size="sm" variant="secondary" onClick={() => {
            setEditDoctor(doctor);
            setEditForm({ departmentId: doctor.departmentId, specialization: doctor.specialization });
          }}>Edit</Button>
          <Button size="sm" onClick={async () => {
            try {
              const updated = await updateAdminDoctorStatus(doctor.id, doctor.status === 'active' ? 'inactive' : 'active');
              setList((previous) => previous.map((item) => (item.id === doctor.id ? updated : item)));
              showToast('Doctor status updated', 'success');
            } catch (error) {
              showToast(error.response?.data?.error?.message || 'Unable to update doctor status', 'error');
            }
          }}>
            {doctor.status === 'active' ? 'Deactivate' : 'Activate'}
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
          <Button disabled={loading || Boolean(loadError)} onClick={() => setAddOpen(true)}>Add Doctor</Button>
        </div>
      </div>
      {loading && <p role="status" className="mb-3 text-sm text-slate-500">Loading doctors...</p>}
      {loadError && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>}
      {!loading && !loadError && <Table columns={columns} data={filtered} emptyMessage="No doctors match your search." />}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add doctor">
        <div className="space-y-3">
          <Input label="Name" value={doctorForm.name} onChange={(event) => setDoctorForm({ ...doctorForm, name: event.target.value })} />
          <Input label="Email" type="email" value={doctorForm.email} onChange={(event) => setDoctorForm({ ...doctorForm, email: event.target.value })} />
          <Input label="Temporary password (12+ characters)" type="password" value={doctorForm.password} onChange={(event) => setDoctorForm({ ...doctorForm, password: event.target.value })} />
          <Select label="Department" value={doctorForm.departmentId} onChange={(event) => setDoctorForm({ ...doctorForm, departmentId: event.target.value })} options={[{ value: '', label: 'Choose a department' }, ...departments.map((department) => ({ value: department.id, label: department.name }))]} />
          <Input label="Specialization" value={doctorForm.specialization} onChange={(event) => setDoctorForm({ ...doctorForm, specialization: event.target.value })} />
          <Button disabled={!doctorForm.name || !doctorForm.email || doctorForm.password.length < 12 || !doctorForm.departmentId || !doctorForm.specialization} onClick={saveNewDoctor}>Create doctor</Button>
        </div>
      </Modal>

      <Modal open={!!editDoctor} onClose={() => setEditDoctor(null)} title="Edit doctor">
        {editDoctor && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <ProfileAvatar name={editDoctor.name} imageUrl={getProfilePhoto(editDoctor.id) || editDoctor.profilePhotoUrl} size="lg" />
              <div>
                <p className="font-semibold">{editDoctor.name}</p>
                <label className="mt-2 inline-block cursor-pointer text-sm font-medium text-primary-700 hover:underline">
                  Update profile photo (admin)
                  <input type="file" accept="image/jpeg,image/png" className="sr-only" onChange={(event) => handleAdminPhoto(editDoctor.id, event)} />
                </label>
              </div>
            </div>
            <Select label="Department" value={editForm.departmentId} onChange={(event) => setEditForm({ ...editForm, departmentId: event.target.value })} options={departments.map((department) => ({ value: department.id, label: department.name }))} />
            <Input label="Specialization" value={editForm.specialization} onChange={(event) => setEditForm({ ...editForm, specialization: event.target.value })} />
            <Button onClick={saveDoctorEdits}>Save</Button>
          </div>
        )}
      </Modal>

      <Modal open={!!selectedDoctor} onClose={() => setSelectedDoctor(null)} title={selectedDoctor?.name || 'Doctor details'} size="lg">
        {selectedDoctor && (
          <div className="space-y-4 text-sm">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div><dt className="text-slate-500">Email</dt><dd className="font-medium">{selectedDoctor.email}</dd></div>
              <div><dt className="text-slate-500">Status</dt><dd className="font-medium capitalize">{selectedDoctor.status}</dd></div>
              <div><dt className="text-slate-500">Department</dt><dd className="font-medium">{selectedDoctor.department}</dd></div>
              <div><dt className="text-slate-500">Specialization</dt><dd className="font-medium">{selectedDoctor.specialization}</dd></div>
              <div><dt className="text-slate-500">Experience</dt><dd className="font-medium">{selectedDoctor.experience}</dd></div>
              <div><dt className="text-slate-500">Availability</dt><dd className="font-medium">{selectedDoctor.availableDays?.join(', ') || 'Not provided'} · {selectedDoctor.availableTime || 'Not provided'}</dd></div>
            </dl>
            <div><p className="text-slate-500">Education</p><p className="font-medium">{selectedDoctor.education || 'Not provided'}</p></div>
            <div><p className="text-slate-500">About</p><p className="font-medium">{selectedDoctor.about || 'Not provided'}</p></div>
          </div>
        )}
      </Modal>
    </div>
  );
}