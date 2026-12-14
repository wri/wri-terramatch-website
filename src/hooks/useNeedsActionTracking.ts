import { useCallback, useRef } from "react";

export type FilterChangeSource = "clearAll" | "filters" | "quickFilter";
export type NeedsActionChange = "applied" | "removed";

// Manual selections can look identical to the preset. Remember explicit activations separately for each tab.
export const useNeedsActionTracking = (active: boolean, tab = "index") => {
  const appliedTabs = useRef(new Set<string>());
  const resetNeedsAction = useCallback(() => appliedTabs.current.clear(), []);

  const getNeedsActionChange = useCallback(
    (source: FilterChangeSource, nextActive: boolean): NeedsActionChange | undefined => {
      const applied = active && appliedTabs.current.has(tab);
      if (source === "quickFilter" && nextActive) {
        appliedTabs.current.add(tab);
        return "applied";
      }

      if (!active || !nextActive) appliedTabs.current.delete(tab);
      if (source === "clearAll" || nextActive) return;
      if (applied || (source === "quickFilter" && active)) return "removed";
    },
    [active, tab]
  );

  return { getNeedsActionChange, resetNeedsAction };
};
