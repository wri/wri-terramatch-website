import { useCallback } from "react";

import { useEntityIndexAnalytics } from "@/components/extensive/EntityIndex/EntityIndexAnalytics.provider";
import { createIndexSelection } from "@/hooks/createIndexSelection";

import type { SiteIndexSite } from "./siteIndex.types";
import { isSiteSubmittable } from "./siteIndexSubmit";

const siteSelection = createIndexSelection<SiteIndexSite>(site => site.id);

const SiteIndexSelectionProvider = siteSelection.Provider;

export const useSiteIndexSelectionActions = () => {
  const { clearSelection, setItemSelected, setItemsSelected } = siteSelection.useSelectionActions();

  return { clearSelection, setSiteSelected: setItemSelected, setVisibleSitesSelected: setItemsSelected };
};

export const useSiteIndexSelectionState = () => {
  const { selectedItems, selectedCount, isSelected } = siteSelection.useSelectionState();

  return { selectedSites: selectedItems, selectedCount, isSiteSelected: isSelected };
};

export const useSiteTableSelection = (sites: SiteIndexSite[]) => {
  const analytics = useEntityIndexAnalytics();
  // Submit and delete only apply to draft and information required sites; delete is the narrower of the two.
  const trackUserSelection = useCallback(
    (selectedSites: SiteIndexSite[]) =>
      analytics?.trackSelectionChanged({
        selectionCount: selectedSites.length,
        eligibleCount: selectedSites.filter(isSiteSubmittable).length
      }),
    [analytics]
  );
  const { selectedRows, isSelected, handleRowSelected, handleAllItemsSelected } = siteSelection.useTableSelection(
    sites,
    trackUserSelection
  );

  return { selectedRows, isSiteSelected: isSelected, handleRowSelected, handleAllItemsSelected };
};

export default SiteIndexSelectionProvider;
