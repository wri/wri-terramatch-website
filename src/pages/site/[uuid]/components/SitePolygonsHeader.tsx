import { useT } from "@transifex/react";
import { FC, PropsWithChildren } from "react";

import PageItem from "@/components/extensive/PageElements/PageItem/PageItem";
import { usePolygonTableLockLabel } from "@/context/polygonActionLock.store";
import MultiActionButton from "@/redesignComponents/actions/Buttons/MultiActionButton/MultiActionButton";
import { DownloadIcon, PlusIcon, UploadIcon } from "@/redesignComponents/foundations/Icons";

import { SITE_POLYGON_TAB_HEADER_ID } from "../constants/sitePolygonMapSizing";
import type { PolygonDownloadFormat } from "../hooks/useSitePolygonBulkActions";
import { buildPolygonDownloadMenuOptions } from "./polygonDownloadMenuOptions";

type SitePolygonsHeaderProps = {
  isAdmin: boolean;
  isDeletedAuditView: boolean;
  isDownloadingAll: boolean;
  isDownloadAllDisabled: boolean;
  currentViewCount: number;
  wholeEntityCount: number;
  onDownloadCurrentView: (format: PolygonDownloadFormat) => void;
  onDownloadWholeEntity: (format: PolygonDownloadFormat) => void;
  onDrawPolygon: () => void;
  onUpload: () => void;
};

/** "Polygons" title with Download All, Upload Monitoring Plots and Add actions; children render below it. */
const SitePolygonsHeader: FC<PropsWithChildren<SitePolygonsHeaderProps>> = ({
  isAdmin,
  isDeletedAuditView,
  isDownloadingAll,
  isDownloadAllDisabled,
  currentViewCount,
  wholeEntityCount,
  onDownloadCurrentView,
  onDownloadWholeEntity,
  onDrawPolygon,
  onUpload,
  children
}) => {
  const t = useT();
  const isTableLocked = usePolygonTableLockLabel() != null;

  const downloadOptions = buildPolygonDownloadMenuOptions(t, [
    {
      value: "current",
      title: t("Current view {count} polygons", { count: currentViewCount }),
      onDownload: onDownloadCurrentView
    },
    {
      value: "whole",
      title: t("Whole site {count} polygons", { count: wholeEntityCount }),
      onDownload: onDownloadWholeEntity
    }
  ]);

  return (
    <PageItem
      title={t("Polygons")}
      className="scroll-mt-[5.5rem]"
      flexProps={{ width: "100%", id: SITE_POLYGON_TAB_HEADER_ID }}
      downloadSlot={
        <MultiActionButton
          variant="secondary"
          size="small"
          mainActionLabel={t("Download All")}
          mainActionLeftIcon={<DownloadIcon />}
          mainActionOnClick={() => {}}
          disabled={isDownloadAllDisabled || isDownloadingAll}
          otherActions={downloadOptions}
        />
      }
      buttonProps={
        isAdmin
          ? {
              variant: "secondary",
              size: "small",
              children: t("Upload Monitoring Plots"),
              leftIcon: <UploadIcon />,
              disabled: true
            }
          : undefined
      }
      multiActionButtonProps={
        isDeletedAuditView
          ? undefined
          : {
              mainActionLabel: t("Add"),
              size: "small",
              mainActionLeftIcon: <PlusIcon />,
              mainActionOnClick: onDrawPolygon,
              disabled: isTableLocked,
              otherActions: [
                {
                  label: t("Draw Polygon"),
                  onClick: onDrawPolygon,
                  value: "draw-polygon"
                },
                {
                  label: t("Upload"),
                  onClick: onUpload,
                  value: "upload"
                }
              ],
              variant: "primary"
            }
      }
    >
      {children}
    </PageItem>
  );
};

export default SitePolygonsHeader;
