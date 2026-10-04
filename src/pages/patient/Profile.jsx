import { Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { patients } from '../../data/patients';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import ProfileAvatar from '../../components/ProfileAvatar';
import { useToast } from '../../context/ToastContext';

export default function Profile() {
  const { user, getProfilePhoto, setPatientProfilePhoto } = useAuth();
  const { showToast } = useToast();
  const profile = patients.find((p) => p.id === user?.id) || patients[0];
  const photoUrl = getProfilePhoto(profile.id);

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please choose an image file', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPatientProfilePhoto(profile.id, reader.result);
      showToast('Profile photo updated', 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Profile</h2>
      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <ProfileAvatar name={profile.name} imageUrl={photoUrl} size="lg" />
          <div>
            <p className="text-sm text-slate-500">Patient ID</p>
            <p className="text-xl font-bold text-primary-700">{profile.patientId}</p>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary-50 px-3 py-2 text-sm font-medium text-primary-800 hover:bg-primary-100">
              <Upload className="h-4 w-4" />
              Upload profile photo
              <input type="file" accept="image/*" className="sr-only" onChange={handlePhoto} />
            </label>
          </div>
        </div>
      </Card>
      <Card>
        <h3 className="font-semibold">Personal information</h3>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-500">Name</dt><dd>{profile.name}</dd></div>
          <div><dt className="text-slate-500">DOB</dt><dd>{profile.dob}</dd></div>
          <div><dt className="text-slate-500">Gender</dt><dd>{profile.gender}</dd></div>
        </dl>
      </Card>
      <Card>
        <h3 className="font-semibold">Contact information</h3>
        <dl className="mt-4 grid gap-2 text-sm">
          <div><dt className="text-slate-500">Phone</dt><dd>{profile.phone}</dd></div>
          <div><dt className="text-slate-500">Email</dt><dd>{profile.email}</dd></div>
          <div><dt className="text-slate-500">Address</dt><dd>{profile.address}</dd></div>
        </dl>
      </Card>
      <Card>
        <h3 className="font-semibold">Emergency contact</h3>
        <p className="mt-2 text-sm">{profile.emergencyContact.name} ({profile.emergencyContact.relation}) — {profile.emergencyContact.phone}</p>
      </Card>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => showToast('Edit profile (demo)', 'info')}>Edit Profile</Button>
        <Button variant="ghost" onClick={() => showToast('Change password (demo)', 'info')}>Change Password</Button>
      </div>
    </div>
  );
}
