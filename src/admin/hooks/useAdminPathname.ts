import { useLocation } from "react-router-dom";

/** The path that react-admin is mounted under. */
export const ADMIN_BASENAME = "/admin";

/** The current path within the admin panel, e.g. "/project/{uuid}/show" for "/admin/project/{uuid}/show". */
export const useAdminPathname = () => {
  const { pathname } = useLocation();
  return pathname.startsWith(ADMIN_BASENAME) ? pathname.slice(ADMIN_BASENAME.length) : pathname;
};
