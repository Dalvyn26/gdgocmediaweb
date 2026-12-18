import type { CSSProperties } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  Camera,
  CheckCircle2,
  Database,
  Edit3,
  Eye,
  EyeOff,
  FolderOpen,
  Images,
  Link2,
  Lock,
  LogOut,
  MapPin,
  Pin,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useGallery } from '../context/GalleryContext';
import type { EventAlbum, EventCategory } from '../types';
import {
  ALL_EVENT_CATEGORIES,
  formatShortDateId,
  getCategoryTheme,
} from '../utils/gdrive';
import { DriveImage } from './DriveImage';
import { AlbumDetailModal } from './AlbumDetailModal';
import { AlbumEditorModal } from './AlbumEditorModal';
import { AdminLoginModal } from './AdminLoginModal';

type ActiveView = 'galeri' | 'studio';

interface GdgNavState {
  gdgNav: 'home' | 'studio' | 'login' | 'editor' | 'album' | 'subfolder' | 'lightbox';
  albumId?: string;
  subfolderId?: string;
  photoIndex?: number;
  returnView?: ActiveView;
}

export function CreativeMediaApp() {
  const {
    albums,
    currentAdmin,
    isSyncing,
    refreshGallery,
    logoutAdmin,
    deleteAlbum,
    toggleFeatured,
    togglePublished,
    resetDemoAlbums,
  } = useGallery();

  const [view, setView] = useState<ActiveView>('galeri');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | EventCategory>('Semua');

  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const [activeSubfolderId, setActiveSubfolderId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [editingAlbum, setEditingAlbum] = useState<EventAlbum | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Sync browser history so pressing the phone Back button navigates inside the app instead of exiting
  useEffect(() => {
    const current = window.history.state as GdgNavState | null;
    if (!current || !current.gdgNav) {
      window.history.replaceState({ gdgNav: 'home' } satisfies GdgNavState, '');
    }

    const handlePopState = (e: PopStateEvent) => {
      const st = (e.state as GdgNavState | null) ?? { gdgNav: 'home' };

      if (st.gdgNav === 'lightbox' && st.albumId && st.subfolderId) {
        setShowLoginModal(false);
        setShowEditor(false);
        if (st.returnView) setView(st.returnView);
        setSelectedAlbumId(st.albumId);
        setActiveSubfolderId(st.subfolderId);
        setLightboxIndex(typeof st.photoIndex === 'number' ? st.photoIndex : 0);
        return;
      }

      if (st.gdgNav === 'subfolder' && st.albumId && st.subfolderId) {
        setShowLoginModal(false);
        setShowEditor(false);
        if (st.returnView) setView(st.returnView);
        setSelectedAlbumId(st.albumId);
        setActiveSubfolderId(st.subfolderId);
        setLightboxIndex(null);
        return;
      }

      if (st.gdgNav === 'album' && st.albumId) {
        setShowLoginModal(false);
        setShowEditor(false);
        if (st.returnView) setView(st.returnView);
        setSelectedAlbumId(st.albumId);
        setActiveSubfolderId(null);
        setLightboxIndex(null);
        return;
      }

      if (st.gdgNav === 'studio') {
        setSelectedAlbumId(null);
        setActiveSubfolderId(null);
        setLightboxIndex(null);
        setShowEditor(false);
        setShowLoginModal(false);
        setView('studio');
        return;
      }

      if (st.gdgNav === 'login') {
        setSelectedAlbumId(null);
        setActiveSubfolderId(null);
        setLightboxIndex(null);
        setShowEditor(false);
        setShowLoginModal(true);
        return;
      }

      if (st.gdgNav === 'editor') {
        setSelectedAlbumId(null);
        setActiveSubfolderId(null);
        setLightboxIndex(null);
        setShowLoginModal(false);
        setShowEditor(true);
        return;
      }

      // Default: Home (Galeri Publik)
      setSelectedAlbumId(null);
      setActiveSubfolderId(null);
      setLightboxIndex(null);
      setShowEditor(false);
      setShowLoginModal(false);
      setView('galeri');
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openAlbum = useCallback(
    (albumId: string) => {
      setSelectedAlbumId(albumId);
      setActiveSubfolderId(null);
      setLightboxIndex(null);
      window.history.pushState(
        { gdgNav: 'album', albumId, returnView: view } satisfies GdgNavState,
        ''
      );
    },
    [view]
  );

  const handleSelectSubfolder = useCallback(
    (subfolderId: string | null, replace = false) => {
      if (subfolderId === null) {
        const st = window.history.state as GdgNavState | null;
        if (st?.gdgNav === 'subfolder') {
          window.history.back();
        } else if (st?.gdgNav === 'lightbox') {
          window.history.go(-2);
        } else {
          setActiveSubfolderId(null);
          setLightboxIndex(null);
        }
        return;
      }

      if (!selectedAlbumId) return;
      setActiveSubfolderId(subfolderId);
      setLightboxIndex(null);
      const nextState: GdgNavState = {
        gdgNav: 'subfolder',
        albumId: selectedAlbumId,
        subfolderId,
        returnView: view,
      };
      if (replace) {
        window.history.replaceState(nextState, '');
      } else {
        window.history.pushState(nextState, '');
      }
    },
    [selectedAlbumId, view]
  );

  const handleSelectLightbox = useCallback(
    (index: number | null, replace = false) => {
      if (index === null) {
        const st = window.history.state as GdgNavState | null;
        if (st?.gdgNav === 'lightbox') {
          window.history.back();
        } else {
          setLightboxIndex(null);
        }
        return;
      }

      if (!selectedAlbumId || !activeSubfolderId) return;
      setLightboxIndex(index);
      const nextState: GdgNavState = {
        gdgNav: 'lightbox',
        albumId: selectedAlbumId,
        subfolderId: activeSubfolderId,
        photoIndex: index,
        returnView: view,
      };
      if (replace) {
        window.history.replaceState(nextState, '');
      } else {
        window.history.pushState(nextState, '');
      }
    },
    [selectedAlbumId, activeSubfolderId, view]
  );

  const handleCloseAlbum = useCallback(() => {
    const st = window.history.state as GdgNavState | null;
    if (st?.gdgNav === 'lightbox') {
      window.history.go(-3);
    } else if (st?.gdgNav === 'subfolder') {
      window.history.go(-2);
    } else if (st?.gdgNav === 'album') {
      window.history.back();
    } else {
      setSelectedAlbumId(null);
      setActiveSubfolderId(null);
      setLightboxIndex(null);
    }
  }, []);

  const navigateView = useCallback((nextView: ActiveView) => {
    setView(nextView);
    const st = window.history.state as GdgNavState | null;
    if (nextView === 'studio' && st?.gdgNav !== 'studio') {
      window.history.pushState({ gdgNav: 'studio' } satisfies GdgNavState, '');
    } else if (nextView === 'galeri') {
      if (st?.gdgNav === 'studio') {
        window.history.back();
      } else {
        window.history.replaceState({ gdgNav: 'home' } satisfies GdgNavState, '');
      }
    }
  }, []);

  const openLoginModal = useCallback(() => {
    setShowLoginModal(true);
    window.history.pushState({ gdgNav: 'login' } satisfies GdgNavState, '');
  }, []);

  const closeLoginModal = useCallback(() => {
    const st = window.history.state as GdgNavState | null;
    if (st?.gdgNav === 'login') {
      window.history.back();
    } else {
      setShowLoginModal(false);
    }
  }, []);

  const openEditorModal = useCallback((albumToEdit: EventAlbum | null) => {
    setEditingAlbum(albumToEdit);
    setShowEditor(true);
    window.history.pushState(
      { gdgNav: 'editor', albumId: albumToEdit?.id } satisfies GdgNavState,
      ''
    );
  }, []);

  const closeEditorModal = useCallback(() => {
    const st = window.history.state as GdgNavState | null;
    if (st?.gdgNav === 'editor') {
      window.history.back();
    } else {
      setShowEditor(false);
      setEditingAlbum(null);
    }
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const publishedAlbums = useMemo(
    () => albums.filter((a) => a.isPublished),
    [albums]
  );

  const featuredAlbum = useMemo(
    () => publishedAlbums.find((a) => a.isFeatured) ?? publishedAlbums[0] ?? null,
    [publishedAlbums]
  );

  const filteredPublicAlbums = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishedAlbums.filter((a) => {
      if (categoryFilter !== 'Semua' && a.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.photographer.toLowerCase().includes(q)
      );
    });
  }, [publishedAlbums, search, categoryFilter]);

  const totalDriveLinks = useMemo(
    () => publishedAlbums.reduce((sum, a) => sum + a.gdriveLinks.length, 0),
    [publishedAlbums]
  );

  const heroShowcaseAlbums = useMemo(() => publishedAlbums.slice(0, 3), [publishedAlbums]);

  const selectedAlbum = useMemo(
    () => albums.find((a) => a.id === selectedAlbumId) ?? null,
    [albums, selectedAlbumId]
  );

  return (
    <div className="min-h-screen relative overflow-x-hidden pb-24 sm:pb-14">
      {/* Floating GDGoC 3D decorative elements from Asset/ */}
      <img
        src="/assets/puzzle-blue.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none fixed -top-8 -right-8 w-36 sm:w-52 opacity-30 animate-float-slow"
      />
      <img
        src="/assets/puzzle-yellow.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none fixed -bottom-10 -left-10 w-36 sm:w-52 opacity-35 animate-float-delayed"
      />
      <img
        src="/assets/star-blue.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none hidden xl:block fixed top-1/2 left-5 w-11 opacity-35 animate-twinkle"
      />
      <img
        src="/assets/chevron-green.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none hidden xl:block fixed top-2/3 right-6 w-12 opacity-30 animate-float-gentle"
      />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 bg-[#FFFDF7]/90 backdrop-blur-xl border-b border-black/8 px-4 sm:px-6 py-3 transition-shadow">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <button
            onClick={() => navigateView('galeri')}
            className="group flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
          >
            <img
              src="/assets/logo-gdgoc.png"
              alt="Logo GDGoC"
              className="w-9 h-6 object-contain shrink-0 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm sm:text-base font-extrabold text-[#000000] truncate leading-tight">
                  GDGoC UnHas
                </span>
                <span className="hidden xs:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FFF4D5] text-[#B45309]">
                  Creative Media
                </span>
              </div>
              <p className="text-[11px] font-medium text-[#747474] truncate">
                Arsip Foto &amp; Google Drive Event
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {/* Live Supabase Status — only shown in Admin Studio page */}
            {currentAdmin && view === 'studio' && (
              <button
                onClick={() => void refreshGallery()}
                title="Sinkronkan ulang dari Supabase"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-[#E7F8EF] text-[#00914A] border border-[#109D58]/25 hover:bg-[#109D58]/15 transition cursor-pointer"
              >
                {isSyncing ? (
                  <RefreshCw className="w-3 h-3 animate-spin" />
                ) : (
                  <Database className="w-3 h-3" />
                )}
                {isSyncing ? 'Sync...' : 'Supabase Live'}
              </button>
            )}

            {currentAdmin ? (
              <>
                <div className="hidden sm:flex items-center bg-black/5 p-1 rounded-full">
                  <button
                    onClick={() => navigateView('galeri')}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                      view === 'galeri' ? 'bg-white text-[#000000] shadow-xs' : 'text-[#747474]'
                    }`}
                  >
                    Galeri Publik
                  </button>
                  <button
                    onClick={() => navigateView('studio')}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                      view === 'studio' ? 'bg-[#0061FF] text-white shadow-xs' : 'text-[#747474]'
                    }`}
                  >
                    Studio Media
                  </button>
                </div>

                <button
                  onClick={() => openEditorModal(null)}
                  className="btn-glow-blue rounded-full px-3.5 sm:px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Tambah Album</span>
                  <span className="sm:hidden">Album</span>
                </button>

                <button
                  onClick={() => {
                    void logoutAdmin();
                    navigateView('galeri');
                    showToast('Keluar dari mode Creative Media.');
                  }}
                  title="Keluar Creative Media"
                  className="p-2 rounded-full bg-[#FEECEB] text-[#C43225] hover:bg-[#EA4335]/15 cursor-pointer transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                onClick={openLoginModal}
                className="btn-glow-blue rounded-full px-3.5 sm:px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Login Creative Media</span>
                <span className="sm:hidden">Creative Media</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="animate-toast-in fixed top-18 left-1/2 z-50 bg-[#000000] text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2 whitespace-nowrap border border-white/10">
          <CheckCircle2 className="w-4 h-4 text-[#109D58]" />
          {toast}
        </div>
      )}

      <main className="relative z-10 max-w-6xl mx-auto px-3.5 sm:px-6 pt-3.5 sm:pt-7 space-y-4 sm:space-y-6">
        {/* ================================================================= */}
        {/* VIEW 1: PUBLIC EVENT PHOTO & GDRIVE GALLERY                       */}
        {/* ================================================================= */}
        {view === 'galeri' && (
          <>
            {/* Hero Section — Rich Decorative Creative Media Showcase */}
            <section className="animate-fade-up gdg-card rounded-3xl relative overflow-hidden border border-black/8">
              {/* Animated Google 4-color top accent ribbon */}
              <div className="h-1.5 w-full gdg-rainbow-bar" />

              {/* Decorative Studio Backdrop: soft pastel blobs + subtle dot grid */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
              >
                <div className="hero-dot-pattern absolute inset-y-0 right-0 w-full lg:w-[58%] opacity-55 sm:opacity-70 [mask-image:linear-gradient(to_left,black_40%,transparent_100%)]" />
                <div className="animate-blob-drift absolute -top-16 right-8 w-52 sm:w-64 h-52 sm:h-64 rounded-full bg-[#4385F3]/14 blur-3xl" />
                <div className="animate-blob-drift-delayed absolute -bottom-20 right-16 sm:right-24 w-56 sm:w-72 h-56 sm:h-72 rounded-full bg-[#FBBC05]/18 blur-3xl" />
                <div className="animate-blob-drift absolute top-1/2 left-1/3 w-44 sm:w-52 h-44 sm:h-52 rounded-full bg-[#109D58]/10 blur-3xl" />
              </div>

              {/* Floating Official GDGoC 3D Stickers */}
              <img
                src="/assets/wave-yellow.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute top-2 right-1 sm:top-4 sm:right-5 h-14 sm:h-28 opacity-70 sm:opacity-80 drop-shadow-sm animate-float-slow"
              />
              <img
                src="/assets/wave-blue.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none hidden sm:block absolute -bottom-3 right-[38%] h-16 opacity-60 drop-shadow-sm animate-float-delayed"
              />
              <img
                src="/assets/star-red.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute top-3.5 right-10 sm:top-6 sm:right-[44%] w-5 sm:w-9 opacity-80 sm:opacity-85 drop-shadow-sm animate-twinkle"
              />
              <img
                src="/assets/star-green.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none hidden sm:block absolute bottom-4 right-8 w-12 opacity-90 drop-shadow-sm animate-twinkle-delayed"
              />
              <img
                src="/assets/chevron-blue.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none hidden lg:block absolute top-[56%] left-[56.5%] w-7 opacity-55 drop-shadow-xs animate-float-gentle"
              />

              <div className="relative z-10 p-4 sm:p-8 lg:py-9 lg:px-9 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-7 lg:gap-6 items-center">
                {/* Left Column: Copy & Quick Metric Pills */}
                <div className="lg:col-span-7 space-y-2.5 sm:space-y-4">
                  <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#FFF4D5]/95 border border-[#FF9A0D]/30 text-[10.5px] sm:text-xs font-extrabold text-[#B45309] shadow-2xs hover:scale-[1.02] transition-transform whitespace-nowrap">
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF9A0D] opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF9A0D]" />
                    </span>
                    <Camera className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                    <span className="sm:hidden">Creative Media • GDGoC UnHas</span>
                    <span className="hidden sm:inline">Creative Media • GDGoC Universitas Hasanuddin</span>
                  </div>

                  <h1 className="text-[1.42rem] sm:text-4xl lg:text-[2.55rem] font-extrabold tracking-tight text-[#000000] leading-[1.15] sm:leading-[1.13]">
                    Galeri Dokumentasi &amp;{' '}
                    <span className="relative inline-block whitespace-nowrap">
                      <span className="gdg-text-shimmer">Google Drive</span>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 220 14"
                        fill="none"
                        className="absolute -bottom-1 sm:-bottom-1.5 left-0 w-full h-2.5 sm:h-3 overflow-visible"
                      >
                        <path
                          d="M3 10.5C48 3.2 152 2.2 217 9.5"
                          stroke="url(#gdgUnderline)"
                          strokeWidth="4"
                          strokeLinecap="round"
                          className="animate-draw-line"
                        />
                        <defs>
                          <linearGradient id="gdgUnderline" x1="0" y1="0" x2="220" y2="0" gradientUnits="userSpaceOnUse">
                            <stop stopColor="#4385F3" />
                            <stop offset="0.5" stopColor="#FBBC05" />
                            <stop offset="1" stopColor="#109D58" />
                          </linearGradient>
                        </defs>
                      </svg>
                    </span>{' '}
                    Foto Event
                  </h1>

                  <p className="text-[11.5px] sm:text-sm text-[#606060] leading-relaxed max-w-xl">
                    Akses semua dokumentasi resmi foto, video recap, dan folder Google Drive dari
                    seluruh rangkaian acara Google Developer Groups on Campus Universitas Hasanuddin
                    dalam satu tempat.
                  </p>

                  {/* Quick Metric Pills — Crisp 1-row 3-col strip on mobile, spacious flex on desktop */}
                  <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2.5 pt-0.5 sm:pt-1.5">
                    <div
                      style={{ '--delay': '90ms' } as CSSProperties}
                      className="animate-pop-in px-2 py-1.5 sm:px-3.5 sm:py-2 rounded-xl sm:rounded-2xl bg-[#EBF2FF]/95 border border-[#4385F3]/25 flex items-center justify-center sm:justify-start gap-1 sm:gap-2 shadow-2xs hover:-translate-y-0.5 hover:shadow-md hover:border-[#0061FF]/40 transition-all duration-200 min-w-0"
                    >
                      <span className="w-4 h-4 sm:w-6 sm:h-6 rounded-md sm:rounded-xl bg-[#0061FF]/12 flex items-center justify-center shrink-0">
                        <Images className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-[#0061FF]" />
                      </span>
                      <span className="text-[10.5px] sm:text-xs font-extrabold text-[#0061FF] tabular-nums whitespace-nowrap truncate">
                        {publishedAlbums.length} <span className="sm:hidden">Album</span>
                        <span className="hidden sm:inline">Album Event</span>
                      </span>
                    </div>

                    <div
                      style={{ '--delay': '160ms' } as CSSProperties}
                      className="animate-pop-in px-2 py-1.5 sm:px-3.5 sm:py-2 rounded-xl sm:rounded-2xl bg-[#E7F8EF]/95 border border-[#109D58]/25 flex items-center justify-center sm:justify-start gap-1 sm:gap-2 shadow-2xs hover:-translate-y-0.5 hover:shadow-md hover:border-[#00914A]/40 transition-all duration-200 min-w-0"
                    >
                      <span className="w-4 h-4 sm:w-6 sm:h-6 rounded-md sm:rounded-xl bg-[#00914A]/12 flex items-center justify-center shrink-0">
                        <Link2 className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-[#00914A]" />
                      </span>
                      <span className="text-[10.5px] sm:text-xs font-extrabold text-[#00914A] tabular-nums whitespace-nowrap truncate">
                        {totalDriveLinks} <span className="sm:hidden">Drive</span>
                        <span className="hidden sm:inline">Link Google Drive</span>
                      </span>
                    </div>

                    <div
                      style={{ '--delay': '230ms' } as CSSProperties}
                      className="animate-pop-in px-2 py-1.5 sm:px-3.5 sm:py-2 rounded-xl sm:rounded-2xl bg-[#FFF4D5]/95 border border-[#FF9A0D]/30 flex items-center justify-center sm:justify-start gap-1 sm:gap-2 shadow-2xs hover:-translate-y-0.5 hover:shadow-md hover:border-[#FF9A0D]/50 transition-all duration-200 min-w-0"
                    >
                      <span className="w-4 h-4 sm:w-6 sm:h-6 rounded-md sm:rounded-xl bg-[#FF9A0D]/15 flex items-center justify-center shrink-0">
                        <Sparkles className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-[#B45309]" />
                      </span>
                      <span className="text-[10.5px] sm:text-xs font-extrabold text-[#B45309] whitespace-nowrap truncate">
                        <span className="sm:hidden">2026/27</span>
                        <span className="hidden sm:inline">Periode 2026/2027</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Interactive Polaroid Collage & Viewfinder Showcase */}
                <div className="lg:col-span-5 relative flex items-center justify-center pt-1 pb-1 sm:pt-2 sm:pb-3 lg:py-2">
                  <div className="group/collage relative w-full max-w-[300px] sm:max-w-[380px] h-42 sm:h-64 flex items-center justify-center">
                    {/* Subtle Camera Viewfinder Corner Brackets */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0.5 left-1 sm:top-1 sm:left-2 w-4 h-4 sm:w-5 sm:h-5 border-t-2 border-l-2 border-[#0061FF]/35 rounded-tl-md transition-all duration-300 group-hover/collage:-translate-x-1 group-hover/collage:-translate-y-1 group-hover/collage:border-[#0061FF]/70"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0.5 right-1 sm:top-1 sm:right-2 w-4 h-4 sm:w-5 sm:h-5 border-t-2 border-r-2 border-[#EA4335]/35 rounded-tr-md transition-all duration-300 group-hover/collage:translate-x-1 group-hover/collage:-translate-y-1 group-hover/collage:border-[#EA4335]/70"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0.5 left-1 sm:bottom-1 sm:left-2 w-4 h-4 sm:w-5 sm:h-5 border-b-2 border-l-2 border-[#FBBC05]/45 rounded-bl-md transition-all duration-300 group-hover/collage:-translate-x-1 group-hover/collage:translate-y-1 group-hover/collage:border-[#FF9A0D]/80"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0.5 right-1 sm:bottom-1 sm:right-2 w-4 h-4 sm:w-5 sm:h-5 border-b-2 border-r-2 border-[#109D58]/35 rounded-br-md transition-all duration-300 group-hover/collage:translate-x-1 group-hover/collage:translate-y-1 group-hover/collage:border-[#109D58]/70"
                    />

                    {/* Floating REC • HD Lens Pill */}
                    <div className="animate-float-gentle absolute top-1 left-3.5 sm:top-2.5 sm:left-5 z-30 inline-flex items-center gap-1 sm:gap-1.5 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-white/94 backdrop-blur-md border border-black/8 shadow-sm sm:shadow-md text-[9px] sm:text-[10px] font-extrabold text-[#000000]">
                      <span className="relative flex h-1.5 w-1.5 sm:h-2 sm:w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#EA4335] opacity-75" />
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 sm:h-2 sm:w-2 bg-[#EA4335]" />
                      </span>
                      REC • HD ARSIP
                    </div>

                    {/* Floating 3D Yellow Star Accent */}
                    <img
                      src="/assets/star-yellow.png"
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none select-none absolute -top-1.5 right-7 sm:-top-2 sm:right-10 z-30 w-6 h-6 sm:w-9 sm:h-9 object-contain drop-shadow-md animate-twinkle"
                    />

                    {/* Back-Left Polaroid (Album #2) */}
                    {heroShowcaseAlbums[1] && (
                      <button
                        type="button"
                        onClick={() => openAlbum(heroShowcaseAlbums[1].id)}
                        title={`Buka album ${heroShowcaseAlbums[1].title}`}
                        className="polaroid-frame animate-polaroid-b absolute left-2 sm:left-4 top-6 sm:top-8 w-27 sm:w-40 p-1 pb-2 sm:p-1.5 sm:pb-3 rounded-xl sm:rounded-2xl -rotate-10 origin-bottom-right z-10 cursor-pointer text-left group-hover/collage:-rotate-14 group-hover/collage:-translate-x-2 sm:group-hover/collage:-translate-x-3 hover:!z-40 hover:!scale-108 hover:!-rotate-4"
                      >
                        <div className="h-16 sm:h-26 w-full rounded-lg sm:rounded-xl overflow-hidden bg-[#FFF4D5]">
                          <DriveImage
                            src={heroShowcaseAlbums[1].coverUrl}
                            alt={heroShowcaseAlbums[1].title}
                            fallbackTitle={heroShowcaseAlbums[1].title}
                            fallbackCategory={heroShowcaseAlbums[1].category}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <p className="mt-1 sm:mt-1.5 px-0.5 sm:px-1 text-[8.5px] sm:text-[10px] font-extrabold text-[#000000] truncate">
                          {heroShowcaseAlbums[1].title}
                        </p>
                      </button>
                    )}

                    {/* Back-Right Polaroid (Album #3) */}
                    {heroShowcaseAlbums[2] && (
                      <button
                        type="button"
                        onClick={() => openAlbum(heroShowcaseAlbums[2].id)}
                        title={`Buka album ${heroShowcaseAlbums[2].title}`}
                        className="polaroid-frame animate-polaroid-b absolute right-2 sm:right-4 top-6.5 sm:top-9 w-27 sm:w-40 p-1 pb-2 sm:p-1.5 sm:pb-3 rounded-xl sm:rounded-2xl rotate-10 origin-bottom-left z-10 cursor-pointer text-left group-hover/collage:rotate-14 group-hover/collage:translate-x-2 sm:group-hover/collage:translate-x-3 hover:!z-40 hover:!scale-108 hover:!rotate-4"
                      >
                        <div className="h-16 sm:h-26 w-full rounded-lg sm:rounded-xl overflow-hidden bg-[#E7F8EF]">
                          <DriveImage
                            src={heroShowcaseAlbums[2].coverUrl}
                            alt={heroShowcaseAlbums[2].title}
                            fallbackTitle={heroShowcaseAlbums[2].title}
                            fallbackCategory={heroShowcaseAlbums[2].category}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <p className="mt-1 sm:mt-1.5 px-0.5 sm:px-1 text-[8.5px] sm:text-[10px] font-extrabold text-[#000000] truncate">
                          {heroShowcaseAlbums[2].title}
                        </p>
                      </button>
                    )}

                    {/* Front Center Spotlight Polaroid (Newest Album #1) */}
                    {heroShowcaseAlbums[0] && (
                      <button
                        type="button"
                        onClick={() => openAlbum(heroShowcaseAlbums[0].id)}
                        title={`Buka album ${heroShowcaseAlbums[0].title}`}
                        className="polaroid-frame animate-polaroid-a relative z-20 w-37 sm:w-48 p-1.5 pb-2 sm:p-2 sm:pb-3 rounded-xl sm:rounded-2xl -rotate-2 cursor-pointer text-left group-hover/collage:rotate-0 group-hover/collage:-translate-y-1.5 hover:!scale-106"
                      >
                        <div className="relative h-22 sm:h-32 w-full rounded-lg sm:rounded-xl overflow-hidden bg-[#EBF2FF]">
                          <DriveImage
                            src={heroShowcaseAlbums[0].coverUrl}
                            alt={heroShowcaseAlbums[0].title}
                            fallbackTitle={heroShowcaseAlbums[0].title}
                            fallbackCategory={heroShowcaseAlbums[0].category}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover/collage:scale-105"
                          />
                          <span className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 px-1.5 sm:px-2 py-0.5 rounded-full text-[8px] sm:text-[9px] font-extrabold bg-black/65 text-white backdrop-blur-xs">
                            Terbaru
                          </span>
                        </div>
                        <div className="mt-1.5 sm:mt-2 px-0.5 flex items-center justify-between gap-1">
                          <div className="min-w-0">
                            <p className="text-[10px] sm:text-[11px] font-extrabold text-[#000000] truncate">
                              {heroShowcaseAlbums[0].title}
                            </p>
                            <p className="text-[8.5px] sm:text-[9px] font-semibold text-[#747474] truncate">
                              {heroShowcaseAlbums[0].photoCountLabel ||
                                formatShortDateId(heroShowcaseAlbums[0].eventDate)}
                            </p>
                          </div>
                          <span className="flex items-center gap-0.5 shrink-0" aria-hidden="true">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#4385F3]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#EA4335]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#FBBC05]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#109D58]" />
                          </span>
                        </div>
                      </button>
                    )}

                    {/* Floating Bottom Glass Pill */}
                    <div className="animate-float-delayed absolute -bottom-0.5 right-3 sm:bottom-1.5 sm:right-4 z-30 inline-flex items-center gap-1 sm:gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-[#4385F3]/20 shadow-sm sm:shadow-md text-[9px] sm:text-[10px] font-extrabold text-[#0061FF]">
                      <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#FF9A0D]" />
                      Klik Foto untuk Buka Album
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Featured Event Spotlight */}
            {featuredAlbum && !search && categoryFilter === 'Semua' && (
              <section
                style={{ '--delay': '110ms' } as CSSProperties}
                className="animate-fade-up gdg-card-cream rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative group/spotlight hover:shadow-xl transition-shadow duration-300"
              >
                <img
                  src="/assets/star-blue.png"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none select-none hidden lg:block absolute top-4 right-5 w-8 opacity-40 animate-twinkle"
                />
                <div
                  onClick={() => openAlbum(featuredAlbum.id)}
                  className="card-shine lg:col-span-6 relative h-56 sm:h-72 lg:h-auto min-h-60 overflow-hidden cursor-pointer group"
                >
                  <DriveImage
                    src={featuredAlbum.coverUrl}
                    alt={featuredAlbum.title}
                    fallbackTitle={featuredAlbum.title}
                    fallbackCategory={featuredAlbum.category}
                    className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-500 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-300" />
                  <span className="absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-white/95 text-[#B45309] shadow-md border border-[#FF9A0D]/20">
                    <img
                      src="/assets/star-yellow.png"
                      alt=""
                      className="w-4 h-4 object-contain animate-spin-slow"
                    />
                    Sorotan Terbaru
                  </span>
                  <span className="absolute bottom-3.5 right-3.5 z-10 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-white/92 text-[#000000] shadow-md translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                    Buka Galeri
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#0061FF]" />
                  </span>
                </div>

                <div className="lg:col-span-6 p-5 sm:p-7 flex flex-col justify-between gap-4 relative z-10">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: getCategoryTheme(featuredAlbum.category).bg,
                          color: getCategoryTheme(featuredAlbum.category).text,
                        }}
                      >
                        {featuredAlbum.category}
                      </span>
                      <span className="text-xs font-semibold text-[#747474] flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatShortDateId(featuredAlbum.eventDate)}
                      </span>
                      {featuredAlbum.photoCountLabel && (
                        <span className="text-xs font-bold text-[#000000]">
                          • {featuredAlbum.photoCountLabel}
                        </span>
                      )}
                    </div>

                    <h2
                      onClick={() => openAlbum(featuredAlbum.id)}
                      className="text-xl sm:text-2xl font-extrabold text-[#000000] hover:text-[#0061FF] transition cursor-pointer leading-snug"
                    >
                      {featuredAlbum.title}
                    </h2>

                    <p className="text-xs sm:text-sm text-[#747474] line-clamp-3 leading-relaxed">
                      {featuredAlbum.description}
                    </p>

                    <p className="text-xs font-semibold text-[#747474] flex items-center gap-1.5 pt-1">
                      <MapPin className="w-3.5 h-3.5 text-[#EA4335] shrink-0" />
                      {featuredAlbum.location}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      onClick={() => openAlbum(featuredAlbum.id)}
                      className="btn-glow-blue rounded-full px-5 py-2.5 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      Pilih Subfolder ({featuredAlbum.gdriveLinks.length}) &amp; Galeri
                    </button>
                    {featuredAlbum.gdriveLinks.some(
                      (l) => l.isLocked || Boolean(l.password?.trim())
                    ) && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold bg-white/85 text-[#B45309] border border-[#FF9A0D]/30">
                        <Lock className="w-3.5 h-3.5" />
                        Sebagian Subfolder Terkunci
                      </span>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Search & Category Filter Bar */}
            <section
              style={{ '--delay': '170ms' } as CSSProperties}
              className="animate-fade-up gdg-card rounded-3xl p-4 space-y-3"
            >
              <div className="relative">
                <Search className="w-4 h-4 text-[#747474] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama event, lokasi, atau fotografer..."
                  className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-2xl bg-[#FFFDF7] border border-black/10 focus:border-[#0061FF] focus:ring-4 focus:ring-[#4385F3]/15 outline-none transition-all"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {(['Semua', ...ALL_EVENT_CATEGORIES] as const).map((cat) => {
                  const active = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer active:scale-95 ${
                        active
                          ? 'bg-[#000000] text-white shadow-md scale-[1.02]'
                          : 'bg-[#FFFDF7] border border-black/10 text-[#747474] hover:text-[#000000] hover:border-black/25 hover:-translate-y-0.5'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Event Albums Grid */}
            <section className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <img
                    src="/assets/chevron-green.png"
                    alt=""
                    className="w-5 h-5 object-contain rotate-180 animate-float-gentle"
                  />
                  <h2 className="text-base sm:text-lg font-extrabold text-[#000000]">
                    Semua Album Dokumentasi ({filteredPublicAlbums.length})
                  </h2>
                </div>
              </div>

              {filteredPublicAlbums.length === 0 ? (
                <div className="animate-pop-in gdg-card rounded-3xl p-10 text-center space-y-2">
                  <p className="text-sm font-extrabold text-[#000000]">
                    Belum ada album event yang cocok
                  </p>
                  <p className="text-xs text-[#747474]">
                    Coba kata kunci lain atau pilih kategori &ldquo;Semua&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                  {filteredPublicAlbums.map((album, idx) => {
                    const catTheme = getCategoryTheme(album.category);
                    return (
                      <article
                        key={`${categoryFilter}-${album.id}`}
                        style={{ '--delay': `${Math.min(idx * 75, 420)}ms` } as CSSProperties}
                        className="animate-fade-up gdg-card rounded-3xl overflow-hidden flex flex-col group hover:-translate-y-1.5 hover:shadow-2xl hover:border-[#4385F3]/30 transition-all duration-300 border border-black/8"
                      >
                        {/* Cover Photo */}
                        <div
                          onClick={() => openAlbum(album.id)}
                          className="card-shine relative h-48 sm:h-52 w-full overflow-hidden bg-[#FFF4D5]/60 cursor-pointer"
                        >
                          <DriveImage
                            src={album.coverUrl}
                            alt={album.title}
                            fallbackTitle={album.title}
                            fallbackCategory={album.category}
                            className="w-full h-full object-cover group-hover:scale-[1.07] transition-transform duration-500 ease-out"
                          />
                          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

                          {/* Category Pill */}
                          <span
                            className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-white/95 shadow-xs transition-transform duration-200 group-hover:scale-105"
                            style={{ color: catTheme.text }}
                          >
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: catTheme.dot }}
                            />
                            {album.category}
                          </span>

                          {/* Photo Count Badge */}
                          {album.photoCountLabel && (
                            <span className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-black/65 text-white backdrop-blur-xs">
                              <Camera className="w-3 h-3" />
                              {album.photoCountLabel}
                            </span>
                          )}

                          {/* Bottom Date & Subfolder count */}
                          <div className="absolute bottom-2.5 left-3 right-3 z-10 flex items-center justify-between text-white text-[11px] font-bold">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {formatShortDateId(album.eventDate)}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {album.gdriveLinks.some(
                                (l) => l.isLocked || Boolean(l.password?.trim())
                              ) && (
                                <span
                                  title="Ada subfolder yang dikunci password"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF4D5] text-[#B45309] text-[10px] font-extrabold"
                                >
                                  <Lock className="w-2.5 h-2.5" />
                                  Terkunci
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/90 text-[#0061FF] text-[10px] font-extrabold">
                                <FolderOpen className="w-3 h-3" />
                                {album.gdriveLinks.length} Subfolder
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Card Content */}
                        <div className="p-4 flex-1 flex flex-col justify-between gap-3 bg-white">
                          <div className="space-y-1.5">
                            <h3
                              onClick={() => openAlbum(album.id)}
                              className="text-sm sm:text-base font-extrabold text-[#000000] group-hover:text-[#0061FF] transition-colors cursor-pointer line-clamp-2 leading-snug"
                            >
                              {album.title}
                            </h3>
                            <p className="text-[11px] text-[#747474] flex items-center gap-1 truncate">
                              <MapPin className="w-3 h-3 text-[#EA4335] shrink-0" />
                              {album.location}
                            </p>
                            <p className="text-xs text-[#747474] line-clamp-2 leading-relaxed">
                              {album.description}
                            </p>
                          </div>

                          {/* Card Action — Always opens Subfolder Picker first */}
                          <div className="pt-2.5 border-t border-black/6">
                            <button
                              onClick={() => openAlbum(album.id)}
                              className="btn-glow-blue w-full py-2.5 px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <FolderOpen className="w-3.5 h-3.5" />
                              Pilih Subfolder &amp; Galeri
                              <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* ================================================================= */}
        {/* VIEW 2: CREATIVE MEDIA ADMIN STUDIO                               */}
        {/* ================================================================= */}
        {view === 'studio' && currentAdmin && (
          <div className="space-y-5">
            {/* Studio Hero Banner */}
            <section className="gdg-card-cream rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden">
              <img
                src="/assets/puzzle-green.png"
                alt=""
                className="pointer-events-none select-none absolute -right-6 -bottom-6 w-28 opacity-25"
              />
              <div className="relative z-10 space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#B45309] uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  Studio Creative Media
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#000000]">
                  Halo, {currentAdmin.name}
                </h2>
                <p className="text-xs sm:text-sm text-[#747474]">
                  Kelola album event, tempel link folder &amp; foto Google Drive, atau upload cover
                  langsung ke Supabase.
                </p>
              </div>
              <button
                onClick={() => openEditorModal(null)}
                className="btn-glow-blue relative z-10 rounded-full px-5 py-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                Tambah Album Event Baru
              </button>
            </section>

            {/* Studio Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="gdg-card rounded-2xl p-3.5">
                <p className="text-[11px] font-semibold text-[#747474]">Total Album</p>
                <p className="text-2xl font-extrabold text-[#000000] tabular-nums mt-0.5">
                  {albums.length}
                </p>
              </div>
              <div className="gdg-card rounded-2xl p-3.5">
                <p className="text-[11px] font-semibold text-[#747474]">Publik</p>
                <p className="text-2xl font-extrabold text-[#00914A] tabular-nums mt-0.5">
                  {albums.filter((a) => a.isPublished).length}
                </p>
              </div>
              <div className="gdg-card rounded-2xl p-3.5">
                <p className="text-[11px] font-semibold text-[#747474]">Draft</p>
                <p className="text-2xl font-extrabold text-[#FF9A0D] tabular-nums mt-0.5">
                  {albums.filter((a) => !a.isPublished).length}
                </p>
              </div>
              <div className="gdg-card rounded-2xl p-3.5">
                <p className="text-[11px] font-semibold text-[#747474]">Total Link Drive</p>
                <p className="text-2xl font-extrabold text-[#0061FF] tabular-nums mt-0.5">
                  {albums.reduce((s, a) => s + a.gdriveLinks.length, 0)}
                </p>
              </div>
            </div>

            {/* Album Management List */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-[#000000]">
                  Daftar Album Dokumentasi
                </h3>
                <button
                  onClick={() => void resetDemoAlbums()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-[#FEECEB] text-[#C43225] hover:bg-[#EA4335]/15 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Data Demo
                </button>
              </div>

              <div className="space-y-3">
                {albums.map((album) => {
                  const catTheme = getCategoryTheme(album.category);
                  return (
                    <div
                      key={album.id}
                      className="gdg-card rounded-2xl p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div
                          onClick={() => openAlbum(album.id)}
                          className="w-24 sm:w-28 aspect-[16/10] rounded-xl overflow-hidden bg-[#FFF4D5] shrink-0 cursor-pointer border border-black/8"
                        >
                          <DriveImage
                            src={album.coverUrl}
                            alt={album.title}
                            fallbackTitle={album.title}
                            fallbackCategory={album.category}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="text-[10px] font-extrabold px-2 py-0.5 rounded-full"
                              style={{ backgroundColor: catTheme.bg, color: catTheme.text }}
                            >
                              {album.category}
                            </span>
                            {album.isFeatured && (
                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#FFF4D5] text-[#B45309]">
                                ★ Sorotan
                              </span>
                            )}
                            <span
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                                album.isPublished
                                  ? 'bg-[#E7F8EF] text-[#00914A]'
                                  : 'bg-black/8 text-[#747474]'
                              }`}
                            >
                              {album.isPublished ? 'Publik' : 'Draft'}
                            </span>
                          </div>

                          <h4 className="text-sm font-extrabold text-[#000000] truncate">
                            {album.title}
                          </h4>
                          <p className="text-[11px] text-[#747474]">
                            {formatShortDateId(album.eventDate)} • {album.gdriveLinks.length}{' '}
                            Subfolder
                            {album.gdriveLinks.filter((l) => l.password?.trim()).length > 0 &&
                              ` (${album.gdriveLinks.filter((l) => l.password?.trim()).length} terkunci)`}{' '}
                            • {album.previewPhotos.length} Preview Foto
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-black/6">
                        <button
                          onClick={() => {
                            toggleFeatured(album.id);
                            showToast(
                              album.isFeatured
                                ? 'Sorotan dihapus.'
                                : `"${album.title}" dijadikan sorotan!`
                            );
                          }}
                          title="Pin Sorotan"
                          className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition ${
                            album.isFeatured
                              ? 'bg-[#FFF4D5] text-[#B45309]'
                              : 'bg-black/5 text-[#747474] hover:text-[#000000]'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                          Pin
                        </button>

                        <button
                          onClick={() => {
                            togglePublished(album.id);
                            showToast(
                              album.isPublished ? 'Dipindahkan ke Draft.' : 'Dipublikasikan!'
                            );
                          }}
                          className="px-3 py-1.5 rounded-full text-xs font-bold bg-black/5 hover:bg-black/10 text-[#000000] inline-flex items-center gap-1 cursor-pointer transition"
                        >
                          {album.isPublished ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              Draft
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5 text-[#00914A]" />
                              Publik
                            </>
                          )}
                        </button>

                        <button
                          onClick={() => openEditorModal(album)}
                          className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#EBF2FF] text-[#0061FF] hover:bg-[#4385F3]/20 inline-flex items-center gap-1 cursor-pointer transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>

                        {confirmDeleteId === album.id ? (
                          <button
                            onClick={() => {
                              deleteAlbum(album.id);
                              setConfirmDeleteId(null);
                              showToast('Album berhasil dihapus.');
                            }}
                            className="btn-glow-red px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer"
                          >
                            Ya, Hapus
                          </button>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteId(album.id)}
                            className="p-2 rounded-full bg-[#FEECEB] text-[#C43225] hover:bg-[#EA4335]/15 cursor-pointer transition"
                            title="Hapus Album"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Mobile Bottom Nav for Signed-In Creative Media Admin */}
      {currentAdmin && (
        <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xl border-t border-black/8 px-4 pt-2 pb-safe">
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => navigateView('galeri')}
              className={`flex flex-col items-center py-1.5 rounded-2xl cursor-pointer ${
                view === 'galeri' ? 'bg-[#EBF2FF] text-[#0061FF]' : 'text-[#747474]'
              }`}
            >
              <Images className="w-5 h-5" />
              <span className="text-[10px] font-bold mt-1">Galeri</span>
            </button>
            <button
              onClick={() => openEditorModal(null)}
              className="flex flex-col items-center py-1.5 rounded-2xl bg-[#0061FF] text-white cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              <span className="text-[10px] font-bold mt-1">Tambah Link</span>
            </button>
            <button
              onClick={() => navigateView('studio')}
              className={`flex flex-col items-center py-1.5 rounded-2xl cursor-pointer ${
                view === 'studio' ? 'bg-[#EBF2FF] text-[#0061FF]' : 'text-[#747474]'
              }`}
            >
              <FolderOpen className="w-5 h-5" />
              <span className="text-[10px] font-bold mt-1">Studio</span>
            </button>
          </div>
        </nav>
      )}

      {/* Footer */}
      <footer className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-10 text-center space-y-2">
        <div className="flex items-center justify-center gap-1.5" aria-hidden="true">
          <span className="w-2 h-2 rounded-full bg-[#4385F3] animate-bounce [animation-delay:0ms]" />
          <span className="w-2 h-2 rounded-full bg-[#EA4335] animate-bounce [animation-delay:150ms]" />
          <span className="w-2 h-2 rounded-full bg-[#FBBC05] animate-bounce [animation-delay:300ms]" />
          <span className="w-2 h-2 rounded-full bg-[#109D58] animate-bounce [animation-delay:450ms]" />
        </div>
        <div className="inline-flex items-center gap-2 text-xs text-[#747474]">
          <img src="/assets/logo-gdgoc.png" alt="GDGoC" className="w-6 h-4 object-contain" />
          <span>
            Creative Media — Google Developer Groups on Campus Universitas Hasanuddin
          </span>
        </div>
      </footer>

      {/* Modals */}
      {selectedAlbum && (
        <AlbumDetailModal
          album={selectedAlbum}
          isAdmin={Boolean(currentAdmin)}
          activeSubfolderId={activeSubfolderId}
          lightboxIndex={lightboxIndex}
          onSelectSubfolder={handleSelectSubfolder}
          onSelectLightbox={handleSelectLightbox}
          onClose={handleCloseAlbum}
          onEdit={() => {
            const target = selectedAlbum;
            setSelectedAlbumId(null);
            setActiveSubfolderId(null);
            setLightboxIndex(null);
            setEditingAlbum(target);
            setShowEditor(true);
            window.history.replaceState(
              { gdgNav: 'editor', albumId: target.id } satisfies GdgNavState,
              ''
            );
          }}
          onCopySuccess={showToast}
        />
      )}

      {showEditor && (
        <AlbumEditorModal
          existing={editingAlbum}
          onClose={closeEditorModal}
          onSaved={showToast}
        />
      )}

      {showLoginModal && (
        <AdminLoginModal
          onClose={closeLoginModal}
          onSuccess={() => {
            setShowLoginModal(false);
            setView('studio');
            window.history.replaceState({ gdgNav: 'studio' } satisfies GdgNavState, '');
            showToast('Masuk ke Studio Creative Media!');
          }}
        />
      )}
    </div>
  );
}
