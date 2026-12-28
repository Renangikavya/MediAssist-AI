import { Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Card from '../../components/ui/Card';
import ProfileAvatar from '../../components/ProfileAvatar';

export default function Profile() {
  const { user, getProfilePhoto, setPatientProfilePhoto } = useAuth();
  const { showToast } = useToast();
  const profile = user;
  const photoUrl = getProfilePhoto(profile.id);

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      showToast('Choose a JPEG or PNG image up to 5 MB', 'error');
      e.target.value = '';
      return;
    }
    try {
      await setPatientProfilePhoto(profile.id, file);
      showToast('Profile photo updated', 'success');
    } catch (error) {
      showToast(error.response?.data?.error?.message || 'Unable to update profile photo', 'error');
    }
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
              <input type="file" accept="image/jpeg,image/png" className="sr-only" onChange={handlePhoto} />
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
        {profile.emergencyContact ? (
          <p className="mt-2 text-sm">{profile.emergencyContact.name} ({profile.emergencyContact.relation}) — {profile.emergencyContact.phone}</p>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No emergency contact on file.</p>
        )}
      </Card>
      <p className="text-sm text-slate-500">To change account details or credentials, contact your hospital administrator.</p>
    </div>
  );
}
