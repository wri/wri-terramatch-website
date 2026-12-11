import "@/styles/globals.css";

import { tx } from "@transifex/native";
import dynamic from "next/dynamic";
import { RouterProvider } from "react-router-dom";

import * as environment from "@/constants/environment";
import { getAppRouter } from "@/router/appRouter";

if (typeof window !== "undefined") {
  // Make some things available to the browser console for easy debugging.
  (window as any).terramatch = { environment };
}

tx.init({
  token: process.env.NEXT_PUBLIC_TRANSIFEX_TOKEN
});

// Routing is handled by react-router (see src/router/routes.tsx); Next serves the same (empty) page for
// every path, so the page component Next passes in is ignored.
const _App = () => <RouterProvider router={getAppRouter()} />;

// Disable all server side pre-rendering.
export default dynamic(() => Promise.resolve(_App), {
  ssr: false
});
