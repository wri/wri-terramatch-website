import { Box } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { uniqBy } from "lodash";
import { FC, useCallback, useMemo, useRef, useState } from "react";

import { useEntityFuzzySearch } from "@/connections/EntityFuzzySearch";
import { useDebounce } from "@/hooks/useDebounce";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import PageHeader from "@/redesignComponents/content/headers/PageHeaders/PageHeader";
import { PlusIcon, ProjectIcon } from "@/redesignComponents/foundations/Icons";
import type { ListItemProps, SelectedFilter } from "@/redesignComponents/navigation/Toolbar/ToolBar.type";
import ToolbarObject from "@/redesignComponents/navigation/Toolbar/ToolbarObject";
import ToolbarTable from "@/redesignComponents/navigation/Toolbar/ToolbarTable/ToolbarTable";
import { useRouter } from "@/router/useRouter";

import {
  getFilterCategoryLabels,
  MY_PROJECTS_FILTER_KEYS,
  MyProjectsFilterOptions,
  MyProjectsFilters
} from "../myProjectsFilters";
import AddProjectAccessCodeModal from "./AddProjectAccessCodeModal";
import MyProjectsFilterDrawer from "./MyProjectsFilterDrawer";

type MyProjectsHeaderProps = {
  projectCount: number;
  showToolbar: boolean;
  showAddProject: boolean;
  filters: MyProjectsFilters;
  filterOptions: MyProjectsFilterOptions;
  onApplyFilters: (filters: MyProjectsFilters) => void;
  onClearFilters: () => void;
  /** The search term in effect when the page loads, shown in the search input. */
  initialQuery: string;
  onQueryChange: (query: string) => void;
  onQuerySubmit: (query: string) => void;
};

const MyProjectsHeader: FC<MyProjectsHeaderProps> = ({
  projectCount,
  showToolbar,
  showAddProject,
  filters,
  filterOptions,
  onApplyFilters,
  onClearFilters,
  initialQuery,
  onQueryChange,
  onQuerySubmit
}) => {
  const t = useT();
  const router = useRouter();
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [isAccessCodeModalOpen, setIsAccessCodeModalOpen] = useState(false);

  const selectedFilters = useMemo<SelectedFilter[]>(() => {
    const labels = getFilterCategoryLabels(t);
    return MY_PROJECTS_FILTER_KEYS.filter(key => filters[key].length > 0).map(key => ({
      category: labels[key],
      label: filters[key].map(value => filterOptions[key].find(option => option.value === value)?.title ?? value),
      onRemove: () => onApplyFilters({ ...filters, [key]: [] })
    }));
  }, [filterOptions, filters, onApplyFilters, t]);

  const [suggestionQuery, setSuggestionQuery] = useState("");
  const debouncedSetSuggestionQuery = useDebounce(setSuggestionQuery);
  const [, { data: suggestionResults }] = useEntityFuzzySearch({ entity: "projects", search: suggestionQuery });
  const suggestionOptions = useMemo<ListItemProps[]>(
    () =>
      // A project and its organisation can share a name, so each name is suggested once.
      uniqBy(
        (suggestionResults ?? []).flatMap(({ uuid, name }) => (name == null ? [] : [{ id: uuid, label: name }])),
        "label"
      ),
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
      onQueryChange(query);
      debouncedSetSuggestionQuery(query);
    },
    [onQueryChange, debouncedSetSuggestionQuery]
  );
  const handleSuggestionSelect = useCallback(
    (option: ListItemProps) => {
      ignoreClearAfterPickRef.current = true;
      onQuerySubmit(option.label);
    },
    [onQuerySubmit]
  );

  const openFilterDrawer = useCallback(() => setIsFilterDrawerOpen(true), []);
  const openAccessCodeModal = useCallback(() => setIsAccessCodeModalOpen(true), []);
  const closeAccessCodeModal = useCallback(() => setIsAccessCodeModalOpen(false), []);

  return (
    <>
      <ToolbarObject
        className="sticky top-0 z-20 !px-6"
        breadcrumbs={{
          linkRouter: router,
          links: [{ icon: <ProjectIcon />, label: t("Projects"), link: "/my-projects" }]
        }}
      />
      <Box className="sticky top-11 z-10">
        <PageHeader
          className="!bg-theme-neutral-100 !py-3"
          title={t("My Projects")}
          actions={
            showAddProject ? (
              <Button
                size="small"
                leftIcon={<PlusIcon boxSize="0.625rem" />}
                className="shrink-0 whitespace-nowrap"
                onClick={openAccessCodeModal}
              >
                {t("Add New Project")}
              </Button>
            ) : undefined
          }
        />
        {showToolbar && (
          <ToolbarTable
            className="!bg-theme-neutral-200 !px-6 !pb-6 !pt-5"
            classNameContentLeft="w-full"
            classNameContentSearch="w-[15.25rem] max-w-full mobile:w-auto mobile:min-w-0 mobile:flex-1"
            search={{
              placeholder: t("Search"),
              defaultValue: initialQuery,
              options: suggestionOptions,
              displayResults: "text",
              count: projectCount,
              label: projectCount === 1 ? t("Project") : t("Projects"),
              onSelect: handleSuggestionSelect,
              onQueryChange: handleSearchQueryChange,
              onSearchSubmit: onQuerySubmit
            }}
            selectedFilters={selectedFilters}
            showClearFilters={selectedFilters.length > 0}
            onClickFilterButton={openFilterDrawer}
            onClearFilters={onClearFilters}
          />
        )}
      </Box>
      {showAddProject && <AddProjectAccessCodeModal open={isAccessCodeModalOpen} onClose={closeAccessCodeModal} />}
      {showToolbar && (
        <MyProjectsFilterDrawer
          open={isFilterDrawerOpen}
          filters={filters}
          options={filterOptions}
          onApplyFilters={onApplyFilters}
          onOpenChange={setIsFilterDrawerOpen}
        />
      )}
    </>
  );
};

export default MyProjectsHeader;
