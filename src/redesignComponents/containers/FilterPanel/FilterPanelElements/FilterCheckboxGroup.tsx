import { union, without } from "lodash";
import { FC } from "react";

import Checkbox from "@/redesignComponents/Forms/Actions/Checkbox/Checkbox";

import FilterCard from "./FilterCards";

export type FilterCheckboxGroupProps = {
  label: string;
  /** Prefix of the name of each checkbox. */
  name: string;
  options: { value: string; title: string }[];
  values: string[];
  onChange: (values: string[]) => void;
};

/** A filter card with a checkbox for each option. */
const FilterCheckboxGroup: FC<FilterCheckboxGroupProps> = ({ label, name, options, values, onChange }) => (
  <FilterCard label={label}>
    {options.map(({ value, title }) => (
      <Checkbox
        key={value}
        name={`${name}-${value}`}
        value={value}
        checked={values.includes(value)}
        onCheckedChange={({ checked }) => onChange(checked === true ? union(values, [value]) : without(values, value))}
      >
        {title}
      </Checkbox>
    ))}
  </FilterCard>
);

export default FilterCheckboxGroup;
