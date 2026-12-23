import { Box, Flex, Grid, Text } from "@chakra-ui/react";
import type { Meta, StoryObj } from "@storybook/react";
import { fn } from "@storybook/test";

import { VALIDATION_CHECKS, ValidationCheckCategory, ValidationCheckKey } from "@/constants/validationChecks";

import ValidationCheck, { ValidationCheckProps } from "./ValidationCheck";
import ValidationCheckSummary from "./ValidationCheckSummary";

const fixActions = { onFixInEditor: fn(), onReject: fn() };
const reviewActions = { onAccept: fn(), ...fixActions };

type Example = { check: ValidationCheckKey; name: string; props: ValidationCheckProps };

const FAILED_EXAMPLES: Example[] = [
  {
    check: "overlap",
    name: "No Overlapping Polygon (too large to auto-fix)",
    props: {
      result: "failed",
      title: "Overlaps another polygon",
      description: "KN-14 overlaps KN-15 by 0.4 ha (6% of KN-14).",
      values: [{ label: "Overlaps", value: "KN-15 · 0.4 ha" }],
      ...fixActions
    }
  },
  {
    check: "overlap",
    name: "No Overlapping Polygon (small, can auto-fix)",
    props: {
      result: "failed",
      title: "Overlaps another polygon",
      description: "KN-14 overlaps KN-15 by 0.05 ha (1% of KN-14). This is small enough to fix automatically.",
      values: [{ label: "Overlaps", value: "KN-15 · 0.05 ha" }],
      onFixOverlap: fn(),
      ...fixActions
    }
  },
  {
    check: "selfIntersection",
    name: "No Self-Intersection",
    props: {
      result: "failed",
      title: "Outline crosses itself",
      description: "KN-12's outline crosses itself at 1 point.",
      values: [{ label: "KN-12", value: "1 crossing point, shown in red on the map" }],
      ...fixActions
    }
  },
  {
    check: "coordinateSystem",
    name: "Inside Coordinate System",
    props: {
      result: "failed",
      title: "Points outside the coordinate range",
      description:
        "3 points are outside latitude −90 to 90 or longitude −180 to 180. Upload a corrected file, or reject the polygon.",
      values: [{ label: "KN-16", value: "3 points out of range" }],
      onReject: fixActions.onReject
    }
  },
  {
    check: "sizeLimit",
    name: "Inside Size Limit",
    props: {
      result: "failed",
      title: "Larger than the size limit",
      description: "KN-20 is 1,240 ha. The limit is 1,000 ha.",
      values: [
        { label: "KN-20", value: "1,240 ha" },
        { label: "Limit", value: "1,000 ha" }
      ],
      ...fixActions
    }
  },
  {
    check: "spike",
    name: "No Spike",
    props: {
      result: "failed",
      title: "Outline has a spike",
      description: "The outline has 1 thin spike, shown in red on the map. It adds area that is not planted.",
      values: [{ label: "KN-18", value: "1 spike" }],
      ...fixActions
    }
  },
  {
    check: "geometryType",
    name: "Polygon Type",
    props: {
      result: "failed",
      title: "Not a polygon",
      description: "The shape is a line with 2 points, not an area. Draw it as a polygon.",
      values: [{ label: "KN-19", value: "Line, 2 points" }],
      ...fixActions
    }
  },
  {
    check: "requiredAttributes",
    name: "Data Completed",
    props: {
      result: "failed",
      title: "Required field empty",
      description: "Tree Distribution is empty. Every polygon needs it.",
      values: [{ label: "KF-09", value: "Tree Distribution: empty" }],
      ...fixActions
    }
  },
  {
    check: "plantStartDate",
    name: "Plant Start Date: no date",
    props: {
      result: "failed",
      title: "Plant start date is empty",
      description: "Plant start date cannot be empty.",
      values: [{ label: "KF-31", value: "No date" }],
      ...fixActions
    }
  },
  {
    check: "plantStartDate",
    name: "Plant Start Date: date in the future",
    props: {
      result: "failed",
      title: "Plant start date in the future",
      description: "Plant start date must be on or before the current date.",
      values: [{ label: "KF-09", value: "17/04/2055" }],
      ...fixActions
    }
  },
  {
    check: "plantStartDate",
    name: "Plant Start Date: before 1 January 2018",
    props: {
      result: "failed",
      title: "Plant start date is too early",
      description: "Plant start date must be on or after January 1, 2018.",
      values: [{ label: "KF-33", value: "03/05/2016" }],
      ...fixActions
    }
  },
  {
    check: "plantStartDate",
    name: "Plant Start Date: outside the site range",
    props: {
      result: "failed",
      title: "Plant start date is far from the site date",
      description: "Plant start date must be within three years of the site's establishment date.",
      values: [{ label: "KF-35", value: "02/06/2025 · site 12/03/2021" }],
      ...fixActions
    }
  }
];

const NEEDS_REVIEW_EXAMPLES: Example[] = [
  {
    check: "withinCountry",
    name: "Within Country",
    props: {
      result: "needs-review",
      title: "Partly outside the project country",
      description: "62% of KN-22 is inside Kenya, the project country.",
      values: [
        { label: "KN-22", value: "62% inside Kenya" },
        { label: "Project", value: "Kenya" }
      ],
      ...reviewActions
    }
  },
  {
    check: "totalArea",
    name: "Within Total Area Expected",
    props: {
      result: "needs-review",
      title: "More area than the site expects",
      description: "Polygons in Kipkelion North add up to 128 ha. The site expects 100 ha.",
      values: [
        { label: "Kipkelion North", value: "128 ha in polygons" },
        { label: "Site goal", value: "100 ha" }
      ],
      ...reviewActions
    }
  },
  {
    check: "restorationPractice",
    name: "Restoration practice (new check)",
    props: {
      result: "needs-review",
      title: "Restoration practice not in project",
      description: "KN-07 uses a practice that is not set for the project.",
      values: [
        { label: "KN-07", value: "Direct Seeding" },
        { label: "Project", value: "Tree Planting, Assisted Natural Regeneration" }
      ],
      ...reviewActions
    }
  },
  {
    check: "landUse",
    name: "Land use (new check)",
    props: {
      result: "needs-review",
      title: "Target land use not in project",
      description: "KN-07 uses a land use that is not set for the project.",
      values: [
        { label: "KN-07", value: "Agroforest" },
        { label: "Project", value: "Natural Forest, Silvopasture" }
      ],
      ...reviewActions
    }
  },
  {
    check: "treeDensity",
    name: "Tree density (new check)",
    props: {
      result: "needs-review",
      title: "Density for the land use",
      description: "KN-07 has 25,300 trees on 18.4 ha. That is 1,375 trees/ha, above the maximum for Agroforest.",
      values: [{ label: "KN-07", value: "1,375 trees/ha" }],
      limit: { value: 1375, maximum: 1100, maximumLabel: "Maximum 1,100 trees/ha for Agroforest" },
      ...reviewActions
    }
  }
];

const PASSED_CHECK_NAMES = [
  "No Overlapping Polygon",
  "No Self-Intersection",
  "Inside Coordinate System",
  "Inside Size Limit",
  "No Spike",
  "Polygon Type",
  "Within Country"
];

const CATEGORY_LABELS: Record<ValidationCheckCategory, string> = {
  geometry: "Geometry",
  dataCompleteness: "Data Completeness",
  goalReconciliation: "Site and Project Goal Reconciliation",
  siteReportReconciliation: "Site Report Reconciliation"
};

const renderCategory = (category: ValidationCheckCategory, examples: Example[]) => (
  <Flex className="flex-col gap-4">
    <Text textStyle="600-bold" color="neutral.900">
      {CATEGORY_LABELS[category]}
    </Text>
    <Grid templateColumns="repeat(auto-fill, 27rem)" gap={6} alignItems="start">
      {examples
        .filter(({ check }) => VALIDATION_CHECKS[check].category === category)
        .map(({ name, props }) => (
          <Flex key={name} className="flex-col gap-2">
            <Text textStyle="200-bold" color="neutral.700">
              {name}
            </Text>
            <ValidationCheck {...props} />
          </Flex>
        ))}
    </Grid>
  </Flex>
);

const meta: Meta<typeof ValidationCheck> = {
  title: "Redesign Components/Status/Validation Check",
  component: ValidationCheck,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  argTypes: {
    result: { control: "inline-radio", options: ["passed", "needs-review", "failed"] }
  },
  decorators: [
    (Story, { parameters }) => (
      <Box maxWidth={parameters.fullWidth === true ? undefined : "27rem"}>
        <Story />
      </Box>
    )
  ]
};

export default meta;

type Story = StoryObj<typeof ValidationCheck>;

export const Passed: Story = { args: { result: "passed", title: "No Overlapping Polygon" } };

export const NeedsReview: Story = { args: NEEDS_REVIEW_EXAMPLES[0].props };

export const Failed: Story = { args: FAILED_EXAMPLES[0].props };

export const FailedWithOverlapFix: Story = { args: FAILED_EXAMPLES[1].props };

export const NeedsReviewWithLimit: Story = { args: NEEDS_REVIEW_EXAMPLES[4].props };

export const AllPassed: Story = {
  render: () => (
    <Flex className="flex-col gap-2">
      {PASSED_CHECK_NAMES.map(name => (
        <ValidationCheck key={name} result="passed" title={name} />
      ))}
    </Flex>
  )
};

export const AllFailed: Story = {
  parameters: { fullWidth: true },
  render: () => (
    <Flex className="flex-col gap-8">
      {renderCategory("geometry", FAILED_EXAMPLES)}
      {renderCategory("dataCompleteness", FAILED_EXAMPLES)}
    </Flex>
  )
};

export const AllNeedsReview: Story = {
  parameters: { fullWidth: true },
  render: () => (
    <Flex className="flex-col gap-8">
      {renderCategory("geometry", NEEDS_REVIEW_EXAMPLES)}
      {renderCategory("goalReconciliation", NEEDS_REVIEW_EXAMPLES)}
    </Flex>
  )
};

export const Summaries: Story = {
  render: () => (
    <Flex className="flex-col gap-4">
      <ValidationCheckSummary
        result="not-checked"
        title="3 not checked"
        description="They need a valid shape: No Overlapping Polygon, Inside Size Limit, Within Country."
      />
      <ValidationCheckSummary result="passed" title="1 check passed" description="Within Total Area Expected" />
    </Flex>
  )
};
