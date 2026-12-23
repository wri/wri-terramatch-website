import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";
import { twMerge } from "tailwind-merge";

import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import ActionStatusTag from "@/redesignComponents/actions/Tags/ActionStatusTag/ActionStatusTag";
import { CheckApprovedIcon, WarningIcon } from "@/redesignComponents/foundations/Icons";

import ValidationCheckLimitBar, { ValidationCheckLimitBarProps } from "./ValidationCheckLimitBar";

export type ValidationCheckResult = "passed" | "needs-review" | "failed";

export interface ValidationCheckProps {
  result: ValidationCheckResult;
  title: string;
  description?: string;
  values?: { label: string; value: string }[];
  limit?: ValidationCheckLimitBarProps;
  onAccept?: () => void;
  onFixOverlap?: () => void;
  onFixInEditor?: () => void;
  onReject?: () => void;
  className?: string;
}

const ValidationCheck: FC<ValidationCheckProps> = ({
  result,
  title,
  description,
  values = [],
  limit,
  onAccept,
  onFixOverlap,
  onFixInEditor,
  onReject,
  className
}) => {
  const t = useT();

  if (result === "passed") {
    return (
      <Flex className={twMerge("items-center gap-2", className)}>
        <CheckApprovedIcon boxSize={3.5} color="success.900" role="img" aria-hidden={false} aria-label={t("Passed")} />
        <Text textStyle="200" color="neutral.900">
          {title}
        </Text>
      </Flex>
    );
  }

  const needsReview = result === "needs-review";
  const actions = [
    { id: "accept", label: t("Accept"), onClick: needsReview ? onAccept : undefined },
    { id: "fix-overlap", label: t("Fix Overlap"), onClick: onFixOverlap },
    { id: "fix-in-editor", label: t("Fix in editor"), onClick: onFixInEditor },
    { id: "reject", label: t("Reject"), onClick: onReject }
  ].filter(({ onClick }) => onClick != null);

  return (
    <Flex
      className={twMerge("w-full flex-col gap-1.5 rounded-md border border-solid px-3 py-2.5", className)}
      bg="neutral.100"
      borderColor={needsReview ? "warning.300" : "error.300"}
    >
      <Flex className="items-center gap-2">
        <WarningIcon boxSize={3.5} color={needsReview ? "warning.500" : "error.500"} aria-hidden="true" />
        <Text textStyle="300-bold" color="neutral.900" className="min-w-0 flex-1">
          {title}
        </Text>
        <ActionStatusTag
          state={needsReview ? "attention" : "warning"}
          label={needsReview ? t("Needs Review") : t("Failed")}
          size="small"
          className="shrink-0"
        />
      </Flex>
      {description != null && (
        <Text textStyle="200" color="neutral.700">
          {description}
        </Text>
      )}
      {values.map(({ label, value }) => (
        <Flex key={label} className="gap-1.5">
          <Text textStyle="200" color="neutral.700" className="shrink-0">
            {label}
          </Text>
          <Text textStyle="200-bold" color="neutral.900" className="min-w-0">
            {value}
          </Text>
        </Flex>
      ))}
      {limit != null && <ValidationCheckLimitBar {...limit} />}
      {actions.length > 0 && (
        <Flex className="flex-wrap gap-1.5">
          {actions.map(({ id, label, onClick }) => (
            <Button key={id} variant="secondary" size="small" onClick={onClick}>
              {label}
            </Button>
          ))}
        </Flex>
      )}
    </Flex>
  );
};

export default ValidationCheck;
