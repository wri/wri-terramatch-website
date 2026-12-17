import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  DashboardIcon,
  MessagesIcon,
  NotificationIcon,
  NurseryIcon,
  OpportunitiesIcon,
  OrganizationIcon,
  ProgrammeIcon,
  ProjectIcon,
  ReportsIcon,
  SiteIcon,
  UserIcon
} from "@/redesignComponents/foundations/Icons";

import SideNavigation from "./SideNavigation";

const storybookDocsPath = "/?path=/docs/redesign-components-navigation-sidenavigation-sidenavigation--docs";

const meta = {
  title: "Redesign Components/Navigation/SideNavigation",
  component: SideNavigation,
  tags: ["autodocs"],
  parameters: {
    layout: "padded"
  }
} satisfies Meta<typeof SideNavigation>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    title: "Management Panel",
    groups: [
      {
        id: "communications",
        links: [
          {
            icon: <NotificationIcon boxSize={4} />,
            label: "Notifications",
            href: storybookDocsPath,
            notificationValue: 20
          },
          {
            icon: <MessagesIcon boxSize={4} />,
            label: "Messages",
            href: storybookDocsPath,
            notificationValue: 20
          }
        ]
      },
      {
        id: "management",
        links: [
          { icon: <DashboardIcon boxSize={4} />, label: "Dashboard", href: storybookDocsPath },
          { icon: <OrganizationIcon boxSize={4} />, label: "Organizations", href: storybookDocsPath },
          { icon: <ProgrammeIcon boxSize={4} />, label: "Programmes", href: storybookDocsPath },
          { icon: <ProjectIcon boxSize={4} />, label: "Projects", href: storybookDocsPath },
          { icon: <SiteIcon boxSize={4} />, label: "Sites", href: storybookDocsPath },
          { icon: <NurseryIcon boxSize={4} />, label: "Nurseries", href: storybookDocsPath },
          { icon: <ReportsIcon boxSize={4} />, label: "Reports", href: storybookDocsPath },
          { icon: <UserIcon boxSize={4} />, label: "Users", href: storybookDocsPath }
        ]
      }
    ]
  }
};

export const Launch: Story = {
  args: {
    title: "Management Panel",
    groups: [
      {
        id: "management",
        links: [
          { icon: <OrganizationIcon boxSize={4} />, label: "Organizations", href: storybookDocsPath },
          { icon: <ProjectIcon boxSize={4} />, label: "Projects", href: storybookDocsPath },
          { icon: <SiteIcon boxSize={4} />, label: "Sites", href: storybookDocsPath },
          { icon: <NurseryIcon boxSize={4} />, label: "Nurseries", href: storybookDocsPath },
          { icon: <ReportsIcon boxSize={4} />, label: "Reports", href: storybookDocsPath },
          { icon: <OpportunitiesIcon boxSize={4} />, label: "Opportunities", href: storybookDocsPath }
        ]
      }
    ]
  }
};
