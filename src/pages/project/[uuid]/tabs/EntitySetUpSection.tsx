import { Box, Spinner } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useEffect, useMemo } from "react";

import { hasUnresolvedFeedbackInStep } from "@/components/extensive/WizardForm/feedbackUtils";
import { isStepStarted } from "@/components/extensive/WizardForm/stepProgressUtils";
import { EntityFullDto, SupportedEntity } from "@/connections/Entity";
import { INFORMATION_REQUIRED } from "@/constants/statuses";
import { useGetEditEntityHandler } from "@/hooks/entity/useGetEditEntityHandler";
import { useEntityFormSetup } from "@/hooks/useEntityFormSetup";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import { EditIcon } from "@/redesignComponents/foundations/Icons";
import { ProgressSteps } from "@/redesignComponents/status/ProgressIndicator/ProgressSteps";
import { StepProps } from "@/redesignComponents/status/ProgressIndicator/types";

const stepStatusToBadge = (valid: boolean): StepProps["status"] => (valid ? "completed" : "error");

const getStepStatus = (
  disabled: boolean,
  hasUnresolvedFeedback: boolean,
  started: boolean,
  valid: boolean
): StepProps["status"] => {
  if (disabled) return "disabled";
  if (hasUnresolvedFeedback) return "error";
  if (!started) return "available";
  return stepStatusToBadge(valid);
};

// Reviewer feedback is only actionable until the PD resubmits; afterwards the flagged fields stay on the entity.
const isFeedbackActionable = (entity: EntityFullDto) =>
  entity.status === INFORMATION_REQUIRED || entity.updateRequestStatus === INFORMATION_REQUIRED;

interface EntitySetUpSectionProps {
  entity: EntityFullDto;
  onStatusChange?: (allCompleted: boolean) => void;
  onEditStep?: (stepId?: string | null) => void;
  type: SupportedEntity;
  entityTitle?: string;
  reportTitle?: string;
  disabled?: boolean;
}

const EntitySetUpSection: FC<EntitySetUpSectionProps> = ({
  entity,
  onStatusChange,
  onEditStep,
  type,
  entityTitle,
  reportTitle,
  disabled = false
}) => {
  const t = useT();
  const {
    defaultValues,
    steps,
    isReady,
    fieldsProvider,
    feedbackFields: allFeedbackFields,
    feedbackBaselineValues
  } = useEntityFormSetup(type, entity.uuid);
  const feedbackFields = useMemo(
    () => (isFeedbackActionable(entity) ? allFeedbackFields : []),
    [entity, allFeedbackFields]
  );
  const { handleEdit, EditModals } = useGetEditEntityHandler({
    entityName: type,
    entityUUID: entity.uuid,
    entityStatus: entity.status ?? "draft",
    updateRequestStatus: entity.updateRequestStatus,
    feedback: entity.feedback,
    entityTitle: entityTitle ?? "",
    reportTitle: reportTitle ?? "",
    useInformationRequiredModal: true
  });
  const handleStepEdit = onEditStep ?? handleEdit;

  const tabItemsStep: StepProps[] = useMemo(() => {
    return steps.map((step, index) => {
      const valid = defaultValues == null || step.validation.isValidSync(defaultValues);
      const hasUnresolvedFeedback =
        defaultValues != null &&
        feedbackBaselineValues != null &&
        hasUnresolvedFeedbackInStep(fieldsProvider, step.id, feedbackFields, defaultValues, feedbackBaselineValues);
      const started = isStepStarted(fieldsProvider, step.id, defaultValues);
      return {
        index: index + 1,
        status: getStepStatus(disabled, hasUnresolvedFeedback, started, valid),
        label: step.title ?? "",
        actions: (
          <Button
            type="button"
            variant="borderless"
            size="small"
            leftIcon={started ? <EditIcon boxSize={3} /> : undefined}
            onClick={() => {
              handleStepEdit(step.id);
            }}
          >
            {started ? t("Edit") : t("Add")}
          </Button>
        ),
        onClick: () => {
          handleStepEdit(step.id);
        }
      };
    });
  }, [t, steps, defaultValues, handleStepEdit, fieldsProvider, feedbackFields, feedbackBaselineValues, disabled]);

  const allStepsCompleted = useMemo(() => {
    if (!steps.length) return false;

    return steps.every(step => {
      const valid = defaultValues == null || step.validation.isValidSync(defaultValues);
      const hasUnresolvedFeedback =
        defaultValues != null &&
        feedbackBaselineValues != null &&
        hasUnresolvedFeedbackInStep(fieldsProvider, step.id, feedbackFields, defaultValues, feedbackBaselineValues);
      return !hasUnresolvedFeedback && stepStatusToBadge(valid) === "completed";
    });
  }, [steps, defaultValues, fieldsProvider, feedbackFields, feedbackBaselineValues]);

  useEffect(() => {
    if (onStatusChange) {
      onStatusChange(allStepsCompleted);
    }
  }, [allStepsCompleted, onStatusChange]);

  if (!isReady) {
    return (
      <Box display="flex" alignItems="center" justifyContent="center" minHeight="120px" gap={3}>
        <Spinner size="sm" />
      </Box>
    );
  }

  return (
    <>
      {onEditStep == null ? EditModals : null}
      <ProgressSteps steps={tabItemsStep} />
    </>
  );
};

export default EntitySetUpSection;
