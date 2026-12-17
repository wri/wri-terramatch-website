const { withSentryConfig } = require("@sentry/nextjs/config");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Routing is handled by react-router. Only these files are Next pages: the app shell, the document and a
  // catch-all page that serves the app for every path. This also applies to the instrumentation hook
  // (src/instrumentation.next.ts).
  pageExtensions: ["next.tsx", "next.ts"],
  images: { domains: process.env.IMAGE_DOMAINS?.split(",") ?? ["s3-eu-west-1.amazonaws.com"] },
  // webpack5: true,
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack", "url-loader"]
    });

    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false
    };

    return config;
  },
  transpilePackages: [
    "mapbox-gl-draw-circle",
    "@chakra-ui/react",
    "@ark-ui/react",
    "@zag-js/date-picker",
    "@internationalized/date"
  ],
  eslint: {
    ignoreDuringBuilds: true
  }
};

/** @type {import('@sentry/nextjs/config').SentryBuildOptions} */
const sentryOptions = {
  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/configuration/build/

  // Suppresses source map uploading logs during build
  silent: true,

  org: process.env.SENTRY_ORG ?? "world-resources-institute-data-lab",
  project: process.env.SENTRY_PROJECT ?? "terramatch-frontend",
  authToken: process.env.SENTRY_AUTH_TOKEN,

  release: {
    deploy: {
      env: process.env.NEXT_PUBLIC_TARGET_ENV ?? "local"
    }
  },

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Routes browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers (increases server load)
  tunnelRoute: "/monitoring",

  webpack: {
    // Automatically tree-shake Sentry logger statements to reduce bundle size
    treeshake: {
      removeDebugLogging: true
    }
  }
};

module.exports = withSentryConfig(nextConfig, sentryOptions);
