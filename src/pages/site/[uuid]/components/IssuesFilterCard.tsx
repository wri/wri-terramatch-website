import { Flex } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { sumBy } from "lodash";
import { FC, useMemo } from "react";

import { VALIDATION_CHECK_CATEGORIES, VALIDATION_CHECK_KEYS, VALIDATION_CHECKS } from "@/constants/validationChecks";
import { useValidationCategoryLabels, useValidationCheckLabels } from "@/hooks/translation/useValidationCheckLabels";
import FilterCard from "@/redesignComponents/containers/FilterPanel/FilterPanelElements/FilterCards";
import ExpandableCheckboxGroup from "@/redesignComponents/Forms/Actions/Checkbox/ExpandableCheckboxGroup";
import Switch from "@/redesignComponents/Forms/Actions/Switch/Switch";

import { POLYGON_ISSUE_OPTIONS, PolygonFilterState, withOptionCounts } from "./polygonFilter.constants";
import { MOCKED_ISSUE_COUNTS } from "./polygonIssueCountMocks";

export type IssuesFilterValue = Pick<PolygonFilterState, "issues" | "hasOverlap" | "hasDisturbance">;

interface IssuesFilterCardProps {
  value: IssuesFilterValue;
  disabled?: boolean;
  onChange: (value: Partial<IssuesFilterValue>) => void;
}

const IssuesFilterCard: FC<IssuesFilterCardProps> = ({ value, disabled = false, onChange }) => {
  const t = useT();
  const categoryLabels = useValidationCategoryLabels();
  const checkLabels = useValidationCheckLabels();

  const groups = useMemo(
    () =>
      VALIDATION_CHECK_CATEGORIES.map(category => {
        const checks = VALIDATION_CHECK_KEYS.filter(check => VALIDATION_CHECKS[check].category === category);
        return {
          category,
          label: t("{label} ({count})", {
            label: categoryLabels[category],
            count: sumBy(checks, check => MOCKED_ISSUE_COUNTS[check]).toLocaleString()
          }),
          options: withOptionCounts(
            t,
            checks.map(check => ({ value: check, label: checkLabels[check] })),
            MOCKED_ISSUE_COUNTS
          )
        };
      }),
    [categoryLabels, checkLabels, t]
  );

  // The API already filters by overlap, so that check keeps its own flag instead of being one of the `issues`.
  const selected: string[] = value.hasOverlap ? ["overlap", ...value.issues] : value.issues;

  const handleGroupChange = (options: { value: string }[], groupSelection: string[]) => {
    const otherGroups = selected.filter(check => !options.some(option => option.value === check));
    const next = [...otherGroups, ...groupSelection];
    onChange({
      issues: POLYGON_ISSUE_OPTIONS.filter(issue => next.includes(issue)),
      hasOverlap: next.includes("overlap")
    });
  };

  return (
    <FilterCard label={t("Issues")} caption={t("Open issues found by validation.")}>
      <Flex className="flex-col gap-4">
        {groups.map(({ category, label, options }) => (
          <ExpandableCheckboxGroup
            key={category}
            label={label}
            options={options}
            selected={selected}
            disabled={disabled}
            onChange={groupSelection => handleGroupChange(options, groupSelection)}
          />
        ))}
        <Switch
          name="disturbance"
          checked={value.hasDisturbance}
          disabled={disabled}
          onChange={(_name: string, hasDisturbance: boolean) => onChange({ hasDisturbance })}
        >
          {t("Show Disturbances")}
        </Switch>
      </Flex>
    </FilterCard>
  );
};

export default IssuesFilterCard;
