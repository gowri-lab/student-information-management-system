import React, { useState } from 'react';
import { getAssetUrl } from '../services/api';

function getInitials(name) {
  if (!name) return 'ST';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Avatar({ src, name, size = 'md', className = '' }) {
  const [imgError, setImgError] = useState(false);

  const sizeClasses = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-24 w-24 text-2xl',
  };

  const resolvedUrl = src ? getAssetUrl(src) : '';

  if (resolvedUrl && !imgError) {
    return (
      <img
        src={resolvedUrl}
        alt={name || 'Student photo'}
        onError={() => setImgError(true)}
        className={`shrink-0 rounded-full border border-slate-200 object-cover bg-slate-100 ${sizeClasses[size] || sizeClasses.md} ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700 border border-blue-200 ${sizeClasses[size] || sizeClasses.md} ${className}`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
}
