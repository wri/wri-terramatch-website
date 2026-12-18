import { ComponentType, FC } from "react";
import { Navigate, useParams, useSearchParams } from "react-router";

type ReportsSource = "project" | "site" | "nursery";

const reportsIndexPath = (source: ReportsSource, uuid?: string) =>
  `/reports?${new URLSearchParams({ source, uuid: uuid ?? "" })}`;

/** Sends an entity detail URL from before the reports index existed to the reports index for that entity. */
export const ParamRedirect: FC<{ source: ReportsSource }> = ({ source }) => {
  const { uuid } = useParams();
  return <Navigate to={reportsIndexPath(source, uuid)} replace />;
};

/**
 * Wraps an entity detail page so that it redirects to the reports index instead when the URL asks for a tab that has
 * moved there.
 */
export const withTabRedirect = (Page: ComponentType, tab: string, source: ReportsSource) => {
  const PageWithTabRedirect: FC = () => {
    const { uuid } = useParams();
    const [searchParams] = useSearchParams();
    return searchParams.get("tab") === tab ? <Navigate to={reportsIndexPath(source, uuid)} replace /> : <Page />;
  };
  return PageWithTabRedirect;
};
