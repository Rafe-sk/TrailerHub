import { useState } from 'react';
import MovieOutlined from '@mui/icons-material/MovieOutlined';
import PersonOutline from '@mui/icons-material/PersonOutline';

export function imageUrl(path, size) {
  return typeof path === 'string' && /^\/[a-zA-Z0-9_.-]+$/.test(path) ? `https://image.tmdb.org/t/p/${size}${path}` : '';
}

export function MovieArtwork({ path, size, alt, priority = false, person = false, className = '' }) {
  const src = imageUrl(path, size);
  const [failedSource, setFailedSource] = useState();
  const Icon = person ? PersonOutline : MovieOutlined;
  return src && failedSource !== src ? (
    <img className={className} src={src} alt={alt} loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'} decoding="async" onError={() => setFailedSource(src)} />
  ) : (
    <div className={`artwork-fallback ${className}`} role={alt ? 'img' : undefined} aria-label={alt ? `${alt} unavailable` : undefined}>
      <Icon aria-hidden="true" />
    </div>
  );
}

export function yearOf(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.slice(0, 4) : '';
}
