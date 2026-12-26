import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Sparkles } from 'lucide-react';
import { authService } from '../services/authService';
import { useToast } from '../context/ToastContext';
import { extractApiError, extractFieldErrors } from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const uid = searchParams.get('uid') || '';
  const token = searchParams.get('token') || '';

  const [form, setForm] = useState({
    new_password: '',
    confirm_password: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (form.new_password.length < 8) {
      next.new_password = 'Password must be at least 8 characters long.';
    }
    if (form.new_password !== form.confirm_password) {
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
    if (!uid || !token) {
      setServerError('Invalid or missing password reset link.');
      return;
    }
    if (!validate()) return;

    setSubmitting(true);
    try {
      await authService.resetPassword({
        uid,
        token,
        new_password: form.new_password,
        confirm_password: form.confirm_password,
      });
      showToast('Password reset successful. Please sign in.', 'success');
      navigate('/login', { replace: true });
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setErrors(fieldErrs);
      }
      setServerError(extractApiError(err, 'Invalid or expired password reset link.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F0E8] flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card p-6 sm:p-8">
          <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-[#493323] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#FFFDF9]" />
            </div>
            <span className="text-xl font-bold tracking-tight text-[#33251D]">TaskFlow</span>
          </Link>

          <div className="mb-5 text-center">
            <h1 className="text-lg font-bold text-[#33251D]">Set a new password</h1>
            <p className="mt-1 text-xs text-[#817366]">
              Choose a strong password for your account.
            </p>
          </div>

          {serverError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="new_password" className="block text-sm font-medium text-[#33251D] mb-1.5">
                New Password
              </label>
              <div className="relative">
                <input
                  id="new_password"
                  name="new_password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.new_password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
                  className={`w-full h-10 pl-3.5 pr-10 text-sm rounded-lg border bg-[#F5F0E8] text-[#33251D] placeholder:text-[#B5A89B] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 transition-colors ${
                    errors.new_password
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
              {errors.new_password && <p className="mt-1 text-xs text-red-600">{errors.new_password}</p>}
            </div>

            <div>
              <label htmlFor="confirm_password" className="block text-sm font-medium text-[#33251D] mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="confirm_password"
                  name="confirm_password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={form.confirm_password}
                  onChange={handleChange}
                  placeholder="Repeat your new password"
                  className={`w-full h-10 pl-3.5 pr-10 text-sm rounded-lg border bg-[#F5F0E8] text-[#33251D] placeholder:text-[#B5A89B] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 transition-colors ${
                    errors.confirm_password
                      ? 'border-red-500 focus:ring-red-500/20 focus:border-red-500'
                      : 'border-[#E4D8C8] focus:ring-[#6F4E37]/15 focus:border-[#A07855]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#817366] hover:text-[#33251D]"
                  aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
              {submitting && (
                <LoadingSpinner size="sm" className="border-[#FFFDF9] border-t-transparent" />
              )}
              Reset Password
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
