import { Box } from "@chakra-ui/react";
import { Meta, StoryObj } from "@storybook/react-vite";

import { PlusIcon } from "@/redesignComponents/foundations/Icons/Function/PlusIcon";

import ButtonGroup from "./ButtonGroup";

const meta: Meta<typeof ButtonGroup> = {
  title: "Redesign Components/Actions/Buttons/ButtonGroup",
  component: ButtonGroup,
  tags: ["autodocs"],
  decorators: [
    Story => (
      <Box bg="neutral.200" p={4}>
        <Story />
      </Box>
    )
  ]
};

export default meta;
type Story = StoryObj<typeof ButtonGroup>;

export const SingleButton: Story = {
  name: "Single button",
  args: {
    buttons: [
      {
        id: "btn-1",
        children: "Label",
        className: "!w-full"
      }
    ]
  }
};

export const SingleSmallButton: Story = {
  name: "Single small button",
  args: {
    buttons: [
      {
        id: "btn-1",
        children: "Label",
        className: "!w-full",
        size: "small"
      }
    ]
  }
};

export const RowThreeSecondaryEqualWidth: Story = {
  name: "Row: three secondary (equal width)",
  args: {
    buttons: [
      {
        id: "btn-1",
        children: "Label",
        variant: "secondary"
      },
      {
        id: "btn-2",
        children: "Label",
        variant: "secondary"
      },
      {
        id: "btn-3",
        children: "Label",
        variant: "secondary"
      }
    ]
  }
};

export const RowThreeSmallSecondaryEqualWidth: Story = {
  name: "Row: three small secondary (equal width)",
  args: {
    buttons: [
      {
        id: "btn-1",
        children: "Label",
        variant: "secondary",
        size: "small"
      },
      {
        id: "btn-2",
        children: "Label",
        variant: "secondary",
        size: "small"
      },
      {
        id: "btn-3",
        children: "Label",
        variant: "secondary",
        size: "small"
      }
    ]
  }
};

export const GroupedRowsSecondary: Story = {
  name: "Grouped rows: secondary pairs",
  args: {
    groups: [
      {
        id: "group-1",
        buttons: [
          {
            id: "btn-1",
            children: "Label",
            variant: "secondary"
          },
          {
            id: "btn-2",
            children: "Label",
            variant: "secondary"
          }
        ]
      },
      {
        id: "group-2",
        buttons: [
          {
            id: "btn-3",
            children: "Label",
            variant: "secondary"
          },
          {
            id: "btn-4",
            children: "Label",
            variant: "secondary"
          }
        ]
      }
    ]
  }
};

export const GroupedRowsSmallSecondary: Story = {
  name: "Grouped rows: small secondary pairs",
  args: {
    groups: [
      {
        id: "group-1",
        buttons: [
          {
            id: "btn-1",
            children: "Label",
            variant: "secondary",
            size: "small"
          },
          {
            id: "btn-2",
            children: "Label",
            variant: "secondary",
            size: "small"
          }
        ]
      },
      {
        id: "group-2",
        buttons: [
          {
            id: "btn-3",
            children: "Label",
            variant: "secondary",
            size: "small"
          },
          {
            id: "btn-4",
            children: "Label",
            variant: "secondary",
            size: "small"
          }
        ]
      }
    ]
  }
};

export const SingleButtonWithIcon: Story = {
  name: "Single button with icon",
  args: {
    buttons: [
      {
        id: "btn-1",
        children: "Label",
        className: "!w-full",
        leftIcon: <PlusIcon boxSize={4} />
      }
    ]
  }
};
