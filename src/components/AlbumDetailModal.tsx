import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  FolderOpen,
  HardDrive,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Lock,
  LockOpen,
  MapPin,
  Play,
  Search,
  X,
} from 'lucide-react';
import type { DriveLinkType, EventAlbum, GDriveLinkItem, MediaItem } from '../types';
import {
  formatDateId,
  formatFileSize,
  getCategoryTheme,
  getDriveFallbackUrl,
  getDriveHighResUrl,
  getDriveThumbUrl,
  getDriveVideoPreviewUrl,
  getGDriveFolderEmbedUrl,
} from '../utils/gdrive';
import { downloadSubfolderMediaDirect, rpcGetSubfolderMedia } from '../lib/db';
import { useGallery } from '../context/GalleryContext';
import { DriveImage } from './DriveImage';

interface AlbumDetailModalProps {
  album: EventAlbum;
  isAdmin: boolean;
  activeSubfolderId: string | null;
  lightboxIndex: number | null;
  onSelectSubfolder: (subfolderId: string | null, replace?: boolean) => void;
  onSelectLightbox: (index: number | null, replace?: boolean) => void;
  onClose: () => void;
  onEdit?: () => void;
  onCopySuccess: (msg: string) => void;
}

const PAGE_SIZE = 24;

function getLinkBadge(type: DriveLinkType) {
  switch (type) {
    case 'folder':
      return { label: 'Subfolder', icon: FolderOpen, bg: '#EBF2FF', color: '#0061FF' };
    case 'photos':
      return { label: 'Foto Event', icon: ImageIcon, bg: '#E7F8EF', color: '#00914A' };
    case 'video':
      return { label: 'Video & Reels', icon: Film, bg: '#FEECEB', color: '#C43225' };
    case 'raw':
      return { label: 'Foto Ori / RAW', icon: HardDrive, bg: '#FFF4D5', color: '#B45309' };
  }
}

export function AlbumDetailModal({
  album,
  isAdmin,
  activeSubfolderId,
  lightboxIndex,
  onSelectSubfolder,
  onSelectLightbox,
  onClose,
  onEdit,
  onCopySuccess,
}: AlbumDetailModalProps) {
  const { adminToken } = useGallery();
  const catTheme = getCategoryTheme(album.category);

  // Subfolder password unlock state (verified server-side in PostgreSQL)
  const [unlockedIds, setUnlockedIds] = useState<Record<string, boolean>>({});
  const [unlockedPasswords, setUnlockedPasswords] = useState<Record<string, string>>({});
  const [promptingId, setPromptingId] = useState<string | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [verifyingPass, setVerifyingPass] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Subfolder media caches & pagination
  const [mediaCache, setMediaCache] = useState<Record<string, MediaItem[]>>({});
  const [fallbackUrlCache, setFallbackUrlCache] = useState<Record<string, string>>({});
  const [loadingSubfolder, setLoadingSubfolder] = useState(false);
  const [fileSearch, setFileSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const isSubfolderLocked = (item: GDriveLinkItem) =>
    Boolean(item.isLocked || (item.password && item.password.trim().length > 0));

  const isSubfolderUnlocked = (item: GDriveLinkItem) =>
    !isSubfolderLocked(item) || Boolean(unlockedIds[item.id]);

  const activeSubfolder = useMemo(
    () => album.gdriveLinks.find((l) => l.id === activeSubfolderId) ?? null,
    [album.gdriveLinks, activeSubfolderId]
  );

  // Load unlocked/public subfolder media via server-side gated RPC
  useEffect(() => {
    if (!activeSubfolderId) return;
    if (mediaCache[activeSubfolderId]) return;

    let cancelled = false;
    setLoadingSubfolder(true);

    rpcGetSubfolderMedia({
      albumId: album.id,
      subfolderId: activeSubfolderId,
      adminToken,
    })
      .then((res) => {
        if (cancelled) return;
        if (res.ok) {
          setMediaCache((prev) => ({ ...prev, [activeSubfolderId]: res.items ?? [] }));
          if (res.fallbackUrl) {
            setFallbackUrlCache((prev) => ({ ...prev, [activeSubfolderId]: res.fallbackUrl! }));
          }
        } else {
          setMediaCache((prev) => ({ ...prev, [activeSubfolderId]: [] }));
        }
      })
      .catch((err) => {
        console.error('[Load Subfolder Media Error]', err);
        if (!cancelled) {
          setMediaCache((prev) => ({ ...prev, [activeSubfolderId]: [] }));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSubfolder(false);
      });

    return () => {
      cancelled = true;
    };
  }, [album.id, activeSubfolderId, mediaCache, adminToken]);

  const activeItems = useMemo(() => {
    if (!activeSubfolderId) return [];
    const list = mediaCache[activeSubfolderId] ?? [];
    const q = fileSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((it) => it.name.toLowerCase().includes(q));
  }, [activeSubfolderId, mediaCache, fileSearch]);

  const displayedItems = useMemo(
    () => activeItems.slice(0, visibleCount),
    [activeItems, visibleCount]
  );

  // Keyboard navigation in Lightbox
  useEffect(() => {
    if (lightboxIndex === null || activeItems.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSelectLightbox(null);
      else if (e.key === 'ArrowRight') {
        onSelectLightbox((lightboxIndex + 1) % activeItems.length, true);
      } else if (e.key === 'ArrowLeft') {
        onSelectLightbox((lightboxIndex - 1 + activeItems.length) % activeItems.length, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, activeItems.length, onSelectLightbox]);

  const openSubfolderGallery = (item: GDriveLinkItem, replace = false) => {
    onSelectSubfolder(item.id, replace);
    setFileSearch('');
    setVisibleCount(PAGE_SIZE);
  };

  const handleSubfolderClick = (item: GDriveLinkItem) => {
    if (isSubfolderUnlocked(item)) {
      openSubfolderGallery(item);
    } else {
      setPromptingId((prev) => (prev === item.id ? null : item.id));
      setPasswordInput('');
      setShowPass(false);
      setPasswordError('');
    }
  };

  const handleUnlockSubmit = async (e: React.FormEvent, item: GDriveLinkItem) => {
    e.preventDefault();
    setPasswordError('');
    setVerifyingPass(true);
    try {
      const res = await rpcGetSubfolderMedia({
        albumId: album.id,
        subfolderId: item.id,
        password: passwordInput.trim(),
        adminToken,
      });

      if (!res.ok) {
        setPasswordError(res.error ?? 'Password subfolder salah. Silakan coba lagi.');
        return;
      }

      setUnlockedIds((prev) => ({ ...prev, [item.id]: true }));
      setUnlockedPasswords((prev) => ({ ...prev, [item.id]: passwordInput.trim() }));
      setMediaCache((prev) => ({ ...prev, [item.id]: res.items ?? [] }));
      if (res.fallbackUrl) {
        setFallbackUrlCache((prev) => ({ ...prev, [item.id]: res.fallbackUrl! }));
      }
      setPromptingId(null);
      setPasswordInput('');
      setPasswordError('');
      onCopySuccess(`Subfolder "${item.label}" terbuka!`);
      openSubfolderGallery(item);
    } catch {
      setPasswordError('Gagal memverifikasi password. Periksa koneksi Anda.');
    } finally {
      setVerifyingPass(false);
    }
  };

  const handleDirectDownload = async (media: MediaItem) => {
    if (!activeSubfolder || downloadingId) return;
    setDownloadingId(media.id);
    try {
      await downloadSubfolderMediaDirect({
        albumId: album.id,
        subfolderId: activeSubfolder.id,
        fileId: media.driveFileId,
        fileName: media.name,
        password: unlockedPasswords[activeSubfolder.id] ?? '',
        adminToken,
      });
      onCopySuccess(`Mengunduh ${media.name}...`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunduh file.';
      onCopySuccess(msg);
    } finally {
      setDownloadingId(null);
    }
  };

  const lockedCount = album.gdriveLinks.filter(isSubfolderLocked).length;
  const activeLightboxItem =
    lightboxIndex !== null ? activeItems[lightboxIndex] ?? null : null;

  return (
    <div className="animate-backdrop-in fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="animate-modal-in bg-[#FFFDF7] w-full sm:max-w-5xl max-h-[95vh] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-black/8">
        {/* Sticky Top Bar */}
        <div className="bg-white px-4 sm:px-6 py-3.5 border-b border-black/8 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {activeSubfolder ? (
              <button
                onClick={() => onSelectSubfolder(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold bg-black/5 hover:bg-black/10 text-[#000000] cursor-pointer transition shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Semua Subfolder
              </button>
            ) : (
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold shrink-0"
                style={{ backgroundColor: catTheme.bg, color: catTheme.text }}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: catTheme.dot }} />
                {album.category}
              </span>
            )}
            <span className="text-xs font-bold text-[#747474] truncate">
              {activeSubfolder ? activeSubfolder.label : formatDateId(album.eventDate)}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && activeSubfolder && (activeSubfolder.url || fallbackUrlCache[activeSubfolder.id]) && (
              <a
                href={activeSubfolder.url || fallbackUrlCache[activeSubfolder.id]}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold bg-[#E7F8EF] text-[#00914A] hover:bg-[#109D58]/20 transition"
              >
                Drive (Admin)
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {isAdmin && onEdit && (
              <button
                onClick={onEdit}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-[#EBF2FF] text-[#0061FF] hover:bg-[#4385F3]/20 cursor-pointer transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Atur Subfolder &amp; Sandi</span>
                <span className="sm:hidden">Edit</span>
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Tutup"
              className="p-2 rounded-full hover:bg-black/6 text-[#747474] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto">
          {/* =============================================================== */}
          {/* VIEW A: SUBFOLDER PICKER (WHEN NO SUBFOLDER IS ACTIVE)          */}
          {/* =============================================================== */}
          {!activeSubfolder ? (
            <>
              {/* Hero Cover */}
              <div className="relative h-48 sm:h-64 w-full overflow-hidden bg-[#FFF4D5]">
                <DriveImage
                  src={album.coverUrl}
                  alt={album.title}
                  fallbackTitle={album.title}
                  fallbackCategory={album.category}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/72 via-black/20 to-transparent" />

                <div className="absolute bottom-4 left-4 right-4 sm:left-6 sm:right-6 text-white space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {album.photoCountLabel && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-white/95 text-[#000000]">
                        <Camera className="w-3.5 h-3.5 text-[#0061FF]" />
                        {album.photoCountLabel}
                      </span>
                    )}
                    {lockedCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#FFF4D5] text-[#B45309]">
                        <Lock className="w-3 h-3" />
                        {lockedCount} Subfolder Berpassword
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold leading-tight drop-shadow-xs">
                    {album.title}
                  </h2>
                </div>
              </div>

              <div className="p-4 sm:p-6 space-y-5">
                {/* Metadata Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="bg-white rounded-2xl p-3 border border-black/6 flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-[#0061FF] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-[#747474]">Tanggal Event</p>
                      <p className="text-xs font-extrabold text-[#000000] truncate">
                        {formatDateId(album.eventDate)}
                      </p>
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl p-3 border border-black/6 flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-[#EA4335] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-[#747474]">Lokasi</p>
                      <p className="text-xs font-extrabold text-[#000000] truncate">
                        {album.location}
                      </p>
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl p-3 border border-black/6 flex items-center gap-2.5">
                    <Camera className="w-4 h-4 text-[#109D58] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-[#747474]">Dokumentasi</p>
                      <p className="text-xs font-extrabold text-[#000000] truncate">
                        {album.photographer}
                      </p>
                    </div>
                  </div>
                </div>

                {album.description && (
                  <p className="text-xs sm:text-sm text-[#747474] leading-relaxed">
                    {album.description}
                  </p>
                )}

                {/* Subfolder Selection List */}
                <section className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="flex items-center gap-2">
                      <img
                        src="/assets/chevron-blue.png"
                        alt=""
                        className="w-5 h-5 object-contain rotate-180"
                      />
                      <h3 className="text-sm sm:text-base font-extrabold text-[#000000]">
                        Pilih Subfolder Dokumentasi ({album.gdriveLinks.length})
                      </h3>
                    </div>
                    <span className="text-[11px] font-semibold text-[#00914A]">
                      Semua foto &amp; video tampil langsung di dalam web
                    </span>
                  </div>

                  <div className="space-y-3">
                    {album.gdriveLinks.map((item, idx) => {
                      const badge = getLinkBadge(item.type);
                      const Icon = badge.icon;
                      const locked = isSubfolderLocked(item);
                      const unlocked = isSubfolderUnlocked(item);
                      const isPromptOpen = promptingId === item.id;

                      return (
                        <div
                          key={item.id}
                          style={{ '--delay': `${Math.min(idx * 60, 260)}ms` } as React.CSSProperties}
                          className={`animate-fade-up bg-white rounded-2xl p-4 border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md space-y-3 ${
                            locked && !unlocked
                              ? 'border-[#FF9A0D]/40 bg-gradient-to-r from-white to-[#FFF4D5]/35 hover:border-[#FF9A0D]/70'
                              : 'border-black/8 hover:border-[#4385F3]/50'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              <span
                                className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                                style={
                                  locked && !unlocked
                                    ? { backgroundColor: '#FFF4D5', color: '#B45309' }
                                    : { backgroundColor: badge.bg, color: badge.color }
                                }
                              >
                                {locked && !unlocked ? (
                                  <Lock className="w-5 h-5" />
                                ) : (
                                  <Icon className="w-5 h-5" />
                                )}
                              </span>

                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                  <span
                                    className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full"
                                    style={{ backgroundColor: badge.bg, color: badge.color }}
                                  >
                                    {badge.label}
                                  </span>

                                  {locked ? (
                                    unlocked ? (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#E7F8EF] text-[#00914A]">
                                        <LockOpen className="w-3 h-3" />
                                        Terbuka
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#FFF4D5] text-[#B45309]">
                                        <Lock className="w-3 h-3" />
                                        Butuh Password
                                      </span>
                                    )
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/5 text-[#747474]">
                                      Publik
                                    </span>
                                  )}
                                </div>

                                <p className="text-sm font-extrabold text-[#000000]">
                                  {item.label}
                                </p>
                                <p className="text-[11px] text-[#747474] mt-0.5">
                                  {unlocked
                                    ? 'Ketuk untuk lihat, cek, dan unduh foto langsung di web ini'
                                    : 'Masukkan password dari panitia/Creative Media untuk melihat isi subfolder'}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {unlocked ? (
                                <button
                                  onClick={() => openSubfolderGallery(item)}
                                  className="btn-glow-blue px-5 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <FolderOpen className="w-3.5 h-3.5" />
                                  Lihat Semua Foto
                                </button>
                              ) : (
                                <>
                                  <button
                                    onClick={() => handleSubfolderClick(item)}
                                    className="btn-glow-yellow px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <KeyRound className="w-3.5 h-3.5" />
                                    {isPromptOpen ? 'Batal' : 'Masukkan Password'}
                                  </button>
                                  {isAdmin && (
                                    <button
                                      onClick={() => {
                                        setUnlockedIds((prev) => ({ ...prev, [item.id]: true }));
                                        openSubfolderGallery(item);
                                      }}
                                      className="px-3.5 py-2.5 rounded-full text-xs font-bold bg-[#EBF2FF] text-[#0061FF] hover:bg-[#4385F3]/20 cursor-pointer"
                                    >
                                      Buka (Admin)
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>

                          {/* Inline Password Unlock Form */}
                          {locked && !unlocked && isPromptOpen && (
                            <form
                              onSubmit={(e) => handleUnlockSubmit(e, item)}
                              className="pt-3 border-t border-black/8 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                            >
                              <div className="relative flex-1">
                                <Lock className="w-3.5 h-3.5 text-[#747474] absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                  type={showPass ? 'text' : 'password'}
                                  autoFocus
                                  required
                                  value={passwordInput}
                                  onChange={(e) => {
                                    setPasswordInput(e.target.value);
                                    setPasswordError('');
                                  }}
                                  placeholder={`Masukkan password untuk ${item.label}`}
                                  className="w-full pl-9 pr-10 py-2.5 text-xs font-semibold rounded-xl bg-[#FFFDF7] border border-black/15 focus:border-[#0061FF] outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowPass((v) => !v)}
                                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#747474] cursor-pointer"
                                >
                                  {showPass ? (
                                    <EyeOff className="w-3.5 h-3.5" />
                                  ) : (
                                    <Eye className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                              <button
                                type="submit"
                                disabled={verifyingPass}
                                className="btn-glow-green px-5 py-2.5 rounded-full text-xs font-bold cursor-pointer shrink-0 disabled:opacity-60"
                              >
                                {verifyingPass ? 'Memeriksa...' : 'Buka Galeri'}
                              </button>
                            </form>
                          )}

                          {locked && !unlocked && isPromptOpen && passwordError && (
                            <p className="text-xs font-bold text-[#C43225]">{passwordError}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            </>
          ) : (
            /* =============================================================== */
            /* VIEW B: NATIVE IN-WEB SUBFOLDER PHOTO & VIDEO GALLERY           */
            /* =============================================================== */
            <div className="p-4 sm:p-6 space-y-4">
              {/* Subfolder Switcher Pills (for quick jumping between unlocked subfolders) */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {album.gdriveLinks.map((lnk) => {
                  const active = lnk.id === activeSubfolder.id;
                  const locked = isSubfolderLocked(lnk) && !isSubfolderUnlocked(lnk);
                  return (
                    <button
                      key={lnk.id}
                      onClick={() => {
                        if (locked) {
                          onSelectSubfolder(null);
                          setPromptingId(lnk.id);
                          setPasswordInput('');
                          setPasswordError('');
                        } else if (!active) {
                          openSubfolderGallery(lnk, true);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                        active
                          ? 'bg-[#0061FF] text-white shadow-sm'
                          : locked
                            ? 'bg-[#FFF4D5] text-[#B45309] border border-[#FF9A0D]/30'
                            : 'bg-white border border-black/10 text-[#747474] hover:text-[#000000]'
                      }`}
                    >
                      {locked && <Lock className="w-3 h-3" />}
                      {lnk.label}
                    </button>
                  );
                })}
              </div>

              {/* Search & Count Bar */}
              <div className="bg-white rounded-2xl p-3.5 border border-black/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#747474] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fileSearch}
                    onChange={(e) => {
                      setFileSearch(e.target.value);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    placeholder="Cari nama file foto/video (mis. 2ndStudJam-10)..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[#FFFDF7] border border-black/10 focus:border-[#0061FF] outline-none"
                  />
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-2 text-xs font-bold text-[#747474] shrink-0">
                  <span>
                    Menampilkan{' '}
                    <strong className="text-[#000000] tabular-nums">
                      {displayedItems.length}
                    </strong>{' '}
                    dari{' '}
                    <strong className="text-[#000000] tabular-nums">{activeItems.length}</strong>{' '}
                    file
                  </span>
                </div>
              </div>

              {/* Loading State */}
              {loadingSubfolder ? (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
                  <Loader2 className="w-8 h-8 text-[#0061FF] animate-spin" />
                  <p className="text-xs font-bold text-[#747474]">
                    Memuat galeri foto {activeSubfolder.label}...
                  </p>
                </div>
              ) : activeItems.length === 0 ? (
                /* Fallback: if subfolder has no indexed items yet (e.g. newly added folder), embed Drive grid directly in web */
                (() => {
                  const candidateUrl =
                    fallbackUrlCache[activeSubfolder.id] || activeSubfolder.url || '';
                  const embedUrl = getGDriveFolderEmbedUrl(candidateUrl);
                  if (embedUrl && !fileSearch.trim()) {
                    return (
                      <div className="rounded-2xl overflow-hidden border border-black/10 bg-white">
                        <iframe
                          src={embedUrl}
                          title={activeSubfolder.label}
                          className="w-full h-[460px] border-0"
                          loading="lazy"
                        />
                      </div>
                    );
                  }
                  return (
                    <div className="bg-white rounded-3xl p-10 text-center border border-black/6 space-y-1">
                      <p className="text-sm font-extrabold text-[#000000]">
                        Tidak ada file yang cocok
                      </p>
                      <p className="text-xs text-[#747474]">
                        Coba hapus kata kunci pencarian atau pilih subfolder lainnya.
                      </p>
                    </div>
                  );
                })()
              ) : (
                <>
                  {/* Native Responsive Photo & Video Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-3">
                    {displayedItems.map((media, idx) => {
                      const isVideo = media.mimeType.startsWith('video/');
                      return (
                        <button
                          key={media.id}
                          onClick={() => onSelectLightbox(idx)}
                          className="card-shine group relative aspect-square rounded-2xl overflow-hidden bg-black/5 border border-black/8 cursor-pointer text-left focus:outline-none focus:ring-2 focus:ring-[#0061FF] hover:-translate-y-1 hover:shadow-lg transition-all duration-300"
                        >
                          <img
                            src={getDriveThumbUrl(media.driveFileId, 520)}
                            alt={media.name}
                            loading="lazy"
                            onError={(e) => {
                              const img = e.currentTarget;
                              if (!img.dataset.fallbackTried) {
                                img.dataset.fallbackTried = '1';
                                img.src = getDriveFallbackUrl(media.driveFileId, 600);
                              }
                            }}
                            className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500 ease-out"
                          />

                          {/* Video Play Overlay */}
                          {isVideo && (
                            <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                              <span className="w-11 h-11 rounded-full bg-white/92 text-[#EA4335] shadow-lg flex items-center justify-center group-hover:scale-110 transition">
                                <Play className="w-5 h-5 fill-current ml-0.5" />
                              </span>
                            </div>
                          )}

                          {/* Bottom Filename & Size Overlay */}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-2 pt-7">
                            <p className="text-[10px] font-bold text-white truncate">
                              {media.name}
                            </p>
                            {media.fileSize > 0 && (
                              <p className="text-[9px] font-semibold text-white/80">
                                {isVideo ? 'VIDEO • ' : ''}
                                {formatFileSize(media.fileSize)}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Load More Button */}
                  {visibleCount < activeItems.length && (
                    <div className="pt-2 flex justify-center">
                      <button
                        onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                        className="btn-glow-blue px-6 py-2.5 rounded-full text-xs font-bold cursor-pointer"
                      >
                        Muat {Math.min(PAGE_SIZE, activeItems.length - visibleCount)} File Lagi
                        (Tersisa {activeItems.length - visibleCount})
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ================================================================= */}
      {/* FULLSCREEN NATIVE IN-WEB PHOTO LIGHTBOX & INLINE VIDEO PLAYER     */}
      {/* ================================================================= */}
      {lightboxIndex !== null && activeLightboxItem && (
        <div
          className="animate-backdrop-in fixed inset-0 z-[60] bg-black/94 backdrop-blur-md flex flex-col items-center justify-between p-3 sm:p-5"
          onClick={() => onSelectLightbox(null)}
        >
          {/* Lightbox Top Bar */}
          <div
            className="w-full max-w-5xl flex items-center justify-between gap-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold truncate">
                {activeLightboxItem.name}
              </p>
              <p className="text-[11px] text-white/75 tabular-nums">
                {lightboxIndex + 1} / {activeItems.length}
                {activeLightboxItem.fileSize > 0
                  ? ` • ${formatFileSize(activeLightboxItem.fileSize)}`
                  : ''}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={downloadingId === activeLightboxItem.id}
                onClick={() => void handleDirectDownload(activeLightboxItem)}
                className="btn-glow-green px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-70"
              >
                {downloadingId === activeLightboxItem.id ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengunduh...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Unduh Asli</span>
                    <span className="sm:hidden">Unduh</span>
                  </>
                )}
              </button>
              <button
                onClick={() => onSelectLightbox(null)}
                aria-label="Tutup Lightbox"
                className="p-2 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Lightbox Stage */}
          <div
            className="relative w-full max-w-5xl flex-1 flex items-center justify-center my-3"
            onClick={(e) => e.stopPropagation()}
          >
            {activeItems.length > 1 && (
              <button
                onClick={() =>
                  onSelectLightbox(
                    (lightboxIndex - 1 + activeItems.length) % activeItems.length,
                    true
                  )
                }
                aria-label="Sebelumnya"
                className="absolute left-1 sm:left-2 z-10 p-2.5 sm:p-3 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/15 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            {activeLightboxItem.mimeType.startsWith('video/') ? (
              <div className="w-full max-w-3xl aspect-video rounded-2xl overflow-hidden bg-black border border-white/15 shadow-2xl">
                <iframe
                  key={activeLightboxItem.driveFileId}
                  src={getDriveVideoPreviewUrl(activeLightboxItem.driveFileId)}
                  title={activeLightboxItem.name}
                  className="w-full h-full border-0"
                  allow="autoplay; fullscreen"
                  allowFullScreen
                />
              </div>
            ) : (
              <img
                key={activeLightboxItem.driveFileId}
                src={getDriveHighResUrl(activeLightboxItem.driveFileId)}
                alt={activeLightboxItem.name}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallbackTried) {
                    img.dataset.fallbackTried = '1';
                    img.src = getDriveFallbackUrl(activeLightboxItem.driveFileId, 1600);
                  }
                }}
                className="max-h-[76vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl select-none"
              />
            )}

            {activeItems.length > 1 && (
              <button
                onClick={() =>
                  onSelectLightbox((lightboxIndex + 1) % activeItems.length, true)
                }
                aria-label="Berikutnya"
                className="absolute right-1 sm:right-2 z-10 p-2.5 sm:p-3 rounded-full bg-black/60 hover:bg-black/85 text-white border border-white/15 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Bottom hint */}
          <p className="text-[11px] text-white/60 text-center">
            Gunakan tombol panah atau ketuk area gelap untuk menutup • Tetap di Galeri GDGoC UnHas
          </p>
        </div>
      )}
    </div>
  );
}
