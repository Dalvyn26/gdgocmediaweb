import React, { useState } from 'react';
import {
  Camera,
  FolderPlus,
  ImagePlus,
  Link2,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { DriveLinkType, EventAlbum, EventCategory, GDriveLinkItem, PreviewPhoto } from '../types';
import { useGallery } from '../context/GalleryContext';
import { uploadEventImage } from '../lib/supabase';
import {
  ALL_EVENT_CATEGORIES,
  extractGDriveFileId,
  resolveDisplayImageUrl,
} from '../utils/gdrive';
import { DriveImage } from './DriveImage';

interface AlbumEditorModalProps {
  existing?: EventAlbum | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

export function AlbumEditorModal({ existing, onClose, onSaved }: AlbumEditorModalProps) {
  const { saveAlbum } = useGallery();

  const [title, setTitle] = useState(existing?.title ?? '');
  const [eventDate, setEventDate] = useState(
    existing?.eventDate ?? new Date().toISOString().slice(0, 10)
  );
  const [category, setCategory] = useState<EventCategory>(existing?.category ?? 'Tech Talk');
  const [location, setLocation] = useState(
    existing?.location ?? 'Kampus Universitas Hasanuddin'
  );
  const [description, setDescription] = useState(existing?.description ?? '');
  const [photographer, setPhotographer] = useState(
    existing?.photographer ?? 'Tim Creative Media GDGoC UnHas'
  );
  const [photoCountLabel, setPhotoCountLabel] = useState(existing?.photoCountLabel ?? '');
  const [period, setPeriod] = useState(existing?.period ?? '2026/2027');
  const [coverUrl, setCoverUrl] = useState(existing?.coverUrl ?? '');
  const [primaryGdriveUrl, setPrimaryGdriveUrl] = useState(existing?.primaryGdriveUrl ?? '');
  const [isFeatured, setIsFeatured] = useState(existing?.isFeatured ?? false);
  const [isPublished, setIsPublished] = useState(existing?.isPublished ?? true);

  const [gdriveLinks, setGdriveLinks] = useState<GDriveLinkItem[]>(
    existing?.gdriveLinks?.length
      ? existing.gdriveLinks
      : [
          {
            id: `lnk-${Date.now()}`,
            label: 'Member_Photo',
            url: '',
            type: 'photos',
            password: '',
          },
        ]
  );

  const [previewPhotos, setPreviewPhotos] = useState<PreviewPhoto[]>(
    existing?.previewPhotos ?? []
  );

  // Bulk Google Drive photo link input
  const [bulkPhotoInput, setBulkPhotoInput] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  const coverDriveFileId = extractGDriveFileId(coverUrl);

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await uploadEventImage('cover', file);
      setCoverUrl(url);
    } finally {
      setUploadingCover(false);
    }
  };

  const handleUploadPreviewPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploadingPhotos(true);
    try {
      const uploaded: PreviewPhoto[] = [];
      for (const file of files) {
        const url = await uploadEventImage('preview', file);
        uploaded.push({
          id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url,
          originalUrl: url,
          caption: '',
        });
      }
      setPreviewPhotos((prev) => [...prev, ...uploaded]);
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleAddBulkGDrivePhotos = () => {
    const lines = bulkPhotoInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return;

    const newPhotos: PreviewPhoto[] = lines.map((line) => ({
      id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: resolveDisplayImageUrl(line),
      originalUrl: line,
      caption: '',
    }));

    setPreviewPhotos((prev) => [...prev, ...newPhotos]);
    if (!coverUrl.trim() && newPhotos[0]) {
      setCoverUrl(newPhotos[0].originalUrl);
    }
    setBulkPhotoInput('');
  };

  const addDriveLinkRow = () => {
    setGdriveLinks((prev) => [
      ...prev,
      {
        id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        label: '',
        url: '',
        type: 'photos',
        password: '',
      },
    ]);
  };

  const updateDriveLink = (id: string, patch: Partial<GDriveLinkItem>) => {
    setGdriveLinks((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const removeDriveLink = (id: string) => {
    setGdriveLinks((prev) => prev.filter((l) => l.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedLinks = gdriveLinks
      .map((l, idx) => ({
        ...l,
        label: l.label.trim() || `Subfolder #${idx + 1}`,
        url: l.url.trim(),
        password: (l.password ?? '').trim(),
      }))
      .filter((l) => l.url.length > 0);

    if (!title.trim() || cleanedLinks.length === 0) return;

    const resolvedPrimary = primaryGdriveUrl.trim() || cleanedLinks[0].url;

    saveAlbum({
      id: existing?.id,
      title: title.trim(),
      eventDate,
      category,
      location: location.trim() || 'Universitas Hasanuddin',
      description: description.trim(),
      photographer: photographer.trim() || 'Creative Media GDGoC UnHas',
      photoCountLabel: photoCountLabel.trim() || `${Math.max(previewPhotos.length, 1)}+ Dokumentasi`,
      coverUrl: coverUrl.trim(),
      primaryGdriveUrl: resolvedPrimary,
      gdriveLinks: cleanedLinks,
      previewPhotos,
      isFeatured,
      isPublished,
      period: period.trim() || '2026/2027',
    });

    onSaved(existing ? `Album "${title}" diperbarui!` : `Album "${title}" berhasil dipublikasikan!`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-[#FFFDF7] w-full sm:max-w-2xl max-h-[94vh] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-black/8">
        {/* Header */}
        <div className="bg-white px-5 py-4 border-b border-black/8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-[#EBF2FF] text-[#0061FF] flex items-center justify-center">
              <FolderPlus className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-[#000000]">
                {existing ? 'Edit Album Event' : 'Tambah Album Event & Link GDrive'}
              </h3>
              <p className="text-[11px] text-[#747474]">
                Studio Creative Media • Otomatis tersimpan ke Supabase
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-black/6 text-[#747474] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Basic Event Details */}
          <div className="bg-white rounded-2xl p-4 border border-black/8 space-y-3.5">
            <p className="text-xs font-extrabold text-[#000000]">1. Informasi Event</p>
            <div>
              <label className="block text-[11px] font-bold text-[#000000] mb-1">
                Nama Event GDGoC UnHas *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="mis. DevFest Campus: Build with Gemini 2026"
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl bg-[#FFFDF7] border border-black/10 focus:border-[#0061FF] outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#000000] mb-1">
                  Tanggal Event *
                </label>
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#FFFDF7] border border-black/10 focus:border-[#0061FF] outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#000000] mb-1">Kategori</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as EventCategory)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl bg-[#FFFDF7] border border-black/10 outline-none"
                >
                  {ALL_EVENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#000000] mb-1">
                  Label Jumlah Foto
                </label>
                <input
                  type="text"
                  value={photoCountLabel}
                  onChange={(e) => setPhotoCountLabel(e.target.value)}
                  placeholder="mis. 240+ Foto & Reels"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#FFFDF7] border border-black/10 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#000000] mb-1">Lokasi</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Gedung CSA Teknik UnHas Gowa"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#FFFDF7] border border-black/10 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#000000] mb-1">
                  Kredit Creative Media
                </label>
                <input
                  type="text"
                  value={photographer}
                  onChange={(e) => setPhotographer(e.target.value)}
                  placeholder="Tim Creative Media — Nama Fotografer"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#FFFDF7] border border-black/10 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#000000] mb-1">
                Deskripsi Singkat
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ceritakan singkat momen event yang terdokumentasi di album ini..."
                className="w-full px-3.5 py-2 text-xs rounded-xl bg-[#FFFDF7] border border-black/10 focus:border-[#0061FF] outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#000000] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 accent-[#FF9A0D] rounded"
                />
                Jadikan Sorotan Utama (Featured)
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#000000] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="w-4 h-4 accent-[#00914A] rounded"
                />
                Publikasikan ke Galeri
              </label>
              <input
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                aria-label="Periode"
                className="w-24 px-2.5 py-1 text-xs font-bold rounded-lg bg-[#FFFDF7] border border-black/10 outline-none"
              />
            </div>
          </div>

          {/* Subfolders & Per-Subfolder Password */}
          <div className="bg-white rounded-2xl p-4 border border-black/8 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-[#000000] flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-[#0061FF]" />
                  2. Subfolder Google Drive &amp; Password *
                </p>
                <p className="text-[11px] text-[#747474] mt-0.5">
                  Pengunjung akan memilih subfolder di sini (tidak langsung ke folder utama). Isi
                  kolom password jika ingin mengunci subfolder tertentu.
                </p>
              </div>
              <button
                type="button"
                onClick={addDriveLinkRow}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0061FF] hover:underline cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Subfolder
              </button>
            </div>

            {/* Multiple GDrive subfolder rows with Password field */}
            <div className="space-y-2.5">
              {gdriveLinks.map((lnk) => {
                const hasPass = Boolean(lnk.password && lnk.password.trim());
                return (
                  <div
                    key={lnk.id}
                    className={`p-3 rounded-xl border space-y-2 ${
                      hasPass
                        ? 'bg-[#FFF4D5]/35 border-[#FF9A0D]/35'
                        : 'bg-[#FFFDF7] border-black/8'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        required
                        value={lnk.label}
                        onChange={(e) => updateDriveLink(lnk.id, { label: e.target.value })}
                        placeholder="Nama Subfolder (mis. CoreTeam_Photo / Member_Photo)"
                        className="flex-1 px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-black/10 outline-none focus:border-[#0061FF]"
                      />
                      <select
                        value={lnk.type}
                        onChange={(e) =>
                          updateDriveLink(lnk.id, { type: e.target.value as DriveLinkType })
                        }
                        className="px-3 py-2 text-xs font-bold rounded-lg bg-white border border-black/10 outline-none"
                      >
                        <option value="photos">Foto Event</option>
                        <option value="video">Video &amp; Reels</option>
                        <option value="raw">Foto Ori / RAW</option>
                        <option value="folder">Subfolder Lain</option>
                      </select>
                      {gdriveLinks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeDriveLink(lnk.id)}
                          title="Hapus subfolder"
                          className="p-2 rounded-lg bg-[#FEECEB] text-[#C43225] self-end sm:self-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <input
                      type="url"
                      required
                      value={lnk.url}
                      onChange={(e) => updateDriveLink(lnk.id, { url: e.target.value })}
                      placeholder="https://drive.google.com/drive/folders/..."
                      className="w-full px-3 py-2 text-xs rounded-lg bg-white border border-black/10 outline-none focus:border-[#0061FF]"
                    />

                    {/* Per-subfolder Password Field */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <div className="relative flex-1">
                        <Lock
                          className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${
                            hasPass ? 'text-[#B45309]' : 'text-[#747474]'
                          }`}
                        />
                        <input
                          type="text"
                          value={lnk.password ?? ''}
                          onChange={(e) => updateDriveLink(lnk.id, { password: e.target.value })}
                          placeholder="Password subfolder (kosongkan jika terbuka untuk publik)"
                          className="w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-white border border-black/10 outline-none focus:border-[#FF9A0D]"
                        />
                      </div>
                      <span
                        className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full shrink-0 self-start sm:self-center ${
                          hasPass
                            ? 'bg-[#FFF4D5] text-[#B45309]'
                            : 'bg-[#E7F8EF] text-[#00914A]'
                        }`}
                      >
                        {hasPass ? '🔒 Terkunci Sandi' : '🌐 Akses Publik'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Optional internal root folder reference */}
            <div className="pt-2 border-t border-black/6">
              <label className="block text-[11px] font-bold text-[#747474] mb-1">
                Arsip Folder Induk (Opsional — hanya catatan internal, tidak ditampilkan ke publik)
              </label>
              <input
                type="url"
                value={primaryGdriveUrl}
                onChange={(e) => setPrimaryGdriveUrl(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/..."
                className="w-full px-3 py-2 text-xs rounded-xl bg-[#FFFDF7] border border-black/10 outline-none"
              />
            </div>
          </div>

          {/* Cover Image (GDrive Image Link OR Upload) */}
          <div className="bg-white rounded-2xl p-4 border border-black/8 space-y-3">
            <p className="text-xs font-extrabold text-[#000000] flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-[#109D58]" />
              3. Foto Cover Album (Link GDrive atau Upload)
            </p>
            <div className="flex flex-col sm:flex-row gap-3 items-start">
              <div className="w-full sm:w-40 aspect-[16/10] rounded-2xl overflow-hidden bg-[#FFF4D5] border border-black/8 shrink-0">
                <DriveImage
                  src={coverUrl}
                  alt="Cover Preview"
                  fallbackTitle={title || 'Event GDGoC'}
                  fallbackCategory={category}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 w-full space-y-2">
                <input
                  type="text"
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  placeholder="Paste link file foto Google Drive (drive.google.com/file/d/...)"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#FFFDF7] border border-black/10 focus:border-[#0061FF] outline-none"
                />
                {coverDriveFileId && (
                  <p className="text-[11px] font-bold text-[#00914A] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Link foto GDrive otomatis dikonversi untuk tampil di web!
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-[#E7F8EF] text-[#00914A] hover:bg-[#109D58]/20 cursor-pointer transition">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingCover ? 'Mengunggah...' : 'Upload Foto Cover'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadCover}
                      className="hidden"
                    />
                  </label>
                  {coverUrl && (
                    <button
                      type="button"
                      onClick={() => setCoverUrl('')}
                      className="text-[11px] font-bold text-[#C43225] cursor-pointer"
                    >
                      Hapus Cover
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Preview Photos Gallery (Bulk GDrive Photo Links OR Multi-Upload) */}
          <div className="bg-white rounded-2xl p-4 border border-black/8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-[#000000] flex items-center gap-1.5">
                <ImagePlus className="w-4 h-4 text-[#FF9A0D]" />
                4. Highlight Foto Preview di Web ({previewPhotos.length} Foto)
              </p>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-[#FFF4D5] text-[#B45309] cursor-pointer hover:bg-[#FF9A0D]/20 transition">
                <Upload className="w-3.5 h-3.5" />
                {uploadingPhotos ? 'Mengunggah...' : 'Upload Foto dari HP/Laptop'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleUploadPreviewPhotos}
                  className="hidden"
                />
              </label>
            </div>

            <div className="space-y-2">
              <textarea
                rows={2}
                value={bulkPhotoInput}
                onChange={(e) => setBulkPhotoInput(e.target.value)}
                placeholder="Paste link file foto Google Drive di sini (bisa banyak, 1 link per baris)&#10;Contoh: https://drive.google.com/file/d/1ABC.../view?usp=sharing"
                className="w-full px-3 py-2 text-xs rounded-xl bg-[#FFFDF7] border border-black/10 focus:border-[#0061FF] outline-none"
              />
              <button
                type="button"
                onClick={handleAddBulkGDrivePhotos}
                disabled={!bulkPhotoInput.trim()}
                className="px-4 py-1.5 rounded-full text-xs font-bold bg-[#EBF2FF] text-[#0061FF] hover:bg-[#4385F3]/20 disabled:opacity-45 cursor-pointer transition"
              >
                + Tambahkan Link Foto ke Galeri
              </button>
            </div>

            {previewPhotos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                {previewPhotos.map((ph) => (
                  <div
                    key={ph.id}
                    className="rounded-xl overflow-hidden border border-black/10 bg-[#FFFDF7] flex flex-col"
                  >
                    <div className="relative aspect-[4/3]">
                      <DriveImage
                        src={ph.originalUrl || ph.url}
                        alt={ph.caption || 'Preview'}
                        fallbackTitle={title}
                        fallbackCategory={category}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewPhotos((prev) => prev.filter((item) => item.id !== ph.id))
                        }
                        className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/65 text-white hover:bg-[#EA4335] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={ph.caption ?? ''}
                      onChange={(e) =>
                        setPreviewPhotos((prev) =>
                          prev.map((item) =>
                            item.id === ph.id ? { ...item, caption: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Caption singkat..."
                      className="px-2 py-1.5 text-[11px] bg-white border-t border-black/6 outline-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full text-xs font-bold bg-black/5 text-[#747474] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn-glow-blue px-6 py-2.5 rounded-full text-xs font-bold cursor-pointer"
            >
              {existing ? 'Simpan Perubahan' : 'Publikasikan Album'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
