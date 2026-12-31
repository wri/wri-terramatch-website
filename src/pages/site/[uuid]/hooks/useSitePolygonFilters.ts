import { SetStateAction, useCallback, useEffect, useMemo, useState } from "react";

import { useRestorationPracticeLabels } from "@/hooks/translation/useRestorationPracticeLabels";
import { useSubmissionStatusLabels } from "@/hooks/translation/useSubmissionStatusLabels";
import { useTargetLandUseLabels } from "@/hooks/translation/useTargetLandUseLabels";
import { useValidationCheckLabels } from "@/hooks/translation/useValidationCheckLabels";
import { useValidationStatusLabels } from "@/hooks/translation/useValidationStatusLabels";
import { useLatestRef } from "@/hooks/useLatestRef";
import { toUrlValue, useUrlFilters } from "@/hooks/useUrlFilters";
import { SelectedFilter } from "@/redesignComponents/navigation/Toolbar/ToolBar.type";

import {
  EMPTY_POLYGON_FILTERS,
  formatCalcAreaRange,
  fromPolygonFilterUrl,
  POLYGON_FILTER_URL_KEYS,
  PolygonFilterState,
  SUBMISSION_CYCLE_LABELS,
  toPolygonFilterUrl,
  toSitePolygonFilter
} from "../components/polygonFilter.constants";

type UseSitePolygonFiltersParams = {
  t: (key: string, params?: Record<string, unknown>) => string;
  /** Keep the search term and filters in the URL, so a page refresh or a copied link keeps them. */
  inUrl?: boolean;
};

export const useSitePolygonFilters = ({ t, inUrl = false }: UseSitePolygonFiltersParams) => {
  const submissionStatusLabels = useSubmissionStatusLabels();
  const validationStatusLabels = useValidationStatusLabels();
  const restorationPracticeLabels = useRestorationPracticeLabels();
  const targetLandUseLabels = useTargetLandUseLabels();
  const validationCheckLabels = useValidationCheckLabels();
  const [localSearch, setLocalSearch] = useState("");
  const [localFilters, setLocalFilters] = useState<PolygonFilterState>(EMPTY_POLYGON_FILTERS);
  const { filters: urlFilters, setFilters: setUrlFilters } = useUrlFilters(POLYGON_FILTER_URL_KEYS);
  const urlState = useMemo(() => fromPolygonFilterUrl(urlFilters), [urlFilters]);
  const polygonSearch = inUrl ? urlState.search : localSearch;
  const polygonFilters = inUrl ? urlState.filters : localFilters;
  const [debouncedPolygonSearch, setDebouncedPolygonSearch] = useState(polygonSearch);
  // Read by the setters, so an update function gets the filters in effect when it's called.
  const polygonFiltersRef = useLatestRef(polygonFilters);

  const setPolygonSearch = useCallback(
    (search: string) => (inUrl ? setUrlFilters({ search: toUrlValue(search) }) : setLocalSearch(search)),
    [inUrl, setUrlFilters]
  );

  const setPolygonFilters = useCallback(
    (update: SetStateAction<PolygonFilterState>) => {
      if (!inUrl) {
        setLocalFilters(update);
        return;
      }
      const next = typeof update === "function" ? update(polygonFiltersRef.current) : update;
      setUrlFilters(toPolygonFilterUrl(next));
    },
    [inUrl, polygonFiltersRef, setUrlFilters]
  );

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedPolygonSearch(polygonSearch.trim());
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [polygonSearch]);

  const sitePolygonFilter = useMemo(
    () => toSitePolygonFilter(polygonFilters, debouncedPolygonSearch),
    [debouncedPolygonSearch, polygonFilters]
  );

  const handleClearPolygonFilters = useCallback(() => {
    if (inUrl) {
      // One URL change for both, so the second doesn't start from the URL before the first.
      setUrlFilters({ ...toPolygonFilterUrl(EMPTY_POLYGON_FILTERS), search: [] });
    } else {
      setLocalFilters(EMPTY_POLYGON_FILTERS);
      setLocalSearch("");
    }
    setDebouncedPolygonSearch("");
  }, [inUrl, setUrlFilters]);

  const activeFilterLabels = useMemo<SelectedFilter[]>(() => {
    const labels: SelectedFilter[] = [];
    if (polygonFilters.showDeleted) {
      labels.push({
        label: t("Deleted Polygons"),
        onRemove: () => {
          setPolygonFilters(current => ({ ...current, showDeleted: false }));
        }
      });
    }
    if (polygonFilters.sites.length > 0) {
      labels.push({
        label: polygonFilters.sites.map(({ label }) => label),
        onRemove: () => {
          setPolygonFilters(current => ({ ...current, sites: [] }));
        },
        category: t("Site")
      });
    }
    if (polygonFilters.polygonStatus.length > 0) {
      labels.push({
        label: polygonFilters.polygonStatus.map(status => submissionStatusLabels[status]),
        onRemove: () => {
          setPolygonFilters(current => ({ ...current, polygonStatus: [] }));
        },
        category: t("Submission")
      });
    }
    if (polygonFilters.validationStatus.length > 0) {
      labels.push({
        label: polygonFilters.validationStatus.map(status => validationStatusLabels[status]),
        onRemove: () => {
          setPolygonFilters(current => ({ ...current, validationStatus: [] }));
        },
        category: t("Validation")
      });
    }
    if (polygonFilters.plantStartFrom !== "" || polygonFilters.plantStartTo !== "") {
      const fromLabel = polygonFilters.plantStartFrom !== "" ? polygonFilters.plantStartFrom : t("Any date");
      const toLabel = polygonFilters.plantStartTo !== "" ? polygonFilters.plantStartTo : t("Any date");
      labels.push({
        label: `${fromLabel} - ${toLabel}`,
        onRemove: () => {
          setPolygonFilters(current => ({ ...current, plantStartFrom: "", plantStartTo: "" }));
        }
      });
    }
    const calcAreaLabel = formatCalcAreaRange(t, polygonFilters);
    if (calcAreaLabel != null) {
      labels.push({
        label: calcAreaLabel,
        onRemove: () => {
          setPolygonFilters(current => ({ ...current, calcAreaMin: null, calcAreaMax: null }));
        }
      });
    }
    if (polygonFilters.practice.length > 0) {
      labels.push({
        label: polygonFilters.practice.map(practice => restorationPracticeLabels[practice]),
        onRemove: () => {
          setPolygonFilters(current => ({ ...current, practice: [] }));
        },
        category: t("Restoration Practice")
      });
    }
    if (polygonFilters.targetSys.length > 0) {
      labels.push({
        label: polygonFilters.targetSys.map(targetSys => targetLandUseLabels[targetSys]),
        onRemove: () => {
          setPolygonFilters(current => ({ ...current, targetSys: [] }));
        },
        category: t("Target Land Use")
      });
    }
    if (polygonFilters.submissionCycle.length > 0) {
      labels.push({
        label: polygonFilters.submissionCycle.map(cycle => SUBMISSION_CYCLE_LABELS[cycle]),
        onRemove: () => {
          setPolygonFilters(current => ({ ...current, submissionCycle: [] }));
        },
        category: t("Submission Cycle")
      });
    }
    for (const issue of polygonFilters.issues) {
      labels.push({
        label: [validationCheckLabels[issue]],
        onRemove: () => {
          setPolygonFilters(current => ({ ...current, issues: current.issues.filter(value => value !== issue) }));
        },
        category: t("Issues")
      });
    }
    if (polygonFilters.hasOverlap) {
      labels.push({
        label: t("Overlaps"),
        onRemove: () => {
          setPolygonFilters(current => ({ ...current, hasOverlap: false }));
        }
      });
    }
    if (polygonFilters.hasDisturbance) {
      labels.push({
        label: t("Disturbances"),
        onRemove: () => {
          setPolygonFilters(current => ({ ...current, hasDisturbance: false }));
        }
      });
    }
    return labels;
  }, [
    polygonFilters,
    restorationPracticeLabels,
    setPolygonFilters,
    submissionStatusLabels,
    t,
    targetLandUseLabels,
    validationCheckLabels,
    validationStatusLabels
  ]);

  return {
    polygonSearch,
    polygonFilters,
    sitePolygonFilter,
    activeFilterLabels,
    setPolygonSearch,
    setPolygonFilters,
    handleClearPolygonFilters
  };
};
