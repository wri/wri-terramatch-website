import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, closeToast, showToast } from "@worldresources/wri-design-systems";

const meta: Meta = {
  title: "Redesign Components/Status/Toast",
  parameters: {
    layout: "centered"
  }
};

export default meta;
type Story = StoryObj;

export const Info: Story = {
  render: () => (
    <Button
      variant="primary"
      onClick={() =>
        showToast({
          label: "Label",
          caption: "Caption",
          type: "general",
          placement: "top-end"
        })
      }
    >
      Show Info
    </Button>
  )
};

export const Success: Story = {
  render: () => (
    <Button
      variant="primary"
      onClick={() =>
        showToast({
          label: "Label",
          caption: "Caption",
          type: "success",
          placement: "top-end",
          duration: 3000,
          closable: true
        })
      }
    >
      Show Success
    </Button>
  )
};

export const Warning: Story = {
  render: () => (
    <Button
      variant="primary"
      onClick={() =>
        showToast({
          label: "Label",
          caption: "Caption",
          type: "warning",
          placement: "top-end",
          duration: 4000,
          closable: true
        })
      }
    >
      Show Warning
    </Button>
  )
};

export const Error: Story = {
  render: () => (
    <Button
      variant="primary"
      onClick={() =>
        showToast({
          label: "Label",
          caption: "Caption",
          type: "error",
          placement: "top-end",
          duration: 5000,
          closable: true
        })
      }
    >
      Show Error
    </Button>
  )
};

export const Loading: Story = {
  render: () => (
    <Button
      variant="primary"
      onClick={() =>
        showToast({
          label: "Label",
          caption: "Caption",
          type: "loading",
          placement: "top-end",
          closable: true
        })
      }
    >
      Show Loading
    </Button>
  )
};

export const WithAction: Story = {
  render: () => (
    <Button
      variant="primary"
      onClick={() =>
        showToast({
          label: "Label",
          caption: "Caption",
          type: "success",
          placement: "top-end",
          duration: 6000,
          closable: true,
          action: {
            label: "Label",
            onClick: () => alert("Caption")
          }
        })
      }
    >
      Show With Action
    </Button>
  )
};

export const ManualClose: Story = {
  decorators: [
    () => (
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <Button
          variant="primary"
          onClick={() =>
            showToast({
              id: "show-toast-id",
              label: "Label",
              caption: "Caption",
              type: "loading",
              placement: "bottom"
            })
          }
        >
          Show
        </Button>
        <Button variant="secondary" onClick={() => closeToast("show-toast-id")}>
          Close
        </Button>
      </div>
    )
  ]
};

export const CustomWidth: Story = {
  decorators: [
    () => (
      <Button
        variant="primary"
        onClick={() =>
          showToast({
            label: "Custom Width",
            type: "general",
            placement: "bottom",
            width: "auto"
          })
        }
      >
        Show
      </Button>
    )
  ]
};

export const AllPlacements: Story = {
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      <Button
        variant="primary"
        onClick={() =>
          showToast({ label: "Label", caption: "Caption", type: "general", placement: "top-start", duration: 3000 })
        }
      >
        Top Start
      </Button>
      <Button
        variant="primary"
        onClick={() =>
          showToast({ label: "Label", caption: "Caption", type: "general", placement: "top-end", duration: 3000 })
        }
      >
        Top End
      </Button>
      <Button
        variant="primary"
        onClick={() =>
          showToast({ label: "Label", caption: "Caption", type: "general", placement: "top", duration: 3000 })
        }
      >
        Top Center
      </Button>
      <Button
        variant="primary"
        onClick={() =>
          showToast({ label: "Label", caption: "Caption", type: "general", placement: "bottom-start", duration: 3000 })
        }
      >
        Bottom Start
      </Button>
      <Button
        variant="primary"
        onClick={() =>
          showToast({ label: "Label", caption: "Caption", type: "general", placement: "bottom-end", duration: 3000 })
        }
      >
        Bottom End
      </Button>
      <Button
        variant="primary"
        onClick={() =>
          showToast({ label: "Label", caption: "Caption", type: "general", placement: "bottom", duration: 3000 })
        }
      >
        Bottom Center
      </Button>
    </div>
  )
};
