import { useState } from 'react';
import { AlertCircle, Link as LinkIcon, Loader2, RotateCcw, Save, User, X } from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from '../api/auth';
import { extractErrorMessage } from '../api/client';
import { useAuthStore } from '../store/authStore';
import { useTranslation } from '../store/i18nStore';
import { UserAvatar } from './UserAvatar';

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

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const bioLength = bio.length;
  const effectiveName = fullName.trim() || user?.full_name || '';

  // Live preview: if avatarUrl is a DiceBear URL, sync its seed live with fullName;
  // if empty, UserAvatar renders clean initials derived directly from effectiveName.
  const previewAvatarUrl = isDicebearSeedUrl(avatarUrl)
    ? buildDicebearInitialsUrl(effectiveName)
    : avatarUrl.trim();

  const handleFullNameChange = (nextName) => {
    setFullName(nextName);
    if (isDicebearSeedUrl(avatarUrl) && nextName.trim()) {
      setAvatarUrl(buildDicebearInitialsUrl(nextName));
    }
  };

  const handleResetToInitials = () => {
    setAvatarUrl('');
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
      // Include full_name if changed (or if avatar is still a DiceBear URL needing seed sync)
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
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-lg border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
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
            <UserAvatar fullName={effectiveName} avatarUrl={previewAvatarUrl} size="lg" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {effectiveName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
              <p className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-1">
                {t('profile.avatarPreviewHint')}
              </p>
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
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t('profile.avatarUrlLabel')}
              </label>
              <button
                type="button"
                onClick={handleResetToInitials}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('profile.resetAvatar')}
              </button>
            </div>
            <div className="relative">
              <LinkIcon className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                maxLength={500}
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://api.dicebear.com/7.x/initials/svg?seed=QuizArena"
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
              disabled={saving}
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
