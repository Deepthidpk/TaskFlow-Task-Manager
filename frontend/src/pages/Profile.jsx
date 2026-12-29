import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Eye, EyeOff, Lock, LogOut, Mail, Pencil, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { extractApiError } from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    setFullName(user?.full_name || '');
  }, [user?.full_name]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const joinedDate = user?.date_joined
    ? new Date(user.date_joined).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'N/A';

  const initials = (user?.full_name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');

  const displayedPhoto = previewUrl || user?.profile_photo;

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPEG, PNG, WebP, or GIF).');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setError('Profile photo must be 5 MB or smaller.');
      return;
    }

    setError('');
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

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
      let payload;
      if (selectedFile) {
        const formData = new FormData();
        formData.append('full_name', trimmed);
        formData.append('profile_photo', selectedFile);
        payload = formData;
      } else {
        payload = { full_name: trimmed };
      }

      const updated = await authService.updateProfile(payload);
      updateUser(updated);
      setSelectedFile(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl('');
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      setError(extractApiError(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');

    if (!passwordForm.current_password) {
      setPasswordError('Current password is required.');
      return;
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setChangingPassword(true);
    try {
      const res = await authService.changePassword(passwordForm);
      showToast(res.message || 'Password updated successfully.', 'success');
      setPasswordForm({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });
    } catch (err) {
      setPasswordError(extractApiError(err, 'Failed to update password.'));
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast('You have been logged out.', 'info');
    navigate('/login');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#33251D]">Profile & Settings</h1>
        <p className="text-sm text-[#817366] mt-0.5">
          Manage your profile information and account session.
        </p>
      </div>

      {/* Single Profile Card */}
      <form
        onSubmit={handleSave}
        className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card overflow-hidden"
      >
        <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-start gap-8">
          {/* Left: Profile Photo */}
          <div className="flex justify-center md:justify-start shrink-0">
            <div className="relative">
              <div className="w-36 h-36 rounded-full bg-[#493323] text-[#FFFDF9] text-3xl font-semibold flex items-center justify-center overflow-hidden border-4 border-[#EAE0D2] shadow-card">
                {displayedPhoto ? (
                  <img
                    src={displayedPhoto}
                    alt={user?.full_name || 'Profile'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handlePhotoChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-1.5 right-1.5 w-9 h-9 rounded-full bg-[#493323] hover:bg-[#33251D] text-[#FFFDF9] border-2 border-[#FFFDF9] flex items-center justify-center shadow-card transition-colors"
                title="Edit profile photo"
                aria-label="Edit profile photo"
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right: Name, Email & Form Fields */}
          <div className="flex-1 min-w-0 space-y-5">
            <div className="text-center md:text-left pb-4 border-b border-[#E4D8C8]">
              <h2 className="text-xl font-bold text-[#33251D] truncate">{user?.full_name}</h2>
              <p className="text-sm text-[#817366] truncate mt-0.5">{user?.email}</p>
              <div className="mt-2.5 flex justify-center md:justify-start">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F5F0E8] text-[#6F4E37] border border-[#E4D8C8]">
                  <Calendar className="w-3.5 h-3.5" />
                  Joined {joinedDate}
                </span>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm font-medium text-red-600">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-name" className="block text-sm font-medium text-[#33251D] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#817366] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="profile-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-10 pl-10 pr-4 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="profile-email" className="block text-sm font-medium text-[#33251D] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#817366] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="profile-email"
                    type="email"
                    value={user?.email || ''}
                    disabled
                    className="w-full h-10 pl-10 pr-4 text-sm rounded-lg border border-[#E4D8C8] bg-[#EAE0D2]/50 text-[#817366] cursor-not-allowed"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 sm:px-8 py-4 bg-[#F5F0E8]/60 border-t border-[#E4D8C8] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#9E4737] bg-[#F7EBE8] hover:bg-[#E3BFB8]/40 border border-[#E3BFB8] rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg transition-colors disabled:opacity-60"
          >
            {saving && (
              <LoadingSpinner size="sm" className="border-[#FFFDF9] border-t-transparent" />
            )}
            Save Changes
          </button>
        </div>
      </form>

      {/* Change Password Card */}
      <form
        onSubmit={handleChangePassword}
        className="mt-6 bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card overflow-hidden"
      >
        <div className="p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4D8C8] pb-3">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#6F4E37]" />
              <h2 className="text-base font-semibold text-[#33251D]">Change Password</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6F4E37] hover:text-[#493323]"
            >
              {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showPasswords ? 'Hide' : 'Show'}
            </button>
          </div>

          {passwordError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm font-medium text-red-600">
              {passwordError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="current-password" className="block text-sm font-medium text-[#33251D] mb-1.5">
                Current Password
              </label>
              <input
                id="current-password"
                type={showPasswords ? 'text' : 'password'}
                value={passwordForm.current_password}
                onChange={(e) =>
                  setPasswordForm((prev) => ({ ...prev, current_password: e.target.value }))
                }
                className="w-full h-10 px-3.5 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855]"
              />
            </div>

            <div>
              <label htmlFor="new-password" className="block text-sm font-medium text-[#33251D] mb-1.5">
                New Password
              </label>
              <input
                id="new-password"
                type={showPasswords ? 'text' : 'password'}
                value={passwordForm.new_password}
                onChange={(e) =>
                  setPasswordForm((prev) => ({ ...prev, new_password: e.target.value }))
                }
                className="w-full h-10 px-3.5 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855]"
              />
            </div>

            <div>
              <label htmlFor="confirm-new-password" className="block text-sm font-medium text-[#33251D] mb-1.5">
                Confirm New Password
              </label>
              <input
                id="confirm-new-password"
                type={showPasswords ? 'text' : 'password'}
                value={passwordForm.confirm_password}
                onChange={(e) =>
                  setPasswordForm((prev) => ({ ...prev, confirm_password: e.target.value }))
                }
                className="w-full h-10 px-3.5 text-sm rounded-lg border border-[#E4D8C8] bg-[#F5F0E8] text-[#33251D] focus:bg-[#FFFDF9] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/15 focus:border-[#A07855]"
              />
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 py-4 bg-[#F5F0E8]/60 border-t border-[#E4D8C8] flex justify-end">
          <button
            type="submit"
            disabled={changingPassword}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg transition-colors disabled:opacity-60"
          >
            {changingPassword && (
              <LoadingSpinner size="sm" className="border-[#FFFDF9] border-t-transparent" />
            )}
            Update Password
          </button>
        </div>
      </form>
    </div>
  );
}
