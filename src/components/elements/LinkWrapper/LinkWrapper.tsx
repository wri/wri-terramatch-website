import { PropsWithChildren } from "react";

import Link from "@/router/Link";

export interface LinkWrapperProps extends PropsWithChildren {
  href?: string;
}

const LinkWrapper = ({ href, children }: LinkWrapperProps) => {
  if (href) {
    return <Link href={href}>{children}</Link>;
  } else {
    return <>{children}</>;
  }
};

export default LinkWrapper;
