import { FC, useEffect } from "react";
import { useRouteError } from "react-router-dom";

import Custom500 from "@/pages/500.page";
import Log from "@/utils/log";

/**
 * The router catches errors thrown while rendering a route, so they have to be reported to Sentry here.
 */
const RouteErrorBoundary: FC = () => {
  const error = useRouteError();

  useEffect(() => {
    Log.error("Unhandled error rendering route", error);
  }, [error]);

  return <Custom500 />;
};

export default RouteErrorBoundary;
