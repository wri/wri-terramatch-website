import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import {
  VALIDATION_CHECK_CATEGORIES,
  VALIDATION_CHECKS,
  ValidationCheckCategory as CategoryKey
} from "@/constants/validationChecks";
import { useValidationCategoryLabels } from "@/hooks/translation/useValidationCheckLabels";
import { useMessageValidators } from "@/hooks/useMessageValidations";
import type { ValidationCheckResult } from "@/redesignComponents/status/ValidationCheck/ValidationCheck";
import ValidationCheckCategory, {
  ValidationCategoryCheck
} from "@/redesignComponents/status/ValidationCheck/ValidationCheckCategory";
import type { ICriteriaCheckItem } from "@/types/validation";

import { CriteriaSeverity, getItemSeverity } from "./Modals/validationCriteria";
import { getMockedValidationChecks } from "./validationCheckMocks";

export type ValidationCheckCategoriesProps = {
  items: ICriteriaCheckItem[];
  polygonName: string;
  onFixInEditor?: () => void;
};

const SEVERITY_RESULTS: Record<CriteriaSeverity, ValidationCheckResult> = {
  success: "passed",
  warning: "needs-review",
  error: "failed"
};

const ValidationCheckCategories: FC<ValidationCheckCategoriesProps> = ({ items, polygonName, onFixInEditor }) => {
  const t = useT();
  const { getFormatedExtraInfo } = useMessageValidators();

  const titles = useValidationCategoryLabels();

  const checksByCategory = useMemo(() => {
    const checks: Record<CategoryKey, ValidationCategoryCheck[]> = {
      geometry: [],
      dataCompleteness: [],
      goalReconciliation: [],
      siteReportReconciliation: []
    };

    Object.values(VALIDATION_CHECKS).forEach(({ criteriaId, category }) => {
      const item = items.find(({ id }) => Number(id) === criteriaId);
      if (item == null) return;

      const messages = getFormatedExtraInfo(item.extra_info, item.id);
      checks[category].push({
        id: String(item.id),
        result: SEVERITY_RESULTS[getItemSeverity(item)],
        title: item.label,
        description: messages.length > 0 ? messages.join("; ") : undefined,
        onFixInEditor
      });
    });

    const { siteReportTrees, ...goalChecks } = getMockedValidationChecks(t, polygonName, onFixInEditor);
    Object.entries(goalChecks).forEach(([id, check]) => checks.goalReconciliation.push({ id, ...check }));
    checks.siteReportReconciliation.push({ id: "siteReportTrees", ...siteReportTrees });

    return checks;
  }, [getFormatedExtraInfo, items, onFixInEditor, polygonName, t]);

  return (
    <Flex className="flex-col gap-3.5">
      <Text textStyle="300-bold" color="neutral.900">
        {t("Checks run in this order")}
      </Text>
      {VALIDATION_CHECK_CATEGORIES.map((category, index) => (
        <ValidationCheckCategory
          key={category}
          title={titles[category]}
          checks={checksByCategory[category]}
          isLast={index === VALIDATION_CHECK_CATEGORIES.length - 1}
        />
      ))}
    </Flex>
  );
};

export default ValidationCheckCategories;
