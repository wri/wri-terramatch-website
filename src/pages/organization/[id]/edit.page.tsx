import { useT } from "@transifex/react";
import { Dictionary } from "lodash";
import { useCallback, useEffect, useState } from "react";

import WizardForm from "@/components/extensive/WizardForm";
import BackgroundLayout from "@/components/generic/Layout/BackgroundLayout";
import LoadingContainer from "@/components/generic/Loading/LoadingContainer";
import { useOrganisation } from "@/connections/Organisation";
import { Framework } from "@/context/framework.provider";
import { normalizedFormData } from "@/helpers/customForms";
import { useFormUpdate } from "@/hooks/useFormUpdate";
import { useOrganisationForm } from "@/hooks/useOrganisationForm";
import { useRouter } from "@/router/useRouter";
import ResponsiveTypography from "@/styles/ResponsiveTypography";

import { useDownloadOrganisationProfile } from "./components/useDownloadOrganisationProfile";

/**
 * Full-page organisation form. Organisations are never submitted for review, so every section is optional and the
 * review step saves instead of submitting. Opens at the section in the `formStepId` query param, if any.
 */
const EditOrganisationPage = () => {
  const t = useT();
  const router = useRouter();
  const uuid = router.query.id as string;
  const organisationHref = `/organization/${uuid}`;

  const [orgLoaded, { data: organisation }] = useOrganisation({ id: uuid });
  const { models, fieldsProvider, defaultValues, isReady } = useOrganisationForm(uuid);

  const { updateEntityAnswers, entityAnswersUpdating, entityAnswersUpdateFailure } = useFormUpdate(
    "organisations",
    uuid
  );

  const onChange = useCallback(
    (data: Dictionary<unknown>) => updateEntityAnswers({ answers: normalizedFormData(data, fieldsProvider) }),
    [fieldsProvider, updateEntityAnswers]
  );

  // Leaving unmounts the update queue; wait for any queued or in-flight save to finish first so it isn't cut off.
  // If the save failed, stay on the page so the user keeps their edits (useFormUpdate shows the error toast).
  const [exitRequested, setExitRequested] = useState(false);
  useEffect(() => {
    if (!exitRequested || entityAnswersUpdating) return;

    if (entityAnswersUpdateFailure == null) router.push(organisationHref);
    else setExitRequested(false);
  }, [entityAnswersUpdateFailure, entityAnswersUpdating, exitRequested, organisationHref, router]);

  const saveAndExit = useCallback(
    (data: Dictionary<unknown>) => {
      onChange(data);
      setExitRequested(true);
    },
    [onChange]
  );

  const backToOrganisation = useCallback(() => router.push(organisationHref), [organisationHref, router]);
  const downloadProfile = useDownloadOrganisationProfile(uuid);

  return (
    <BackgroundLayout>
      <ResponsiveTypography />
      <LoadingContainer loading={!orgLoaded || !isReady}>
        <WizardForm
          framework={Framework.UNDEFINED}
          models={models}
          fieldsProvider={fieldsProvider}
          defaultValues={defaultValues}
          formStatus={entityAnswersUpdating ? "saving" : "saved"}
          onChange={onChange}
          onSubmit={saveAndExit}
          onSaveAndExit={saveAndExit}
          onBackFirstStep={backToOrganisation}
          submitButtonText={t("Save")}
          submitButtonDisable={exitRequested}
          title={organisation?.name ?? undefined}
          summaryOptions={{
            title: t("Review Details"),
            downloadButtonText: t("Download"),
            onDownload: downloadProfile
          }}
          header={{ hideStatus: true }}
          redirectEntityPage={organisationHref}
          entity={organisation ?? undefined}
          optionalSteps
          deferValidation
          disableInitialAutoProgress
          roundedCorners
        />
      </LoadingContainer>
    </BackgroundLayout>
  );
};

export default EditOrganisationPage;
