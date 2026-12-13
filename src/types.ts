export type EventCategory =
  | 'Tech Talk'
  | 'Study Jam'
  | 'Info Session'
  | 'Workshop'
  | 'Hackathon'
  | 'Community';

export type DriveLinkType = 'folder' | 'photos' | 'video' | 'raw';

export interface GDriveLinkItem {
  id: string;
  label: string;
  url: string;
  type: DriveLinkType;
  /** Only populated in Admin Studio; never sent to public visitors */
  password?: string;
  /** Server-computed lock indicator safe for public visitors */
  isLocked?: boolean;
}

export interface PreviewPhoto {
  id: string;
  url: string;
  originalUrl: string;
  caption?: string;
}

export interface EventAlbum {
  id: string;
  title: string;
  eventDate: string; // YYYY-MM-DD
  category: EventCategory;
  location: string;
  description: string;
  photographer: string;
  photoCountLabel: string;
  coverUrl: string;
  primaryGdriveUrl: string;
  gdriveLinks: GDriveLinkItem[];
  previewPhotos: PreviewPhoto[];
  isFeatured: boolean;
  isPublished: boolean;
  period: string;
}

export interface CreativeAdmin {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
}

export interface MediaItem {
  id: string;
  albumId: string;
  subfolderId: string;
  driveFileId: string;
  name: string;
  mimeType: string;
  fileSize: number;
  modifiedTime: string;
  sortOrder: number;
}
