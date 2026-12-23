import { browserCookies } from "@/utils/browserCookies";

// A session cookie (no maxAge) is shared by every tab and survives reloads, but the browser drops it on close,
// so the side navigation starts expanded again after a browser restart.
const SIDEBAR_COLLAPSED_COOKIE = "sidebarCollapsed";

export const getSidebarCollapsed = () => browserCookies.get(SIDEBAR_COLLAPSED_COOKIE, { doNotParse: true }) === "true";

export const setSidebarCollapsed = (collapsed: boolean) => {
  if (collapsed) {
    browserCookies.set(SIDEBAR_COLLAPSED_COOKIE, "true", { path: "/", sameSite: "lax" });
  } else {
    clearSidebarCollapsed();
  }
};

export const clearSidebarCollapsed = () => {
  browserCookies.remove(SIDEBAR_COLLAPSED_COOKIE, { path: "/" });
};
