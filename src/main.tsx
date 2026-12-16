import "@/styles/globals.css";

import * as Sentry from "@sentry/react";
import { tx } from "@transifex/native";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";

import * as environment from "@/constants/environment";
import { sentryDsn } from "@/constants/environment";
import { getAppRouter } from "@/router/appRouter";

// Make some things available to the browser console for easy debugging.
(window as unknown as { terramatch: object }).terramatch = { environment };

Sentry.init({
  dsn: sentryDsn,
  // Adjust this value in production, or use tracesSampler for greater control
  tracesSampleRate: 1,
  // Prints useful information to the console while setting up Sentry.
  debug: import.meta.env.DEV,
  replaysOnErrorSampleRate: 1.0,
  // Sample 10% of sessions in production, and all of them in development.
  replaysSessionSampleRate: import.meta.env.DEV ? 1 : 0.1,
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration({ maskAllText: true, blockAllMedia: true })
  ]
});

tx.init({
  token: import.meta.env.VITE_TRANSIFEX_TOKEN
});

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <RouterProvider router={getAppRouter()} />
  </StrictMode>
);
