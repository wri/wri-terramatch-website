import { Box, Flex } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import classNames from "classnames";
import { FC, useCallback, useMemo, useRef, useState } from "react";

import {
  useEntityIndexAnalytics,
  useEntityIndexSearchTracking
} from "@/components/extensive/EntityIndex/EntityIndexAnalytics.provider";
import { EntityNeedsActionSummary, isEntityNeedsActionSelection } from "@/components/extensive/EntityIndex/needsAction";
import { useEntityFuzzySearch } from "@/connections/EntityFuzzySearch";
import { useDebounce } from "@/hooks/useDebounce";
import { useIsMobile } from "@/hooks/useIsMobile";
import { FilterChangeSource, useNeedsActionTracking } from "@/hooks/useNeedsActionTracking";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import PageHeader from "@/redesignComponents/content/headers/PageHeaders/PageHeader";
import HighLevelSelector from "@/redesignComponents/Forms/Inputs/HighLevelSelector/HighLevelSelector";
import { PlusIcon, SiteIcon } from "@/redesignComponents/foundations/Icons";
import type { ListItemProps, SelectedFilter } from "@/redesignComponents/navigation/Toolbar/ToolBar.type";
import ToolbarObject from "@/redesignComponents/navigation/Toolbar/ToolbarObject";
import ToolbarTable from "@/redesignComponents/navigation/Toolbar/ToolbarTable/ToolbarTable";
import { useRouter } from "@/router/useRouter";

import type { SiteIndexProject } from "./siteIndex.types";
import { ALL_PROJECTS_VIEW, toSiteIndexUpdateRequestStatuses } from "./siteIndex.utils";
import SiteIndexFilterDrawer, {
  getSiteIndexStatusOptions,
  getSiteIndexUpdateOptions,
  type SiteIndexFilterStatus,
  type SiteIndexFilterUpdate
} from "./SiteIndexFilterDrawer";

type SiteIndexHeaderProps = {
  siteCount: number;
  /** True while the sites for the current search and filters are loading, so `siteCount` isn't final yet. */
  loading: boolean;
  selectedProject: string;
  viewProjects: Pick<SiteIndexProject, "id" | "name">[];
  statusFilters: SiteIndexFilterStatus[];
  updateFilters: SiteIndexFilterUpdate[];
  /** The sites in view that need action, with the current search and filters other than the statuses. */
  needsAction: EntityNeedsActionSummary;
  filtering: boolean;
  onApplyFilters: (statusFilters: SiteIndexFilterStatus[], updateFilters: SiteIndexFilterUpdate[]) => void;
  onViewChange: (value: string) => void;
  onAddSite: () => void;
  onQueryChange: (query: string) => void;
  embeddedInProject?: boolean;
  addSiteDisabled?: boolean;
  showViewSelector?: boolean;
};

const SiteIndexHeader: FC<SiteIndexHeaderProps> = ({
  siteCount,
  loading,
  selectedProject,
  viewProjects,
  statusFilters,
  updateFilters,
  needsAction,
  filtering,
  onApplyFilters,
  onViewChange,
  onAddSite,
  onQueryChange,
  embeddedInProject = false,
  addSiteDisabled = false,
  showViewSelector = true
}) => {
  const t = useT();
  const router = useRouter();
  const isMobile = useIsMobile();
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const analytics = useEntityIndexAnalytics();
  // While filtering, the search hasn't reached the sites request yet.
  const { trackSearchQueryChanged, trackSearchSubmitted } = useEntityIndexSearchTracking({
    resultCount: siteCount,
    loading: loading || filtering
  });
  // Suggestions cover the project shown on the page: every project, or the one selected or embedded.
  const suggestionProjectUuid = selectedProject === ALL_PROJECTS_VIEW ? undefined : selectedProject;
  const [suggestionQuery, setSuggestionQuery] = useState("");
  const debouncedSetSuggestionQuery = useDebounce(setSuggestionQuery);
  const [, { data: suggestionResults }] = useEntityFuzzySearch({
    entity: "sites",
    search: suggestionQuery,
    projectUuid: suggestionProjectUuid
  });

  const suggestionOptions = useMemo<ListItemProps[]>(
    () => (suggestionResults ?? []).flatMap(({ uuid, name }) => (name == null ? [] : [{ id: uuid, label: name }])),
    [suggestionResults]
  );

  const ignoreClearAfterPickRef = useRef(false);

  const handleSearchQueryChange = useCallback(
    (query: string) => {
      if (query === "" && ignoreClearAfterPickRef.current) {
        ignoreClearAfterPickRef.current = false;
        return;
      }
      ignoreClearAfterPickRef.current = false;
      if (query.trim() === "") {
        onQueryChange(query);
        trackSearchQueryChanged(query);
      }
      debouncedSetSuggestionQuery(query);
    },
    [onQueryChange, debouncedSetSuggestionQuery, trackSearchQueryChanged]
  );

  const handleSuggestionSelect = useCallback(
    (option: ListItemProps) => {
      ignoreClearAfterPickRef.current = true;
      onQueryChange(option.label);
      trackSearchSubmitted(option.label);
    },
    [onQueryChange, trackSearchSubmitted]
  );

  const needsActionActive = isEntityNeedsActionSelection(statusFilters, updateFilters);
  const { getNeedsActionChange } = useNeedsActionTracking(needsActionActive);

  const applyFilters = useCallback(
    (
      nextStatusFilters: SiteIndexFilterStatus[],
      nextUpdateFilters: SiteIndexFilterUpdate[],
      changeSource: FilterChangeSource = "filters"
    ) => {
      // The "Complete" option is the backend's approved change request status.
      analytics?.trackFiltersChanged({
        previous: { status: statusFilters, change_request_status: toSiteIndexUpdateRequestStatuses(updateFilters) },
        next: { status: nextStatusFilters, change_request_status: toSiteIndexUpdateRequestStatuses(nextUpdateFilters) },
        clearedAll: changeSource === "clearAll",
        needsAction: getNeedsActionChange(
          changeSource,
          isEntityNeedsActionSelection(nextStatusFilters, nextUpdateFilters)
        )
      });
      onApplyFilters(nextStatusFilters, nextUpdateFilters);
    },
    [analytics, getNeedsActionChange, onApplyFilters, statusFilters, updateFilters]
  );

  // "Needs Action" is on while the ticked statuses and update statuses only select items that need action. It sets
  // both, so turning it off (or removing either chip) clears both.
  const toggleNeedsAction = useCallback(
    () =>
      needsActionActive
        ? applyFilters([], [], "quickFilter")
        : applyFilters(needsAction.statuses, needsAction.updateStatuses, "quickFilter"),
    [applyFilters, needsAction, needsActionActive]
  );
  // While it is on, the count is what's in view; otherwise it's what turning it on would show.
  const needsActionCount = needsActionActive ? siteCount : needsAction.count;

  const selectedFilters = useMemo<SelectedFilter[]>(
    () => [
      ...(statusFilters.length === 0
        ? []
        : [
            {
              category: t("Status"),
              label: statusFilters.map(
                status => getSiteIndexStatusOptions(t).find(option => option.value === status)?.label ?? status
              ),
              onRemove: () => applyFilters([], needsActionActive ? [] : updateFilters)
            }
          ]),
      ...(updateFilters.length === 0
        ? []
        : [
            {
              category: t("Update"),
              label: updateFilters.map(
                update => getSiteIndexUpdateOptions(t).find(option => option.value === update)?.label ?? update
              ),
              onRemove: () => applyFilters(needsActionActive ? [] : statusFilters, [])
            }
          ])
    ],
    [applyFilters, needsActionActive, statusFilters, t, updateFilters]
  );

  const addSiteButton = {
    children: t("Add Site"),
    leftIcon: <PlusIcon boxSize="0.625rem" />,
    disabled: addSiteDisabled,
    className: "shrink-0 whitespace-nowrap",
    onClick: onAddSite
  };

  const addSitePageButton = (
    <Button
      size="small"
      {...addSiteButton}
      disabled={viewProjects.length === 0 || selectedProject === ALL_PROJECTS_VIEW}
    />
  );

  const viewSelector = showViewSelector ? (
    <Box className="w-[25rem] mobile:w-full">
      <HighLevelSelector
        width="100%"
        label={t("View:")}
        items={[
          { label: t("All Projects"), value: ALL_PROJECTS_VIEW },
          ...viewProjects.map(project => ({ label: project.name, value: project.id }))
        ]}
        value={selectedProject}
        emptyMessage={t("No results found")}
        onChange={onViewChange}
      />
    </Box>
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
        label: siteCount === 1 ? t("Site") : t("Sites"),
        placeholder: t("Search"),
        options: suggestionOptions,
        displayResults: "text",
        onSelect: handleSuggestionSelect,
        onQueryChange: handleSearchQueryChange,
        isLoading: filtering,
        count: siteCount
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
      selectedFilters={selectedFilters}
      onClickFilterButton={() => setIsFilterDrawerOpen(true)}
      onClearFilters={() => applyFilters([], [], "clearAll")}
      showClearFilters={selectedFilters.length > 0}
      button={embeddedInProject ? addSiteButton : undefined}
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
                  icon: <SiteIcon />,
                  label: t("Sites"),
                  link: "/site"
                }
              ]
            }}
          />
          <Box className="sticky top-11 z-10">
            <PageHeader
              title={t("Sites")}
              className=" !bg-theme-neutral-100 !pb-0 !pt-1"
              actions={
                isMobile ? (
                  addSitePageButton
                ) : (
                  <Flex gap="0.5rem" alignItems="center">
                    {viewSelector}
                    {addSitePageButton}
                  </Flex>
                )
              }
            />
            {isMobile && viewSelector != null && <Box className="bg-theme-neutral-100 px-6 pt-4">{viewSelector}</Box>}
            {toolbar}
          </Box>
        </>
      )}
      <SiteIndexFilterDrawer
        open={isFilterDrawerOpen}
        filters={statusFilters}
        updateFilters={updateFilters}
        onOpenChange={setIsFilterDrawerOpen}
        onApplyFilters={applyFilters}
      />
    </>
  );
};

export default SiteIndexHeader;
