import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Camera, LogOut, Mail, ShieldCheck, Trash2, User } from 'lucide-react';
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
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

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

  const displayedPhoto = previewUrl || (!removePhoto ? user?.profile_photo : '');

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
    setRemovePhoto(false);
  };

  const handleRemovePhoto = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl('');
    setRemovePhoto(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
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
        payload = {
          full_name: trimmed,
          ...(removePhoto ? { profile_photo: null } : {}),
        };
      }

      const updated = await authService.updateProfile(payload);
      updateUser(updated);
      setSelectedFile(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl('');
      }
      setRemovePhoto(false);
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

  const handleLogout = async () => {
    await logout();
    showToast('You have been logged out.', 'info');
    navigate('/login');
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#33251D]">Profile & Settings</h1>
        <p className="text-sm text-[#817366] mt-0.5">
          Manage your account identity, profile photo, and session.
        </p>
      </div>

      {/* Horizontal Profile Header Card */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-center gap-5 min-w-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="group relative w-24 h-24 rounded-full bg-[#493323] text-[#FFFDF9] text-2xl font-semibold flex items-center justify-center overflow-hidden border-4 border-[#EAE0D2] shrink-0 focus:outline-none focus:ring-2 focus:ring-[#6F4E37]"
              title="Change profile photo"
              aria-label="Change profile photo"
            >
              {displayedPhoto ? (
                <img
                  src={displayedPhoto}
                  alt={user?.full_name || 'Profile'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{initials}</span>
              )}
              <span className="absolute inset-0 bg-[#33251D]/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Camera className="w-5 h-5 text-[#FFFDF9]" />
              </span>
            </button>

            <div className="min-w-0">
              <h2 className="text-xl font-bold text-[#33251D] truncate">{user?.full_name}</h2>
              <p className="text-sm text-[#817366] truncate">{user?.email}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EEF3EE] text-[#4D6B53] border border-[#C7D6C9]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {user?.is_active ? 'Active' : 'Inactive'}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F5F0E8] text-[#6F4E37] border border-[#E4D8C8]">
                  <Calendar className="w-3.5 h-3.5" />
                  Joined {joinedDate}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#33251D] bg-[#F5F0E8] hover:bg-[#EAE0D2] border border-[#E4D8C8] rounded-lg transition-colors"
            >
              <Camera className="w-3.5 h-3.5 text-[#6F4E37]" />
              {displayedPhoto ? 'Change Photo' : 'Upload Photo'}
            </button>
            {displayedPhoto && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#9E4737] bg-[#F7EBE8] hover:bg-[#E3BFB8]/40 border border-[#E3BFB8] rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Linear-style Settings Rows */}
      <form
        onSubmit={handleSave}
        className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card overflow-hidden"
      >
        <div className="divide-y divide-[#E4D8C8]">
          {error && (
            <div className="px-6 py-3.5 bg-[#F7EBE8] text-sm text-[#9E4737]">{error}</div>
          )}

          <div className="p-6 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="sm:w-1/3">
              <label htmlFor="profile-name" className="block text-sm font-semibold text-[#33251D]">
                Full Name
              </label>
              <p className="text-xs text-[#817366] mt-0.5">Shown in your workspace greeting.</p>
            </div>
            <div className="sm:w-2/3 relative">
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

          <div className="p-6 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="sm:w-1/3">
              <label htmlFor="profile-email" className="block text-sm font-semibold text-[#33251D]">
                Email Address
              </label>
              <p className="text-xs text-[#817366] mt-0.5">Your unique sign-in identifier.</p>
            </div>
            <div className="sm:w-2/3 relative">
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

        <div className="px-6 py-4 bg-[#F5F0E8]/60 border-t border-[#E4D8C8] flex items-center justify-between gap-4">
          <span className="text-xs text-[#817366]">
            Photo formats: JPEG, PNG, WebP, GIF (max 5 MB)
          </span>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg transition-colors disabled:opacity-60 shrink-0"
          >
            {saving && (
              <LoadingSpinner size="sm" className="border-[#FFFDF9] border-t-transparent" />
            )}
            Save Changes
          </button>
        </div>
      </form>

      {/* Session Card */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-6 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-[#33251D]">Account Session</h2>
          <p className="text-xs text-[#817366] mt-0.5">
            Sign out of your current authenticated TaskFlow session.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-[#9E4737] bg-[#F7EBE8] hover:bg-[#E3BFB8]/40 border border-[#E3BFB8] rounded-lg transition-colors shrink-0"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );
}
