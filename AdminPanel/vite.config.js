import process from "node:process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// lucide-react's entry file imports every icon (~1,900 files), so a plain
// `import { Plus } from "lucide-react"` made the build parse all of them and was
// most of the build time. This rewrites those imports to the one file per icon,
// using the export list in lucide's own entry file, so aliases (Trash2, AlertTriangle…)
// keep working and unknown names fall back to the normal import.
function lucideDirectImports() {
  const require = createRequire(import.meta.url);
  const pkgDir = dirname(require.resolve("lucide-react/package.json"));
  const entry = join(pkgDir, "dist/esm/lucide-react.mjs");
  const files = new Map(); // export name -> { file, imported }
  for (const [, names, from] of readFileSync(entry, "utf8").matchAll(/export \{([^}]+)\} from '\.\/([^']+)'/g)) {
    for (const part of names.split(",")) {
      const [imported, exported = imported] = part.trim().split(/\s+as\s+/);
      files.set(exported, { file: `lucide-react/dist/esm/${from}`, imported });
    }
  }
  return {
    name: "lucide-direct-imports",
    enforce: "pre",
    // build only: the dev server already pre-bundles lucide once, and per-icon
    // imports there would make it re-bundle and reload the page for each new icon
    apply: "build",
    transform(code, id) {
      if (id.includes("node_modules") || !code.includes("lucide-react")) return null;
      const out = code.replace(/import\s*\{([^}]+)\}\s*from\s*["']lucide-react["'];?/g, (whole, list) => {
        const specs = list.split(",").map((s) => s.trim()).filter(Boolean);
        const parsed = specs.map((s) => {
          const [name, local = name] = s.split(/\s+as\s+/);
          return { name, local, target: files.get(name) };
        });
        if (parsed.some((p) => !p.target)) return whole; // leave anything unknown untouched
        return parsed
          .map(({ local, target }) =>
            target.imported === "default"
              ? `import ${local} from "${target.file}";`
              : `import { ${target.imported} as ${local} } from "${target.file}";`,
          )
          .join(" "); // same line, so line numbers in dev tools don't move
      });
      return out === code ? null : { code: out, map: null };
    },
  };
}

// React, MUI, Emotion and their shared helpers import each other in a cycle: split apart, the app
// crashes on load ("Cannot set properties of undefined (setting 'Activity')"), so they stay in one
// long-lived chunk. Everything else goes with the pages that use it, so charts, PDF tools and the
// like are not downloaded to sign in.
const CORE = /[\\/]node_modules[\\/](react|react-dom|react-is|scheduler|react-router|react-router-dom|react-transition-group|@mui[\\/](material|system|utils|styled-engine|private-theming)|@emotion|@popperjs|@babel|stylis|clsx|prop-types|hoist-non-react-statics|dom-helpers)[\\/]/;

// https://vite.dev/config/
export default defineConfig({
  plugins: [lucideDirectImports(), react()],
  // A second dev server on the same folder (like Claude's preview) sets VITE_CACHE_DIR so
  // it keeps its own pre-bundled deps. Sharing one cache, a re-bundle by one server swaps
  // files under the other, which then loads two copies of a package (the date pickers
  // lose their LocalizationProvider and the page crashes).
  cacheDir: process.env.VITE_CACHE_DIR || "node_modules/.vite",
  build: {
    sourcemap: false,
    // skip gzip-sizing every chunk at the end of the build (only used for the log)
    reportCompressedSize: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // .mjs files (the pdf.js worker) get a .js name: some hosts serve .mjs as
        // application/octet-stream, the browser then refuses to run it as a module
        // worker, and PDF previews fail
        assetFileNames: (asset) =>
          (asset.names?.[0] || asset.name || "").endsWith(".mjs") ? "assets/[name]-[hash].js" : "assets/[name]-[hash][extname]",
        manualChunks: (id) => (CORE.test(id) ? "vendor" : undefined),
      },
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },
});
