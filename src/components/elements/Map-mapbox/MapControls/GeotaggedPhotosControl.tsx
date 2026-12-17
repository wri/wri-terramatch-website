import { useT } from "@transifex/react";
import type { FC } from "react";
import { useMemo } from "react";

import { NoPhotosIcon, PhotosIcon } from "@/redesignComponents/foundations/Icons";
import MapControls from "@/redesignComponents/geospatial/MapControls/MapControls";
import Badge from "@/redesignComponents/status/Badge/Badge";

import type { GeotaggedPhotos } from "../hooks/useGeotaggedPhotos";

type GeotaggedPhotosControlProps = Pick<GeotaggedPhotos, "isVisible" | "count" | "toggle">;

export const GeotaggedPhotosControl: FC<GeotaggedPhotosControlProps> = ({ isVisible, count, toggle }) => {
  const t = useT();

  const hasGeotaggedPhotos = count > 0;
  const isActive = hasGeotaggedPhotos && isVisible;
  const tooltipText = isActive ? t("Hide geotagged photos") : t("Show geotagged photos");

  const items = useMemo(
    () => [
      {
        active: isActive,
        ariaLabel: tooltipText,
        disabled: !hasGeotaggedPhotos,
        icon: isActive ? <PhotosIcon /> : <NoPhotosIcon />,
        label: "Geotagged photos",
        onClick: toggle,
        tooltip: tooltipText
      }
    ],
    [hasGeotaggedPhotos, isActive, toggle, tooltipText]
  );

  return (
    <Badge
      variant="information"
      hasNotification={hasGeotaggedPhotos}
      notificationCount={count}
      css={{
        "& div:has(> p[aria-label])": {
          top: 0,
          right: 0,
          left: "auto",
          transform: "translate(25%, -25%)"
        }
      }}
    >
      <MapControls items={items} />
    </Badge>
  );
};
