import { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import Component, { InputTableProps as Props } from "./InputTable";

const meta: Meta<typeof Component> = {
  title: "Components/Elements/Inputs/InputTable",
  component: Component
};

export default meta;
type Story = StoryObj<typeof Component>;

export const Default: Story = {
  render: (args: Props) => {
    const [value, setValue] = useState({});
    return <Component {...args} value={value} onChange={setValue} />;
  },
  args: {
    headers: ["Breakdown", "Percentage(%)"],
    rows: [
      {
        label: "% New paid full-time hobs",
        name: "full-time-jobs",
        placeholder: "Enter a value",
        type: "number"
      },
      {
        label: "% New paid part-time jobs",
        name: "part-time-jobs",
        placeholder: "Enter a value",
        type: "number"
      },
      {
        label: "% of women employees",
        name: "women-employees",
        placeholder: "Enter a value",
        type: "number"
      }
    ]
  }
};
