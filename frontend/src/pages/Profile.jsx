import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { extractApiError } from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const joinedDate = user?.date_joined
    ? new Date(user.date_joined).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : 'N/A';

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    const trimmed = fullName.trim();
    if (trimmed.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const updated = await authService.updateProfile({ full_name: trimmed });
      updateUser(updated);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      setError(extractApiError(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast('You have been logged out.', 'info');
    navigate('/login');
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tf-text">Settings</h1>
        <p className="text-sm text-tf-muted mt-0.5">
          Manage your profile details and account session.
        </p>
      </div>

      <div className="bg-tf-card rounded-xl border border-tf-border p-6 shadow-card">
        <h2 className="text-sm font-semibold text-tf-text mb-4">Profile Information</h2>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-tf-terracotta-bg border border-tf-terracotta-border text-sm text-tf-terracotta">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-tf-text mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-tf-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profile-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-10 pl-10 pr-4 text-sm rounded-lg border border-tf-border bg-tf-bg text-tf-text focus:bg-tf-card focus:outline-none focus:ring-2 focus:ring-tf-brown/15 focus:border-tf-brown"
              />
            </div>
          </div>

          <div>
            <label htmlFor="profile-email" className="block text-xs font-medium text-tf-text mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-tf-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="profile-email"
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full h-10 pl-10 pr-4 text-sm rounded-lg border border-tf-border bg-tf-secondary/50 text-tf-muted cursor-not-allowed"
              />
            </div>
          </div>

          <div className="pt-1 flex items-center justify-between text-xs text-tf-muted">
            <span>Member since {joinedDate}</span>
            <span>Status: {user?.is_active ? 'Active' : 'Inactive'}</span>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-tf-card bg-tf-brown-dark hover:bg-tf-brown rounded-lg transition-colors disabled:opacity-60"
            >
              {saving && <LoadingSpinner size="sm" className="border-tf-card border-t-transparent" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>

      <div className="bg-tf-card rounded-xl border border-tf-border p-6 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-tf-text">Session</h2>
          <p className="text-xs text-tf-muted mt-0.5">
            Sign out of your current authenticated session.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-tf-terracotta bg-tf-terracotta-bg hover:opacity-90 border border-tf-terracotta-border rounded-lg transition-opacity"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );
}
