import { ComponentType, lazy, ReactElement } from "react";
import { Navigate, RouteObject } from "react-router-dom";

import AppShell from "@/router/AppShell";
import NotFound from "@/router/NotFound";
import { ParamRedirect, TabRedirect } from "@/router/Redirects";
import RouteErrorBoundary from "@/router/RouteErrorBoundary";

type PageModule = { default: ComponentType };

/**
 * The route id is the path in the format the Next file system router used ("/site/[uuid]"), which
 * is what `useRouter().pathname` reports.
 */
const toRouteId = (path: string) => path.replace(/\/\*$/, "").replace(/:(\w+)/g, "[$1]");

const page = (path: string, load: () => Promise<PageModule>, wrap?: (page: ReactElement) => ReactElement) => {
  const Page = lazy(load);
  return { id: toRouteId(path), path, element: wrap == null ? <Page /> : wrap(<Page />) };
};

// The sign up page is also rendered by the create account page, which passes in the choices made there.
const NO_SIGN_UP_CHOICES = { role: "", selectedOption: "", selectedTitleOption: "" };

const PAGES: RouteObject[] = [
  page("/", () => import("@/pages/index.page")),
  page("/account", () => import("@/pages/account/index.page")),
  page("/home", () => import("@/pages/home.page")),
  page("/my-projects", () => import("@/pages/my-projects/index.page")),
  page("/opportunities", () => import("@/pages/opportunities/index.page")),
  page("/polygon-review", () => import("@/pages/polygon-review/index.page")),
  page("/tasks", () => import("@/pages/tasks/index.page")),

  page("/admin/*", () => import("@/pages/admin/index.page")),
  page("/admin/auth/reset-password", () => import("@/pages/admin/auth/reset-password/index.page")),
  page("/admin/auth/reset-password/confirm", () => import("@/pages/admin/auth/reset-password/confirm.page")),
  page("/admin/auth/reset-password/:token", () => import("@/pages/admin/auth/reset-password/[token].page")),

  page("/applications/:id", () => import("@/pages/applications/[id].page")),
  page(
    "/applications/request-more-information/:id",
    () => import("@/pages/applications/request-more-information/[id].page")
  ),
  page(
    "/applications/request-more-information/success/:id",
    () => import("@/pages/applications/request-more-information/success/[id].page")
  ),

  page("/auth/create-account", () => import("@/pages/auth/create-account/index.page")),
  page("/auth/login", () => import("@/pages/auth/login/index.page")),
  page("/auth/reset-password", () => import("@/pages/auth/reset-password/index.page")),
  page("/auth/reset-password/confirm", () => import("@/pages/auth/reset-password/confirm.page")),
  page("/auth/reset-password/:token", () => import("@/pages/auth/reset-password/[token].page")),
  page("/auth/set-password/:token", () => import("@/pages/auth/set-password/[token].page")),
  page("/auth/signup", () =>
    import("@/pages/auth/signup/index.page").then(({ default: SignUpPage }) => ({
      default: () => <SignUpPage {...NO_SIGN_UP_CHOICES} />
    }))
  ),
  page("/auth/signup/confirm", () => import("@/pages/auth/signup/confirm/index.page")),
  page("/auth/signup/:token", () => import("@/pages/auth/signup/[token].page")),
  page("/auth/verify/email/:token", () => import("@/pages/auth/verify/email/[token].page")),

  page("/dashboard", () => import("@/pages/dashboard/index.page")),
  page("/dashboard/impact-story", () => import("@/pages/dashboard/impact-story/index.page")),
  page("/dashboard/impact-story/:uuid", () => import("@/pages/dashboard/impact-story/[uuid]/index.page")),
  page("/dashboard/learn-more", () => import("@/pages/dashboard/learn-more/index.page")),
  page("/dashboard/project-insights", () => import("@/pages/dashboard/project-insights/index.page")),
  page("/dashboard/project-list", () => import("@/pages/dashboard/project-list/index.page")),

  page(
    "/entity/:entityName/create/:frameworkKey",
    () => import("@/pages/entity/[entityName]/create/[frameworkKey].page")
  ),
  page("/entity/:entityName/edit/:uuid", () => import("@/pages/entity/[entityName]/edit/[uuid]/index.page")),
  page("/entity/:entityName/edit/:uuid/confirm", () => import("@/pages/entity/[entityName]/edit/[uuid]/confirm.page")),

  page("/form/:id", () => import("@/pages/form/[id]/index.page")),
  page("/form/submission/:submissionUUID", () => import("@/pages/form/submission/[submissionUUID]/index.page")),
  page(
    "/form/submission/:submissionUUID/confirm",
    () => import("@/pages/form/submission/[submissionUUID]/confirm.page")
  ),
  page("/form/submission/:submissionUUID/intro", () => import("@/pages/form/submission/[submissionUUID]/intro.page")),

  page("/nursery", () => import("@/pages/nursery/index.page")),
  page(
    "/nursery/:uuid",
    () => import("@/pages/nursery/[uuid]/index.page"),
    page => <TabRedirect tab="completed-tasks" source="nursery" page={page} />
  ),

  page("/organization/:id", () => import("@/pages/organization/[id]/index.page")),
  page("/organization/:id/edit", () => import("@/pages/organization/[id]/edit.page")),
  page("/organization/assign", () => import("@/pages/organization/assign/index.page")),
  page("/organization/create", () => import("@/pages/organization/create/index.page")),
  page("/organization/create/confirm", () => import("@/pages/organization/create/confirm.page")),
  page("/organization/status/pending", () => import("@/pages/organization/status/pending.page")),
  page("/organization/status/rejected", () => import("@/pages/organization/status/rejected.page")),

  page(
    "/project/:uuid",
    () => import("@/pages/project/[uuid]/index.page"),
    page => <TabRedirect tab="reporting-tasks" source="project" page={page} />
  ),
  page("/project/create/:formUUID", () => import("@/pages/project/create/[formUUID].page")),
  page("/project/reporting-framework-select", () => import("@/pages/project/reporting-framework-select.page")),

  page("/reports", () => import("@/pages/reports/index.page")),
  page("/reports/disturbance-report/:uuid", () => import("@/pages/reports/disturbance-report/[uuid]/index.page")),
  page("/reports/financial-report/:uuid", () => import("@/pages/reports/financial-report/[uuid]/index.page")),
  page("/reports/nursery-report/:uuid", () => import("@/pages/reports/nursery-report/[uuid].page")),
  page("/reports/project-report/:uuid", () => import("@/pages/reports/project-report/[uuid].page")),
  page("/reports/site-report/:uuid", () => import("@/pages/reports/site-report/[uuid].page")),
  page("/reports/srp-report/:uuid", () => import("@/pages/reports/srp-report/[uuid].page")),

  page("/site", () => import("@/pages/site/index.page")),
  page(
    "/site/:uuid",
    () => import("@/pages/site/[uuid]/index.page"),
    page => <TabRedirect tab="completed-tasks" source="site" page={page} />
  ),
  page(
    "/site/:uuid/polygon-review",
    () => import("@/pages/site/[uuid]/polygon-review.page"),
    page => <TabRedirect tab="completed-tasks" source="site" page={page} />
  )
];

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
