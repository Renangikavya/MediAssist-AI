import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { doctors } from '../../data/doctors';
import Card from '../../components/ui/Card';
import ProfileAvatar from '../../components/ProfileAvatar';
import { useToast } from '../../context/ToastContext';

export default function DoctorProfile() {
  const { user, getProfilePhoto } = useAuth();
  const { showToast } = useToast();
  const doc = doctors.find((d) => d.id === user?.doctorId) || doctors[0];
  const photoUrl = getProfilePhoto(doc.id);

  return (
    <div className="max-w-xl space-y-4">
      <h2 className="text-2xl font-bold">Profile</h2>
      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <ProfileAvatar name={doc.name} imageUrl={photoUrl} size="lg" />
          <div>
            <p className="font-semibold text-lg">{doc.name}</p>
            <p className="text-primary-700">{doc.specialization}</p>
            <p className="text-sm text-slate-500">{doc.department}</p>
          </div>
        </div>
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Profile photo can only be updated by hospital admin. Contact administration if you need a change.
          </p>
        </div>
        <button
          type="button"
          className="mt-3 text-sm font-medium text-slate-400 line-through"
          onClick={() => showToast('Profile photo can only be updated by hospital admin', 'info')}
        >
          Upload photo (disabled)
        </button>
        <p className="mt-4 text-sm text-slate-600">{doc.education}</p>
        <p className="mt-2 text-sm">{doc.about}</p>
        <p className="mt-4 text-sm text-slate-500">Email: {user?.email}</p>
      </Card>
    </div>
  );
}
