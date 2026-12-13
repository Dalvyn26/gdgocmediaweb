import { useEffect, useState } from 'react';
import { getFallbackImageUrl, resolveDisplayImageUrl } from '../utils/gdrive';
import { createFallbackAlbumCover } from '../utils/eventCovers';

interface DriveImageProps {
  src: string;
  alt: string;
  fallbackTitle?: string;
  fallbackCategory?: string;
  className?: string;
}

export function DriveImage({
  src,
  alt,
  fallbackTitle = 'GDGoC UnHas',
  fallbackCategory = 'Event',
  className = '',
}: DriveImageProps) {
  const primary = resolveDisplayImageUrl(src);
  const [currentSrc, setCurrentSrc] = useState(
    primary || createFallbackAlbumCover(fallbackTitle, fallbackCategory)
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const next = resolveDisplayImageUrl(src);
    setCurrentSrc(next || createFallbackAlbumCover(fallbackTitle, fallbackCategory));
    setAttempt(0);
  }, [src, fallbackTitle, fallbackCategory]);

  const handleError = () => {
    if (attempt === 0) {
      const altUrl = getFallbackImageUrl(src);
      if (altUrl && altUrl !== currentSrc) {
        setAttempt(1);
        setCurrentSrc(altUrl);
        return;
      }
    }
    if (attempt < 2) {
      setAttempt(2);
      setCurrentSrc(createFallbackAlbumCover(fallbackTitle, fallbackCategory));
    }
  };

  return <img src={currentSrc} alt={alt} onError={handleError} className={className} />;
}
