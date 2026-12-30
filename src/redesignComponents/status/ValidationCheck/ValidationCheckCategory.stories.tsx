import { Box, Flex } from "@chakra-ui/react";
import type { Meta, StoryObj } from "@storybook/react";
import { fn } from "@storybook/test";

import ValidationCheckCategory, { ValidationCategoryCheck } from "./ValidationCheckCategory";

const passed = (title: string): ValidationCategoryCheck => ({ id: title, result: "passed", title });

const GEOMETRY_CHECKS = ["No Overlapping Polygon", "No Self-Intersection", "Inside Size Limit"].map(passed);

const REVIEW_CHECKS: ValidationCategoryCheck[] = [
  {
    id: "landUse",
    result: "needs-review",
    title: "Target land use not in project",
    description: "KN-07 uses a land use that is not set for the project.",
    values: [
      { label: "KN-07", value: "Agroforest" },
      { label: "Project", value: "Natural Forest, Silvopasture" }
    ],
    onAccept: fn(),
    onFixInEditor: fn(),
    onReject: fn()
  },
  passed("Within Total Area Expected")
];

const FAILED_CHECKS: ValidationCategoryCheck[] = [
  {
    id: "requiredAttributes",
    result: "failed",
    title: "Data Completed",
    description: "Tree Distribution is missing",
    onFixInEditor: fn()
  },
  passed("Plant Start Date")
];

const NOT_CHECKED: ValidationCategoryCheck[] = [
  { id: "siteReportTrees", result: "not-checked", title: "Trees in site reports vs approved polygons" }
];

const meta: Meta<typeof ValidationCheckCategory> = {
  title: "Redesign Components/Status/Validation Check Category",
  component: ValidationCheckCategory,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [
    Story => (
      <Box maxWidth="29rem">
        <Story />
      </Box>
    )
  ]
};

export default meta;

type Story = StoryObj<typeof ValidationCheckCategory>;

export const AllPassed: Story = { args: { title: "Geometry", checks: GEOMETRY_CHECKS } };

export const NeedsReview: Story = { args: { title: "Site and Project Goal Reconciliation", checks: REVIEW_CHECKS } };

export const Failed: Story = { args: { title: "Data Completeness", checks: FAILED_CHECKS } };

export const NotChecked: Story = {
  args: { title: "Site Report Reconciliation", checks: NOT_CHECKED, isLast: true }
};

export const AllCategories: Story = {
  render: () => (
    <Flex className="flex-col gap-3.5">
      <ValidationCheckCategory title="Geometry" checks={GEOMETRY_CHECKS} />
      <ValidationCheckCategory title="Data Completeness" checks={FAILED_CHECKS} />
      <ValidationCheckCategory title="Site and Project Goal Reconciliation" checks={REVIEW_CHECKS} />
      <ValidationCheckCategory title="Site Report Reconciliation" checks={NOT_CHECKED} isLast />
    </Flex>
  )
};
