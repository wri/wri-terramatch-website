import { useT } from "@transifex/react";

import { IMultiActionButtonProps } from "@/redesignComponents/actions/Buttons/MultiActionButton/MultiActionButton";

import type { PolygonDownloadFormat } from "../hooks/useSitePolygonBulkActions";

type DownloadMenuOption = IMultiActionButtonProps["otherActions"][number];

export type PolygonDownloadMenuSection = {
  value: string;
  title: string;
  onDownload: (format: PolygonDownloadFormat) => void;
  disabled?: boolean;
};

export const buildPolygonDownloadMenuOptions = (
  t: ReturnType<typeof useT>,
  sections: PolygonDownloadMenuSection[]
): DownloadMenuOption[] =>
  sections.flatMap(({ value, title, onDownload, disabled }) => [
    {
      label: (
        <span className="polygon-download-section-title whitespace-nowrap font-bold text-theme-neutral-900">
          {title}
        </span>
      ),
      value: `${value}-header`,
      disabled: true,
      onClick: () => {}
    },
    { label: t("Attributes (.csv)"), value: `${value}-csv`, disabled, onClick: () => onDownload("csv") },
    { label: t("Polygons (.geojson)"), value: `${value}-geojson`, disabled, onClick: () => onDownload("geojson") }
  ]);
