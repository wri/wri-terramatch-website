import { AnchorHTMLAttributes, forwardRef } from "react";
import { Link as RouterLink } from "react-router-dom";

import { isExternalUrl } from "@/router/externalUrl";

export type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  replace?: boolean;
};

/**
 * An anchor that navigates within the app without a page load, or a plain anchor for external URLs.
 * It takes `href` rather than react-router's `to` so that it can be passed as the `as` prop of
 * components that forward `href` (buttons, table cells, etc).
 */
const Link = forwardRef<HTMLAnchorElement, LinkProps>(({ href, replace, children, ...props }, ref) =>
  isExternalUrl(href) ? (
    <a ref={ref} href={href} {...props}>
      {children}
    </a>
  ) : (
    <RouterLink ref={ref} to={href} replace={replace} {...props}>
      {children}
    </RouterLink>
  )
);

Link.displayName = "Link";

export default Link;
