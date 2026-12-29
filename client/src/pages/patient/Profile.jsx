import { useState } from 'react';
import { Upload, RefreshCw, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Card from '../../components/ui/Card';
import ProfileAvatar from '../../components/ProfileAvatar';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { generateRecoveryCode } from '../../services/authService';

export default function Profile() {
  const { user, getProfilePhoto, setPatientProfilePhoto } = useAuth();
  const { showToast } = useToast();
  const profile = user;
  const photoUrl = getProfilePhoto(profile.id);

  const [showRecoveryCodeModal, setShowRecoveryCodeModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newRecoveryCode, setNewRecoveryCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  const handleGenerateRecoveryCode = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      setError('Enter your current password');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await generateRecoveryCode(currentPassword);
      setNewRecoveryCode(result.recoveryCode);
      showToast('New recovery code generated', 'success');
    } catch (err) {
      setError(err.message || 'Unable to generate recovery code');
      showToast(err.message || 'Unable to generate recovery code', 'error');
    } finally {
      setLoading(false);
    }
  };

  const closeRecoveryCodeModal = () => {
    setShowRecoveryCodeModal(false);
    setCurrentPassword('');
    setNewRecoveryCode('');
    setShowCode(false);
    setError('');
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
      <Card>
        <h3 className="font-semibold">Recovery code</h3>
        <p className="mt-2 text-sm text-slate-600">
          Use this code to reset your password if you forget it. Store it securely.
        </p>
        <Button
          type="button"
          onClick={() => setShowRecoveryCodeModal(true)}
          className="mt-3"
          variant="secondary"
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Generate New Recovery Code
        </Button>
      </Card>
      <p className="text-sm text-slate-500">To change account details or credentials, contact your hospital administrator.</p>

      {showRecoveryCodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <Card className="w-full max-w-md">
            <h3 className="text-lg font-semibold">Generate New Recovery Code</h3>
            {!newRecoveryCode ? (
              <>
                <p className="mt-2 text-sm text-slate-600">
                  Enter your current password to generate a new recovery code. Your old code will be invalidated.
                </p>
                <form onSubmit={handleGenerateRecoveryCode} className="mt-4 space-y-4">
                  <Input
                    label="Current Password"
                    name="currentPassword"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (error) setError('');
                    }}
                    error={error}
                    required
                    autoComplete="current-password"
                  />
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={closeRecoveryCodeModal} className="flex-1">
                      Cancel
                    </Button>
                    <Button type="submit" disabled={loading} className="flex-1">
                      {loading ? 'Generating...' : 'Generate'}
                    </Button>
                  </div>
                </form>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-slate-600">
                  Your new recovery code is below. Save it securely now—it will only be shown once.
                </p>
                <div className="mt-4 rounded-lg border-2 border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-xl font-bold tracking-wider text-slate-900">
                      {showCode ? newRecoveryCode : '•••••••••••••••••••••••'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowCode(!showCode)}
                      className="ml-2 rounded-lg p-2 text-slate-600 hover:bg-amber-100"
                    >
                      {showCode ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
                <Button type="button" onClick={closeRecoveryCodeModal} className="mt-4 w-full">
                  I've Saved It
                </Button>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
