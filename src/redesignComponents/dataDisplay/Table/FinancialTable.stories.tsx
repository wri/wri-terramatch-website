import type { Meta, StoryObj } from "@storybook/react-vite";

import FinancialTable from "./FinancialTable";

const meta: Meta<typeof FinancialTable> = {
  title: "Redesign Components/Data Display/Financial Table",
  component: FinancialTable,
  tags: ["autodocs"],
  parameters: {
    layout: "padded"
  },
  argTypes: {
    title: { control: "text", description: "Optional title shown in a bar above the table" },
    currencyCode: { control: "text", description: "ISO currency code used to format monetary values" },
    columns: { description: "Value columns (a Year column is always added first); format is currency or ratio" },
    rows: { description: "One row per year; a null value is shown as the empty state" }
  }
};

export default meta;
type Story = StoryObj<typeof FinancialTable>;

export const ProfitAnalysis: Story = {
  args: {
    title: "Profit Analysis (Revenue, Expenses, and Profit)",
    currencyCode: "USD",
    columns: [
      { key: "revenue", label: "Revenue", format: "currency" },
      { key: "expenses", label: "Expenses", format: "currency" },
      { key: "profit", label: "Profit", format: "currency" }
    ],
    rows: [
      { year: 2022, values: { revenue: 538840, expenses: 0, profit: 538840 } },
      { year: 2023, values: { revenue: 750000, expenses: 0, profit: 750000 } },
      { year: 2024, values: { revenue: 0, expenses: 0, profit: 0 } },
      { year: 2025, values: { revenue: null, expenses: null, profit: null } }
    ]
  }
};

export const BudgetAnalysis: Story = {
  args: {
    title: "Budget Analysis",
    currencyCode: "EUR",
    columns: [{ key: "budget", label: "Budget", format: "currency" }],
    rows: [
      { year: 2023, values: { budget: 120000 } },
      { year: 2024, values: { budget: 0 } },
      { year: 2025, values: { budget: null } }
    ]
  }
};

export const CurrentRatio: Story = {
  args: {
    title: "Current Ratio",
    currencyCode: "USD",
    columns: [
      { key: "current-assets", label: "Current Assets", format: "currency" },
      { key: "current-liabilities", label: "Current Liabilities", format: "currency" },
      { key: "current-ratio", label: "Current Ratio", format: "ratio" }
    ],
    rows: [
      { year: 2024, values: { "current-assets": 200000, "current-liabilities": 100000, "current-ratio": 2 } },
      { year: 2025, values: { "current-assets": null, "current-liabilities": null, "current-ratio": null } }
    ]
  }
};
