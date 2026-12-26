import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError, extractFieldErrors } from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';

function validateField(name, value, form) {
  switch (name) {
    case 'full_name': {
      const trimmed = value.trim();
      if (!trimmed) return 'Full name is required.';
      if (!/^[A-Za-z\s]+$/.test(value)) {
        return 'Only letters and spaces are allowed. Special characters and numbers are not allowed.';
      }
      if (trimmed.length < 2) return 'Full name must be at least 2 characters.';
      if (trimmed.length > 150) return 'Full name cannot exceed 150 characters.';
      return '';
    }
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
      if (value.length < 8) return 'Password must be at least 8 characters long.';
      if (!/[A-Z]/.test(value)) return 'Password must contain at least one uppercase letter.';
      if (!/[a-z]/.test(value)) return 'Password must contain at least one lowercase letter.';
      if (!/[0-9]/.test(value)) return 'Password must contain at least one number.';
      if (!/[^A-Za-z0-9\s]/.test(value)) {
        return 'Password must contain at least one special character (e.g., @, #, !, $).';
      }
      return '';
    }
    case 'confirm_password': {
      if (!value) return 'Please confirm your password.';
      if (value !== form.password) return 'Passwords do not match.';
      return '';
    }
    default:
      return '';
  }
}

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validateAll = () => {
    const next = {
      full_name: validateField('full_name', form.full_name, form),
      email: validateField('email', form.email, form),
      password: validateField('password', form.password, form),
      confirm_password: validateField('confirm_password', form.confirm_password, form),
    };
    const filtered = Object.fromEntries(Object.entries(next).filter(([, msg]) => Boolean(msg)));
    setErrors(filtered);
    return Object.keys(filtered).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const updatedForm = { ...form, [name]: value };
    setForm(updatedForm);

    const fieldMsg = validateField(name, value, updatedForm);
    setErrors((prev) => {
      const next = { ...prev, [name]: fieldMsg };
      if (name === 'password' && updatedForm.confirm_password) {
        next.confirm_password = validateField(
          'confirm_password',
          updatedForm.confirm_password,
          updatedForm
        );
      }
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validateAll()) return;

    setSubmitting(true);
    try {
      await register({
        full_name: form.full_name.trim().replace(/\s+/g, ' '),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirm_password: form.confirm_password,
      });
      showToast('Welcome to TaskFlow! Your account has been created.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setErrors(fieldErrs);
        setServerError('');
      } else {
        setServerError(extractApiError(err, 'Registration failed. Please review your details.'));
      }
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
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="full_name" className="block text-sm font-medium text-[#33251D] mb-1.5">
                Full Name
              </label>
              <input
                id="full_name"
                name="full_name"
                type="text"
                autoComplete="name"
                value={form.full_name}
                onChange={handleChange}
                placeholder="Jane Doe"
                className={`w-full h-10 px-3.5 text-sm rounded-lg border bg-[#F5F0E8] text-[#33251D] placeholder:text-[#B5A89B] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 transition-colors ${
                  errors.full_name
                    ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500'
                    : 'border-[#E4D8C8] focus:ring-[#6F4E37]/15 focus:border-[#A07855]'
                }`}
              />
              {errors.full_name && <p className="mt-1 text-xs text-red-600">{errors.full_name}</p>}
            </div>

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
                placeholder="you@example.com"
                className={`w-full h-10 px-3.5 text-sm rounded-lg border bg-[#F5F0E8] text-[#33251D] placeholder:text-[#B5A89B] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 transition-colors ${
                  errors.email
                    ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500'
                    : 'border-[#E4D8C8] focus:ring-[#6F4E37]/15 focus:border-[#A07855]'
                }`}
              />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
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
                  autoComplete="new-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
                  className={`w-full h-10 pl-3.5 pr-10 text-sm rounded-lg border bg-[#F5F0E8] text-[#33251D] placeholder:text-[#B5A89B] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 transition-colors ${
                    errors.password
                      ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500'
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
              {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
            </div>

            <div>
              <label
                htmlFor="confirm_password"
                className="block text-sm font-medium text-[#33251D] mb-1.5"
              >
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="confirm_password"
                  name="confirm_password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.confirm_password}
                  onChange={handleChange}
                  placeholder="Repeat your password"
                  className={`w-full h-10 pl-3.5 pr-10 text-sm rounded-lg border bg-[#F5F0E8] text-[#33251D] placeholder:text-[#B5A89B] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 transition-colors ${
                    errors.confirm_password
                      ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500'
                      : 'border-[#E4D8C8] focus:ring-[#6F4E37]/15 focus:border-[#A07855]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#817366] hover:text-[#33251D]"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.confirm_password && (
                <p className="mt-1 text-xs text-red-600">{errors.confirm_password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 mt-2 inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting && <LoadingSpinner size="sm" className="border-[#FFFDF9] border-t-transparent" />}
              Create Account
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#817366]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#6F4E37] hover:text-[#493323]">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
