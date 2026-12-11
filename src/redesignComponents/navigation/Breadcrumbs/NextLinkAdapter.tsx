import { ComponentProps, createContext, forwardRef, MouseEvent, useCallback, useContext } from "react";

import Link from "@/router/Link";

type NextLinkAdapterProps = Omit<ComponentProps<typeof Link>, "href"> & { to: string };

/** Receives the link of every breadcrumb the user clicks. */
export const BreadcrumbLinkClickContext = createContext<((link: string) => void) | undefined>(undefined);

const NextLinkAdapter = forwardRef<HTMLAnchorElement, NextLinkAdapterProps>(({ to, onClick, ...props }, ref) => {
  const onBreadcrumbLinkClick = useContext(BreadcrumbLinkClickContext);

  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event);
      onBreadcrumbLinkClick?.(to);
    },
    [onBreadcrumbLinkClick, onClick, to]
  );

  return <Link {...props} href={to} ref={ref} onClick={handleClick} />;
});

NextLinkAdapter.displayName = "NextLinkAdapter";

export default NextLinkAdapter;
