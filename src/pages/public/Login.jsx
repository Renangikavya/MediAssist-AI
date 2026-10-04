import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { HeartPulse } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import { login, demoAccounts } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const rolePaths = { patient: '/patient/dashboard', doctor: '/doctor/dashboard', admin: '/admin/dashboard' };

export default function Login() {
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get('role') || 'patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login: setSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const redirect = params.get('redirect');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const session = await login({ email, password, role });
      setSession(session);
      showToast(`Welcome, ${session.user.name}!`, 'success');
      navigate(redirect || rolePaths[session.role], { replace: true });
    } catch (err) {
      showToast(err.message || 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (key) => {
    const d = demoAccounts[key];
    setRole(d.role);
    setEmail(d.email);
    setPassword(d.password);
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-gradient-to-b from-primary-50 to-white px-4 py-12">
      <Card className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-2 text-primary-800">
          <HeartPulse className="h-8 w-8 text-primary-600" />
          <span className="text-xl font-bold">MediAssist AI</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Sign in</h1>
        <p className="mt-1 text-sm text-slate-500">Access your hospital portal securely.</p>

        <div className="mt-6 flex rounded-xl bg-slate-100 p-1">
          {['patient', 'doctor', 'admin'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`flex-1 rounded-lg py-2 text-sm font-medium capitalize ${role === r ? 'bg-white text-primary-700 shadow-sm' : 'text-slate-600'}`}
            >
              {r}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input label="Email / ID" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          <button type="button" className="text-sm text-primary-700 hover:underline">Forgot Password?</button>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Login'}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-medium text-primary-700 hover:underline">
            Register
          </Link>
        </p>

        <details className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
          <summary className="cursor-pointer font-medium text-slate-600">Demo accounts (development only)</summary>
          <ul className="mt-2 space-y-1">
            <li>
              Patient: {demoAccounts.patient.email} / {demoAccounts.patient.password}{' '}
              <button type="button" className="text-primary-700 underline" onClick={() => fillDemo('patient')}>Use</button>
            </li>
            <li>
              Doctor: {demoAccounts.doctor.email} / {demoAccounts.doctor.password}{' '}
              <button type="button" className="text-primary-700 underline" onClick={() => fillDemo('doctor')}>Use</button>
            </li>
            <li>
              Admin: {demoAccounts.admin.email} / {demoAccounts.admin.password}{' '}
              <button type="button" className="text-primary-700 underline" onClick={() => fillDemo('admin')}>Use</button>
            </li>
          </ul>
        </details>
      </Card>
    </div>
  );
}
