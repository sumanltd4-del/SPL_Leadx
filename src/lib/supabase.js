
import { createClient } from "@supabase/supabase-js";
import { isNative, authStorage } from "@spl-platform";

// Supabase Project URL
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";

// Support both modern Publishable Key and legacy Anon Key
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  "";

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabaseKey
);

if (!isSupabaseConfigured) {
  console.warn(
    "SPL LEADX: Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to Vercel Environment Variables."
  );
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: !isNative,
        ...(authStorage ? { storage: authStorage } : {}),
        flowType: "pkce"
      }
    })
  : null;

export default supabase;

