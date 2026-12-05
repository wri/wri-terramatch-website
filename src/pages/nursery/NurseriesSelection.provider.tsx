import { useCallback } from "react";

import { useEntityIndexAnalytics } from "@/components/extensive/EntityIndex/EntityIndexAnalytics.provider";
import { createIndexSelection } from "@/hooks/createIndexSelection";

import type { NurseryIndexRow } from "./nurseryIndex.types";
import { isNurserySubmittable } from "./nurseryIndexSubmit";

const nurserySelection = createIndexSelection<NurseryIndexRow>(nursery => nursery.id);

const NurseriesSelectionProvider = nurserySelection.Provider;

export const useNurseriesSelectionActions = () => {
  const { clearSelection, setItemSelected, setItemsSelected } = nurserySelection.useSelectionActions();

  return { clearSelection, setNurserySelected: setItemSelected, setVisibleNurseriesSelected: setItemsSelected };
};

export const useNurseriesSelectionState = () => {
  const { selectedItems, selectedCount } = nurserySelection.useSelectionState();

  return { selectedNurseries: selectedItems, selectedCount };
};

export const useNurseryTableSelection = (nurseries: NurseryIndexRow[]) => {
  const analytics = useEntityIndexAnalytics();
  // Submit and delete only apply to draft and information required nurseries; delete is the narrower of the two.
  const trackUserSelection = useCallback(
    (selectedNurseries: NurseryIndexRow[]) =>
      analytics?.trackSelectionChanged({
        selectionCount: selectedNurseries.length,
        eligibleCount: selectedNurseries.filter(isNurserySubmittable).length
      }),
    [analytics]
  );
  const { selectedRows, isSelected, handleRowSelected, handleAllItemsSelected } = nurserySelection.useTableSelection(
    nurseries,
    trackUserSelection
  );

  return { selectedRows, isNurserySelected: isSelected, handleRowSelected, handleAllItemsSelected };
};

export default NurseriesSelectionProvider;
