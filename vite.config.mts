/// <reference types="vitest/config" />
import { sentryVitePlugin } from "@sentry/vite-plugin";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig, loadEnv } from "vite";
import svgr from "vite-plugin-svgr";

export default defineConfig(({ mode }) => {
  // Build-only settings (no VITE_ prefix) are read here, in Node; they are never exposed to the browser bundle.
  const env = loadEnv(mode, process.cwd(), "");
  const sentryAuthToken = env.SENTRY_AUTH_TOKEN;

  return {
    plugins: [
      react(),
      svgr(),
      // Uploads source maps and creates the release. Skipped in local builds that have no auth token.
      ...(sentryAuthToken == null || sentryAuthToken === ""
        ? []
        : [
            sentryVitePlugin({
              org: env.SENTRY_ORG ?? "world-resources-institute-data-lab",
              project: env.SENTRY_PROJECT ?? "terramatch-frontend",
              authToken: sentryAuthToken,
              release: { deploy: { env: env.VITE_TARGET_ENV ?? "local" } },
              // The maps are only for Sentry; don't publish them with the site.
              sourcemaps: { filesToDeleteAfterUpload: ["dist/**/*.map"] },
              telemetry: false
            })
          ])
    ],
    resolve: {
      alias: [
        { find: "@", replacement: path.resolve(import.meta.dirname, "src") },
        // lodash's CJS build can't be tree-shaken, so `import { get } from "lodash"` bundles all of it. lodash-es is
        // the same code as ES modules. Only the bare specifier is aliased; deep imports ("lodash/get") are unaffected.
        { find: /^lodash$/, replacement: "lodash-es" },
        // lottie-react imports the full lottie-web player, which runs After Effects expressions with `eval`. The light
        // build is the same player without expression support and only the SVG renderer (lottie's default); our
        // animations in src/assets/animations don't use expressions. Animations that need them won't play with this.
        { find: /^lottie-web$/, replacement: "lottie-web/build/player/lottie_light" }
      ]
    },
    server: {
      port: 3000
    },
    build: {
      // Generated for the Sentry upload only (see above).
      sourcemap: sentryAuthToken == null || sentryAuthToken === "" ? false : "hidden",
      rolldownOptions: {
        output: {
          // Large libraries that change less often than the app get their own chunks, so a deploy doesn't make
          // browsers download them again. Any page that needs one module from a group loads that group's whole
          // chunk, so each group only holds libraries that every page already loads (or, for mapbox, a library
          // that is only ever loaded as a whole).
          codeSplitting: {
            groups: [
              {
                name: "react",
                test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/
              },
              {
                name: "design-system",
                test: /node_modules[\\/](@worldresources[\\/]wri-design-systems|@chakra-ui|@ark-ui|@zag-js|@emotion)[\\/]/
              },
              { name: "sentry", test: /node_modules[\\/]@sentry(-internal)?[\\/]/ },
              { name: "mapbox", test: /node_modules[\\/](mapbox-gl|@mapbox[\\/]mapbox-gl-draw)[\\/]/ },
              // A group also takes in the libraries its modules import. App code outside the map uses @turf too, so it
              // gets its own small chunk first; otherwise those pages would load the mapbox chunk to get it.
              { name: "turf", test: /node_modules[\\/]@turf[\\/]/, priority: 1 }
            ]
          }
        }
      }
    },
    test: {
      globals: true,
      environment: "jsdom",
      setupFiles: ["vitest-canvas-mock"],
      // This package only publishes `main` (CJS) and `module` (ESM) fields, and tests resolve `main`. Its CJS build
      // loads a second copy of Chakra, whose context the ESM ChakraProvider in tests doesn't provide. Its ESM build is
      // plain `.js` in a package without `"type": "module"`, so Vite must transform it rather than leave it to Node.
      alias: [
        // Tests resolve react-router to its CJS build, but react-admin, which Node loads directly, gets its ESM build
        // through react-router-dom. Two copies of react-router mean react-admin doesn't see the app's router.
        {
          find: /^react-router$/,
          replacement: path.resolve(import.meta.dirname, "node_modules/react-router/dist/development/index.mjs")
        },
        {
          find: /^@worldresources\/wri-design-systems$/,
          replacement: "@worldresources/wri-design-systems/dist/index.esm.js"
        }
      ],
      server: { deps: { inline: ["@worldresources/wri-design-systems"] } },
      coverage: {
        include: ["src/**/*.{js,jsx,ts,tsx}"],
        exclude: ["src/yup.locale.ts", "src/types/**", "src/assets/**"],
        thresholds: {
          statements: 14,
          branches: 9,
          functions: 6,
          lines: 15
        }
      }
    }
  };
});
