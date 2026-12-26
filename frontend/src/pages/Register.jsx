import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError, extractFieldErrors } from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';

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

  const validate = () => {
    const next = {};
    if (form.full_name.trim().length < 2) {
      next.full_name = 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (form.password.length < 8) {
      next.password = 'Password must be at least 8 characters long.';
    }
    if (form.password !== form.confirm_password) {
      next.confirm_password = 'Passwords do not match.';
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
      await register({
        full_name: form.full_name.trim(),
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
      }
      setServerError(extractApiError(err, 'Registration failed. Please review your details.'));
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
            <h1 className="text-xl font-bold text-tf-text">Create your account</h1>
            <p className="mt-1 text-sm text-tf-muted">
              Set up your personal TaskFlow workspace.
            </p>
          </div>

          {serverError && (
            <div className="mb-4 p-3 rounded-lg bg-tf-terracotta-bg border border-tf-terracotta-border text-sm text-tf-terracotta">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="full_name" className="block text-xs font-medium text-tf-text mb-1.5">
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
                className={`w-full h-10 px-3.5 text-sm rounded-lg border bg-tf-bg text-tf-text placeholder:text-tf-muted focus:bg-tf-card focus:outline-none focus:ring-2 transition-colors ${
                  errors.full_name
                    ? 'border-tf-terracotta focus:ring-tf-terracotta/15'
                    : 'border-tf-border focus:ring-tf-brown/15 focus:border-tf-brown'
                }`}
              />
              {errors.full_name && <p className="mt-1 text-xs text-tf-terracotta">{errors.full_name}</p>}
            </div>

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
                  autoComplete="new-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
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

            <div>
              <label
                htmlFor="confirm_password"
                className="block text-xs font-medium text-tf-text mb-1.5"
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
                  className={`w-full h-10 pl-3.5 pr-10 text-sm rounded-lg border bg-tf-bg text-tf-text placeholder:text-tf-muted focus:bg-tf-card focus:outline-none focus:ring-2 transition-colors ${
                    errors.confirm_password
                      ? 'border-tf-terracotta focus:ring-tf-terracotta/15'
                      : 'border-tf-border focus:ring-tf-brown/15 focus:border-tf-brown'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-tf-muted hover:text-tf-text"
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
                <p className="mt-1 text-xs text-tf-terracotta">{errors.confirm_password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 mt-2 inline-flex items-center justify-center gap-2 text-sm font-semibold text-tf-card bg-tf-brown-dark hover:bg-tf-brown rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting && <LoadingSpinner size="sm" className="border-tf-card border-t-transparent" />}
              Create Account
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-tf-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-tf-brown hover:text-tf-brown-dark">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
