
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Vercel's Supabase integration supplies the public pair under NEXT_PUBLIC_*
// on preview deployments. Explicit Vite settings always take precedence.
const env = process.env;
const previewUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const previewKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const usePreviewPair =
  env.VERCEL_ENV === "preview" &&
  !env.VITE_SUPABASE_URL &&
  !env.VITE_SUPABASE_PUBLISHABLE_KEY &&
  !env.VITE_SUPABASE_ANON_KEY &&
  /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(previewUrl || "") &&
  previewKey?.startsWith("sb_publishable_");

export default defineConfig({
  define: usePreviewPair
    ? {
        "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(previewUrl),
        "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(previewKey),
      }
    : {},

  plugins: [
    react(),
    tailwindcss()
  ],

  server: {
    host: "0.0.0.0",
    port: 5173
  },

  preview: {
    host: "0.0.0.0",
    port: 4173
  },

  build: {
    outDir: "dist",
    sourcemap: false,
    chunkSizeWarningLimit: 1000
  },

  resolve: {
    alias: {
      "@": "/src"
    }
  }
});
