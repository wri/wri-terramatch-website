import { Meta, StoryObj } from "@storybook/react-vite";

import Component from "./TextField";

const meta: Meta<typeof Component> = {
  title: "Components/Elements/Fields/TextField",
  component: Component
};

export default meta;
type Story = StoryObj<typeof Component>;

export const Default: Story = {
  args: {
    label: "Metric",
    value: "1,000"
  }
};
