import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';

const REMEMBERED_EMAIL_KEY = 'taskflow_remembered_email';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { showToast } = useToast();

  const savedEmail = localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
  const [form, setForm] = useState({
    email: savedEmail,
    password: '',
  });
  const [rememberMe, setRememberMe] = useState(Boolean(savedEmail));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/dashboard';

  const validate = () => {
    const next = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!form.password) {
      next.password = 'Password is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const normalizedEmail = form.email.trim().toLowerCase();
      await login({
        email: normalizedEmail,
        password: form.password,
      });

      if (rememberMe) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, normalizedEmail);
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }

      showToast('Signed in successfully.', 'success');
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(extractApiError(err, 'Invalid email address or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-tf-bg flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-7">
          <div className="w-8 h-8 rounded-lg bg-tf-brown-dark flex items-center justify-center">
            <span className="text-xs font-bold tracking-tight text-tf-card">TF</span>
          </div>
          <span className="text-lg font-bold tracking-tight text-tf-text">TaskFlow</span>
        </Link>

        <div className="bg-tf-card rounded-2xl border border-tf-border shadow-card p-7 sm:p-8">
          <div className="mb-6">
            <h1 className="text-xl font-bold text-tf-text">Welcome back</h1>
            <p className="mt-1 text-sm text-tf-muted">
              Sign in to continue to your workspace.
            </p>
          </div>

          {serverError && (
            <div className="mb-4 p-3 rounded-lg bg-tf-terracotta-bg border border-tf-terracotta-border text-sm text-tf-terracotta">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-tf-text mb-1.5">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder="jane@example.com"
                className={`w-full h-10 px-3.5 text-sm rounded-lg border bg-tf-bg text-tf-text placeholder:text-tf-muted focus:bg-tf-card focus:outline-none focus:ring-2 transition-colors ${
                  errors.email
                    ? 'border-tf-terracotta focus:ring-tf-terracotta/15'
                    : 'border-tf-border focus:ring-tf-brown/15 focus:border-tf-brown'
                }`}
              />
              {errors.email && <p className="mt-1 text-xs text-tf-terracotta">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-tf-text mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className={`w-full h-10 pl-3.5 pr-10 text-sm rounded-lg border bg-tf-bg text-tf-text placeholder:text-tf-muted focus:bg-tf-card focus:outline-none focus:ring-2 transition-colors ${
                    errors.password
                      ? 'border-tf-terracotta focus:ring-tf-terracotta/15'
                      : 'border-tf-border focus:ring-tf-brown/15 focus:border-tf-brown'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-tf-muted hover:text-tf-text"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-tf-terracotta">{errors.password}</p>}
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-tf-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-tf-border text-tf-brown focus:ring-tf-brown"
                />
                Remember email
              </label>

              <span
                className="text-xs text-tf-muted"
                title="Password reset is planned as a future enhancement."
              >
                Forgot password? (Soon)
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 mt-2 inline-flex items-center justify-center gap-2 text-sm font-semibold text-tf-card bg-tf-brown-dark hover:bg-tf-brown rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting && <LoadingSpinner size="sm" className="border-tf-card border-t-transparent" />}
              Sign In
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-tf-muted">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-tf-brown hover:text-tf-brown-dark">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
