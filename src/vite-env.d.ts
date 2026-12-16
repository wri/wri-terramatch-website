/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

// Every variable here is inlined into the browser bundle at build time: never put a secret in a VITE_ variable.
interface ImportMetaEnv {
  readonly VITE_TARGET_ENV?: string;
  readonly VITE_USER_SERVICE_URL?: string;
  readonly VITE_JOB_SERVICE_URL?: string;
  readonly VITE_RESEARCH_SERVICE_URL?: string;
  readonly VITE_ENTITY_SERVICE_URL?: string;
  readonly VITE_DASHBOARD_SERVICE_URL?: string;
  readonly VITE_WEBSOCKET_URL?: string;
  readonly VITE_MAPBOX_TOKEN?: string;
  readonly VITE_GEOSERVER_URL?: string;
  readonly VITE_GEOSERVER_WORKSPACE?: string;
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_TRANSIFEX_TOKEN?: string;
  readonly VITE_DATA_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
