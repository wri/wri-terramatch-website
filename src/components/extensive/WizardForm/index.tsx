import { Box, Flex } from "@chakra-ui/react";
import { yupResolver } from "@hookform/resolvers/yup";
import { useT } from "@transifex/react";
import classNames from "classnames";
import { cloneDeep, Dictionary } from "lodash";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FieldErrors, useForm, UseFormProps, UseFormReturn } from "react-hook-form";
import { twMerge } from "tailwind-merge";

import Tabs, { TabItem } from "@/components/elements/Tabs/Default/Tabs";
import { FormStep } from "@/components/extensive/WizardForm/FormStep";
import SectionFeedbackBanner from "@/components/extensive/WizardForm/SectionFeedbackBanner";
import { useFormNavigation } from "@/components/extensive/WizardForm/useFormNavigation";
import { useFormSectionAnalytics } from "@/components/extensive/WizardForm/useFormSectionAnalytics";
import { useFormStepsWithValidation } from "@/components/extensive/WizardForm/useFormStepsWithValidation";
import { useReportAnalytics } from "@/components/extensive/WizardForm/useReportAnalytics";
import { useStepErrorVisibility } from "@/components/extensive/WizardForm/useStepErrorVisibility";
import FrameworkProvider, { ALL_TF, Framework, toFramework } from "@/context/framework.provider";
import { useModalContext } from "@/context/modal.provider";
import WizardFormProvider, {
  FormFieldsProvider,
  FormModelsDefinition,
  OrgFormDetails,
  ProjectFormDetails
} from "@/context/wizardForm.provider";
import { DisturbanceReportFullDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { isFormStepStarted } from "@/helpers/customForms";
import { entityLinkHeaderMap, mapEntityTitle, mapStatusToTagState } from "@/helpers/entityFormLinkHeader";
import { useDebounce } from "@/hooks/useDebounce";
import { useDownloadFormAnswers } from "@/hooks/useDownloadFormAnswers";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useOnMount } from "@/hooks/useOnMount";
import { useReportingWindow } from "@/hooks/useReportingWindow";
import { SuffixButtonConfig } from "@/pages/project/[uuid]/index.page";
import { disturbanceReportTitle } from "@/pages/reports/disturbance-report/[uuid]/index.page";
import { getReportsIndexHrefFromQuery, getReportsIndexUrl } from "@/pages/reports/reportIndex.utils";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import PageHeader from "@/redesignComponents/content/headers/PageHeaders/PageHeader";
import { NurseryIcon, OrganizationIcon, ReportsIcon, SiteIcon } from "@/redesignComponents/foundations/Icons";
import { ProjectIcon } from "@/redesignComponents/foundations/Icons/NavigationSections/ProjectIcon";
import NextLinkAdapter from "@/redesignComponents/navigation/Breadcrumbs/NextLinkAdapter";
import ToolbarObject from "@/redesignComponents/navigation/Toolbar/ToolbarObject";
import { useRouter } from "@/router/useRouter";
import { PageContext } from "@/utils/analytics/pageContext";
import { toArray } from "@/utils/array";
import Log from "@/utils/log";

import { ModalId } from "../Modal/ModalConst";
import { hasUnresolvedFeedbackInStep } from "./feedbackUtils";
import { FormFooter } from "./FormFooter";
import { FormSummaryOptions } from "./FormSummary";
import SaveAndCloseModal, { SaveAndCloseModalProps } from "./modals/SaveAndCloseModal";
import SummaryItem from "./SummaryItem";
import { useHotjarAboveStickyFooter } from "./useHotjarAboveStickyFooter";
import { getFormHeaderLabel } from "./utils";

export type WizardFormEntity = {
  siteUuid?: string | null;
  uuid?: string | null;
  frameworkKey?: string | null;
  analyticsFrameworkKey?: string | null;
  cohort?: string | null;
  dueAt?: string | null;
  status?: string | null;
  title?: string | null;
  name?: string | null;
  organisationName?: string | null;
  organisationUuid?: string | null;
  fundingProgrammeName?: string | null;
  projectName?: string | null;
  projectUuid?: string | null;
  projectReportUuid?: string | null;
  taskUuid?: string | null;
  siteName?: string | null;
  nurseryName?: string | null;
  nurseryUuid?: string | null;
  feedback?: string | null;
  feedbackFields?: string[] | null;
};

export interface WizardFormProps {
  fieldsProvider: FormFieldsProvider;
  models: FormModelsDefinition;
  orgDetails?: OrgFormDetails;
  projectDetails?: ProjectFormDetails;

  framework: Framework;

  defaultValues?: any;
  feedbackBaselineValues?: Dictionary<unknown>;
  onStepChange?: (values: any) => void;
  onChange?: (values: Dictionary<any>, isCloseAndSave?: boolean) => void;
  onSubmit?: (values: any) => void;
  onBackFirstStep: () => void;
  onCloseForm?: () => void;

  formStatus?: "saving" | "saved";
  title?: string;
  subtitle?: string;
  summaryOptions?: FormSummaryOptions & {
    downloadButtonText?: string;
    /** Replaces the default answers CSV download of the footer and review step Download buttons. */
    onDownload?: () => void;
    /** Replaces the review step's Submit button with Save and Exit. */
    hideSubmitButton?: boolean;
  };

  header?: {
    hide?: boolean;
    hideStatus?: boolean;
  };

  // Footer
  nextButtonText?: string;
  submitButtonText?: string;
  submitButtonDisable?: boolean;
  backButtonText?: string;
  hideBackButton?: boolean;
  hideSaveAndCloseButton?: boolean;

  saveAndCloseModal?: Omit<SaveAndCloseModalProps, "shouldHideWarning" | "models">;
  /** If provided, Save and Exit calls this with the current values instead of showing the Save and Exit modal. */
  onSaveAndExit?: (values: Dictionary<unknown>) => void;

  disableAutoProgress?: boolean;
  disableInitialAutoProgress?: boolean;

  initialStepIndex?: number;
  roundedCorners?: boolean;
  className?: string;
  cancelEditForm?: () => void;
  onCancel?: () => void;
  redirectEntityPage?: string;

  adminListPath?: string;
  entity?: WizardFormEntity;
  /** UUID of the submission being edited, for flows (e.g. applications) that save answers to a submission. */
  submissionUuid?: string;

  /** When true, step errors and field validation messages are hidden until the user submits a step or reopens the form. */
  deferValidation?: boolean;

  /** When true (create forms), a step's errors are hidden until the user has visited it or reached the review step. */
  hideErrorsUntilVisited?: boolean;

  optionalSteps?: boolean;
  /** The GA4 page_context of the page, sent with breadcrumb clicks. */
  pageContext?: PageContext;
}

function WizardForm(props: WizardFormProps) {
  const { entity } = props;
  const t = useT();
  const modal = useModalContext();
  const { selectedStepIndex, setSelectedStepIndex } = useFormNavigation(props.fieldsProvider);
  const steps = useFormStepsWithValidation(props.fieldsProvider, props.framework);
  const selectedSection = selectedStepIndex < 0 ? undefined : steps[selectedStepIndex];
  const isAdmin = useIsAdmin();
  const router = useRouter();
  const reportingWindow = useReportingWindow(toFramework(entity?.frameworkKey), entity?.dueAt!);
  const taskTitle = t("Reporting Task {window}", { window: reportingWindow });

  const [showValidationErrors, setShowValidationErrors] = useState(!(props.deferValidation ?? false));
  const stepIds = useMemo(() => steps.map(({ id }) => id), [steps]);
  const canShowStepErrors = useStepErrorVisibility(stepIds, selectedStepIndex, props.hideErrorsUntilVisited ?? false);
  const showSelectedStepErrors =
    showValidationErrors && (selectedSection == null || canShowStepErrors(selectedSection.id));

  useHotjarAboveStickyFooter();

  const models = useMemo(() => toArray(props.models), [props.models]);
  const isSubmissionModel = models.length > 1;

  const shouldHideWarning = useMemo(
    () =>
      models.length === 1 && models[0].model === "organisations" && router.pathname.includes("/organization/create"),
    [models, router.pathname]
  );

  const formHook: UseFormReturn = useForm(
    useMemo(
      (): UseFormProps => ({
        defaultValues: props.defaultValues,
        mode: props.deferValidation ? "onSubmit" : "onTouched",
        resolver: selectedSection?.validation == null ? undefined : yupResolver(selectedSection.validation)
      }),
      [props.defaultValues, props.deferValidation, selectedSection?.validation]
    )
  );
  const { trackSectionCompleted, trackSectionError } = useFormSectionAnalytics({
    entity,
    models,
    steps,
    selectedStepIndex,
    formHook
  });

  const lastIndex = props.summaryOptions ? steps.length : steps.length - 1;

  const initialFormValues = useRef<Record<string, unknown> | null>(null);
  if (initialFormValues.current == null) {
    const baseline = props.feedbackBaselineValues ?? props.defaultValues;
    if (baseline != null) {
      initialFormValues.current = cloneDeep(baseline);
    }
  }

  const formValues = formHook.watch();

  const formHasError = useRef(false);
  formHasError.current = showSelectedStepErrors && Object.values(formHook.formState.errors ?? {}).length > 0;

  const stepHasValidationIssues = useCallback(
    (stepId: string, validation: (typeof steps)[number]["validation"]) =>
      showValidationErrors && !validation.isValidSync(formValues),
    [formValues, showValidationErrors]
  );

  // Unlike stepHasValidationIssues, this ignores showValidationErrors: deferring error messages must not let
  // an incomplete step look complete or leave the submit button enabled.
  const stepIsIncomplete = useCallback(
    (validation: (typeof steps)[number]["validation"]) => !validation.isValidSync(formValues),
    [formValues]
  );

  const stepHasFeedbackIssues = useCallback(
    (stepId: string) =>
      hasUnresolvedFeedbackInStep(
        props.fieldsProvider,
        stepId,
        entity?.feedbackFields,
        formValues,
        initialFormValues.current!
      ),
    [entity?.feedbackFields, formValues, props.fieldsProvider]
  );

  const stepHasIssues = useCallback(
    (stepId: string, validation: (typeof steps)[number]["validation"]) =>
      stepHasValidationIssues(stepId, validation) || stepHasFeedbackIssues(stepId),
    [stepHasFeedbackIssues, stepHasValidationIssues]
  );

  const reportAnalytics = useReportAnalytics({
    entity,
    models: models,
    steps,
    selectedStepIndex,
    fieldsProvider: props.fieldsProvider,
    entityId: models[0]?.uuid ?? entity?.uuid,
    feedbackFields: entity?.feedbackFields,
    initialValues: initialFormValues.current!,
    stepHasIssues
  });

  const hasValidationErrorInAnyStep =
    props.optionalSteps !== true && steps.some(({ validation }) => stepIsIncomplete(validation));

  Log.debug("Form Values", formValues);
  Log.debug("Form Errors", formHook.formState.errors);

  const { onChange } = props;
  const _onChange = useDebounce(
    useCallback(() => {
      if (!formHasError.current) onChange?.(formHook.getValues());
    }, [formHook, onChange]),
    // Send an update to the server at most once per second
    1000
  );

  const goToNextStep = useCallback(
    (data: Dictionary<unknown>) => {
      if (!props.disableAutoProgress) {
        // Disable auto step progress if disableAutoProgress was passed
        setSelectedStepIndex(n => n + 1);
      }
      let values = formHook.getValues();
      values = { ...values };
      props.onChange?.(values, true);
      props.onStepChange?.(data);
      formHook.reset(values);
      formHook.clearErrors();
    },
    [formHook, props, setSelectedStepIndex]
  );

  const onSubmitStep = useCallback(
    (data: any) => {
      trackSectionCompleted(selectedStepIndex);

      if (selectedStepIndex < lastIndex) {
        // Step changes through 0 - last step
        goToNextStep(data);
      } else {
        // Step changes on last step
        if (props.onSubmit == null) return props.onStepChange?.(data);
        reportAnalytics.trackReportSubmitted();
        props.onSubmit(data);
      }
    },
    [goToNextStep, lastIndex, props, reportAnalytics, selectedStepIndex, trackSectionCompleted]
  );

  const onSubmitStepError = useCallback(
    (errors: FieldErrors) => {
      setShowValidationErrors(true);
      trackSectionError(selectedStepIndex, errors);
      // An incomplete step doesn't block moving forward (the step tabs don't either); only the
      // final submission requires every step to be complete.
      if (selectedStepIndex < lastIndex) goToNextStep(formHook.getValues());
    },
    [formHook, goToNextStep, lastIndex, selectedStepIndex, trackSectionError]
  );

  const onClickSaveAndClose = useCallback(() => {
    reportAnalytics.trackReportSaveExited();

    let values = formHook.getValues();
    values = { ...values };

    props.onChange?.(values, true);
    formHook.reset(values);
    if (props.onSaveAndExit != null) {
      props.onSaveAndExit(values);
      return;
    }

    modal.openModal(
      ModalId.SAVE_AND_CLOSE_MODAL,
      <SaveAndCloseModal
        shouldHideWarning={shouldHideWarning}
        {...props.saveAndCloseModal}
        onConfirm={props.saveAndCloseModal?.onConfirm || props.onCloseForm || props.onBackFirstStep}
        models={models}
      />
    );
  }, [formHook, modal, props, reportAnalytics, models, shouldHideWarning]);

  const onClickSaveAndExit = useCallback(() => {
    if (isAdmin) {
      reportAnalytics.trackReportSaveExited();

      let values = formHook.getValues();
      values = { ...values };

      props.onChange?.(values, true);
      formHook.reset(values);
      props.onSubmit?.(values);
      return;
    }
    console.log("onClickSaveAndExit");
    onClickSaveAndClose();
  }, [formHook, isAdmin, onClickSaveAndClose, props, reportAnalytics]);

  const onClickSaveChanges = useCallback(() => {
    if (isAdmin) {
      reportAnalytics.trackReportSaveExited();
      formHook.handleSubmit(onSubmitStep)();
      return;
    }
    onClickSaveAndClose();
  }, [onClickSaveAndClose, isAdmin, formHook, onSubmitStep, reportAnalytics]);

  const downloadFormAnswers = useDownloadFormAnswers({
    fieldsProvider: props.fieldsProvider,
    formHook
  });
  const handleDownloadAnswers = props.summaryOptions?.onDownload ?? downloadFormAnswers;

  useOnMount(() => {
    // We linked directly to a step; stay on that step.
    if (selectedStepIndex >= 0) return;

    if (!showValidationErrors || props.disableAutoProgress || props.disableInitialAutoProgress) {
      // We don't auto progress, so either use the initial step or default to 0;
      setSelectedStepIndex(props.initialStepIndex ?? 0);
      return;
    }

    // Find the first invalid step or go straight to the last step.
    const stepIndex = steps.findIndex(({ validation }) => !validation.isValidSync(props.defaultValues));
    setSelectedStepIndex(stepIndex < 0 ? lastIndex : stepIndex);
  });

  useLayoutEffect(() => {
    document.getElementById("step")?.scrollTo({ top: 0 });
  }, [selectedStepIndex]);

  // Surface the opened step's required-field errors right away instead of waiting for each field to be touched.
  // Runs after FormStep clears the previous step's errors (child effects run first).
  useEffect(() => {
    if (showSelectedStepErrors && selectedSection != null) void formHook.trigger();
  }, [formHook, selectedSection, showSelectedStepErrors]);

  const isEntityApproved = entity?.status == "approved";
  const renderStep = useCallback(
    (stepId: string, index: number) => (
      <div
        className={classNames("h-full overflow-auto pr-[12px]", {
          "h-[calc(100vh-354px)] md:h-[calc(100vh-355px)] lg:h-[calc(100vh-355px)]": isAdmin
        })}
      >
        {reportAnalytics.isTrackingEnabled && (
          <SectionFeedbackBanner
            sectionName={reportAnalytics.getSectionNameForIndex(index)}
            stepId={stepId}
            feedback={entity?.feedback}
            isVisible={reportAnalytics.hasFeedbackBannerInCurrentStep(stepId)}
            onDisplayed={reportAnalytics.trackFeedbackBannerDisplayed}
          />
        )}
        <FormStep id="step" stepId={stepId} formHook={formHook} onChange={_onChange} />
        <FormFooter
          className={classNames(
            "absolute right-0 left-0 z-20 shadow-[0_-2px_6px_-1px_rgba(0,0,0,0.10)]",
            isAdmin ? "bottom-0" : "bottom-[0px]"
          )}
          cancelButtonProps={props.onCancel == null ? undefined : { children: t("Cancel"), onClick: props.onCancel }}
          primaryButtonProps={{
            children: t(`${selectedStepIndex === lastIndex ? "Submit" : "Next"}`),
            disabled: hasValidationErrorInAnyStep && selectedStepIndex === lastIndex,
            onClick: formHook.handleSubmit(onSubmitStep, onSubmitStepError)
          }}
          secondaryButtonProps={
            !isSubmissionModel
              ? {
                  children: t("Save and Exit"),
                  onClick: () => {
                    if (isAdmin) {
                      reportAnalytics.trackReportSaveExited();
                      formHook.handleSubmit(onSubmitStep, onSubmitStepError);
                      props.onSubmit?.(formHook.getValues());
                    } else {
                      onClickSaveAndClose();
                    }
                  }
                }
              : {
                  children: t("Save and Exit"),
                  onClick: onClickSaveAndClose
                }
          }
          tertiaryButtonProps={{
            children: t("Download"),
            onClick: handleDownloadAnswers
          }}
        />
      </div>
    ),
    [
      isAdmin,
      t,
      reportAnalytics,
      entity?.feedback,
      formHook,
      _onChange,
      selectedStepIndex,
      lastIndex,
      hasValidationErrorInAnyStep,
      onSubmitStep,
      onSubmitStepError,
      isSubmissionModel,
      handleDownloadAnswers,
      props,
      onClickSaveAndClose
    ]
  );

  const getStepTabState = useCallback(
    (stepId: string, validation: (typeof steps)[number]["validation"]): TabItem["state"] => {
      if (props.optionalSteps === true) {
        return isFormStepStarted(props.fieldsProvider, stepId, formValues) ? "complete" : "unstarted";
      }
      if (stepHasFeedbackIssues(stepId)) return "error";
      if (stepIsIncomplete(validation)) return canShowStepErrors(stepId) ? "error" : "unstarted";
      return "complete";
    },
    [canShowStepErrors, formValues, props.fieldsProvider, props.optionalSteps, stepHasFeedbackIssues, stepIsIncomplete]
  );

  const stepTabItems = useMemo(
    (): TabItem[] =>
      steps.map(({ id, title, validation }, index) => ({
        title: t(`{title}`, { title }),
        state: getStepTabState(id, validation),
        renderBody: () => renderStep(id, index)
      })),
    [getStepTabState, renderStep, steps, t]
  );

  const summaryItem = useMemo(
    (): TabItem => ({
      title: t(`{title}`, { title: props.summaryOptions?.title }),
      renderBody: () => {
        const submitButtonDisable =
          props.submitButtonDisable ||
          (props.optionalSteps !== true && steps.some(({ validation }) => stepIsIncomplete(validation)));
        return (
          <SummaryItem
            title={props.summaryOptions?.title!}
            subtitle={props.summaryOptions?.subtitle}
            formHook={formHook}
            downloadButtonText={props.summaryOptions?.downloadButtonText}
            onDownload={props.summaryOptions?.onDownload}
            setSelectedStepIndex={setSelectedStepIndex}
            onSubmitStep={onSubmitStep}
            submitButtonDisable={submitButtonDisable}
            submitButtonText={props.submitButtonText}
            onCancel={props.onCancel}
            hideSubmitButton={props.summaryOptions?.hideSubmitButton}
            models={models}
            enableSaveChangesButton={isEntityApproved}
            saveChanges={() => onClickSaveChanges()}
            onSaveAndExit={onClickSaveAndExit}
            feedback={entity?.feedback}
            feedbackFields={entity?.feedbackFields}
            initialValues={initialFormValues.current!}
            reportSummaryAnalytics={
              reportAnalytics.isTrackingEnabled
                ? {
                    onFeedbackBannerDisplayed: reportAnalytics.trackFeedbackBannerDisplayed,
                    onAccordionExpanded: reportAnalytics.trackAccordionExpanded
                  }
                : undefined
            }
          />
        );
      }
    }),
    [
      t,
      props.summaryOptions?.title,
      props.summaryOptions?.subtitle,
      props.summaryOptions?.downloadButtonText,
      props.summaryOptions?.onDownload,
      props.summaryOptions?.hideSubmitButton,
      props.submitButtonDisable,
      props.submitButtonText,
      props.onCancel,
      props.optionalSteps,
      models,
      steps,
      formHook,
      setSelectedStepIndex,
      onSubmitStep,
      isEntityApproved,
      onClickSaveChanges,
      onClickSaveAndExit,
      entity?.feedback,
      entity?.feedbackFields,
      stepIsIncomplete,
      reportAnalytics
    ]
  );

  const tabItems: TabItem[] = props.summaryOptions == null ? stepTabItems : [...stepTabItems, summaryItem];

  const orgDetails = useMemo(
    (): OrgFormDetails => ({ title: props.title, ...props.orgDetails }),
    [props.orgDetails, props.title]
  );

  const linkHeaderMap = useMemo(() => {
    if (isSubmissionModel) {
      return [
        ...(entity
          ? [
              {
                label: `${entity?.organisationName} - ${entity?.fundingProgrammeName}`,
                link: props.redirectEntityPage ?? "/my-projects"
              }
            ]
          : []),
        { label: t("Edit"), link: `/form/submission/${entity?.uuid ?? ""}` }
      ];
    } else if (models[0]?.model === "organisations") {
      return props.redirectEntityPage == null
        ? [{ label: t("Edit"), link: `/organization/create?uuid=${entity?.uuid ?? ""}` }]
        : [
            {
              label: t("Organization"),
              link: props.redirectEntityPage,
              icon: <OrganizationIcon className="!text-theme-primary-900" />
            },
            { label: t("Edit"), link: `/organization/${entity?.uuid ?? ""}/edit` }
          ];
    } else if (models.length > 0) {
      return entityLinkHeaderMap({
        isAdmin,
        model: models[0].model,
        uuid: models[0].uuid ?? props?.entity?.uuid,
        redirectEntityPage: props.redirectEntityPage,
        adminListPath: props.adminListPath,
        entity: entity,
        firstLinkIcon: models[0].model.includes("Reports") ? (
          <ReportsIcon className="!text-theme-primary-900" />
        ) : models[0].model == "nurseries" ? (
          <NurseryIcon className="!text-theme-primary-900" />
        ) : models[0].model == "sites" ? (
          <SiteIcon className="!text-theme-primary-900" />
        ) : (
          <ProjectIcon className="!text-theme-primary-900" />
        ),
        t,
        from: router.query.from,
        origin: router.query.origin,
        profile: router.query.profile,
        profileUuid: router.query.profileUuid,
        taskTitle
      })[models[0].model];
    }
    return [];
  }, [
    isSubmissionModel,
    models,
    entity,
    props.redirectEntityPage,
    props?.entity?.uuid,
    props.adminListPath,
    t,
    isAdmin,
    router.query.from,
    router.query.origin,
    router.query.profile,
    router.query.profileUuid,
    taskTitle
  ]);

  const pageHeaderTitle = useMemo(() => {
    if (isSubmissionModel) {
      return entity?.organisationName != null || entity?.fundingProgrammeName != null
        ? `${entity?.organisationName ?? ""} - ${entity?.fundingProgrammeName ?? ""}`
        : t("Unnamed Application");
    } else if (models[0]?.model === "projectReports" || models[0]?.model === "srpReports") {
      return getFormHeaderLabel(entity?.projectName ?? "", taskTitle);
    } else if (models[0]?.model === "siteReports") {
      return getFormHeaderLabel(entity?.siteName ?? "", taskTitle);
    } else if (models[0]?.model === "nurseryReports") {
      return getFormHeaderLabel(entity?.nurseryName ?? "", taskTitle);
    } else if (models[0]?.model === "disturbanceReports") {
      return disturbanceReportTitle(entity as DisturbanceReportFullDto);
    } else if (models[0]?.model === "financialReports") {
      return getFormHeaderLabel(entity?.organisationName ?? "", taskTitle);
    } else {
      return mapEntityTitle(entity?.title ?? entity?.name ?? null, models[0]?.model ?? "", t);
    }
  }, [isSubmissionModel, models, t, taskTitle, entity]);

  const suffixButtons: SuffixButtonConfig[] = useMemo(() => {
    if (models[0]?.model === "siteReports") {
      return [
        { key: "site-profile", labelKey: "Site Profile" },
        { key: "project-report", labelKey: "Project Report" }
      ];
    }
    if (models[0]?.model === "nurseryReports") {
      return [
        { key: "nursery-profile", labelKey: "Nursery Profile" },
        { key: "project-report", labelKey: "Project Report" }
      ];
    } else if (models[0]?.model === "projectReports") {
      return [
        { key: "project-profile", labelKey: "Project Profile" },
        { key: "site-reports", labelKey: "Site Reports" },
        ...(ALL_TF.includes(props.framework) ? [{ key: "nursery-reports", labelKey: "Nursery Reports" }] : [])
      ];
    } else if (models[0]?.model === "srpReports") {
      return [
        { key: "project-profile", labelKey: "Project Profile" },
        { key: "project-report", labelKey: "Project Report" }
      ];
    } else if (models[0]?.model === "financialReports") {
      return [
        { key: "organisation-profile", labelKey: "Organisation Profile" },
        { key: "my-projects", labelKey: "Projects" }
      ];
    }
    return [
      { key: "project-profile", labelKey: "Project Profile" },
      { key: "site-reports", labelKey: "Site Reports" },
      ...(props.framework === Framework.TF_NON_PROFITS
        ? [{ key: "nurseries-reports", labelKey: "Nursery Reports" }]
        : [])
    ];
  }, [models, props.framework]);

  const navigateToTab = useCallback(
    (tab: string) => {
      if (tab === "project-profile") {
        router.push(`/project/${entity?.projectUuid}`, undefined, { shallow: true });
      } else if (tab === "site-profile") {
        router.push(`/site/${entity?.siteUuid}`, undefined, { shallow: true });
      } else if (tab === "nursery-profile") {
        router.push(`/nursery/${entity?.nurseryUuid}`, undefined, { shallow: true });
      } else if (tab === "organisation-profile") {
        router.push(`/organization/${entity?.organisationUuid}`, undefined, { shallow: true });
      } else if (tab === "my-projects") {
        router.push("/my-projects", undefined, { shallow: true });
      } else if (tab === "project-report") {
        router.push(`/reports/project-report/${entity?.projectReportUuid}`, undefined, { shallow: true });
      } else if (tab === "site-reports") {
        if (entity?.projectUuid != null) {
          void router.push(getReportsIndexUrl("project", entity.projectUuid, { reportType: "site-report" }));
        }
      } else if (tab === "nursery-reports" || tab === "nurseries-reports") {
        if (entity?.projectUuid != null) {
          void router.push(getReportsIndexUrl("project", entity.projectUuid, { reportType: "nursery-report" }));
        }
      } else {
        const reportsIndexHref = getReportsIndexHrefFromQuery(router.query.from);
        if (reportsIndexHref != null) {
          router.push(reportsIndexHref, undefined, { shallow: true });
          return;
        }
        if (entity?.projectUuid != null) {
          router.push(getReportsIndexUrl("project", entity.projectUuid), undefined, { shallow: true });
        }
      }
    },
    [router, entity]
  );

  const handleStepSelected = useCallback(
    (targetIndex: number) => {
      if (targetIndex !== selectedStepIndex) {
        reportAnalytics.trackFormNavClicked(targetIndex, selectedStepIndex);
      }
      setSelectedStepIndex(targetIndex);
    },
    [reportAnalytics, selectedStepIndex, setSelectedStepIndex]
  );

  return selectedStepIndex < 0 ? null : (
    <div className={classNames("relative", { "h-full": !isAdmin })}>
      <FrameworkProvider frameworkKey={props.framework}>
        <WizardFormProvider
          models={models}
          fieldsProvider={props.fieldsProvider}
          orgDetails={orgDetails}
          projectDetails={props.projectDetails}
          showValidationErrors={showSelectedStepErrors}
          submissionUuid={props.submissionUuid}
        >
          <div className={twMerge("flex h-full w-full flex-col", props.className)}>
            {entity != null && (
              <Box background={"neutral.200"} className={classNames("sticky top-0 z-20 pb-1")}>
                {!isAdmin && (
                  <ToolbarObject
                    breadcrumbs={{ links: linkHeaderMap, linkRouter: NextLinkAdapter, pageContext: props.pageContext }}
                    suffix={
                      models[0]?.model.includes("Reports") && (
                        <Flex gap={1.5} alignItems="center">
                          {suffixButtons.map((button, index) => (
                            <Flex key={button.key} alignItems="center" gap={1.5}>
                              {index > 0 && <span className="text-theme-neutral-300 text-sm">|</span>}
                              <Button
                                variant="borderless"
                                size="small"
                                className="underline underline-offset-2"
                                onClick={() => {
                                  navigateToTab(button.key);
                                }}
                              >
                                {t(button.labelKey)}
                              </Button>
                            </Flex>
                          ))}
                        </Flex>
                      )
                    }
                  />
                )}
                <div className="bg-theme-neutral-300 pt-[1px]">
                  <PageHeader
                    title={pageHeaderTitle}
                    label={
                      props.header?.hideStatus === true
                        ? undefined
                        : models[0]?.model.includes("Reports")
                        ? t("Report Status:")
                        : t("Set Up Status:")
                    }
                    tag={
                      props.header?.hideStatus !== true && mapStatusToTagState(entity?.status)
                        ? { state: mapStatusToTagState(entity?.status)! }
                        : undefined
                    }
                  />
                </div>
              </Box>
            )}
            <Tabs
              onChangeSelected={handleStepSelected}
              selectedIndex={selectedStepIndex}
              tabItems={tabItems}
              itemOption={{}}
              carouselOptions={{
                slidesPerView: 3
              }}
            />
          </div>
        </WizardFormProvider>
      </FrameworkProvider>
    </div>
  );
}

export default WizardForm;
