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
