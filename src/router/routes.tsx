import { ComponentType, lazy } from "react";
import { Navigate, RouteObject } from "react-router";

import AppShell from "@/router/AppShell";
import NotFound from "@/router/NotFound";
import { ParamRedirect } from "@/router/Redirects";
import RouteErrorBoundary from "@/router/RouteErrorBoundary";

type PageModule = { default: ComponentType };

const PAGES_DIR = "/src/pages";

/**
 * Every `*.page.tsx` file under src/pages is a route. Its path comes from its file path, using the conventions of the
 * Next file system router that the pages were written for: "index" is the folder's own route, "[name]" is a path param
 * and "[[...name]]" matches the rest of the path, if there is any.
 */
const PAGE_MODULES = import.meta.glob<PageModule>("/src/pages/**/*.page.tsx");

/**
 * The route id is the path in the Next format ("/site/[uuid]"), which is what `useRouter().pathname` reports.
 */
const toRouteId = (file: string) => {
  const id = file
    .slice(PAGES_DIR.length)
    .replace(/\.page\.tsx$/, "")
    .replace(/\/index$/, "");
  return id === "" ? "/" : id;
};

const toPath = (routeId: string) => routeId.replace(/\[\[\.\.\.\w+]]$/, "*").replace(/\[(\w+)]/g, ":$1");

const PAGES: RouteObject[] = Object.entries(PAGE_MODULES).map(([file, load]) => {
  const id = toRouteId(file);
  const Page = lazy(load);
  return { id, path: toPath(id), element: <Page /> };
});

const REDIRECTS: RouteObject[] = [
  { path: "/nurseries", element: <Navigate to="/nursery" replace /> },
  { path: "/sites", element: <Navigate to="/site" replace /> },
  { path: "/reports/report-index", element: <Navigate to="/reports" replace /> },
  { path: "/project/:uuid/reporting-task/:reportingTaskUUID", element: <ParamRedirect source="project" /> }
];

export const ROUTES: RouteObject[] = [
  {
    element: <AppShell />,
    errorElement: <RouteErrorBoundary />,
    children: [...PAGES, ...REDIRECTS, { path: "*", element: <NotFound /> }]
  }
];
