import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function Register() {
  const { registerPatient } = useAuth();
  const { showToast } = useToast();
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    fullName: '',
    dob: '',
    gender: '',
    phone: '',
    email: '',
    address: '',
    password: '',
    confirmPassword: '',
  });

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }
    setLoading(true);
    try {
      const { fullName, dob, gender, phone, email, address, password } = form;
      const result = await registerPatient({ fullName, dob, gender, phone, email, address, password });
      setSuccess(result);
      showToast('Registration successful!', 'success');
    } catch (error) {
      showToast(error.message || 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="page-container flex min-h-[70vh] items-center justify-center py-12">
        <Card className="max-w-lg text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            ✓
          </div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Registration complete</h1>
          <p className="mt-2 text-sm text-slate-600">Your MediAssist Patient ID</p>
          <p className="mt-2 text-2xl font-bold text-primary-700">{success.patientId}</p>
          <p className="mt-4 text-sm text-slate-600">
            Use this ID to associate your appointments, prescriptions, medical records, and reports across MediAssist AI.
          </p>
          <div className="mt-6 rounded-xl border-2 border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-900">Important: Save your recovery code</p>
            <p className="mt-2 text-sm text-amber-800">
              If you forget your password, you will need this recovery code to reset it. It will only be shown once.
            </p>
            <div className="mt-3 rounded-lg bg-white p-3">
              <p className="text-xl font-mono font-bold tracking-wider text-slate-900">{success.recoveryCode}</p>
            </div>
          </div>
          <Link to="/login?role=patient" className="mt-6 inline-block">
            <Button>Go to Login</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="page-container py-12">
      <h1 className="text-3xl font-bold text-slate-900">Patient registration</h1>
      <Card className="mx-auto mt-8 max-w-2xl">
        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
          <Input className="sm:col-span-2" label="Full Name" name="fullName" value={form.fullName} onChange={update} required />
          <Input label="Date of Birth" name="dob" type="date" value={form.dob} onChange={update} required />
          <Select
            label="Gender"
            name="gender"
            value={form.gender}
            onChange={update}
            required
            options={[
              { value: '', label: 'Select' },
              { value: 'Male', label: 'Male' },
              { value: 'Female', label: 'Female' },
              { value: 'Other', label: 'Other' },
            ]}
          />
          <Input label="Phone" name="phone" value={form.phone} onChange={update} required />
          <Input label="Email" name="email" type="email" value={form.email} onChange={update} required />
          <Input className="sm:col-span-2" label="Address" name="address" value={form.address} onChange={update} required />
          <Input label="Password" name="password" type="password" value={form.password} onChange={update} required minLength={8} autoComplete="new-password" />
          <Input label="Confirm Password" name="confirmPassword" type="password" value={form.confirmPassword} onChange={update} required minLength={8} autoComplete="new-password" />
          <div className="sm:col-span-2">
            <Button type="submit" disabled={loading} className="w-full sm:w-auto">
              {loading ? 'Registering...' : 'Register'}
            </Button>
          </div>
        </form>
        <p className="mt-4 text-sm text-slate-600">
          Already registered? <Link to="/login" className="text-primary-700 hover:underline">Login</Link>
        </p>
      </Card>
    </div>
  );
}
