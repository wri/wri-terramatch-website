import { Box, Flex } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import classNames from "classnames";
import { FC, useCallback, useMemo, useRef, useState } from "react";

import {
  useEntityIndexAnalytics,
  useEntityIndexSearchTracking
} from "@/components/extensive/EntityIndex/EntityIndexAnalytics.provider";
import { isEntityNeedsActionSelection, NeedsActionSummary } from "@/components/extensive/EntityIndex/needsAction";
import { useEntityFuzzySearch } from "@/connections/EntityFuzzySearch";
import { getStatusOptions, getUpdateStatusFilterOptions } from "@/constants/options/status";
import { useDebounce } from "@/hooks/useDebounce";
import { useIsMobile } from "@/hooks/useIsMobile";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import PageHeader from "@/redesignComponents/content/headers/PageHeaders/PageHeader";
import HighLevelSelector from "@/redesignComponents/Forms/Inputs/HighLevelSelector/HighLevelSelector";
import type { HighLevelSelectorItem } from "@/redesignComponents/Forms/Inputs/HighLevelSelector/HighLevelSelector.types";
import { NurseryIcon, PlusIcon } from "@/redesignComponents/foundations/Icons";
import type { ListItemProps, SelectedFilter } from "@/redesignComponents/navigation/Toolbar/ToolBar.type";
import ToolbarObject from "@/redesignComponents/navigation/Toolbar/ToolbarObject";
import ToolbarTable from "@/redesignComponents/navigation/Toolbar/ToolbarTable/ToolbarTable";
import { useRouter } from "@/router/useRouter";
import { FilterChangeSource, getNeedsActionChange } from "@/utils/analytics/needsActionTracking";

import NurseriesFilterDrawer from "./NurseriesFilterDrawer";

type NurseriesIndexHeaderProps = {
  nurseryCount: number;
  /** True while the nurseries for the current search and filters are loading, so `nurseryCount` isn't final yet. */
  loading: boolean;
  /** True while the typed search is waiting to reach the nurseries request. */
  filtering: boolean;
  viewValue: string;
  viewItems: HighLevelSelectorItem[];
  statuses: string[];
  updates: string[];
  /** The nurseries in view that need action, with the current search and filters other than the statuses. */
  needsAction: NeedsActionSummary;
  addNurseryHref?: string;
  onApplyFilters: (statuses: string[], updates: string[]) => void;
  onViewChange: (value: string) => void;
  /** The search term in effect when the page loads, shown in the search input. */
  initialQuery: string;
  onQueryChange: (query: string) => void;
  embeddedInProject?: boolean;
  showViewSelector?: boolean;
};

const ALL_PROJECTS_VIEW = "all-projects";

const NurseriesIndexHeader: FC<NurseriesIndexHeaderProps> = ({
  nurseryCount,
  loading,
  filtering,
  viewValue,
  viewItems,
  statuses,
  updates,
  needsAction,
  addNurseryHref,
  onApplyFilters,
  onViewChange,
  initialQuery,
  onQueryChange,
  embeddedInProject = false,
  showViewSelector = true
}) => {
  const t = useT();
  const router = useRouter();
  const isMobile = useIsMobile();
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const statusOptions = useMemo(() => getStatusOptions(t), [t]);
  const updateOptions = useMemo(() => getUpdateStatusFilterOptions(t), [t]);
  const analytics = useEntityIndexAnalytics();
  const { trackSearchQueryChanged, trackSearchSubmitted } = useEntityIndexSearchTracking({
    resultCount: nurseryCount,
    loading: loading || filtering
  });

  const needsActionActive = isEntityNeedsActionSelection(statuses, updates);

  const applyFilters = useCallback(
    (nextStatuses: string[], nextUpdates: string[], changeSource: FilterChangeSource = "filters") => {
      analytics?.trackFiltersChanged({
        previous: { status: statuses, change_request_status: updates },
        next: { status: nextStatuses, change_request_status: nextUpdates },
        clearedAll: changeSource === "clearAll",
        needsAction: getNeedsActionChange(changeSource, needsActionActive)
      });
      onApplyFilters(nextStatuses, nextUpdates);
    },
    [analytics, needsActionActive, onApplyFilters, statuses, updates]
  );

  const toggleNeedsAction = useCallback(
    () =>
      needsActionActive
        ? applyFilters([], [], "quickFilter")
        : applyFilters(needsAction.statuses, needsAction.updateStatuses, "quickFilter"),
    [applyFilters, needsAction, needsActionActive]
  );
  // While it is on, the count is what's in view; otherwise it's what turning it on would show.
  const needsActionCount = needsActionActive ? nurseryCount : needsAction.count;

  const handleQueryChange = useCallback(
    (query: string) => {
      onQueryChange(query);
      trackSearchQueryChanged(query);
    },
    [onQueryChange, trackSearchQueryChanged]
  );

  // Suggestions cover the project shown on the page: every project, or the one selected or embedded.
  const suggestionProjectUuid = viewValue === ALL_PROJECTS_VIEW ? undefined : viewValue;
  const [suggestionQuery, setSuggestionQuery] = useState("");
  const debouncedSetSuggestionQuery = useDebounce(setSuggestionQuery);
  const [, { data: suggestionResults }] = useEntityFuzzySearch({
    entity: "nurseries",
    search: suggestionQuery,
    projectUuid: suggestionProjectUuid
  });
  const suggestionOptions = useMemo<ListItemProps[]>(
    () => (suggestionResults ?? []).flatMap(({ uuid, name }) => (name == null ? [] : [{ id: uuid, label: name }])),
    [suggestionResults]
  );

  // The search clears its input right after a pick, which reports an empty query. That query is only an echo of
  // the pick, so it must not undo the filter the pick applied.
  const ignoreClearAfterPickRef = useRef(false);
  const handleSearchQueryChange = useCallback(
    (query: string) => {
      if (query === "" && ignoreClearAfterPickRef.current) {
        ignoreClearAfterPickRef.current = false;
        return;
      }
      ignoreClearAfterPickRef.current = false;
      if (query.trim() === "") handleQueryChange(query);
      debouncedSetSuggestionQuery(query);
    },
    [handleQueryChange, debouncedSetSuggestionQuery]
  );
  const handleSuggestionSelect = useCallback(
    (option: ListItemProps) => {
      ignoreClearAfterPickRef.current = true;
      onQueryChange(option.label);
      trackSearchSubmitted(option.label);
    },
    [onQueryChange, trackSearchSubmitted]
  );
  const activeFilterLabels = useMemo<SelectedFilter[]>(
    () => [
      ...(statuses.length === 0
        ? []
        : [
            {
              category: t("Status"),
              label: statuses.map(status => statusOptions.find(option => option.value === status)?.title ?? status),
              onRemove: () => applyFilters([], updates)
            }
          ]),
      ...(updates.length === 0
        ? []
        : [
            {
              category: t("Updates"),
              label: updates.map(update => updateOptions.find(option => option.value === update)?.title ?? update),
              onRemove: () => applyFilters(statuses, [])
            }
          ])
    ],
    [applyFilters, statusOptions, statuses, t, updateOptions, updates]
  );

  const addNurseryButton = {
    children: t("Add Nursery"),
    leftIcon: <PlusIcon boxSize="0.625rem" />,
    disabled: addNurseryHref == null,
    className: "shrink-0 whitespace-nowrap",
    onClick: () => {
      if (addNurseryHref != null) void router.push(addNurseryHref);
    }
  };

  const viewSelector = showViewSelector ? (
    <HighLevelSelector
      label={t("View:")}
      items={viewItems}
      value={viewValue}
      emptyMessage={t("No projects found")}
      width="25rem"
      className="mobile:!w-full"
      onChange={onViewChange}
    />
  ) : null;

  const toolbar = (
    <ToolbarTable
      className={classNames(
        "!px-6 !pb-6 !pt-5",
        embeddedInProject
          ? "sticky top-[5.5625rem] z-10 border-b border-theme-neutral-300 !bg-theme-neutral-100 mobile:top-[7.8125rem]"
          : "!bg-theme-neutral-200"
      )}
      classNameContentLeft={embeddedInProject ? "min-w-0 flex-1 !shrink" : "w-full"}
      classNameContentSearch="w-[19rem] max-w-full mobile:w-auto mobile:min-w-0 mobile:flex-1"
      search={{
        placeholder: t("Search"),
        defaultValue: initialQuery,
        options: suggestionOptions,
        displayResults: "text",
        count: nurseryCount,
        label: nurseryCount === 1 ? t("Nursery") : t("Nurseries"),
        onSelect: handleSuggestionSelect,
        onQueryChange: handleSearchQueryChange
      }}
      quickFilter={
        needsActionCount > 0
          ? {
              label: t("Needs Action ({count})", { count: needsActionCount }),
              active: needsActionActive,
              onClick: toggleNeedsAction
            }
          : undefined
      }
      selectedFilters={activeFilterLabels}
      showClearFilters={activeFilterLabels.length > 0}
      onClickFilterButton={() => setIsFilterDrawerOpen(true)}
      onClearFilters={() => applyFilters([], [], "clearAll")}
      button={embeddedInProject ? addNurseryButton : undefined}
    />
  );

  return (
    <>
      {embeddedInProject ? (
        toolbar
      ) : (
        <>
          <ToolbarObject
            className="sticky top-0 z-20 !px-6"
            breadcrumbs={{
              linkRouter: router,
              links: [
                {
                  icon: <NurseryIcon />,
                  label: t("Nurseries"),
                  link: "/nursery"
                }
              ]
            }}
          />
          <Box className="sticky top-11 z-10">
            <PageHeader
              className=" !bg-theme-neutral-100 !pb-0 !pt-1"
              title={t("Nurseries")}
              actions={
                isMobile ? (
                  <Button size="small" {...addNurseryButton} />
                ) : (
                  <Flex gap={4} alignItems="center">
                    {viewSelector}
                    <Button size="small" {...addNurseryButton} />
                  </Flex>
                )
              }
            />
            {isMobile && viewSelector != null && <Box className="bg-theme-neutral-100 px-6 pt-4">{viewSelector}</Box>}
            {toolbar}
          </Box>
        </>
      )}
      <NurseriesFilterDrawer
        open={isFilterDrawerOpen}
        statuses={statuses}
        updates={updates}
        onApplyFilters={applyFilters}
        onOpenChange={setIsFilterDrawerOpen}
      />
    </>
  );
};

export default NurseriesIndexHeader;
