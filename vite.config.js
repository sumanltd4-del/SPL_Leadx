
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
    tailwindcss(),
    // Render the actual preview at phone widths without exposing a test page in production.
    env.VERCEL_ENV === "preview" && {
      name: "responsive-preview",
      apply: "build",
      generateBundle() {
        const widths = [320, 360, 390, 430, 768];
        this.emitFile({
          type: "asset",
          fileName: "screen-check.html",
          source: `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SPL Leadx · Screen check</title>
<style>
body{background:#101827;color:white;font:16px system-ui;text-align:center}
label{display:inline-block;padding:10px;cursor:pointer}
iframe{display:block;height:82vh;margin:12px auto;border:0;outline:1px solid #52647b}
${widths.map(w => '#w'+w+':checked ~ iframe{width:'+w+'px}').join('\\n')}
</style></head><body>
${widths.map(w => '<input type="radio" name="width" id="w'+w+'" '+(w===390?'checked':'')+'><label for="w'+w+'">'+w+' px</label>').join('')}
<iframe title="Admin preview" src="/admin"></iframe>
</body></html>`,
        });
      },
    }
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
