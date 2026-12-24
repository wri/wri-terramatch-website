import { FC, ReactElement } from "react";
import { Navigate, useParams, useSearchParams } from "react-router-dom";

import { appendUtmParams } from "@/router/utmParams";

type ReportsSource = "project" | "site" | "nursery";

const reportsIndexPath = (source: ReportsSource, uuid: string | undefined, searchParams: URLSearchParams) => {
  const params = new URLSearchParams({ source, uuid: uuid ?? "" });
  appendUtmParams(params, searchParams);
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
