import { useMemo } from "react";

import { isFormStepStarted } from "@/helpers/customForms";
import { useOrganisationFormData } from "@/hooks/useOrganisationForm";

export type OrganisationFormSection = {
  id: string;
  title: string;
  started: boolean;
};

export const useOrganisationFormSections = (organisationUuid?: string) => {
  const { formData, fieldsProvider, defaultValues, isReady } = useOrganisationFormData(organisationUuid);

  const sections = useMemo<OrganisationFormSection[]>(
    () =>
      fieldsProvider.stepIds().map(id => ({
        id,
        title: fieldsProvider.step(id)?.title ?? "",
        started: isFormStepStarted(fieldsProvider, id, formData?.answers ?? {})
      })),
    [fieldsProvider, formData?.answers]
  );

  return { isReady, fieldsProvider, values: defaultValues, sections };
};
