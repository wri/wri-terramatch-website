import type { useT } from "@transifex/react";

import type { ValidationCheckKey } from "@/constants/validationChecks";
import type { ValidationCategoryCheck } from "@/redesignComponents/status/ValidationCheck/ValidationCheckCategory";

type MockedCheckKey = Extract<
  ValidationCheckKey,
  "restorationPractice" | "landUse" | "treeDensity" | "siteReportTrees"
>;

/** TODO (TM-4247): placeholder results; replace them when the backend returns these checks. */
export const getMockedValidationChecks = (
  t: ReturnType<typeof useT>,
  name: string,
  onFixInEditor?: () => void
): Record<MockedCheckKey, Omit<ValidationCategoryCheck, "id">> => {
  const reviewActions = { onAccept: () => {}, onFixInEditor, onReject: () => {} };

  return {
    restorationPractice: {
      result: "needs-review",
      title: t("Restoration practice not in project"),
      description: t("{name} uses a practice that is not set for the project.", { name }),
      values: [
        { label: name, value: "Direct Seeding" },
        { label: t("Project"), value: "Tree Planting, Assisted Natural Regeneration" }
      ],
      ...reviewActions
    },
    landUse: {
      result: "needs-review",
      title: t("Target land use not in project"),
      description: t("{name} uses a land use that is not set for the project.", { name }),
      values: [
        { label: name, value: "Agroforest" },
        { label: t("Project"), value: "Natural Forest, Silvopasture" }
      ],
      ...reviewActions
    },
    treeDensity: {
      result: "needs-review",
      title: t("Density for the land use"),
      description: `${name} has 25,300 trees on 18.4 ha. That is 1,375 trees/ha, above the maximum for Agroforest.`,
      values: [{ label: name, value: "1,375 trees/ha" }],
      limit: { value: 1375, maximum: 1100, maximumLabel: "Maximum 1,100 trees/ha for Agroforest" },
      ...reviewActions
    },
    siteReportTrees: { result: "not-checked", title: t("Trees in site reports vs approved polygons") }
  };
};
