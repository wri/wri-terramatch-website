import { Meta, StoryObj } from "@storybook/react-vite";

import BulkActionToolbar from "./BulkActionToolbar";

const meta: Meta<typeof BulkActionToolbar> = {
  title: "Redesign Components/Navigation/Toolbar/Bulk Action Toolbar",
  component: BulkActionToolbar,
  tags: ["autodocs"],
  parameters: {
    layout: "padded"
  },
  decorators: [
    Story => (
      <div style={{ backgroundColor: "#F5F5F5", padding: "1.25rem", borderRadius: "0.5rem" }}>
        <Story />
      </div>
    )
  ],
  argTypes: {
    selectedCount: {
      description: "Number of items selected"
    },
    cancelAction: {
      description: "Configuration for the cancel button on the left"
    },
    deleteAction: {
      description: "Configuration for the delete button"
    },
    actions: {
      description:
        "Ordered secondary actions rendered between delete and the primary action. Each action may set `infoTooltip` for an always-visible info icon, or `tooltip` to explain why it is disabled."
    },
    primaryAction: {
      description: "Filled primary action (e.g. submit)"
    },
    infoTooltip: {
      description: "Optional tooltip beside the primary action"
    }
  }
};

export default meta;
type Story = StoryObj<typeof BulkActionToolbar>;

export const Default: Story = {
  args: {
    selectedCount: 3,
    cancelAction: {
      children: "Cancel",
      onClick: () => console.log("Cancel clicked")
    },
    deleteAction: {
      id: "delete",
      tone: "danger",
      children: "Delete",
      onClick: () => console.log("Delete clicked")
    },
    actions: [
      {
        id: "download",
        children: "Download",
        onClick: () => console.log("Download clicked")
      },
      {
        id: "validate",
        children: "Run Validation",
        onClick: () => console.log("Validate clicked")
      },
      {
        id: "edit",
        children: "Edit",
        onClick: () => console.log("Edit clicked")
      }
    ],
    primaryAction: {
      children: "Submit",
      onClick: () => console.log("Submit clicked")
    }
  }
};

export const DisabledSubmitWithTooltip: Story = {
  args: {
    selectedCount: 1,
    cancelAction: {
      children: "Cancel",
      onClick: () => console.log("Cancel clicked")
    },
    deleteAction: {
      id: "download",
      children: "Download",
      onClick: () => console.log("Download clicked")
    },
    actions: [
      {
        id: "nothing-to-report",
        children: "Nothing to Report",
        onClick: () => console.log("Nothing to Report clicked")
      },
      {
        id: "edit",
        children: "Edit",
        onClick: () => console.log("Edit clicked")
      }
    ],
    primaryAction: {
      children: "Submit",
      disabled: true,
      onClick: () => console.log("Submit clicked")
    },
    infoTooltip: "This report is missing mandatory information. Please complete the required fields before submitting."
  }
};

export const DisabledActionTooltip: Story = {
  args: {
    ...Default.args,
    deleteAction: {
      id: "delete",
      tone: "danger",
      children: "Delete",
      disabled: true,
      tooltip: "Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos.",
      onClick: () => console.log("Delete clicked")
    }
  }
};
