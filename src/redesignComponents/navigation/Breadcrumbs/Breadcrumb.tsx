import styled from "@emotion/styled";
import { Breadcrumb as WriBreadcrumb } from "@worldresources/wri-design-systems";
import { type ComponentProps, type FC, useCallback } from "react";

import { getThemedColor } from "@/lib/theme";
import { trackBreadcrumbClicked } from "@/utils/analytics/breadcrumbAnalytics";
import { PageContext } from "@/utils/analytics/pageContext";

import { BreadcrumbLinkClickContext } from "./NextLinkAdapter";

export interface BreadcrumbProps {
  links: { label: string; link: string; icon?: React.ReactNode }[];
  separator?: React.ReactNode;
  maxItems?: number;
  linkRouter: ComponentProps<typeof WriBreadcrumb>["linkRouter"];
  size?: "small" | "default";
  className?: string;
  /** The GA4 page_context of the page showing the breadcrumb. Clicks are only tracked when it is set. */
  pageContext?: PageContext;
}

const StyledBreadcrumbWrapper = styled.div`
  p {
    color: ${getThemedColor("primary", 900)} !important;
    svg {
      color: ${getThemedColor("primary", 900)} !important;
    }
  }
`;

const Breadcrumb: FC<BreadcrumbProps> = props => {
  const { links = [], separator, maxItems, linkRouter, size, className, pageContext } = props;

  const trackLinkClick = useCallback(
    (link: string) => {
      if (pageContext == null) return;

      // Levels count from 1 at the root of the trail.
      trackBreadcrumbClicked({ pageContext, breadcrumbLevel: links.findIndex(item => item.link === link) + 1, link });
    },
    [links, pageContext]
  );

  return (
    <BreadcrumbLinkClickContext.Provider value={trackLinkClick}>
      <StyledBreadcrumbWrapper className={className}>
        <WriBreadcrumb links={links} separator={separator} maxItems={maxItems} linkRouter={linkRouter} size={size} />
      </StyledBreadcrumbWrapper>
    </BreadcrumbLinkClickContext.Provider>
  );
};

export default Breadcrumb;
