import { useT } from "@transifex/react";
import { Dictionary, last } from "lodash";
import { useCallback, useMemo } from "react";

import WizardForm from "@/components/extensive/WizardForm";
import BackgroundLayout from "@/components/generic/Layout/BackgroundLayout";
import LoadingContainer from "@/components/generic/Loading/LoadingContainer";
import { useApplication } from "@/connections/Application";
import { useForm } from "@/connections/Form";
import { useSubmission } from "@/connections/FormSubmission";
import { useFramework } from "@/context/framework.provider";
import { FormModel, useApiFieldsProvider, useOrgFormDetails } from "@/context/wizardForm.provider";
import { FormQuestionDto } from "@/generated/v3/entityService/entityServiceSchemas";
import { formDefaultValues, normalizedFormData } from "@/helpers/customForms";
import { useSubmissionUpdate } from "@/hooks/useFormUpdate";
import { useValueChanged } from "@/hooks/useValueChanged";
import { useRouter } from "@/router/useRouter";

const RequestMoreInformationPage = () => {
  const t = useT();
  const router = useRouter();
  const uuid = router.query.id as string;

  const [applicationLoaded, { data: application }] = useApplication({ id: uuid, sideloads: ["currentSubmission"] });
  const currentSubmissionUuid = last(application?.submissions)?.uuid;
  const [, { data: submission, isUpdating: isSubmitting }] = useSubmission({
    id: currentSubmissionUuid,
    enabled: currentSubmissionUuid != null
  });

  const { updateSubmission, submissionUpdating } = useSubmissionUpdate(submission?.uuid);
  useValueChanged(submissionUpdating, () => {
    if (!submissionUpdating && submission?.status === "pending-approval") {
      router.push(`/applications/request-more-information/success/${uuid}`);
    }
  });

  const framework = useFramework(submission?.frameworkKey);

  const formModels = useMemo(() => {
    const models: FormModel[] = [];
    if (submission?.organisationUuid != null) {
      models.push({ model: "organisations", uuid: submission.organisationUuid });
    }
    if (submission?.projectPitchUuid != null) {
      models.push({ model: "projectPitches", uuid: submission.projectPitchUuid });
    }
    return models;
  }, [submission?.organisationUuid, submission?.projectPitchUuid]);
  const feedbackFields = useMemo(() => submission?.feedbackFields ?? [], [submission?.feedbackFields]);
  const requestedInformationFilter = useCallback(
    // TODO: this should not be using the label. It will require an API change and a data migration
    //  in the DB to fix this.
    ({ label }: FormQuestionDto) => feedbackFields.includes(label),
    [feedbackFields]
  );
  const [providerLoaded, fieldsProvider] = useApiFieldsProvider(
    submission?.formUuid,
    feedbackFields,
    requestedInformationFilter
  );
  const defaultValues = useMemo(
    () => formDefaultValues(submission?.answers ?? {}, fieldsProvider),
    [fieldsProvider, submission?.answers]
  );
  const [, { data: form }] = useForm({ id: submission?.formUuid ?? undefined, enabled: submission?.formUuid != null });
  const [orgDetailsLoaded, orgDetails] = useOrgFormDetails(submission?.organisationUuid ?? undefined);

  const onChange = useCallback(
    (data: Dictionary<any>) => {
      updateSubmission({ answers: normalizedFormData(data, fieldsProvider) });
    },
    [fieldsProvider, updateSubmission]
  );

  const onSubmit = useCallback(() => {
    updateSubmission({ status: "pending-approval" });
  }, [updateSubmission]);

  return (
    <BackgroundLayout>
      <LoadingContainer loading={!applicationLoaded || !providerLoaded || !orgDetailsLoaded}>
        <WizardForm
          fieldsProvider={fieldsProvider}
          models={formModels}
          framework={framework}
          disableInitialAutoProgress
          submissionUuid={submission?.uuid}
          nextButtonText={t("Save and Continue")}
          submitButtonText={t("Submit")}
          hideBackButton={false}
          onBackFirstStep={router.back}
          onCloseForm={() => router.push(`/applications/${uuid}`)}
          onChange={onChange}
          formStatus={submissionUpdating ? "saving" : "saved"}
          onSubmit={onSubmit}
          submitButtonDisable={isSubmitting}
          defaultValues={defaultValues}
          summaryOptions={{
            title: t("Review Application Details"),
            downloadButtonText: t("Download Application")
          }}
          title={form?.title}
          roundedCorners
          orgDetails={orgDetails}
          redirectEntityPage={`/applications/${uuid}`}
          entity={
            application != null && submission != null
              ? {
                  ...application,
                  status: submission.status,
                  feedback: submission.feedback,
                  feedbackFields: submission.feedbackFields
                }
              : undefined
          }
        />
      </LoadingContainer>
    </BackgroundLayout>
  );
};

export default RequestMoreInformationPage;
