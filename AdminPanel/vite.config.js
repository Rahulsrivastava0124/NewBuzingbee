import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import process from "node:process";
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
        // Long-lived vendor chunks cache well across deployments.
        // React, MUI, Emotion and their shared helpers must share one chunk:
        // split apart, they import each other in a cycle and the app crashes
        // on load ("Cannot set properties of undefined (setting 'Activity')").
        // Charts and the editor only depend on that chunk, never the reverse.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (/[\\/]node_modules[\\/](recharts|victory-vendor|d3-[^\\/]+)[\\/]/.test(id)) return "charts";
          if (/[\\/]node_modules[\\/](react-quill-new|quill|parchment|quill-delta)[\\/]/.test(id)) return "editor";
          return "vendor";
        },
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
