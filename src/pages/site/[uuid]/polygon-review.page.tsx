import { FC, useEffect } from "react";

import { useMyUser } from "@/connections/User";
import { withTabRedirect } from "@/router/Redirects";
import { useRouter } from "@/router/useRouter";

import SitePageProviders from "./components/SitePageProviders";
import { useSitePageLoad } from "./hooks/useSitePageLoad";
import AdminSitePolygonReviewShell from "./sitePolygonReview/AdminSitePolygonReviewShell";

const SitePolygonReviewPage: FC = () => {
  const router = useRouter();
  const siteUUID = router.query.uuid as string;

  const [isUserLoaded, { isAdmin }] = useMyUser();
  const { isLoaded, site } = useSitePageLoad(siteUUID);

  const isAccessDenied = isUserLoaded && !isAdmin;
  useEffect(() => {
    if (isAccessDenied) {
      void router.replace(`/site/${siteUUID}`);
    }
  }, [isAccessDenied, router, siteUUID]);

  if (!isUserLoaded || isAccessDenied) return null;

  return (
    <SitePageProviders frameworkKey={site?.frameworkKey} isLoaded={isLoaded}>
      {site == null ? null : <AdminSitePolygonReviewShell site={site} />}
    </SitePageProviders>
  );
};

export default withTabRedirect(SitePolygonReviewPage, "completed-tasks", "site");
