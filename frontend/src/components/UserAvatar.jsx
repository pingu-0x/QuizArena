import { useEffect, useState } from 'react';

function getInitials(name = '') {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0][0].toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

const SIZE_CLASSES = {
  xs: 'w-7 h-7 text-xs rounded-full',
  sm: 'w-9 h-9 text-xs rounded-full',
  md: 'w-12 h-12 text-base rounded-2xl',
  lg: 'w-16 h-16 text-2xl rounded-2xl',
  xl: 'w-20 h-20 text-2xl rounded-2xl',
};

export function UserAvatar({
  fullName = '',
  avatarUrl = null,
  size = 'sm',
  variant = 'solid',
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const trimmedUrl = typeof avatarUrl === 'string' ? avatarUrl.trim() : '';
  const showImage = Boolean(trimmedUrl) && !imgFailed;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.sm;
  const fallbackBg =
    variant === 'glass'
      ? 'bg-white/20 backdrop-blur text-white'
      : 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white';

  if (showImage) {
    return (
      <img
        src={trimmedUrl}
        alt={fullName || 'Avatar'}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} object-cover shrink-0 border border-white/20 shadow-sm bg-slate-200 dark:bg-slate-800 ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={fullName || 'Avatar'}
      className={`${sizeClass} ${fallbackBg} font-bold inline-flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {getInitials(fullName)}
    </span>
  );
}
