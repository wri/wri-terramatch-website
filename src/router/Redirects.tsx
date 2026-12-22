import { FC, ReactElement } from "react";
import { Navigate, useParams, useSearchParams } from "react-router-dom";

type ReportsSource = "project" | "site" | "nursery";

/** Campaign params from email links, kept so GA4 still attributes the visit after the redirect. */
const UTM_PARAM_PREFIX = "utm_";

const reportsIndexPath = (source: ReportsSource, uuid: string | undefined, searchParams: URLSearchParams) => {
  const params = new URLSearchParams({ source, uuid: uuid ?? "" });
  searchParams.forEach((value, key) => {
    if (key.startsWith(UTM_PARAM_PREFIX)) params.append(key, value);
  });
  return `/reports?${params}`;
};

/** Sends an entity detail URL from before the reports index existed to the reports index for that entity. */
export const ParamRedirect: FC<{ source: ReportsSource }> = ({ source }) => {
  const { uuid } = useParams();
  const [searchParams] = useSearchParams();
  return <Navigate to={reportsIndexPath(source, uuid, searchParams)} replace />;
};

type TabRedirectProps = {
  tab: string;
  source: ReportsSource;
  page: ReactElement;
};

/** Renders the page, unless the URL asks for a tab that has moved to the reports index. */
export const TabRedirect: FC<TabRedirectProps> = ({ tab, source, page }) => {
  const { uuid } = useParams();
  const [searchParams] = useSearchParams();
  return searchParams.get("tab") === tab ? (
    <Navigate to={reportsIndexPath(source, uuid, searchParams)} replace />
  ) : (
    page
  );
};
