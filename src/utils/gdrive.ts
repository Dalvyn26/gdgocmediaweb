import type { EventCategory } from '../types';

export const ALL_EVENT_CATEGORIES: EventCategory[] = [
  'Tech Talk',
  'Study Jam',
  'Info Session',
  'Workshop',
  'Hackathon',
  'Community',
];

export function getCategoryTheme(category: EventCategory): {
  bg: string;
  text: string;
  dot: string;
  border: string;
  star: string;
  puzzle: string;
} {
  switch (category) {
    case 'Tech Talk':
      return {
        bg: '#EBF2FF',
        text: '#0061FF',
        dot: '#0061FF',
        border: 'rgba(67, 133, 243, 0.28)',
        star: '/assets/star-blue.png',
        puzzle: '/assets/puzzle-blue.png',
      };
    case 'Study Jam':
      return {
        bg: '#E7F8EF',
        text: '#00914A',
        dot: '#109D58',
        border: 'rgba(16, 157, 88, 0.28)',
        star: '/assets/star-green.png',
        puzzle: '/assets/puzzle-green.png',
      };
    case 'Info Session':
      return {
        bg: '#FFF4D5',
        text: '#B45309',
        dot: '#FF9A0D',
        border: 'rgba(255, 154, 13, 0.35)',
        star: '/assets/star-yellow.png',
        puzzle: '/assets/puzzle-yellow.png',
      };
    case 'Workshop':
      return {
        bg: '#FEECEB',
        text: '#C43225',
        dot: '#EA4335',
        border: 'rgba(234, 67, 53, 0.28)',
        star: '/assets/star-red.png',
        puzzle: '/assets/puzzle-red.png',
      };
    case 'Hackathon':
      return {
        bg: '#EBF2FF',
        text: '#0061FF',
        dot: '#4385F3',
        border: 'rgba(0, 97, 255, 0.28)',
        star: '/assets/star-blue.png',
        puzzle: '/assets/puzzle-blue.png',
      };
    case 'Community':
      return {
        bg: '#E7F8EF',
        text: '#00914A',
        dot: '#00914A',
        border: 'rgba(0, 145, 74, 0.28)',
        star: '/assets/star-green.png',
        puzzle: '/assets/puzzle-green.png',
      };
  }
}

/**
 * Extracts Google Drive File ID from common sharing URL formats:
 * - https://drive.google.com/file/d/<ID>/view?usp=sharing
 * - https://drive.google.com/open?id=<ID>
 * - https://drive.google.com/uc?id=<ID>&export=view
 * - https://drive.google.com/thumbnail?id=<ID>&sz=w1600
 * - https://lh3.googleusercontent.com/d/<ID>
 */
export function extractGDriveFileId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  const fileDMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,})/);
  if (fileDMatch) return fileDMatch[1];

  const lh3Match = trimmed.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/);
  if (lh3Match) return lh3Match[1];

  const queryIdMatch = trimmed.match(
    /drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*[?&]?id=([a-zA-Z0-9_-]{10,})/
  );
  if (queryIdMatch) return queryIdMatch[1];

  return null;
}

/**
 * Extracts Google Drive Folder ID from folder URLs:
 * - https://drive.google.com/drive/folders/<ID>?usp=sharing
 * - https://drive.google.com/drive/u/0/folders/<ID>
 */
export function extractGDriveFolderId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  const folderMatch = trimmed.match(
    /drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([a-zA-Z0-9_-]{10,})/
  );
  if (folderMatch) return folderMatch[1];

  return null;
}

/**
 * Converts a pasted Google Drive image link into a directly embeddable <img> URL.
 * Leaves non-Drive URLs (Supabase Storage, data URLs, normal image URLs) untouched.
 */
export function resolveDisplayImageUrl(url: string, width = 1400): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  const fileId = extractGDriveFileId(trimmed);
  if (fileId) {
    return `https://drive.google.com/thumbnail?id=${fileId}&sz=w${width}`;
  }
  return trimmed;
}

/**
 * Alternate fallback URL if Google Drive thumbnail fails for a Drive file ID.
 */
export function getFallbackImageUrl(url: string): string | null {
  const fileId = extractGDriveFileId(url);
  if (fileId) {
    return `https://lh3.googleusercontent.com/d/${fileId}=w1400`;
  }
  return null;
}

/**
 * Builds Google Drive's official public embedded folder grid URL when a folder ID is present.
 */
export function getGDriveFolderEmbedUrl(url: string): string | null {
  const folderId = extractGDriveFolderId(url);
  if (!folderId) return null;
  return `https://drive.google.com/embeddedfolderview?id=${folderId}#grid`;
}

export function getDriveThumbUrl(fileId: string, width = 640): string {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w${width}`;
}

export function getDriveHighResUrl(fileId: string): string {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w2000`;
}

export function getDriveFallbackUrl(fileId: string, width = 1200): string {
  return `https://lh3.googleusercontent.com/d/${fileId}=w${width}`;
}

export function getDriveDownloadUrl(fileId: string): string {
  return `https://drive.google.com/uc?export=download&id=${fileId}`;
}

export function getDriveVideoPreviewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/preview`;
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isGDriveUrl(url: string): boolean {
  return /drive\.google\.com|lh3\.googleusercontent\.com/i.test(url);
}

export function formatDateId(dateStr: string): string {
  try {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function formatShortDateId(dateStr: string): string {
  try {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}
