import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';

const REMEMBERED_EMAIL_KEY = 'taskflow_remembered_email';

function validateField(name, value) {
  switch (name) {
    case 'email': {
      const trimmed = value.trim();
      if (!trimmed) return 'Email address is required.';
      if (/\s/.test(trimmed)) return 'Email address cannot contain spaces.';
      if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(trimmed)) {
        return 'Please enter a valid email address (e.g., name@example.com).';
      }
      return '';
    }
    case 'password': {
      if (!value) return 'Password is required.';
      if (/\s/.test(value)) return 'Password cannot contain spaces.';
      if (value.length < 6) return 'Password must be at least 6 characters long.';
      if (!/[A-Z]/.test(value)) return 'Password must contain at least one uppercase letter.';
      if (!/[a-z]/.test(value)) return 'Password must contain at least one lowercase letter.';
      if (!/[0-9]/.test(value)) return 'Password must contain at least one number.';
      if (!/[^A-Za-z0-9\s]/.test(value)) {
        return 'Password must contain at least one special character (e.g., @, #, !, $).';
      }
      return '';
    }
    default:
      return '';
  }
}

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
    const next = {
      email: validateField('email', form.email),
      password: validateField('password', form.password),
    };
    const filtered = Object.fromEntries(Object.entries(next).filter(([, msg]) => Boolean(msg)));
    setErrors(filtered);
    return Object.keys(filtered).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setServerError('');
    const fieldError = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: fieldError }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const fieldError = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: fieldError }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const normalizedEmail = form.email.trim().toLowerCase();
      const data = await login({
        email: normalizedEmail,
        password: form.password,
      });

      if (rememberMe) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, normalizedEmail);
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }

      showToast('Signed in successfully.', 'success');
      const targetPath = data?.user?.role === 'ADMIN' ? '/admin' : from;
      navigate(targetPath, { replace: true });
    } catch (err) {
      setServerError(extractApiError(err, 'Invalid email address or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F0E8] flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card p-6 sm:p-8 relative">
          <Link
            to="/"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#817366] hover:text-[#33251D] hover:bg-[#F5F0E8] transition-colors absolute top-5 left-5"
            title="Back to home"
            aria-label="Back to home"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-[#493323] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#FFFDF9]" />
            </div>
            <span className="text-xl font-bold tracking-tight text-[#33251D]">TaskFlow</span>
          </Link>

          {serverError && (
            <div className="mb-4 p-3 rounded-lg bg-[#F7EBE8] border border-[#E3BFB8] text-sm text-[#9E4737]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[#33251D] mb-1.5">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="you@example.com"
                className={`w-full h-10 px-3.5 text-sm rounded-lg border bg-[#F5F0E8] text-[#33251D] placeholder:text-[#B5A89B] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 transition-colors ${
                  errors.email
                    ? 'border-[#9E4737] focus:ring-[#9E4737]/20 focus:border-[#9E4737]'
                    : 'border-[#E4D8C8] focus:ring-[#6F4E37]/15 focus:border-[#A07855]'
                }`}
              />
              {errors.email && <p className="mt-1 text-xs text-[#9E4737]">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[#33251D] mb-1.5">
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
                  onBlur={handleBlur}
                  placeholder="Enter your password"
                  className={`w-full h-10 pl-3.5 pr-10 text-sm rounded-lg border bg-[#F5F0E8] text-[#33251D] placeholder:text-[#B5A89B] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 transition-colors ${
                    errors.password
                      ? 'border-[#9E4737] focus:ring-[#9E4737]/20 focus:border-[#9E4737]'
                      : 'border-[#E4D8C8] focus:ring-[#6F4E37]/15 focus:border-[#A07855]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#817366] hover:text-[#33251D]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-[#9E4737]">{errors.password}</p>}
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-[#817366] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-[#D6C2A8] text-[#493323] focus:ring-[#6F4E37]"
                />
                Remember email
              </label>

              <Link
                to="/forgot-password"
                className="text-xs font-medium text-[#6F4E37] hover:text-[#493323] transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 mt-2 inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting && <LoadingSpinner size="sm" className="border-[#FFFDF9] border-t-transparent" />}
              Sign In
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#817366]">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-[#6F4E37] hover:text-[#493323]">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
