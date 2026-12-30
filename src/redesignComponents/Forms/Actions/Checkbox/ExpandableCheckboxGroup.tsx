import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useId, useState } from "react";

import IconButton from "@/redesignComponents/actions/Buttons/IconButton/IconButton";
import { ChevronDownIcon, ChevronUpIcon } from "@/redesignComponents/foundations/Icons";

import Checkbox from "./Checkbox";

export type ExpandableCheckboxOption = { value: string; label: string };

export interface ExpandableCheckboxGroupProps {
  label: string;
  options: ExpandableCheckboxOption[];
  selected: string[];
  disabled?: boolean;
  defaultExpanded?: boolean;
  /** Called with every selected value of this group, in option order. */
  onChange: (selected: string[]) => void;
}

const ExpandableCheckboxGroup: FC<ExpandableCheckboxGroupProps> = ({
  label,
  options,
  selected,
  disabled = false,
  defaultExpanded = false,
  onChange
}) => {
  const t = useT();
  const contentId = useId();
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const selectedCount = options.filter(({ value }) => selected.includes(value)).length;
  const isAllSelected = options.length > 0 && selectedCount === options.length;

  const handleGroupChange = (checked: boolean) => onChange(checked ? options.map(({ value }) => value) : []);

  const handleOptionChange = (changed: string, checked: boolean) =>
    onChange(
      options.filter(({ value }) => (value === changed ? checked : selected.includes(value))).map(({ value }) => value)
    );

  return (
    <Flex className="w-full flex-col gap-3">
      <Flex className="w-full items-center justify-between gap-2">
        <Checkbox
          checked={isAllSelected}
          indeterminate={selectedCount > 0 && !isAllSelected}
          disabled={disabled}
          onCheckedChange={({ checked }) => handleGroupChange(checked === true)}
        >
          <Flex as="span" className="items-center gap-2">
            <Text as="span" textStyle="400" color={disabled ? "neutral.500" : "neutral.800"}>
              {label}
            </Text>
            <Text as="span" textStyle="400" color={disabled ? "neutral.500" : "neutral.700"} aria-hidden="true">
              {`${selectedCount}/${options.length}`}
            </Text>
          </Flex>
        </Checkbox>
        <IconButton
          className="shrink-0"
          aria-label={isExpanded ? t("Collapse {label}", { label }) : t("Expand {label}", { label })}
          aria-expanded={isExpanded}
          aria-controls={contentId}
          icon={
            isExpanded ? (
              <ChevronUpIcon boxSize={2.5} color="neutral.800" />
            ) : (
              <ChevronDownIcon boxSize={2.5} color="neutral.800" />
            )
          }
          onClick={() => setIsExpanded(current => !current)}
        />
      </Flex>
      <Flex id={contentId} role="group" aria-label={label} className="flex-col gap-3 pl-7" hidden={!isExpanded}>
        {options.map(option => (
          <Checkbox
            key={option.value}
            value={option.value}
            checked={selected.includes(option.value)}
            disabled={disabled}
            onCheckedChange={({ checked }) => handleOptionChange(option.value, checked === true)}
          >
            <Text as="span" textStyle="400" color={disabled ? "neutral.500" : "neutral.800"}>
              {option.label}
            </Text>
          </Checkbox>
        ))}
      </Flex>
    </Flex>
  );
};

export default ExpandableCheckboxGroup;
