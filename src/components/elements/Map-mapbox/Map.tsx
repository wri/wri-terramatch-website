import { FC, lazy, Suspense } from "react";

import type { MapProps } from "./MapContainer";

export type {
  AdminMapExtras,
  BaseMapProps,
  DashboardGetProjectsData,
  DashboardMapExtras,
  FormMapExtras,
  MapProps,
  PolygonCentroid,
  ReadOnlyMapExtras
} from "./MapContainer";

// mapbox is large (~1.8 MB), so the map is loaded the first time one is shown instead of with every page that can
// show one. The fallback keeps the map's space in the layout while it loads.
const LazyMapContainer = lazy(() => import("./MapContainer"));

export const MapContainer: FC<MapProps> = props => (
  <Suspense fallback={<div className={props.className} />}>
    <LazyMapContainer {...props} />
  </Suspense>
);

export default MapContainer;
