import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Upload, ShieldAlert } from 'lucide-react';
import ProfileAvatar from '../ProfileAvatar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { doctors } from '../../data/doctors';
import { patients } from '../../data/patients';

export default function ProfileMenu({ role, user, profilePath }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { getProfilePhoto, setPatientProfilePhoto } = useAuth();
  const { showToast } = useToast();

  const photoKey = role === 'doctor' ? user?.doctorId : user?.id;
  const photoUrl = photoKey ? getProfilePhoto(photoKey) : null;

  const doctorProfile = role === 'doctor' ? doctors.find((d) => d.id === user?.doctorId) : null;
  const patientProfile = role === 'patient' ? patients.find((p) => p.id === user?.id) : null;

  useEffect(() => {
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handlePatientPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please choose an image file', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPatientProfilePhoto(user.id, reader.result);
      showToast('Profile photo updated', 'success');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDoctorPhotoAttempt = () => {
    showToast('Profile photo can only be updated by hospital admin', 'info');
  };

  const displayName = user?.name || doctorProfile?.name || patientProfile?.name;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-xl bg-slate-50 px-2 py-1.5 transition hover:bg-slate-100 sm:px-3 sm:py-2"
        aria-expanded={open}
        aria-haspopup="true"
      >
        <ProfileAvatar name={displayName} imageUrl={photoUrl} size="sm" />
        <div className="hidden text-left sm:block">
          <p className="text-sm font-medium text-slate-800">{displayName}</p>
          {user?.patientId && <p className="text-xs text-slate-500">{user.patientId}</p>}
          {role === 'doctor' && doctorProfile && (
            <p className="text-xs text-slate-500">{doctorProfile.department}</p>
          )}
        </div>
        <ChevronDown className={`hidden h-4 w-4 text-slate-400 sm:block ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-slate-100 bg-white p-4 shadow-lg">
          <div className="flex gap-3 border-b border-slate-100 pb-4">
            <ProfileAvatar name={displayName} imageUrl={photoUrl} size="lg" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold text-slate-900">{displayName}</p>
              {role === 'patient' && patientProfile && (
                <>
                  <p className="text-slate-500">{patientProfile.patientId}</p>
                  <p className="mt-1 text-slate-600">{patientProfile.email}</p>
                </>
              )}
              {role === 'doctor' && doctorProfile && (
                <>
                  <p className="text-primary-700">{doctorProfile.specialization}</p>
                  <p className="text-slate-500">{doctorProfile.department}</p>
                </>
              )}
            </div>
          </div>

          <div className="mt-3 space-y-2 text-sm">
            {role === 'patient' && patientProfile && (
              <p className="text-slate-600">
                <span className="text-slate-400">Phone:</span> {patientProfile.phone}
              </p>
            )}
            {role === 'doctor' && doctorProfile && (
              <p className="line-clamp-2 text-slate-600">{doctorProfile.about}</p>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4">
            {role === 'patient' ? (
              <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-primary-50 px-3 py-2 text-sm font-medium text-primary-800 hover:bg-primary-100">
                <Upload className="h-4 w-4" />
                Upload profile photo
                <input type="file" accept="image/*" className="sr-only" onChange={handlePatientPhoto} />
              </label>
            ) : (
              <button
                type="button"
                onClick={handleDoctorPhotoAttempt}
                className="flex w-full items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-left text-sm text-amber-900 hover:bg-amber-100"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Profile photo can only be changed by hospital admin.</span>
              </button>
            )}
          </div>

          {profilePath && (
            <Link
              to={profilePath}
              onClick={() => setOpen(false)}
              className="mt-3 block rounded-lg px-3 py-2 text-center text-sm font-medium text-primary-700 hover:bg-primary-50"
            >
              View full profile
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
