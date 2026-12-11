import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Get keys from environment or local storage overrides
export const getSupabaseConfig = () => {
  const metaEnv = (import.meta as any).env || {};
  const envUrl = metaEnv.VITE_SUPABASE_URL || '';
  const envKey = metaEnv.VITE_SUPABASE_ANON_KEY || '';
  
  const savedUrl = localStorage.getItem('ujian_supabase_url') || '';
  const savedKey = localStorage.getItem('ujian_supabase_anon_key') || '';
  
  return {
    url: savedUrl || envUrl,
    key: savedKey || envKey,
    isOverridden: !!savedUrl,
    isEnvProvided: !!envUrl
  };
};

let supabaseInstance: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  const { url, key } = getSupabaseConfig();
  if (!url || !key) {
    return null;
  }
  
  if (!supabaseInstance) {
    try {
      supabaseInstance = createClient(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
          storageKey: `ujian-offline-sync-auth-${Math.random()}`,
          storage: {
            getItem: () => null,
            setItem: () => {},
            removeItem: () => {},
          }
        }
      });
    } catch (e) {
      console.error('Failed to create Supabase client:', e);
      return null;
    }
  }
  return supabaseInstance;
};

// Reset supabase instance cached reference (e.g. when user changes keys)
export const resetSupabaseClient = () => {
  supabaseInstance = null;
};

export interface SyncStatus {
  success: boolean;
  message: string;
  details?: string;
}

// Check connection
export const testSupabaseConnection = async (url: string, key: string): Promise<SyncStatus> => {
  try {
    const client = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: `ujian-offline-test-auth-${Math.random()}`,
        storage: {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        }
      }
    });
    // Attempt a dummy query
    const { error } = await client.from('subjects').select('id').limit(1);
    if (error && error.message.includes('relation "public.subjects" does not exist')) {
      return {
        success: true, // Connection is valid, but schema is missing
        message: 'Koneksi berhasil! Namun, tabel-tabel di database Supabase Anda belum dibuat. Silakan jalankan SQL Schema di SQL Editor Supabase Anda terlebih dahulu.',
        details: error.message
      };
    }
    if (error) {
      return {
        success: false,
        message: 'Koneksi gagal: ' + error.message,
        details: JSON.stringify(error)
      };
    }
    return {
      success: true,
      message: 'Koneksi ke Supabase berhasil terhubung dan siap disinkronisasikan!'
    };
  } catch (error: any) {
    return {
      success: false,
      message: 'Kesalahan jaringan atau URL Supabase tidak valid.',
      details: error?.message || 'Unknown error'
    };
  }
};
