import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { AccountIcon } from "@/redesignComponents/foundations/Icons/NavigationSections/AccountIcon";

import AccountBanner from "./AccountBanner";

const meta: Meta<typeof AccountBanner> = {
  title: "Redesign Components/Content/Banner/Account Banner",
  component: AccountBanner,
  parameters: {
    layout: "fullscreen"
  }
};

export default meta;

type Story = StoryObj<typeof AccountBanner>;

const baseArgs = {
  breadcrumbs: [{ label: "My Account", link: "/account", icon: <AccountIcon /> }],
  suffix: null
};

export const Default: Story = {
  args: {
    ...baseArgs,
    header: {
      name: "Jay Davies",
      initials: "JD",
      emailAddress: "jay.davies@bondy.org",
      roleName: "Project Developer",
      organisationName: "Bôndy",
      country: "Kenya",
      countryCode: "KEN"
    }
  }
};

export const Minimal: Story = {
  args: {
    ...baseArgs,
    header: {
      name: "Jay Davies",
      initials: "JD",
      emailAddress: "jay.davies@bondy.org"
    }
  }
};

export const Editable: Story = {
  args: {
    ...Default.args,
    header: { ...Default.args!.header!, onProfileImageClick: fn() }
  }
};

export const WithProfileImage: Story = {
  args: {
    ...Default.args,
    header: {
      ...Default.args!.header!,
      profileImage: { src: "images/logos/harit-bharat-fund.png", scale: 1.2, position: { x: 0, y: 0.05 } },
      onProfileImageClick: fn()
    }
  }
};
