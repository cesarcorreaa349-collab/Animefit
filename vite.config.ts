import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const CONFIG_DIR = path.dirname(fileURLToPath(import.meta.url));
const APP_BUILD_ID =
  process.env.RENDER_GIT_COMMIT ||
  process.env.VERCEL_GIT_COMMIT_SHA ||
  process.env.GITHUB_SHA ||
  String(Date.now());

export default defineConfig(() => {
  return {
    define: {
      __APP_BUILD_ID__: JSON.stringify(APP_BUILD_ID),
    },
    plugins: [
      react(),
      tailwindcss(),
      // When HMR is disabled (e.g. DISABLE_HMR=true in AI Studio preview),
      // vite-plugin-pwa's dev entry module calls import.meta.hot.send(), which
      // crashes @vite/client because no HMR WebSocket transport exists.
      // Service worker registration is handled directly via virtual:pwa-register
      // in src/main.tsx, so stubbing the dev HMR helper avoids the runtime error
      // while preserving manifest and dev-sw serving.
      (() => {
        let hmrDisabled = process.env.DISABLE_HMR === 'true';
        const DEV_SW_VIRTUAL = '/@vite-plugin-pwa/pwa-entry-point-loaded';
        const RESOLVED_DEV_SW_VIRTUAL = `\0${DEV_SW_VIRTUAL}`;
        return {
          name: 'pwa-disable-hmr-guard',
          apply: 'serve' as const,
          configResolved(config: {server?: {hmr?: unknown}}) {
            hmrDisabled =
              config.server?.hmr === false || process.env.DISABLE_HMR === 'true';
          },
          resolveId(id: string) {
            if (hmrDisabled && id.split('?')[0] === DEV_SW_VIRTUAL) {
              return RESOLVED_DEV_SW_VIRTUAL;
            }
            return undefined;
          },
          load(id: string) {
            if (hmrDisabled && id === RESOLVED_DEV_SW_VIRTUAL) {
              return 'export default function registerDevSW() {}\n';
            }
            return undefined;
          },
        };
      })(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png'],
        manifest: {
          id: '/',
          name: 'AnimeFit — Ki Workout Tracker',
          short_name: 'AnimeFit',
          lang: 'es',
          description:
            'Entrena como tu guerrero anime favorito: +105 personajes, 100 capítulos semanales, +125 ejercicios y rutinas.',
          theme_color: '#030406',
          background_color: '#030406',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        injectManifest: {
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,woff,woff2}'],
          globIgnores: ['**/version.json', '**/sw.js', '**/assets/chibi/**', '**/assets/aistudio/**'],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(CONFIG_DIR, 'dist');
          const srcAssets = path.resolve(CONFIG_DIR, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'emit-build-version-json',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(CONFIG_DIR, 'dist');
          if (!fs.existsSync(distDir)) return;
          fs.writeFileSync(
            path.join(distDir, 'version.json'),
            JSON.stringify({
              buildId: APP_BUILD_ID,
              builtAt: new Date().toISOString(),
            }),
            'utf8'
          );
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(CONFIG_DIR, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
