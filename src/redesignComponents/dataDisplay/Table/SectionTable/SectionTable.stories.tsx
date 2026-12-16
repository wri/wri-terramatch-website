import type { Meta, StoryObj } from "@storybook/react-vite";

import SectionTable from "./SectionTable";

const meta: Meta<typeof SectionTable> = {
  title: "Redesign Components/Data Display/Section Table",
  component: SectionTable,
  tags: ["autodocs"],
  parameters: {
    layout: "padded"
  },
  argTypes: {
    title: { control: "text", description: "Optional title shown in a dark bar above the column headers" },
    columns: { description: "Columns with key, label, optional grid width and justify (flex-start or center)" },
    rows: { description: "Rows keyed by id; each cell is text or any React node" }
  }
};

export default meta;
type Story = StoryObj<typeof SectionTable>;

export const ByYears: Story = {
  args: {
    title: "By Years",
    columns: [
      { key: "year", label: "Years" },
      { key: "trees", label: "Number of Trees", justify: "center" }
    ],
    rows: [
      { id: "1", cells: { year: "Year 1", trees: 0 } },
      { id: "2", cells: { year: "Year 2", trees: 0 } },
      { id: "5", cells: { year: "Year 5", trees: "4,810,516" } }
    ]
  }
};

export const WithoutTitle: Story = {
  args: {
    columns: [
      { key: "strategy", label: "Restoration Strategy" },
      { key: "trees", label: "Number of Trees", justify: "center" }
    ],
    rows: [
      { id: "anr", cells: { strategy: "Assisted Natural Regeneration", trees: 0 } },
      { id: "unknown", cells: { strategy: "Unknown", trees: "250,000" } }
    ]
  }
};
