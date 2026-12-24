import { Box } from "@chakra-ui/react";
import type { Meta, StoryObj } from "@storybook/react";
import { ComponentProps, FC, useState } from "react";

import IssuesFilterCard, { IssueCategory } from "./IssuesFilterCard";

const CATEGORIES: IssueCategory[] = [
  {
    id: "geometry",
    label: "Geometry",
    count: 3,
    checks: [
      { id: "overlap", label: "No overlaps", count: 2 },
      { id: "selfIntersection", label: "Self-intersection", count: 1 },
      { id: "coordinateSystem", label: "Inside coordinate system", count: 0 },
      { id: "sizeLimit", label: "Size limit", count: 0 },
      { id: "spike", label: "Spikes", count: 1 },
      { id: "geometryType", label: "Geometry type", count: 0 },
      { id: "withinCountry", label: "Within Country", count: 0 }
    ]
  },
  {
    id: "dataCompleteness",
    label: "Data Completeness",
    count: 1,
    checks: [
      { id: "requiredAttributes", label: "Required attributes", count: 1 },
      { id: "plantStartDate", label: "Plant Start Date", count: 0 }
    ]
  },
  {
    id: "goalReconciliation",
    label: "Site and Project Goal Reconciliation",
    count: 8,
    checks: [
      { id: "restorationPractice", label: "Restoration practice", count: 3 },
      { id: "landUse", label: "Land use", count: 2 },
      { id: "totalArea", label: "Mapped area vs hectare goal", count: 4 },
      { id: "treeDensity", label: "Tree density per land type", count: 1 }
    ]
  }
];

const SITE_REPORT_CATEGORY: IssueCategory = {
  id: "siteReportReconciliation",
  label: "Site Report Reconciliation",
  count: 2,
  checks: [{ id: "siteReportTrees", label: "Trees in site reports vs approved polygons", count: 2 }]
};

const InteractiveCard: FC<ComponentProps<typeof IssuesFilterCard>> = props => {
  const [selectedChecks, setSelectedChecks] = useState(props.selectedChecks);
  const [hasDisturbance, setHasDisturbance] = useState(props.hasDisturbance);

  return (
    <IssuesFilterCard
      {...props}
      selectedChecks={selectedChecks}
      hasDisturbance={hasDisturbance}
      onSelectedChecksChange={setSelectedChecks}
      onDisturbanceChange={setHasDisturbance}
    />
  );
};

const meta = {
  title: "Redesign Components/Containers/Panel/Issues Filter Card",
  component: IssuesFilterCard,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  args: {
    categories: CATEGORIES,
    selectedChecks: [],
    disturbanceCount: 0,
    hasDisturbance: false,
    onSelectedChecksChange: () => {},
    onDisturbanceChange: () => {}
  },
  decorators: [
    Story => (
      <Box width="19.6875rem">
        <Story />
      </Box>
    )
  ],
  render: args => <InteractiveCard {...args} />
} satisfies Meta<typeof IssuesFilterCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithSelection: Story = {
  args: { selectedChecks: ["overlap", "spike", "requiredAttributes", "plantStartDate"] }
};

export const WithSiteReportReconciliation: Story = {
  args: { categories: [...CATEGORIES, SITE_REPORT_CATEGORY] }
};

export const Disabled: Story = { args: { disabled: true } };
