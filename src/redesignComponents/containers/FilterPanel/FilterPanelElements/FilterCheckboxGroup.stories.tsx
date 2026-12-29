import type { Meta, StoryObj } from "@storybook/react";
import { FC, useState } from "react";

import FilterCheckboxGroup, { FilterCheckboxGroupProps } from "./FilterCheckboxGroup";

const StatefulFilterCheckboxGroup: FC<FilterCheckboxGroupProps> = props => {
  const [values, setValues] = useState(props.values);
  return <FilterCheckboxGroup {...props} values={values} onChange={setValues} />;
};

const meta = {
  title: "Redesign Components/Containers/Panel/Filter Checkbox Group",
  component: FilterCheckboxGroup,
  parameters: {
    layout: "centered"
  },
  tags: ["autodocs"],
  args: {
    label: "Task Status",
    name: "task-status",
    options: [
      { value: "pending", title: "Pending" },
      { value: "no-action-required", title: "No Action Required" },
      { value: "completed", title: "Completed" }
    ],
    values: [],
    onChange: () => {}
  },
  render: args => <StatefulFilterCheckboxGroup {...args} />
} satisfies Meta<typeof FilterCheckboxGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithSelection: Story = {
  args: {
    values: ["pending"]
  }
};
