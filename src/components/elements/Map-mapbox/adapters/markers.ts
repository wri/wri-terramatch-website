import { LngLat, Map as MapboxMap, Marker as MapboxMarker } from "mapbox-gl";

export const addMarkerAndZoom = (map: MapboxMap, location: { lng: number; lat: number }): void => {
  if (map == null) return;
  const { lng, lat } = location;
  const lngLat = new LngLat(lng, lat);
  createMarker(lngLat, map);
  map.setCenter([lng, lat]);
  map.setZoom(14);
};

export const addOrUpdateMarkerAndZoom = (
  map: MapboxMap,
  location: { lng: number; lat: number },
  marker: MapboxMarker | null
): MapboxMarker => {
  const { lng, lat } = location;
  const lngLat = new LngLat(lng, lat);
  const nextMarker = marker == null ? createMarker(lngLat, map) : marker.setLngLat(lngLat);
  map.setCenter([lng, lat]);
  map.setZoom(14);
  return nextMarker;
};

export const createMarker = (lngLat: LngLat, map: MapboxMap): MapboxMarker => {
  return new MapboxMarker({ color: "#ba5856" }).setLngLat(lngLat).addTo(map);
};
