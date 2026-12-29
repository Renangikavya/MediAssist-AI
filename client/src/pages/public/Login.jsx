import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { HeartPulse } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const rolePaths = { patient: '/patient/dashboard', doctor: '/doctor/dashboard', admin: '/admin/dashboard' };
const roles = Object.keys(rolePaths);

export default function Login() {
  const [params] = useSearchParams();
  const requestedRole = params.get('role');
  const [role, setRole] = useState(roles.includes(requestedRole) ? requestedRole : 'patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login: signIn } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const redirect = params.get('redirect');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const session = await signIn({ email, password, role });
      showToast(`Welcome, ${session.user.name}!`, 'success');
      let destination = rolePaths[session.role];
      if (redirect) {
        try {
          const target = new URL(redirect, window.location.origin);
          const roleRoot = `/${session.role}`;
          if (target.origin === window.location.origin && (target.pathname === roleRoot || target.pathname.startsWith(`${roleRoot}/`))) {
            destination = `${target.pathname}${target.search}${target.hash}`;
          }
        } catch {
          // Ignore malformed return URLs and use the signed-in role's home.
        }
      }
      navigate(destination, { replace: true });
    } catch (err) {
      showToast(err.message || 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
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
          <button
            type="button"
            onClick={() => showToast('Password resets are handled by your hospital administrator. Contact them to restore access.', 'info')}
            className="text-sm text-primary-700 hover:underline"
          >
            Forgot Password?
          </button>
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

        <p className="mt-6 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-500">
          Use the account credentials provided by your hospital administrator.
        </p>
      </Card>
    </div>
  );
}
