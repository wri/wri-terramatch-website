import { useT } from "@transifex/react";
import { FC, useMemo, useState } from "react";

import { PolygonEntityScopeProps } from "@/connections/SitePolygons";
import { SelectedFilter } from "@/redesignComponents/navigation/Toolbar/ToolBar.type";
import ToolbarTable from "@/redesignComponents/navigation/Toolbar/ToolbarTable/ToolbarTable";
import {
  resolveActivePolygonFilterTypes,
  trackPolygonFilterApplied,
  trackPolygonFilterCleared,
  trackPolygonSearchUsed
} from "@/utils/polygonAnalytics";

import { PolygonFilterState } from "./polygonFilter.constants";
import PolygonFilterDrawer from "./PolygonFilterDrawer";

interface PolygonToolbarProps {
  siteUuid: string;
  resultCount: number;
  polygonSearch: string;
  /** The applied (debounced) search term, so the filter drawer's option counts match the table. */
  appliedSearch: string;
  polygonFilters: PolygonFilterState;
  activeFilterLabels: SelectedFilter[];
  isAdminReview?: boolean;
  onSearchChange: (value: string) => void;
  onApplyFilters: (filters: PolygonFilterState) => void;
  onClearFilters: () => void;
}

const PolygonToolbar: FC<PolygonToolbarProps> = ({
  siteUuid,
  resultCount,
  polygonSearch,
  appliedSearch,
  polygonFilters,
  activeFilterLabels,
  isAdminReview = false,
  onSearchChange,
  onApplyFilters,
  onClearFilters
}) => {
  const t = useT();
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [searchResetKey, setSearchResetKey] = useState(0);
  const facetCountScope = useMemo<PolygonEntityScopeProps>(
    () => ({ entityName: "sites", entityUuid: siteUuid }),
    [siteUuid]
  );

  const handleOnClickFilterButton = () => {
    setIsFilterDrawerOpen(true);
  };

  const handleOnSearchSubmit = (value: string) => {
    const trimmedValue = value.trim();
    if (trimmedValue === "") {
      return;
    }
    trackPolygonSearchUsed({ siteUuid });
    onSearchChange(trimmedValue);
  };

  const handleApplyFilters = (filters: PolygonFilterState) => {
    trackPolygonFilterApplied({
      siteUuid,
      filterTypes: resolveActivePolygonFilterTypes(filters)
    });
    onApplyFilters(filters);
  };

  const handleOnClearFilters = () => {
    trackPolygonFilterCleared({ siteUuid });
    onClearFilters();
    setSearchResetKey(current => current + 1);
  };

  return (
    <>
      <ToolbarTable
        className="!px-0"
        onClickFilterButton={handleOnClickFilterButton}
        onClearFilters={handleOnClearFilters}
        showClearFilters={activeFilterLabels.length > 0 || polygonSearch.trim().length > 0}
        selectedFilters={activeFilterLabels}
        classNameContentLeft="w-full"
        search={{
          label: t(resultCount === 1 ? t("Result") : t("Results")),
          placeholder: t("Search polygons"),
          options: [],
          resetKey: searchResetKey,
          displayResults: "none",
          onSearchSubmit: handleOnSearchSubmit,
          count: resultCount
        }}
      />
      <PolygonFilterDrawer
        open={isFilterDrawerOpen}
        filters={polygonFilters}
        isAdminReview={isAdminReview}
        facetCountScope={facetCountScope}
        search={appliedSearch}
        onApplyFilters={handleApplyFilters}
        onClearFilters={handleOnClearFilters}
        onOpenChange={setIsFilterDrawerOpen}
      />
    </>
  );
};

export default PolygonToolbar;
