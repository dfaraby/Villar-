import React, { useEffect, useState } from 'react';

interface UserAvatarProps {
  name?: string;
  avatar?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  borderClassName?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-[11px]',
  sm: 'w-7 h-7 text-xs',
  md: 'w-8 h-8 text-xs',
  lg: 'w-10 h-10 text-sm',
  xl: 'w-20 h-20 text-2xl',
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name = 'U',
  avatar,
  size = 'md',
  className = '',
  borderClassName = 'border border-[#B8935A]',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatar]);

  const safeName = typeof name === 'string' && name.trim() ? name.trim() : 'U';
  const safeAvatar = typeof avatar === 'string' && avatar.trim() ? avatar.trim() : undefined;
  const initial = safeName.charAt(0).toUpperCase() || 'U';
  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  if (safeAvatar && !imgFailed) {
    return (
      <img
        src={safeAvatar}
        alt={safeName}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeCls} rounded-full object-cover shrink-0 ${borderClassName} ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={safeName}
      className={`${sizeCls} rounded-full bg-[#B8935A] text-white flex items-center justify-center font-bold shrink-0 ${className}`}
    >
      {initial}
    </div>
  );
};
