import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { Dictionary, isEmpty } from "lodash";
import { FC, Fragment, useMemo } from "react";

import { PLANTING_STATUS_MAP } from "@/components/elements/Status/constants/statusMap";
import { countFeedbackInStep, countUnresolvedFeedbackInStep } from "@/components/extensive/WizardForm/feedbackUtils";
import { useGetFormEntries } from "@/components/extensive/WizardForm/FormSummaryRow/getFormEntries";
import { EMPTY_ANSWER_TEXT } from "@/components/extensive/WizardForm/FormSummaryRow/types";
import { isStepStarted } from "@/components/extensive/WizardForm/stepProgressUtils";
import { STEP_QUERY_PARAM } from "@/components/extensive/WizardForm/useFormNavigation";
import { FormStepWithValidation } from "@/components/extensive/WizardForm/useFormStepsWithValidation";
import { useFieldsProvider } from "@/context/wizardForm.provider";
import {
  DisturbanceReportFullDto,
  FinancialReportFullDto,
  NurseryReportFullDto,
  ProjectFullDto,
  ProjectReportFullDto,
  SiteFullDto,
  SiteReportFullDto,
  SrpReportFullDto
} from "@/generated/v3/entityService/entityServiceSchemas";
import { isEntityAwaitingApproval, isEntityReport, pluralEntityName } from "@/helpers/entity";
import { useGetEditEntityHandler } from "@/hooks/entity/useGetEditEntityHandler";
import { getPlantingStatus } from "@/pages/project/[uuid]/tabs/constants/Detail.constants";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import { ProgressTag } from "@/redesignComponents/actions/Tags/ProgressTag/ProgressTag";
import Accordion from "@/redesignComponents/containers/Accordion/Accordion";
import AccordionHeader from "@/redesignComponents/containers/Accordion/AccordionHeader";
import { ArrowForwardIcon, EditIcon } from "@/redesignComponents/foundations/Icons";
import { useRouter } from "@/router/useRouter";
import { EntityName } from "@/types/common";
import { resolveReportEntityTypeFromEntityName } from "@/utils/analytics/reportAnalytics";
import { trackReportOverviewAccordionExpanded } from "@/utils/analytics/reportsIndexAnalytics";

import { countValidationErrors, getValidationErrorsByField } from "../utils/detailUtils";
import { EntryDefaultValueRenderer } from "./EntryDefaultValueRenderer";
import SpecialEntryRenderer, { SPECIAL_ENTRY_TITLES } from "./SpecialEntryRenderer";

export { getFieldsRequiringAttentionCount, plantsToNoCountRows } from "../utils/detailUtils";

export type SharedDetailsProps = {
  step: FormStepWithValidation;
  formValues: Dictionary<unknown>;
  entityName:
    | "projects"
    | "sites"
    | "project-reports"
    | "site-reports"
    | "nursery-reports"
    | "srp-reports"
    | "disturbance-reports"
    | "financial-reports";
  entityUUID: string;
  entityStatus?: string | null;
  updateRequestStatus?: string | null;
  stepIndex: number;
  entity:
    | ProjectFullDto
    | SiteFullDto
    | ProjectReportFullDto
    | SiteReportFullDto
    | NurseryReportFullDto
    | SrpReportFullDto
    | DisturbanceReportFullDto
    | FinancialReportFullDto;
  feedbackFieldsOptions?: string[] | null;
  feedbackBaselineValues?: Dictionary<unknown>;
};

const SharedDetails: FC<SharedDetailsProps> = ({
  step,
  formValues,
  entityName,
  entityUUID,
  entityStatus,
  updateRequestStatus,
  stepIndex,
  entity,
  feedbackFieldsOptions,
  feedbackBaselineValues
}) => {
  const t = useT();
  const router = useRouter();
  const fieldsProvider = useFieldsProvider();

  const validationErrorsByField = useMemo(
    () => getValidationErrorsByField(step.validation, formValues),
    [step.validation, formValues]
  );
  const validationFieldsRequiringAttention = countValidationErrors(validationErrorsByField);

  const feedbackFieldsRequiringAttention =
    feedbackBaselineValues != null
      ? countUnresolvedFeedbackInStep(
          fieldsProvider,
          step.id,
          feedbackFieldsOptions,
          formValues,
          feedbackBaselineValues
        )
      : countFeedbackInStep(fieldsProvider, step.id, feedbackFieldsOptions);
  const hasStepFeedback = feedbackFieldsRequiringAttention > 0;
  const fieldsRequiringAttention = hasStepFeedback
    ? Math.max(validationFieldsRequiringAttention, feedbackFieldsRequiringAttention)
    : validationFieldsRequiringAttention;
  const isValid = step.validation.isValidSync(formValues);
  const started = isStepStarted(fieldsProvider, step.id, formValues);
  const accordionHeaderStatus = !isValid || hasStepFeedback ? "error" : started ? "complete" : undefined;
  const entries = useGetFormEntries({
    stepId: step.id,
    values: formValues,
    nullText: EMPTY_ANSWER_TEXT,
    entity: { entityName, entityUUID },
    type: entityName
  });

  const { handleEdit, EditModals } = useGetEditEntityHandler({
    entityName,
    entityUUID,
    entityStatus: entityStatus ?? "draft",
    updateRequestStatus: updateRequestStatus!,
    feedback: entity.feedback,
    reportOwner:
      entityName === "financial-reports" && "organisationUuid" in entity
        ? { uuid: entity.organisationUuid, name: entity.organisationName }
        : null,
    useInformationRequiredModal: true
  });

  const reportEntityType = resolveReportEntityTypeFromEntityName(entityName as EntityName);
  const accordionLabel = step.title?.trim() ?? "";

  const navigateToEdit = (targetStepId: string) => {
    if (isEntityReport(entityName as EntityName) || isEntityAwaitingApproval(entityStatus, updateRequestStatus)) {
      handleEdit(targetStepId);
    } else {
      router.push(
        `/entity/${pluralEntityName(entityName)}/edit/${entityUUID}?${STEP_QUERY_PARAM}=${encodeURIComponent(
          targetStepId
        )}`
      );
    }
  };

  const handleAccordionOpenChange = (open: boolean) => {
    if (!open || reportEntityType == null || accordionLabel === "") return;

    trackReportOverviewAccordionExpanded({
      entityType: reportEntityType,
      entityId: entityUUID,
      accordionLabel
    });
  };

  return entries.length === 0 ? null : (
    <>
      {EditModals}
      <Accordion
        key={step.id}
        onOpenChange={handleAccordionOpenChange}
        header={
          <AccordionHeader
            title={step.title ?? ""}
            status={accordionHeaderStatus}
            badge={
              fieldsRequiringAttention > 0
                ? t("{count} requires attention", { count: fieldsRequiringAttention })
                : undefined
            }
          />
        }
        actions={
          <Button
            variant="secondary"
            size="small"
            leftIcon={started ? <EditIcon boxSize={4} /> : undefined}
            onClick={() => navigateToEdit(step.id)}
          >
            {started ? t("Edit") : t("Add")}
          </Button>
        }
      >
        <Flex flexDirection="column" gap={3}>
          {entries.map((entry, index) => {
            const projectStageSection = stepIndex === 0 && index === 0 && entityName === "projects" && (
              <Flex direction="column" gap={1}>
                <Text textStyle="300-bold" color="primary.900">
                  {t("Project Stage")}:
                </Text>
                {"plantingStatus" in entity && entity.plantingStatus !== null ? (
                  <>
                    <div className="flex items-center gap-2">
                      <ProgressTag state={getPlantingStatus(entity.plantingStatus)} />
                      {(entity.plantingStatus === "replacement-planting" ||
                        entity.plantingStatus === "no-restoration-expected") && (
                        <>
                          <ArrowForwardIcon boxSize={4} color="neutral.900" />
                          <Text textStyle="400" color="neutral.900">
                            {t(PLANTING_STATUS_MAP[entity.plantingStatus!])}
                          </Text>
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  "-"
                )}
              </Flex>
            );

            const valueEmpty = isEmpty(entry.value) || entry.value === EMPTY_ANSWER_TEXT;
            const content =
              (SPECIAL_ENTRY_TITLES.has(entry.title ?? "") || entry.inputType === "file") && !valueEmpty ? (
                <SpecialEntryRenderer entry={entry} entityName={entityName} entityUUID={entityUUID} />
              ) : (
                <EntryDefaultValueRenderer entry={entry} />
              );

            return (
              <Fragment key={`${step.id}-${entry.title}-${index}`}>
                <Flex direction="column" gap={1}>
                  <Text className="flex items-center gap-1 leading-normal" textStyle="300-bold" color="primary.900">
                    {t(entry.title)}:
                  </Text>
                  {content}
                </Flex>
                {projectStageSection}
              </Fragment>
            );
          })}
        </Flex>
      </Accordion>
    </>
  );
};

export default SharedDetails;
