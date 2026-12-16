import { Flex } from "@chakra-ui/react";
import { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import OrganisationLogo, { OrganisationLogoProps } from "./OrganisationLogo";

const meta: Meta<typeof OrganisationLogo> = {
  title: "Redesign Components/Content/Images/Organisation Logo",
  component: OrganisationLogo,
  tags: ["autodocs"],
  argTypes: {
    src: { control: "text", description: "Logo URL; shows the add-logo placeholder when empty" },
    alt: { control: "text", description: "Alternative text for the logo" },
    scale: { control: "number", description: "Zoom applied to the logo" },
    position: { control: "object", description: "Offset of the logo, as a fraction of its size" }
  },
  args: {
    alt: "Organisation Name",
    onEditClick: fn()
  }
};

export default meta;

type Story = StoryObj<OrganisationLogoProps>;

const LOGO_SRC = "images/logos/harit-bharat-fund.png";
const BROKEN_LOGO_SRC = "images/logos/missing-logo.png";

export const Default: Story = {
  args: { src: LOGO_SRC }
};

export const ZoomedAndOffset: Story = {
  args: { src: LOGO_SRC, scale: 1.5, position: { x: 0.1, y: -0.05 } }
};

export const NotAvailable: Story = {};

export const BrokenImage: Story = {
  args: { src: BROKEN_LOGO_SRC }
};

export const AllStates: Story = {
  render: args => (
    <Flex gap={6} alignItems="center">
      <OrganisationLogo {...args} src={LOGO_SRC} />
      <OrganisationLogo {...args} src={undefined} />
      <OrganisationLogo {...args} src={BROKEN_LOGO_SRC} />
    </Flex>
  )
};
