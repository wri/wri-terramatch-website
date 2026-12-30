import { PropsWithChildren, useEffect, useMemo } from "react";
import { io } from "socket.io-client";

import { getAccessToken } from "@/admin/apiProvider/utils/token";
import { useMyOrg } from "@/connections/Organisation";
import { useMyUser } from "@/connections/User";
import { websocketUrl } from "@/constants/environment";
import { useRouter } from "@/router/useRouter";
import { appendUtmParams } from "@/router/utmParams";
import ApiSlice, { JsonApiDocument } from "@/store/apiSlice";
import Log from "@/utils/log";
import { PathMatcher, Redirect } from "@/utils/PathMatcher";

const POLYGON_REVIEW_PATH_PATTERN = /^(?:\/site\/[^/]+)?\/polygon-review(?:[/?#]|$)/;

export const isPolygonReviewPath = (path: string) => POLYGON_REVIEW_PATH_PATTERN.test(path);

const LOGIN_PATH = "/auth/login";
const RETURN_URL_PARAM = "returnUrl";

/** A path inside the app. Browsers can resolve a path with "//", a backslash or a line break to another site. */
const INTERNAL_PATH = /^(?![^?#]*(?:\/\/|[\\\t\r\n]))\//;

/**
 * The login page, set to send the user on to `path` after signing in. The UTM params are also copied to
 * the login page's own query, because GA4 reads them from the first page view of the visit.
 */
const loginPath = (path: string) => {
  const params = new URLSearchParams({ [RETURN_URL_PARAM]: path });
  appendUtmParams(params, new URL(path, window.location.origin).searchParams);
  return `${LOGIN_PATH}?${params}`;
};

/** The page to send the user on to when `path` is the login page with a return URL inside the app. */
const getLoginReturnUrl = (path: string) => {
  const { pathname, searchParams } = new URL(path, window.location.origin);
  const returnUrl = searchParams.get(RETURN_URL_PARAM);
  return pathname === LOGIN_PATH && returnUrl != null && INTERNAL_PATH.test(returnUrl) ? returnUrl : undefined;
};

const useRedirect = () => {
  const router = useRouter();
  const [loaded, { user, isAdmin, isProjectManager, isFunderOrGovernment }] = useMyUser();
  const [orgLoaded, { organisation, organisationId, userStatus }] = useMyOrg();

  // Users that have not joined an organisation yet are restricted to the org assign / pending screens,
  // users of a draft organisation to the org creation form, users of a rejected organisation to the rejection screen, and users of an organisation pending approval
  // to their org and opportunities pages, so for them we recalculate on every route change to catch client
  // side navigation (including the back button).
  const isOrgRestricted =
    organisationId == null ||
    userStatus === "pending" ||
    organisation?.status === "draft" ||
    organisation?.status === "rejected" ||
    organisation?.status === "pending-approval";
  const restrictedPath = isOrgRestricted ? router.asPath : undefined;

  return useMemo(() => {
    if (!loaded || !orgLoaded) return;

    Log.info("Calculating potential redirect", { from: router.asPath });
    // Once signed in, the page the user asked for goes through the same checks as if they had opened it.
    const returnUrl = user == null ? undefined : getLoginReturnUrl(router.asPath);
    const path = returnUrl ?? router.asPath;
    const matcher = new PathMatcher(path);

    try {
      // Allow everybody to access the dashboard
      matcher.startsWith("/dashboard")?.allow();

      // Check if we're coming from a login redirection
      const isFromLogin = typeof window !== "undefined" && sessionStorage.getItem("isRedirectingFromLogin") === "true";

      // If we're specifically redirecting to /dashboard/learn-more after login, allow it
      if (isFromLogin && router.asPath === "/dashboard/learn-more") {
        matcher.allow();
        sessionStorage.removeItem("isRedirectingFromLogin");
        return;
      }

      matcher.if(user == null, () => {
        matcher.startsWith("/auth")?.allow();
        // The landing page keeps its query string, so GA4 still reads the UTM params.
        matcher.when(router.pathname === "/")?.allow();
        // Admin reset password links carry a token or an email address, which must not end up in the login link.
        matcher.startsWith("/admin/auth")?.redirect(LOGIN_PATH);
        matcher.redirect(loginPath(router.asPath));
      });

      matcher.when(user!.emailAddressVerifiedAt == null)?.ensure(`/auth/signup/confirm?email=${user!.emailAddress}`);

      // If they were already on dashboard, they were caught by the dashboard allow() at the top.
      matcher.when(isFunderOrGovernment)?.redirect("/dashboard/learn-more?tab=about-us");

      // Let admins reach the standalone polygon review pages without being forced back to the RA
      // panel; the pages themselves enforce admin access.
      matcher.when(isPolygonReviewPath(path))?.allow();

      // Project managers reach My Account from the RA panel's user menu.
      matcher.when(isProjectManager)?.exact("/account")?.allow();

      matcher.when(isAdmin)?.ensure("/admin");

      matcher.if(organisationId == null, () => {
        matcher.startsWith("/organization/create")?.allow();
        matcher.startsWith("/organization/status/pending")?.allow();
        matcher.ensure("/organization/assign");
      });
      matcher.when(userStatus === "pending")?.ensure("/organization/status/pending");
      matcher.exact("/organization")?.redirect(`/organization/${organisationId}`);
      matcher.if(
        organisation?.status === "draft",
        () => matcher.ensure("/organization/create"),
        () => {
          matcher.if(
            organisation?.status === "rejected",
            () => matcher.ensure("/organization/status/rejected"),
            () => matcher.startsWith("/organization/create")?.ensure("/organization/create/confirm")
          );
        }
      );
      matcher.if(organisation?.status === "pending-approval", () => {
        matcher.startsWith("/opportunities")?.allow();
        matcher.ensure(`/organization/${organisationId}`);
      });

      matcher.exact("/")?.redirect("/home");
      matcher.startsWith("/auth")?.redirect("/home");
      // The admin panel signs out anyone who isn't an admin, so they can't be sent on to an admin page.
      matcher
        .when(returnUrl != null)
        ?.startsWith("/admin")
        ?.redirect("/home");
      if (returnUrl != null) matcher.redirect(returnUrl);
    } catch (error) {
      if (error instanceof Redirect) {
        // An allowed return URL still needs the navigation away from the login page.
        const redirectPath = error.path ?? returnUrl;
        if (redirectPath != null) {
          Log.info("Forcing redirect", redirectPath);
          router.push(redirectPath);
          // For restricted users (recalculated on every route change), the path being redirected away from,
          // so its page isn't shown while the redirect completes.
          return restrictedPath;
        }
      } else throw error;
    }

    // Ignoring changes to router (except for org restricted users, via restrictedPath). This should only
    // calculate on initial page load, or when something important about the current user changes. Where
    // the user can navigate to from there is determined by the navigational items available to them on the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, orgLoaded, organisation, organisationId, user, userStatus, restrictedPath]);
};

// For now, the socket is only used to receive model updates pushed by the server, so the socket
// is not exposed to external consumers. If we end up using it for two way communications, the socket
// should be exposed through a react context.
const useWebsocket = () => {
  const [, { user }] = useMyUser();

  useEffect(() => {
    if (user?.uuid == null) return;

    const accessToken = typeof window !== "undefined" && getAccessToken();
    if (accessToken == null) {
      Log.error(`We have a logged in user, but no access token [${user.uuid}]`);
      return;
    }

    Log.info("Connecting to websocket for user data pushes");
    const socket = io(websocketUrl, {
      autoConnect: true,
      path: "/userSockets/v3/connection",
      auth: { token: `Bearer ${accessToken}` }
    });
    socket.on("connect", () => {
      Log.info("Websocket connected");
    });
    socket.on("disconnect", () => {
      Log.info("Websocket disconnected");
    });
    socket.on("connect_error", err => {
      Log.error("Websocket error", err);
    });
    socket.on("userDataPush", (document: JsonApiDocument) => {
      ApiSlice.storeDocument(document);
    });
    socket.on("userDataReset", (document: JsonApiDocument) => {
      ApiSlice.pruneCache(document.meta.resourceType);
      ApiSlice.storeDocument(document);
    });

    return () => {
      Log.info("Disconnecting websocket");
      socket.disconnect();
    };
  }, [user?.uuid]);
};

const Bootstrap = ({ children }: PropsWithChildren) => {
  const router = useRouter();
  const [loaded] = useMyUser();

  const redirectingFrom = useRedirect();
  useWebsocket();

  // don't try to mount children until we've tried to load our own user, or while we're redirecting away
  // from the current page.
  return !loaded || redirectingFrom === router.asPath ? null : <>{children}</>;
};

export default Bootstrap;
