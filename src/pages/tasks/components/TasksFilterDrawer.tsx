import { useT } from "@transifex/react";
import { without } from "lodash";
import { FC, useCallback, useEffect, useMemo, useState } from "react";

import FilterCard from "@/redesignComponents/containers/FilterPanel/FilterPanelElements/FilterCards";
import FilterCheckboxGroup from "@/redesignComponents/containers/FilterPanel/FilterPanelElements/FilterCheckboxGroup";
import IndexFilterDrawer from "@/redesignComponents/containers/FilterPanel/IndexFilterDrawer";
import Combobox from "@/redesignComponents/Forms/Inputs/Combobox";
import SelectInput from "@/redesignComponents/Forms/Inputs/SelectInput";

import {
  EMPTY_TASKS_FILTERS,
  getTasksFilterLabels,
  TASKS_FILTER_KEYS,
  TasksFilterKey,
  TasksFilterOption,
  TasksFilterOptions,
  TasksFilters
} from "../tasksFilters";

const TAG_SEPARATOR = ":";

const toItems = (options: TasksFilterOption[]) => options.map(({ value, title }) => ({ value, label: title }));

type TasksFilterDrawerProps = {
  open: boolean;
  filters: TasksFilters;
  options: TasksFilterOptions;
  /** `clearedAll` is true when the filters were emptied with "Clear all". */
  onApplyFilters: (filters: TasksFilters, clearedAll: boolean) => void;
  onOpenChange: (open: boolean) => void;
};

const TasksFilterDrawer: FC<TasksFilterDrawerProps> = ({ open, filters, options, onApplyFilters, onOpenChange }) => {
  const t = useT();
  const labels = useMemo(() => getTasksFilterLabels(t), [t]);
  const projectItems = useMemo(() => toItems(options.projects), [options.projects]);
  const countryItems = useMemo(() => toItems(options.countries), [options.countries]);
  const [draft, setDraft] = useState(filters);
  const [isClearAllPressed, setIsClearAllPressed] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDraft(filters);
    setIsClearAllPressed(false);
  }, [filters, open]);

  const setDraftValues = useCallback(
    (key: TasksFilterKey) => (values: string[]) => setDraft(current => ({ ...current, [key]: values })),
    []
  );

  const activeFilterTags = useMemo(
    () =>
      TASKS_FILTER_KEYS.flatMap(key =>
        draft[key].map(value => ({
          id: `${key}${TAG_SEPARATOR}${value}`,
          label: options[key].find(option => option.value === value)?.title ?? value
        }))
      ),
    [draft, options]
  );

  const removeFilterTag = useCallback((id: string) => {
    const key = TASKS_FILTER_KEYS.find(filterKey => id.startsWith(`${filterKey}${TAG_SEPARATOR}`));
    if (key == null) return;
    const value = id.slice(key.length + TAG_SEPARATOR.length);
    setDraft(current => ({ ...current, [key]: without(current[key], value) }));
  }, []);

  const clearDraftFilters = useCallback(() => {
    setDraft(EMPTY_TASKS_FILTERS);
    setIsClearAllPressed(true);
  }, []);
  const applyDraftFilters = useCallback(
    () => onApplyFilters(draft, isClearAllPressed && TASKS_FILTER_KEYS.every(key => draft[key].length === 0)),
    [draft, isClearAllPressed, onApplyFilters]
  );

  return (
    <IndexFilterDrawer
      open={open}
      onOpenChange={onOpenChange}
      tags={activeFilterTags}
      onRemoveTag={removeFilterTag}
      onClear={clearDraftFilters}
      onApply={applyDraftFilters}
      drawerMaxW="22rem"
    >
      <FilterCard label={labels.projects}>
        <Combobox
          placeholder={t("Type to search")}
          size="small"
          noMarginBottom
          multiple
          items={projectItems}
          value={draft.projects}
          onChange={setDraftValues("projects")}
        />
      </FilterCard>
      <FilterCheckboxGroup
        label={labels.categories}
        name="task-category"
        options={options.categories}
        values={draft.categories}
        onChange={setDraftValues("categories")}
      />
      <FilterCard label={labels.countries}>
        <SelectInput
          placeholder={t("Select Country")}
          size="small"
          items={countryItems}
          value={draft.countries}
          onChange={setDraftValues("countries")}
        />
      </FilterCard>
      <FilterCheckboxGroup
        label={labels.sections}
        name="task-status"
        options={options.sections}
        values={draft.sections}
        onChange={setDraftValues("sections")}
      />
    </IndexFilterDrawer>
  );
};

export default TasksFilterDrawer;
