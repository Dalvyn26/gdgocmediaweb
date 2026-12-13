import type { EventAlbum } from '../types';
import { EVENT_COVERS } from '../utils/eventCovers';

/**
 * Safe example album templates (no real private Google Drive folder IDs or passwords).
 * Real production albums, subfolder passwords, and indexed media live exclusively in Supabase.
 */
export const INITIAL_ALBUMS: EventAlbum[] = [
  {
    id: 'alb-sample-study-jam',
    title: 'Study Jam GDGoC Universitas Hasanuddin',
    eventDate: '2026-12-12',
    category: 'Study Jam',
    location: 'Universitas Hasanuddin',
    description:
      'Contoh template album dokumentasi Study Jam GDGoC Universitas Hasanuddin. Ganti dengan link subfolder Google Drive asli melalui Studio Creative Media.',
    photographer: 'Creative Media GDGoC UnHas',
    photoCountLabel: 'Sample Album',
    coverUrl: EVENT_COVERS.flutterStudyJam,
    primaryGdriveUrl: '',
    gdriveLinks: [
      {
        id: 'lnk-sample-member',
        label: 'Member_Photo',
        url: 'https://drive.google.com/drive/folders/REPLACE_WITH_MEMBER_FOLDER_ID',
        type: 'photos',
        password: '',
      },
      {
        id: 'lnk-sample-core',
        label: 'CoreTeam_Photo',
        url: 'https://drive.google.com/drive/folders/REPLACE_WITH_CORETEAM_FOLDER_ID',
        type: 'photos',
        password: '',
      },
    ],
    previewPhotos: [],
    isFeatured: true,
    isPublished: true,
    period: '2026/2027',
  },
];
