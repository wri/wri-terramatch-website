// The pages of the current visit, for the GA4 parameters that depend on where the user came from.

// Signing in is only a gate to the page the user asked for, so auth pages don't count as pages of the visit.
const AUTH_PATH_PREFIX = "/auth/";

// A link opened in a new tab starts a new visit there, so the click is left in localStorage for that tab to read.
const NEW_TAB_CLICK_KEY_PREFIX = "side_navigation_new_tab:";
const NEW_TAB_CLICK_TTL_MS = 30_000;

let currentPath: string | undefined;
let previousPath: string | undefined;
let sideNavigationTarget: string | undefined;

export const recordVisitedPath = (pathname: string): void => {
  if (pathname === currentPath || pathname.startsWith(AUTH_PATH_PREFIX)) return;

  previousPath = currentPath;
  currentPath = pathname;
  if (sideNavigationTarget !== pathname) sideNavigationTarget = undefined;
};

/** Undefined while the visit is still on its first page. */
export const getPreviousVisitedPath = (): string | undefined => previousPath;

/** Call when a side navigation link is followed. */
export const recordSideNavigationClick = (pathname: string, opensNewTab: boolean): void => {
  if (!opensNewTab) {
    sideNavigationTarget = pathname;
    return;
  }

  try {
    window.localStorage.setItem(`${NEW_TAB_CLICK_KEY_PREFIX}${pathname}`, String(Date.now()));
  } catch {
    // Without storage the new tab counts as a direct visit.
  }
};

const consumeNewTabClick = (pathname: string): boolean => {
  try {
    const key = `${NEW_TAB_CLICK_KEY_PREFIX}${pathname}`;
    const clickedAt = window.localStorage.getItem(key);
    window.localStorage.removeItem(key);
    return clickedAt != null && Date.now() - Number(clickedAt) < NEW_TAB_CLICK_TTL_MS;
  } catch {
    return false;
  }
};

/** True once after a side navigation link led to `pathname`, in this tab or in a new one. */
export const consumeSideNavigationClick = (pathname: string): boolean => {
  const isFromThisTab = sideNavigationTarget === pathname;
  sideNavigationTarget = undefined;
  // Only the first page of a visit can be the one opened in a new tab.
  return isFromThisTab || (previousPath == null && consumeNewTabClick(pathname));
};
