import { Box } from "@chakra-ui/react";
import type { Meta, StoryObj } from "@storybook/react";
import { FC, useState } from "react";

import ExpandableCheckboxGroup, { ExpandableCheckboxGroupProps } from "./ExpandableCheckboxGroup";

const ControlledGroup: FC<ExpandableCheckboxGroupProps> = props => {
  const [selected, setSelected] = useState(props.selected);
  return (
    <Box className="w-72">
      <ExpandableCheckboxGroup {...props} selected={selected} onChange={setSelected} />
    </Box>
  );
};

const meta: Meta<typeof ExpandableCheckboxGroup> = {
  title: "Redesign Components/Forms/Controls/Expandable Checkbox Group",
  component: ExpandableCheckboxGroup,
  tags: ["autodocs"],
  render: args => <ControlledGroup {...args} />,
  args: {
    label: "Geometry (3)",
    options: [
      { value: "overlap", label: "No overlaps (2)" },
      { value: "spike", label: "Spikes (1)" },
      { value: "sizeLimit", label: "Size limit (0)" }
    ],
    selected: []
  }
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Collapsed: Story = {};

export const Expanded: Story = { args: { defaultExpanded: true } };

export const PartiallySelected: Story = { args: { defaultExpanded: true, selected: ["spike"] } };

export const AllSelected: Story = { args: { defaultExpanded: true, selected: ["overlap", "spike", "sizeLimit"] } };

export const Disabled: Story = { args: { defaultExpanded: true, disabled: true } };

export const LongLabel: Story = { args: { label: "Site and Project Goal Reconciliation (8)" } };
