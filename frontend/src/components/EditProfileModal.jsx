import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ImageUp,
  Link as LinkIcon,
  Loader2,
  RotateCcw,
  Save,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from '../api/auth';
import { extractErrorMessage } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { useTranslation } from '../store/i18nStore';
import { UserAvatar } from './UserAvatar';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

function isValidHttpUrl(value) {
  if (!value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isDicebearSeedUrl(value) {
  if (!value || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.hostname.toLowerCase() === 'api.dicebear.com' && parsed.searchParams.has('seed');
  } catch {
    return false;
  }
}

function buildDicebearInitialsUrl(name) {
  const cleaned = (name || '').trim();
  if (!cleaned) return '';
  const params = new URLSearchParams({
    seed: cleaned,
    backgroundType: 'gradientLinear',
  });
  return `https://api.dicebear.com/7.x/initials/svg?${params.toString()}`;
}

export function EditProfileModal({ user, onClose, onUpdated = null }) {
  const { t } = useTranslation();
  const setUser = useAuthStore((s) => s.setUser);
  const fileInputRef = useRef(null);

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [localPreviewUrl, setLocalPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const bioLength = bio.length;
  const effectiveName = fullName.trim() || user?.full_name || '';

  const previewAvatarUrl = localPreviewUrl
    ? localPreviewUrl
    : isDicebearSeedUrl(avatarUrl)
      ? buildDicebearInitialsUrl(effectiveName)
      : avatarUrl.trim();

  const handleFullNameChange = (nextName) => {
    setFullName(nextName);
    if (isDicebearSeedUrl(avatarUrl) && nextName.trim()) {
      setAvatarUrl(buildDicebearInitialsUrl(nextName));
    }
  };

  const handleResetToInitials = () => {
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
      setLocalPreviewUrl('');
    }
    setAvatarUrl('');
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    setError('');

    if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
      const msg = t('profile.uploadInvalidType');
      setError(msg);
      toast.error(msg);
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      const msg = t('profile.uploadTooLarge');
      setError(msg);
      toast.error(msg);
      return;
    }

    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    setLocalPreviewUrl(objectUrl);
    setUploadingAvatar(true);

    try {
      const updated = await authApi.uploadAvatar(file);
      setAvatarUrl(updated.avatar_url || '');
      setUser(updated);
      toast.success(t('profile.uploadSuccess'));
      if (onUpdated) onUpdated(updated);
      URL.revokeObjectURL(objectUrl);
      setLocalPreviewUrl('');
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      setLocalPreviewUrl('');
      const msg = extractErrorMessage(err, t('profile.uploadFailed'));
      setError(msg);
      toast.error(msg);
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (uploadingAvatar) return;
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      handleFileUpload(droppedFile);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setError(t('profile.validationName'));
      return;
    }

    const trimmedAvatar = avatarUrl.trim();
    if (!isValidHttpUrl(trimmedAvatar)) {
      setError(t('profile.validationAvatarUrl'));
      return;
    }

    if (bio.trim().length > 500) {
      setError(t('profile.validationBio'));
      return;
    }

    setSaving(true);
    try {
      const payload = {
        avatar_url: trimmedAvatar,
        bio: bio.trim(),
      };
      if (trimmedName !== (user?.full_name || '').trim() || isDicebearSeedUrl(trimmedAvatar)) {
        payload.full_name = trimmedName;
      }

      const updated = await authApi.updateProfile(payload);
      setUser(updated);
      toast.success(t('profile.updateSuccess'));
      if (onUpdated) onUpdated(updated);
      onClose();
    } catch (err) {
      const msg = extractErrorMessage(err, t('app.errorUnexpected'));
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-900 outline-none';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-lg border border-slate-200 dark:border-slate-800 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {t('profile.editTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Live Avatar Preview */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="relative">
              <UserAvatar fullName={effectiveName} avatarUrl={previewAvatarUrl} size="lg" />
              {uploadingAvatar && (
                <div className="absolute inset-0 rounded-2xl bg-slate-900/60 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-white" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {effectiveName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
              <p className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-1">
                {uploadingAvatar ? t('profile.uploadingAvatar') : t('profile.avatarPreviewHint')}
              </p>
            </div>
          </div>

          {/* Drag & Drop / File Upload Zone (Cloudinary) */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {t('profile.uploadPhotoLabel')}
              </span>
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={handleResetToInitials}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 disabled:opacity-50 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('profile.resetAvatar')}
              </button>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !uploadingAvatar && fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !uploadingAvatar) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`cursor-pointer rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:border-indigo-400 dark:hover:border-indigo-600'
              } ${uploadingAvatar ? 'opacity-60 pointer-events-none' : ''}`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files?.[0])}
              />
              <div className="flex flex-col items-center gap-1.5">
                {uploadingAvatar ? (
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-600 dark:text-indigo-400" />
                ) : (
                  <ImageUp className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                )}
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {uploadingAvatar ? t('profile.uploadingAvatar') : t('profile.uploadDropText')}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('profile.uploadDropHint')}
                </p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('auth.fullName')}
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(e) => handleFullNameChange(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('profile.avatarUrlLabel')}
            </label>
            <div className="relative">
              <LinkIcon className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                maxLength={500}
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://res.cloudinary.com/..."
                className={`${inputClass} ps-10`}
              />
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t('profile.avatarUrlHelper')}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t('profile.bioLabel')}
              </label>
              <span
                className={`text-xs tabular-nums ${
                  bioLength > 500
                    ? 'text-rose-600 dark:text-rose-400 font-semibold'
                    : 'text-slate-400'
                }`}
              >
                {bioLength} / 500
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={500}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={t('profile.bioPlaceholder')}
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {t('teacher.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving || uploadingAvatar}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? t('teacher.saving') : t('teacher.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
