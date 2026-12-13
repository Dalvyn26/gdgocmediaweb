import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { CreativeAdmin, EventAlbum } from '../types';
import {
  rpcAdminDeleteAlbum,
  rpcAdminGetAlbums,
  rpcAdminResetDefaultAlbums,
  rpcAdminUpsertAlbum,
  rpcGetPublicAlbums,
  rpcLoginAdmin,
  rpcLogoutAdmin,
  rpcVerifyAdminSession,
} from '../lib/db';
import { createFallbackAlbumCover } from '../utils/eventCovers';
import { resolveDisplayImageUrl } from '../utils/gdrive';

const ADMIN_TOKEN_KEY = 'gdgoc_unhas_cm_admin_token';

interface GalleryContextValue {
  albums: EventAlbum[];
  currentAdmin: CreativeAdmin | null;
  adminToken: string | null;
  isLoading: boolean;
  isSyncing: boolean;
  syncError: string | null;
  refreshGallery: () => Promise<void>;
  loginAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  saveAlbum: (album: Omit<EventAlbum, 'id'> & { id?: string }) => EventAlbum | null;
  deleteAlbum: (albumId: string) => void;
  toggleFeatured: (albumId: string) => void;
  togglePublished: (albumId: string) => void;
  resetDemoAlbums: () => Promise<void>;
}

const GalleryContext = createContext<GalleryContextValue | null>(null);

export function GalleryProvider({ children }: { children: React.ReactNode }) {
  const [albums, setAlbums] = useState<EventAlbum[]>([]);
  const [currentAdmin, setCurrentAdmin] = useState<CreativeAdmin | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(ADMIN_TOKEN_KEY);
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const persistToken = useCallback((token: string | null) => {
    setAdminToken(token);
    try {
      if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
      else localStorage.removeItem(ADMIN_TOKEN_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const loadForToken = useCallback(
    async (token: string | null) => {
      setIsSyncing(true);
      setSyncError(null);
      try {
        if (token) {
          const verifiedAdmin = await rpcVerifyAdminSession(token);
          if (verifiedAdmin) {
            setCurrentAdmin(verifiedAdmin);
            const fullAlbums = await rpcAdminGetAlbums(token);
            setAlbums(fullAlbums);
            return;
          }
          // Token expired or revoked -> clean up & load public albums
          persistToken(null);
          setCurrentAdmin(null);
        }

        const publicAlbums = await rpcGetPublicAlbums();
        setAlbums(publicAlbums);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat galeri dari Supabase.';
        setSyncError(msg);
        console.error('[Supabase Gallery Load Error]', err);
      } finally {
        setIsLoading(false);
        setIsSyncing(false);
      }
    },
    [persistToken]
  );

  const refreshGallery = useCallback(async () => {
    await loadForToken(adminToken);
  }, [adminToken, loadForToken]);

  useEffect(() => {
    void loadForToken(adminToken);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runAdminSync = useCallback(async (op: () => Promise<void>) => {
    setIsSyncing(true);
    setSyncError(null);
    try {
      await op();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyinkronkan ke Supabase.';
      setSyncError(msg);
      console.error('[Supabase Admin Sync Error]', err);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const loginAdmin = async (email: string, password: string) => {
    setIsSyncing(true);
    setSyncError(null);
    try {
      const res = await rpcLoginAdmin(email, password);
      if (!res.ok || !res.token || !res.admin) {
        return { ok: false, error: res.error ?? 'Email atau kata sandi tidak sesuai.' };
      }
      persistToken(res.token);
      setCurrentAdmin(res.admin);
      const fullAlbums = await rpcAdminGetAlbums(res.token);
      setAlbums(fullAlbums);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi server login.';
      return { ok: false, error: msg };
    } finally {
      setIsSyncing(false);
    }
  };

  const logoutAdmin = async () => {
    const tokenToRevoke = adminToken;
    persistToken(null);
    setCurrentAdmin(null);
    if (tokenToRevoke) {
      void rpcLogoutAdmin(tokenToRevoke).catch(() => undefined);
    }
    await loadForToken(null);
  };

  const saveAlbum = (input: Omit<EventAlbum, 'id'> & { id?: string }): EventAlbum | null => {
    if (!adminToken) return null;
    const id = input.id || `alb-${Date.now()}`;
    const resolvedCover = input.coverUrl.trim()
      ? resolveDisplayImageUrl(input.coverUrl)
      : input.previewPhotos[0]?.url || createFallbackAlbumCover(input.title, input.category);

    const normalizedLinks = input.gdriveLinks.map((lnk) => ({
      ...lnk,
      password: (lnk.password ?? '').trim(),
      isLocked: Boolean(lnk.password && lnk.password.trim()),
    }));

    const album: EventAlbum = {
      ...input,
      id,
      coverUrl: resolvedCover,
      gdriveLinks: normalizedLinks,
    };

    setAlbums((prev) => {
      const exists = prev.some((a) => a.id === id);
      const updated = exists ? prev.map((a) => (a.id === id ? album : a)) : [album, ...prev];
      return updated.sort((a, b) => {
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return b.eventDate.localeCompare(a.eventDate);
      });
    });

    const token = adminToken;
    void runAdminSync(() => rpcAdminUpsertAlbum(token, album));
    return album;
  };

  const deleteAlbum = (albumId: string) => {
    if (!adminToken) return;
    setAlbums((prev) => prev.filter((a) => a.id !== albumId));
    const token = adminToken;
    void runAdminSync(() => rpcAdminDeleteAlbum(token, albumId));
  };

  const toggleFeatured = (albumId: string) => {
    if (!adminToken) return;
    const target = albums.find((a) => a.id === albumId);
    if (!target) return;
    const updated: EventAlbum = { ...target, isFeatured: !target.isFeatured };
    setAlbums((prev) =>
      prev
        .map((a) => (a.id === albumId ? updated : a))
        .sort((a, b) => {
          if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
          return b.eventDate.localeCompare(a.eventDate);
        })
    );
    const token = adminToken;
    void runAdminSync(() => rpcAdminUpsertAlbum(token, updated));
  };

  const togglePublished = (albumId: string) => {
    if (!adminToken) return;
    const target = albums.find((a) => a.id === albumId);
    if (!target) return;
    const updated: EventAlbum = { ...target, isPublished: !target.isPublished };
    setAlbums((prev) => prev.map((a) => (a.id === albumId ? updated : a)));
    const token = adminToken;
    void runAdminSync(() => rpcAdminUpsertAlbum(token, updated));
  };

  const resetDemoAlbums = async () => {
    if (!adminToken) return;
    setIsLoading(true);
    try {
      await rpcAdminResetDefaultAlbums(adminToken);
      await loadForToken(adminToken);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal reset data galeri.';
      setSyncError(msg);
      setIsLoading(false);
    }
  };

  return (
    <GalleryContext.Provider
      value={{
        albums,
        currentAdmin,
        adminToken,
        isLoading,
        isSyncing,
        syncError,
        refreshGallery,
        loginAdmin,
        logoutAdmin,
        saveAlbum,
        deleteAlbum,
        toggleFeatured,
        togglePublished,
        resetDemoAlbums,
      }}
    >
      {children}
    </GalleryContext.Provider>
  );
}

export function useGallery() {
  const ctx = useContext(GalleryContext);
  if (!ctx) throw new Error('useGallery must be used inside GalleryProvider');
  return ctx;
}
