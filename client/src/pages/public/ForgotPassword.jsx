import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartPulse } from 'lucide-react';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import { useToast } from '../../context/ToastContext';
import { resetPassword } from '../../services/authService';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Enter a valid email address');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (password.length > 72) {
      setError('Password must be 72 characters or fewer');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const result = await resetPassword({ email: trimmedEmail, password, confirmPassword });
      setSuccess(true);
      showToast(result.message || 'Password reset successful', 'success');
    } catch (err) {
      setError(err.message || 'Unable to reset password');
      showToast(err.message || 'Unable to reset password', 'error');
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

        {success ? (
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
              ✓
            </div>
            <h1 className="mt-4 text-2xl font-bold text-slate-900">Password updated</h1>
            <p className="mt-2 text-sm text-slate-600">
              Your password has been reset and existing sessions have been signed out.
            </p>
            <Link to="/login" className="mt-6 inline-block w-full">
              <Button className="w-full">Go to Login</Button>
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-slate-900">Reset password</h1>
            <p className="mt-1 text-sm text-slate-500">
              Enter your email, new password and confirm password to reset your account.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <Input
                label="Email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                error={error}
                required
                autoComplete="email"
                placeholder="you@example.com"
              />
              <Input
                label="New Password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
              />
              <Input
                label="Confirm Password"
                name="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError('');
                }}
                error={error}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
              />
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Resetting password...' : 'Reset Password'}
              </Button>
            </form>

            <p className="mt-4 text-center text-sm text-slate-600">
              Remember your password?{' '}
              <Link to="/login" className="font-medium text-primary-700 hover:underline">
                Back to Login
              </Link>
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
