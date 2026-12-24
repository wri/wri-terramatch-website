import { Flex, VisuallyHidden } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useCallback } from "react";

import FilterCard from "@/redesignComponents/containers/FilterPanel/FilterPanelElements/FilterCards";
import Checkbox from "@/redesignComponents/Forms/Actions/Checkbox/Checkbox";
import CheckboxList from "@/redesignComponents/Forms/Inputs/CheckboxList";

type CheckboxChange = { checked?: boolean | "indeterminate" };

type IssueOption = { id: string; label: string; count: number };

export type IssueCategory = IssueOption & { checks: IssueOption[] };

export interface IssuesFilterCardProps {
  categories: IssueCategory[];
  selectedChecks: string[];
  disturbanceCount: number;
  hasDisturbance: boolean;
  disabled?: boolean;
  onSelectedChecksChange: (selectedChecks: string[]) => void;
  onDisturbanceChange: (hasDisturbance: boolean) => void;
}

const IssuesFilterCard: FC<IssuesFilterCardProps> = ({
  categories,
  selectedChecks,
  disturbanceCount,
  hasDisturbance,
  disabled = false,
  onSelectedChecksChange,
  onDisturbanceChange
}) => {
  const t = useT();
  const withCount = ({ label, count }: Omit<IssueOption, "id">) =>
    t("{label} ({count})", { label, count: count.toLocaleString() });

  const handleCategoryChange = (checks: IssueOption[], checkedValues: Record<string, boolean>) => {
    // CheckboxList can't disable its category checkbox, so ignore its changes here.
    if (disabled) return;
    onSelectedChecksChange([
      ...selectedChecks.filter(selected => !checks.some(({ id }) => id === selected)),
      ...checks.filter(({ id }) => checkedValues[id]).map(({ id }) => id)
    ]);
  };

  const handleDisturbanceChange = useCallback(
    ({ checked }: CheckboxChange) => onDisturbanceChange(checked === true),
    [onDisturbanceChange]
  );

  return (
    <FilterCard label={t("Issues")} caption={t("Open issues found by validation.")}>
      <Flex className="flex-col gap-4">
        {categories.map(({ id, checks, ...category }) => (
          <CheckboxList
            key={id}
            label={{ type: "checkbox", label: withCount(category), name: id }}
            labels={{
              expandLabel: <VisuallyHidden>{t("Show {label}", { label: category.label })}</VisuallyHidden>,
              hideLabel: <VisuallyHidden>{t("Hide {label}", { label: category.label })}</VisuallyHidden>
            }}
            checkboxes={checks.map(check => ({
              name: check.id,
              value: check.id,
              children: withCount(check),
              checked: selectedChecks.includes(check.id),
              disabled
            }))}
            onCheckedChange={checkedValues => handleCategoryChange(checks, checkedValues)}
          />
        ))}
        <Checkbox checked={hasDisturbance} disabled={disabled} onCheckedChange={handleDisturbanceChange}>
          {withCount({ label: t("Disturbances"), count: disturbanceCount })}
        </Checkbox>
      </Flex>
    </FilterCard>
  );
};

export default IssuesFilterCard;
