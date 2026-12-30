/**
 * TEMPORARY: a stand-in for the Next `useRouter()` API, built on react-router, so that the move off the
 * Next router could be done without rewriting every navigation in the app at once. New code should use
 * the react-router hooks (`useNavigate`, `useParams`, `useSearchParams`, `useLocation`) directly, and
 * existing uses should be moved to them over time, after which this file should be deleted.
 */
import { omit } from "lodash";
import { useContext, useMemo } from "react";
import { Location, Params, UNSAFE_DataRouterContext, useLocation, useMatches, useParams } from "react-router-dom";

import { getAppRouter } from "@/router/appRouter";
import { isExternalUrl } from "@/router/externalUrl";

export type Query = Record<string, string | string[] | undefined>;

export type UrlObject = {
  /** May contain Next style path params ("/site/[uuid]"), which are filled in from the query. */
  pathname?: string;
  query?: Query;
  hash?: string;
};

export type Url = string | UrlObject;

export type NavigateOptions = {
  /** Ignored: navigation never re-runs data fetching. */
  shallow?: boolean;
  /** Pass false to keep the current scroll position. */
  scroll?: boolean;
};

export type AppRouter = {
  /** The path of the current route in the Next format, e.g. "/site/[uuid]". */
  pathname: string;
  /** The current path, including the query string and hash. */
  asPath: string;
  /** The path params of the current route, merged with the query string. */
  query: Query;
  /** Always true: params are available on the first render. */
  isReady: true;
  /** The second argument is only accepted so call sites written for Next keep compiling; it must be undefined. */
  push: (url: Url, as?: undefined, options?: NavigateOptions) => Promise<boolean>;
  replace: (url: Url, as?: undefined, options?: NavigateOptions) => Promise<boolean>;
  back: () => void;
  reload: () => void;
};

type RouterState = {
  location: Location;
  routeId: string;
  params: Params;
};

type DataRouter = ReturnType<typeof getAppRouter>;

const buildQuery = ({ location, params }: RouterState): Query => {
  const searchParams = new URLSearchParams(location.search);
  const query: Query = {};
  for (const key of new Set(searchParams.keys())) {
    const values = searchParams.getAll(key);
    query[key] = values.length === 1 ? values[0] : values;
  }

  // The splat param ("/admin/*") was not a param in the Next router.
  return { ...query, ...omit(params, "*") };
};

const toSearch = (query: Query) => {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item != null) searchParams.append(key, item);
    }
  }
  const search = searchParams.toString();
  return search === "" ? "" : `?${search}`;
};

const resolveUrl = (url: Url, { location }: RouterState) => {
  if (typeof url === "string") {
    if (url.startsWith("/")) return url;

    // Resolve relative URLs against the current one, the way the browser does.
    const { pathname, search, hash } = new URL(url, `${window.location.origin}${location.pathname}`);
    return `${pathname}${search}${hash}`;
  }

  const query = { ...url.query };
  const pathname = (url.pathname ?? location.pathname).replace(/\[(\w+)]/g, (_, name: string) => {
    const value = query[name];
    delete query[name];
    return encodeURIComponent(Array.isArray(value) ? value.join("/") : value ?? "");
  });
  const hash = url.hash == null || url.hash === "" ? "" : `#${url.hash.replace(/^#/, "")}`;
  return `${pathname}${toSearch(query)}${hash}`;
};

const createRouter = (state: RouterState, dataRouter: DataRouter): AppRouter => {
  const { pathname, search, hash } = state.location;
  // Like the Next router, navigation is always asynchronous, so it's safe to start during render.
  const go = (replace: boolean) => (url: Url, _as?: undefined, options?: NavigateOptions) => {
    if (typeof url === "string" && isExternalUrl(url)) {
      // Like the Next router, leave the app with a full page load.
      if (replace) window.location.replace(url);
      else window.location.assign(url);
      return Promise.resolve(true);
    }

    const to = resolveUrl(url, state);
    return Promise.resolve()
      .then(() => dataRouter.navigate(to, { replace, preventScrollReset: options?.scroll === false }))
      .then(() => true);
  };

  return {
    pathname: state.routeId,
    asPath: `${pathname}${search}${hash}`,
    query: buildQuery(state),
    isReady: true,
    push: go(false),
    replace: go(true),
    back: () => window.history.back(),
    reload: () => window.location.reload()
  };
};

export const useRouter = (): AppRouter => {
  const location = useLocation();
  const params = useParams();
  const matches = useMatches();
  // The data router's navigate, unlike the one from useNavigate(), may be called before the component mounts.
  const dataRouter = useContext(UNSAFE_DataRouterContext)?.router;
  if (dataRouter == null) throw new Error("useRouter() must be used within a RouterProvider");
  const routeId = matches[matches.length - 1]?.id ?? location.pathname;

  return useMemo(
    () => createRouter({ location, routeId, params }, dataRouter),
    [location, routeId, params, dataRouter]
  );
};

/**
 * For code that runs outside of React components. Reads the router state at the time each member is
 * accessed.
 */
const current = () => {
  const appRouter = getAppRouter();
  const { location, matches } = appRouter.state;
  const match = matches[matches.length - 1];
  return createRouter(
    { location, routeId: match?.route.id ?? location.pathname, params: match?.params ?? {} },
    appRouter
  );
};

export const router: AppRouter = {
  get pathname() {
    return current().pathname;
  },
  get asPath() {
    return current().asPath;
  },
  get query() {
    return current().query;
  },
  isReady: true,
  push: (url, as, options) => current().push(url, as, options),
  replace: (url, as, options) => current().replace(url, as, options),
  back: () => window.history.back(),
  reload: () => window.location.reload()
};
