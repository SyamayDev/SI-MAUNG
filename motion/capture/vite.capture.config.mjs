/**
 * Builds the REAL SI-MAUNG app (../src, unchanged) for screen capture, with
 * src/lib/supabase.js swapped for the in-memory demo backend. Output goes to
 * motion/.cache/app-capture (ignored by git). The app's own vite.config.js is
 * not used, so its deployment settings are never touched.
 */
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const here = fileURLToPath(new URL(".", import.meta.url));
const appRoot = resolve(here, "../..");
const fake = resolve(here, "fakeSupabase.js");

export default defineConfig({
  configFile: false,
  root: appRoot,
  base: "/",
  logLevel: "warn",
  resolve: {
    // one copy of React for the app and the demo backend's imports
    dedupe: ["react", "react-dom", "react-router-dom"],
  },
  plugins: [
    react(),
    {
      name: "demo-backend",
      enforce: "pre",
      resolveId(source) {
        if (/(^|\/)lib\/supabase(\.js)?$/.test(source)) return fake;
        return null;
      },
    },
    {
      name: "demo-html",
      transformIndexHtml: (html) => html.replaceAll("%SITE_URL%", "http://localhost/"),
    },
  ],
  define: {
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify("https://demo.invalid"),
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify("demo"),
    "import.meta.env.VITE_ENABLE_AI_PARSER": JSON.stringify("false"),
  },
  build: {
    outDir: resolve(here, "../.cache/app-capture"),
    emptyOutDir: true,
    chunkSizeWarningLimit: 4000,
  },
});
