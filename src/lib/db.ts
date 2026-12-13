import { supabase } from './supabase';
import type { CreativeAdmin, EventAlbum, MediaItem } from '../types';
import { INITIAL_ALBUMS } from '../data/seedAlbums';

export async function rpcGetPublicAlbums(): Promise<EventAlbum[]> {
  const { data, error } = await supabase.rpc('cm_get_public_albums');
  if (error) throw error;
  return Array.isArray(data) ? (data as EventAlbum[]) : [];
}

export async function rpcAdminGetAlbums(token: string): Promise<EventAlbum[]> {
  const { data, error } = await supabase.rpc('cm_admin_get_albums', { p_token: token });
  if (error) throw error;
  return Array.isArray(data) ? (data as EventAlbum[]) : [];
}

export async function rpcLoginAdmin(
  email: string,
  password: string
): Promise<{ ok: boolean; token?: string; admin?: CreativeAdmin; error?: string }> {
  const { data, error } = await supabase.rpc('cm_login_admin', {
    p_email: email,
    p_password: password,
  });
  if (error) throw error;
  return data as { ok: boolean; token?: string; admin?: CreativeAdmin; error?: string };
}

export async function rpcVerifyAdminSession(token: string): Promise<CreativeAdmin | null> {
  const { data, error } = await supabase.rpc('cm_verify_admin_session', { p_token: token });
  if (error) throw error;
  return (data as CreativeAdmin | null) ?? null;
}

export async function rpcLogoutAdmin(token: string): Promise<void> {
  const { error } = await supabase.rpc('cm_logout_admin', { p_token: token });
  if (error) throw error;
}

export async function rpcAdminUpsertAlbum(token: string, album: EventAlbum): Promise<void> {
  const { error } = await supabase.rpc('cm_admin_upsert_album', {
    p_token: token,
    p_album: album,
  });
  if (error) throw error;
}

export async function rpcAdminDeleteAlbum(token: string, albumId: string): Promise<void> {
  const { error } = await supabase.rpc('cm_admin_delete_album', {
    p_token: token,
    p_album_id: albumId,
  });
  if (error) throw error;
}

export async function rpcAdminResetDefaultAlbums(token: string): Promise<void> {
  for (const album of INITIAL_ALBUMS) {
    await rpcAdminUpsertAlbum(token, album);
  }
}

export async function rpcGetSubfolderMedia(params: {
  albumId: string;
  subfolderId: string;
  password?: string;
  adminToken?: string | null;
}): Promise<{
  ok: boolean;
  locked?: boolean;
  error?: string;
  items?: MediaItem[];
  fallbackUrl?: string;
}> {
  const { data, error } = await supabase.rpc('cm_get_subfolder_media', {
    p_album_id: params.albumId,
    p_subfolder_id: params.subfolderId,
    p_password: params.password ?? '',
    p_admin_token: params.adminToken ?? null,
  });
  if (error) throw error;
  return data as {
    ok: boolean;
    locked?: boolean;
    error?: string;
    items?: MediaItem[];
    fallbackUrl?: string;
  };
}

/**
 * Downloads a photo/video directly through the Supabase Edge Function proxy
 * so visitors stay 100% inside the web app without being redirected to Google Drive.
 */
export async function downloadSubfolderMediaDirect(params: {
  albumId: string;
  subfolderId: string;
  fileId: string;
  fileName: string;
  password?: string;
  adminToken?: string | null;
}): Promise<void> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const res = await fetch(`${supabaseUrl}/functions/v1/download-media`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: supabaseKey,
    },
    body: JSON.stringify({
      albumId: params.albumId,
      subfolderId: params.subfolderId,
      fileId: params.fileId,
      password: params.password ?? '',
      adminToken: params.adminToken ?? null,
    }),
  });

  if (!res.ok) {
    let errMsg = 'Gagal mengunduh file.';
    try {
      const json = await res.json();
      if (json?.error) errMsg = json.error;
    } catch {
      // Ignore JSON parse errors
    }
    throw new Error(errMsg);
  }

  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = params.fileName || 'gdgoc-unhas-photo.jpg';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
}
