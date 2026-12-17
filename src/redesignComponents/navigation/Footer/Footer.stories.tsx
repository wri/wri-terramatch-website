import type { Meta, StoryObj } from "@storybook/react-vite";

import Footer from "./Footer";

const meta = {
  title: "Redesign Components/Navigation/Footer",
  component: Footer,
  parameters: {
    layout: "fullscreen"
  },
  tags: ["autodocs"]
} satisfies Meta<typeof Footer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
