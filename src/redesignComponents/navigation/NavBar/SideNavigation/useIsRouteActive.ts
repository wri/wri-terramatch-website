import { useLocation } from "react-router-dom";

export const isRouteActive = (currentPath: string, route: string) =>
  currentPath === route || currentPath.startsWith(`${route}/`);

export const useIsRouteActive = (href: string, activePaths?: string[]) => {
  const { pathname } = useLocation();
  return (activePaths ?? [href]).some(route => isRouteActive(pathname, route));
};
