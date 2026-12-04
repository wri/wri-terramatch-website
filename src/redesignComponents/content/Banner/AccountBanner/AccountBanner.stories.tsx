import type { Meta, StoryObj } from "@storybook/react";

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
