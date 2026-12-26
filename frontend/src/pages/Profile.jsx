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
        month: 'long',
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#33251D]">Profile & Settings</h1>
        <p className="text-sm text-[#817366] mt-0.5">
          Manage your personal details, profile photo, and account session.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Profile Identity Card */}
        <div className="lg:col-span-4 bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] shadow-card overflow-hidden">
          <div className="h-24 bg-[#EAE0D2] border-b border-[#E4D8C8]" />

          <div className="px-6 pb-6 flex flex-col items-center text-center">
            <div className="relative -mt-14">
              <div className="w-28 h-28 rounded-full bg-[#493323] text-[#FFFDF9] text-2xl font-semibold flex items-center justify-center overflow-hidden border-4 border-[#FFFDF9] ring-1 ring-[#D6C2A8] shadow-card">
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
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-[#493323] hover:bg-[#33251D] text-[#FFFDF9] border-2 border-[#FFFDF9] flex items-center justify-center shadow-card transition-colors"
                title="Upload profile photo"
                aria-label="Upload profile photo"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <h2 className="mt-3.5 text-lg font-bold text-[#33251D] truncate max-w-full">
              {user?.full_name}
            </h2>
            <p className="text-xs text-[#817366] truncate max-w-full">{user?.email}</p>

            <span className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EEF3EE] text-[#4D6B53] border border-[#C7D6C9]">
              <ShieldCheck className="w-3.5 h-3.5" />
              {user?.is_active ? 'Active Account' : 'Inactive'}
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handlePhotoChange}
              className="hidden"
            />

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 w-full">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#33251D] bg-[#F5F0E8] hover:bg-[#EAE0D2] border border-[#E4D8C8] rounded-lg transition-colors"
              >
                <Camera className="w-3.5 h-3.5 text-[#6F4E37]" />
                {displayedPhoto ? 'Change Photo' : 'Upload Photo'}
              </button>
              {displayedPhoto && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#9E4737] bg-[#F7EBE8] hover:bg-[#E3BFB8]/40 border border-[#E3BFB8] rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              )}
            </div>

            <p className="mt-3 text-[11px] text-[#817366]">
              JPEG, PNG, WebP, or GIF up to 5 MB
            </p>
          </div>

          <div className="px-6 py-4 bg-[#F5F0E8]/60 border-t border-[#E4D8C8] flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#817366]">
              <Calendar className="w-3.5 h-3.5 text-[#6F4E37]" />
              Member since
            </span>
            <span className="font-semibold text-[#33251D]">{joinedDate}</span>
          </div>
        </div>

        {/* Right Column: Personal Info Form & Session */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-6 shadow-card">
            <div className="mb-5">
              <h2 className="text-base font-semibold text-[#33251D]">Personal Information</h2>
              <p className="text-xs text-[#817366] mt-0.5">
                Update your display name or save your new profile photo.
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-[#F7EBE8] border border-[#E3BFB8] text-sm text-[#9E4737]">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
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
                <p className="mt-1 text-xs text-[#817366]">
                  Your email address is used as your unique sign-in identifier.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] bg-[#493323] hover:bg-[#33251D] rounded-lg transition-colors disabled:opacity-60"
                >
                  {saving && (
                    <LoadingSpinner size="sm" className="border-[#FFFDF9] border-t-transparent" />
                  )}
                  Save Changes
                </button>
              </div>
            </form>
          </div>

          <div className="bg-[#FFFDF9] rounded-2xl border border-[#E4D8C8] p-6 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[#33251D]">Session</h2>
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
      </div>
    </div>
  );
}
