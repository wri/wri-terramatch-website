import { Box, Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";

import Accordion from "@/redesignComponents/containers/Accordion/Accordion";

import ValidationCheck, { ValidationCheckProps } from "./ValidationCheck";
import ValidationCheckSummary from "./ValidationCheckSummary";

export type ValidationCategoryCheck = Omit<ValidationCheckProps, "result" | "className"> & {
  id: string;
  result: ValidationCheckProps["result"] | "not-checked";
};

export interface ValidationCheckCategoryProps {
  title: string;
  checks: ValidationCategoryCheck[];
  isLast?: boolean;
}

const getStatusColors = (failedCount: number, reviewCount: number, passedCount: number) => {
  if (failedCount > 0) return { dot: "error.500", caption: "error.900" };
  if (reviewCount > 0) return { dot: "attention.2", caption: "warning.900" };
  if (passedCount > 0) return { dot: "success.500", caption: "neutral.700" };
  return { dot: "neutral.400", caption: "neutral.700" };
};

const joinTitles = (checks: ValidationCategoryCheck[]) => checks.map(({ title }) => title).join(", ");

const ValidationCheckCategory: FC<ValidationCheckCategoryProps> = ({ title, checks, isLast = false }) => {
  const t = useT();

  const failed = checks.filter(({ result }) => result === "failed");
  const toReview = checks.filter(({ result }) => result === "needs-review");
  const passed = checks.filter(({ result }) => result === "passed");
  const notChecked = checks.filter(({ result }) => result === "not-checked");
  const hasIssues = failed.length > 0 || toReview.length > 0;
  const isAllPassed = passed.length === checks.length;
  const colors = getStatusColors(failed.length, toReview.length, passed.length);

  const caption = isAllPassed
    ? t("{passed} of {total} passed", { passed: passed.length, total: checks.length })
    : [
        { count: failed.length, label: t("{count} failed", { count: failed.length }) },
        { count: toReview.length, label: t("{count} to review", { count: toReview.length }) },
        { count: passed.length, label: t("{count} passed", { count: passed.length }) },
        { count: notChecked.length, label: t("{count} not checked", { count: notChecked.length }) }
      ]
        .filter(({ count }) => count > 0)
        .map(({ label }) => label)
        .join(" · ");

  return (
    <Flex className="w-full gap-3">
      <Flex className="shrink-0 flex-col items-center" aria-hidden="true">
        <Box className="h-5 w-5 rounded-full" bg={colors.dot} />
        {!isLast && <Box className="w-0.5 flex-1" bg="neutral.300" />}
      </Flex>
      <Accordion
        // Remounts when new results arrive, so a category with issues always starts open.
        key={hasIssues ? "issues" : "no-issues"}
        variant="borderless"
        defaultOpen={hasIssues}
        className="min-w-0 flex-1 pb-4"
        classNameHeader="!p-0"
        header={
          <Flex className="flex-col gap-2 text-left">
            <Text textStyle="300-bold" color="neutral.900">
              {title}
            </Text>
            <Text textStyle="200" color={colors.caption}>
              {caption}
            </Text>
          </Flex>
        }
      >
        <Flex className="flex-col gap-2 pt-2">
          {[...failed, ...toReview, ...(isAllPassed ? passed : [])].map(({ id, result, ...check }) =>
            result === "not-checked" ? null : <ValidationCheck key={id} result={result} {...check} />
          )}
          {!isAllPassed && passed.length > 0 && (
            <ValidationCheckSummary
              result="passed"
              title={passed.length === 1 ? t("1 check passed") : t("{count} checks passed", { count: passed.length })}
              description={joinTitles(passed)}
            />
          )}
          {notChecked.length > 0 && (
            <ValidationCheckSummary
              result="not-checked"
              title={t("{count} not checked", { count: notChecked.length })}
              description={joinTitles(notChecked)}
            />
          )}
        </Flex>
      </Accordion>
    </Flex>
  );
};

export default ValidationCheckCategory;
