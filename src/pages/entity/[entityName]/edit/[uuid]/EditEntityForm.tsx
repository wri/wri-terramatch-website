import { useT } from "@transifex/react";
import { Dictionary } from "lodash";
import { useRouter } from "next/router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { formatDateForEnGb } from "@/admin/apiProvider/utils/entryFormat";
import WizardForm from "@/components/extensive/WizardForm";
import LoadingContainer from "@/components/generic/Loading/LoadingContainer";
import { EntityFullDto, pruneEntityCache, ReportFullDto, useFullEntity } from "@/connections/Entity";
import { FormEntity } from "@/connections/Form";
import { PENDING_APPROVAL } from "@/constants/statuses";
import { CurrencyProvider } from "@/context/currency.provider";
import { ToastType, useToastContext } from "@/context/toast.provider";
import {
  DisturbanceReportFullDto,
  FinancialReportFullDto,
  SiteReportFullDto,
  SrpReportFullDto
} from "@/generated/v3/entityService/entityServiceSchemas";
import { normalizedFormData } from "@/helpers/customForms";
import { getEntityDetailPageLink, isEntityReport } from "@/helpers/entity";
import { shouldDeferReportValidation } from "@/helpers/formValidation";
import { useRequestComplete } from "@/hooks/useConnectionUpdate";
import { useEntityFormSetup } from "@/hooks/useEntityFormSetup";
import { useFormUpdate } from "@/hooks/useFormUpdate";
import { useOnUnmount } from "@/hooks/useOnMount";
import { useProjectOrgFormData } from "@/hooks/useProjectOrgFormData";
import { useReportingWindow } from "@/hooks/useReportingWindow";
import { withReportOrigin } from "@/pages/reports/reportIndex.utils";
import { showToast } from "@/redesignComponents/status/Toast/showToast";
import ApiSlice from "@/store/apiSlice";
import { EntityName } from "@/types/common";
import {
  PAGE_CONTEXT_NURSERY_EDIT,
  PAGE_CONTEXT_PROJECT_EDIT,
  PAGE_CONTEXT_REPORT_EDIT,
  PAGE_CONTEXT_SITE_EDIT,
  PageContext
} from "@/utils/analytics/pageContext";
import {
  getAnalyticsUserRole,
  getReportFormContext,
  isReportReopened,
  resolveReportEntityTypeFromEntityName,
  trackReportAnalyticsEvent
} from "@/utils/analytics/reportAnalytics";
import Log from "@/utils/log";

interface EditEntityFormProps {
  entityName: EntityName;
  entityUUID: string;
}

const ENTITY_EDIT_PAGE_CONTEXTS: Partial<Record<EntityName, PageContext>> = {
  nurseries: PAGE_CONTEXT_NURSERY_EDIT,
  projects: PAGE_CONTEXT_PROJECT_EDIT,
  sites: PAGE_CONTEXT_SITE_EDIT
};

type TaskReport = Exclude<ReportFullDto, DisturbanceReportFullDto | FinancialReportFullDto>;
const isTaskReport = (formEntityName: FormEntity, entity: EntityFullDto): entity is TaskReport => {
  if (!formEntityName.includes("Report")) return false;
  if (formEntityName === "disturbanceReports" || formEntityName === "financialReports") return false;
  return true;
};

const EditEntityForm = ({ entityName, entityUUID }: EditEntityFormProps) => {
  const t = useT();
  const router = useRouter();
  // Returning to the entity keeps the report origin (from / profile / origin), so its breadcrumbs stay correct.
  const entityDetailHref = withReportOrigin(getEntityDetailPageLink(entityName, entityUUID), router.query);
  const { openToast } = useToastContext();
  const loadFailureHandled = useRef(false);
  const reportOpenTracked = useRef(false);
  const pendingApprovalRedirected = useRef(false);
  /** Only navigate to /confirm after an explicit Submit, not any future entity PATCH. */
  const pendingSubmissionConfirmationRef = useRef(false);
  const {
    model,
    formData,
    framework,
    feedbackFields,
    fieldsProvider,
    defaultValues,
    feedbackBaselineValues,
    isFormLoading: isLoading,
    providerLoaded,
    isReady,
    loadFailure,
    formLoadFailure
  } = useEntityFormSetup(entityName, entityUUID);

  const [
    entityLoaded,
    { data: entity, update: updateEntity, isUpdating: isSubmitting, updateFailure: submissionFailure }
  ] = useFullEntity(model.model, model.uuid);
  const { updateEntityAnswers, entityAnswersUpdating, entityAnswersUpdateFailure } = useFormUpdate(
    model.model,
    entityUUID
  );
  const { isLoading: orgLoading, orgDetails, projectDetails } = useProjectOrgFormData(entityName, entity);

  // When we unmount, clear the cache of the base entity so it gets fetched again when needed.
  useOnUnmount(() => {
    pruneEntityCache(model.model, entityUUID);
    if (entity != null && isTaskReport(model.model, entity) && entity.taskUuid != null) {
      ApiSlice.pruneCache("tasks", [entity.taskUuid]);
    }
    ApiSlice.pruneCache("treeSpecies");
    ApiSlice.pruneCache("seedings");
    ApiSlice.pruneCache("trackings");
    ApiSlice.pruneCache("media");
    ApiSlice.pruneCache("treeReportCounts");
    ApiSlice.pruneCache("invasives");
  });

  const isReport = isEntityReport(entityName);

  const isClosedForEditing = entity?.status === PENDING_APPROVAL;

  const onChange = useCallback(
    (data: Dictionary<any>) => {
      if (entity?.status === PENDING_APPROVAL) return;
      updateEntityAnswers({ answers: normalizedFormData(data, fieldsProvider) });
    },
    [entity?.status, fieldsProvider, updateEntityAnswers]
  );

  // Submitting only changes the status, so the latest answers are saved first. The debounced autosave may still be
  // waiting, or may have been skipped while the form showed validation errors. If the save fails, the submission is
  // cancelled so the user keeps their edits.
  const [submitRequested, setSubmitRequested] = useState(false);
  useEffect(() => {
    if (!submitRequested || entityAnswersUpdating) return;

    setSubmitRequested(false);
    if (entityAnswersUpdateFailure != null) {
      openToast(t("Submission failed"), ToastType.ERROR);
      return;
    }
    pendingSubmissionConfirmationRef.current = true;
    pendingApprovalRedirected.current = true;
    updateEntity({ status: "pending-approval" });
    ApiSlice.pruneCache("actions");
  }, [entityAnswersUpdateFailure, entityAnswersUpdating, openToast, submitRequested, t, updateEntity]);

  const submitEntity = useCallback(
    (data: Dictionary<unknown>) => {
      if (entity?.status === PENDING_APPROVAL) return;
      onChange(data);
      setSubmitRequested(true);
    },
    [entity?.status, onChange]
  );

  useRequestComplete(
    isSubmitting,
    submissionFailure,
    useCallback(
      failure => {
        if (!pendingSubmissionConfirmationRef.current) return;
        if (failure == null) {
          router.replace(`/entity/${entityName}/edit/${entityUUID}/confirm`);
          return;
        }
        pendingSubmissionConfirmationRef.current = false;
        pendingApprovalRedirected.current = false;
        Log.error("Request failed: Submission failed", failure);
        openToast(t("Submission failed"), ToastType.ERROR);
      },
      [entityName, entityUUID, openToast, router, t]
    )
  );

  const reportingWindow = useReportingWindow(framework, (entity as ReportFullDto)?.dueAt ?? undefined);
  const disturbanceReportDate =
    (entity as DisturbanceReportFullDto)?.entries?.find(({ name }) => name === "disturbance-start-date")?.value ?? null;
  const formTitle =
    entityName === "site-reports"
      ? t("{siteName} Site Report", { siteName: (entity as SiteReportFullDto)?.siteName })
      : entityName === "financial-reports"
      ? t("{orgName} Financial Report", { orgName: entity?.organisationName })
      : entityName === "disturbance-reports"
      ? `${t("Disturbance Report")} ${formatDateForEnGb(disturbanceReportDate)}`
      : entityName === "srp-reports"
      ? t("{projectName} Socio-Economic Report", { projectName: (entity as SrpReportFullDto)?.projectName })
      : `${formData?.formTitle} ${isReport ? reportingWindow : ""}`;
  const formSubtitle =
    entityName === "site-reports" ? t("Reporting Period: {reportingWindow}", { reportingWindow }) : undefined;

  const initialStepProps = useMemo(() => {
    if (providerLoaded && feedbackFields != null) {
      for (const [stepIndex, stepId] of fieldsProvider.stepIds().entries()) {
        for (const fieldId of fieldsProvider.fieldNames(stepId)) {
          if (fieldsProvider.feedbackRequired(fieldId)) {
            return { initialStepIndex: stepIndex, disableInitialAutoProgress: true };
          }
          // Also check conditional children — fieldNames() excludes them.
          if (fieldsProvider.childNames(fieldId).some(childId => fieldsProvider.feedbackRequired(childId))) {
            return { initialStepIndex: stepIndex, disableInitialAutoProgress: true };
          }
        }
      }
    }

    if (entity?.status === "approved") {
      return { initialStepIndex: fieldsProvider.stepIds().length, disableInitialAutoProgress: true };
    }

    return { initialStepIndex: 0, disableInitialAutoProgress: false };
  }, [entity?.status, feedbackFields, fieldsProvider, providerLoaded]);

  const hasLoadFailure = loadFailure != null || formLoadFailure != null;

  useEffect(() => {
    if (!entityLoaded || entity == null || entity.status === PENDING_APPROVAL || !isReport || reportOpenTracked.current)
      return;

    const reportEntityType = resolveReportEntityTypeFromEntityName(entityName);
    if (reportEntityType == null) return;

    reportOpenTracked.current = true;
    const analyticsContext = {
      entityType: reportEntityType,
      entityId: entityUUID,
      userRole: getAnalyticsUserRole(),
      page_context: PAGE_CONTEXT_REPORT_EDIT,
      ...getReportFormContext(entity)
    };

    trackReportAnalyticsEvent("report_opened", analyticsContext);

    if (isReportReopened(entity)) {
      trackReportAnalyticsEvent("report_reopened", analyticsContext);
    }
  }, [entity, entityLoaded, entityName, entityUUID, isReport]);

  useEffect(() => {
    if (!hasLoadFailure || loadFailureHandled.current) return;
    loadFailureHandled.current = true;
    Log.error("Form data load failed", { loadFailure, formLoadFailure });
    openToast(t("We couldn't load this form."), ToastType.ERROR);
    router.replace("/home");
  }, [formLoadFailure, hasLoadFailure, loadFailure, openToast, router, t]);

  useEffect(() => {
    if (!entityLoaded || entity == null || entity.status !== PENDING_APPROVAL || pendingApprovalRedirected.current) {
      return;
    }
    pendingApprovalRedirected.current = true;
    openToast(t("This entity is under review and is closed for editing."), ToastType.ERROR);
    router.replace(entityDetailHref);
  }, [entity, entityDetailHref, entityLoaded, entityName, entityUUID, openToast, router, t]);

  if (hasLoadFailure || (isClosedForEditing && !pendingApprovalRedirected.current)) return null;

  return (
    <LoadingContainer loading={isLoading || !isReady || orgLoading || !entityLoaded}>
      <CurrencyProvider>
        {isReady && feedbackBaselineValues != null && (
          <WizardForm
            framework={framework}
            models={model}
            fieldsProvider={fieldsProvider}
            orgDetails={orgDetails}
            projectDetails={projectDetails}
            onBackFirstStep={router.back}
            onCloseForm={() => router.push("/home")}
            onChange={onChange}
            formStatus={entityAnswersUpdating ? "saving" : "saved"}
            onSubmit={submitEntity}
            submitButtonDisable={isSubmitting || submitRequested}
            defaultValues={defaultValues}
            feedbackBaselineValues={feedbackBaselineValues}
            title={formTitle}
            subtitle={formSubtitle}
            summaryOptions={{
              title: t("Review Details"),
              downloadButtonText: t("Download")
            }}
            roundedCorners
            saveAndCloseModal={{
              onConfirm() {
                showToast({
                  label: t("Draft saved"),
                  type: "success",
                  placement: "bottom",
                  duration: 5000
                });
                router.push(entityDetailHref);
              }
            }}
            {...initialStepProps}
            cancelEditForm={() => router.push(entityDetailHref)}
            redirectEntityPage={entityDetailHref}
            entity={entity}
            deferValidation={shouldDeferReportValidation(entityName, entity?.status)}
            pageContext={isReport ? PAGE_CONTEXT_REPORT_EDIT : ENTITY_EDIT_PAGE_CONTEXTS[entityName]}
          />
        )}
      </CurrencyProvider>
    </LoadingContainer>
  );
};

export default EditEntityForm;
