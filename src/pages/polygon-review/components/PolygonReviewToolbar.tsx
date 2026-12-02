import { useT } from "@transifex/react";
import { FC, useCallback, useState } from "react";

import { usePolygonActionLocked } from "@/context/polygonActionLock.store";
import { SelectedFilter } from "@/redesignComponents/navigation/Toolbar/ToolBar.type";
import ToolbarTable from "@/redesignComponents/navigation/Toolbar/ToolbarTable/ToolbarTable";

import { CalcAreaBounds, PolygonFilterState } from "../../site/[uuid]/components/polygonFilter.constants";
import PolygonFilterDrawer from "../../site/[uuid]/components/PolygonFilterDrawer";

type PolygonReviewToolbarProps = {
  projectUuid?: string;
  matchingPolygonCount?: number;
  projectPolygonCount?: number;
  calcAreaBounds?: CalcAreaBounds;
  polygonFilters: PolygonFilterState;
  activeFilterLabels: SelectedFilter[];
  searchResetKey: number;
  isLocked: boolean;
  onSearchChange: (search: string) => void;
  onApplyFilters: (filters: PolygonFilterState) => void;
  onClearFilters: () => void;
};

const PolygonReviewToolbar: FC<PolygonReviewToolbarProps> = ({
  projectUuid,
  matchingPolygonCount,
  projectPolygonCount,
  calcAreaBounds,
  polygonFilters,
  activeFilterLabels,
  searchResetKey,
  isLocked,
  onSearchChange,
  onApplyFilters,
  onClearFilters
}) => {
  const t = useT();
  const isActionLocked = usePolygonActionLocked();
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const openFilterDrawer = useCallback(() => setIsFilterDrawerOpen(true), []);

  return (
    <>
      <ToolbarTable
        className="!bg-transparent !px-0"
        search={{
          placeholder: t("Search polygons"),
          options: [],
          displayResults: "none",
          resetKey: searchResetKey,
          onQueryChange: onSearchChange,
          count: matchingPolygonCount,
          label:
            matchingPolygonCount == null
              ? undefined
              : projectPolygonCount == null
              ? t("polygons")
              : t("of {total} polygons", { total: projectPolygonCount.toLocaleString("en-US") })
        }}
        selectedFilters={activeFilterLabels}
        lockedMessage={
          projectUuid == null
            ? t("Select a project to search and filter polygons")
            : isLocked || isActionLocked
            ? t("Search and filters are unavailable while polygons are processing")
            : undefined
        }
        showClearFilters={activeFilterLabels.length > 0}
        onClearFilters={onClearFilters}
        onClickFilterButton={openFilterDrawer}
      />
      <PolygonFilterDrawer
        open={isFilterDrawerOpen}
        filters={polygonFilters}
        isAdminReview
        siteFilterProjectUuid={projectUuid}
        calcAreaBounds={calcAreaBounds}
        onApplyFilters={onApplyFilters}
        onClearFilters={onClearFilters}
        onOpenChange={setIsFilterDrawerOpen}
      />
    </>
  );
};

export default PolygonReviewToolbar;
