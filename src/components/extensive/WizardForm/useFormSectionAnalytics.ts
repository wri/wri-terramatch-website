import { useCallback, useMemo } from "react";
import { FieldErrors, UseFormReturn } from "react-hook-form";

import { FormStepWithValidation } from "@/components/extensive/WizardForm/useFormStepsWithValidation";
import { FormModelsDefinition } from "@/context/wizardForm.provider";
import { useValueChanged } from "@/hooks/useValueChanged";
import {
  extractErrorType,
  FormSectionEntityType,
  resolveFormSectionEntityType,
  toAnalyticsSectionName,
  trackFormSectionAnalyticsEvent
} from "@/utils/analytics/formSectionAnalytics";
import { FormAnalyticsEntity } from "@/utils/ga4";

type UseFormSectionAnalyticsProps = {
  models: FormModelsDefinition;
  steps: FormStepWithValidation[];
  selectedStepIndex: number;
  formHook: UseFormReturn;
  entity?: FormAnalyticsEntity | null;
};

const getFormModel = (models: FormModelsDefinition) => (Array.isArray(models) ? models[0] : models);

type SectionEventPayload = {
  entityType: FormSectionEntityType;
  entityId?: string | null;
  sectionName: string;
  formStepId: string;
  entity?: FormAnalyticsEntity | null;
};

export const useFormSectionAnalytics = ({
  models,
  steps,
  selectedStepIndex,
  formHook,
  entity
}: UseFormSectionAnalyticsProps) => {
  const formModel = useMemo(() => getFormModel(models), [models]);
  const entityType = useMemo(() => resolveFormSectionEntityType(formModel?.model), [formModel?.model]);

  const getSectionPayload = useCallback(
    (stepIndex: number): SectionEventPayload | null => {
      if (entityType == null || stepIndex < 0 || stepIndex >= steps.length) return null;

      const step = steps[stepIndex];
      const sectionName = toAnalyticsSectionName(step.title);
      return {
        entityType,
        entityId: formModel?.uuid,
        sectionName: sectionName === "" ? step.id : sectionName,
        formStepId: step.id,
        entity
      };
    },
    [entity, entityType, formModel?.uuid, steps]
  );

  useValueChanged(selectedStepIndex, () => {
    if (selectedStepIndex < 0) return;

    const payload = getSectionPayload(selectedStepIndex);
    if (payload != null) {
      trackFormSectionAnalyticsEvent("section_started", payload);
    }

    void formHook.trigger().then(valid => {
      if (valid || selectedStepIndex >= steps.length) return;

      const errorPayload = getSectionPayload(selectedStepIndex);
      if (errorPayload == null) return;

      trackFormSectionAnalyticsEvent("section_error_triggered", {
        ...errorPayload,
        errorType: extractErrorType(formHook.formState.errors)
      });
    });
  });

  const trackSectionCompleted = useCallback(
    (stepIndex: number) => {
      const payload = getSectionPayload(stepIndex);
      if (payload != null) {
        trackFormSectionAnalyticsEvent("section_completed", payload);
      }
    },
    [getSectionPayload]
  );

  const trackSectionError = useCallback(
    (stepIndex: number, errors: FieldErrors) => {
      const payload = getSectionPayload(stepIndex);
      if (payload == null) return;

      trackFormSectionAnalyticsEvent("section_error_triggered", {
        ...payload,
        errorType: extractErrorType(errors)
      });
    },
    [getSectionPayload]
  );

  return {
    isTrackingEnabled: entityType != null,
    trackSectionCompleted,
    trackSectionError
  };
};
