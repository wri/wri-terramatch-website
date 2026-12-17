import { useT } from "@transifex/react";
import { kebabCase } from "lodash";
import { useCallback, useMemo } from "react";

import { STEP_QUERY_PARAM } from "@/components/extensive/WizardForm/useFormNavigation";
import WizardFormIntro from "@/components/extensive/WizardForm/WizardFormIntro";
import BackgroundLayout from "@/components/generic/Layout/BackgroundLayout";
import ContentLayout from "@/components/generic/Layout/ContentLayout";
import LoadingContainer from "@/components/generic/Loading/LoadingContainer";
import { useCreateDisturbanceReport, useCreateNursery, useCreateProject, useCreateSite } from "@/connections/Entity";
import { FormEntity, useForm } from "@/connections/Form";
import {
  DisturbanceReportFullDto,
  EntityCreateAttributes,
  NurseryFullDto,
  ProjectCreateAttributes,
  ProjectFullDto,
  SiteFullDto
} from "@/generated/v3/entityService/entityServiceSchemas";
import { singularEntityName, v3EntityName } from "@/helpers/entity";
import { useEntityForm } from "@/hooks/useFormGet";
import { useGetReportingFrameworkFormKey } from "@/hooks/useGetFormKey";
import { useReportEntityDueAt } from "@/hooks/useReportEntityDueAt";
import { getReportsIndexHrefFromQuery, withReportsIndexReturn } from "@/pages/reports/reportIndex.utils";
import Link from "@/router/Link";
import { useRouter } from "@/router/useRouter";
import ApiSlice from "@/store/apiSlice";
import { EntityName } from "@/types/common";
import { appendQueryParams } from "@/utils/appendQueryParams";
import { resolveFormIntroDeadline } from "@/utils/formIntroDeadline";
import Log from "@/utils/log";

const useCreateEntity = (
  entityName: FormEntity,
  onSuccess: (data: ProjectFullDto | SiteFullDto | NurseryFullDto | DisturbanceReportFullDto) => void,
  failureMessage?: string
) => {
  const { create: createProject, isCreating: projectCreating } = useCreateProject({}, onSuccess, failureMessage);
  const { create: createSite, isCreating: siteCreating } = useCreateSite({}, onSuccess, failureMessage);
  const { create: createNursery, isCreating: nurseryCreating } = useCreateNursery({}, onSuccess, failureMessage);
  const { create: createDisturbanceReport, isCreating: disturbanceReportCreating } = useCreateDisturbanceReport(
    {},
    onSuccess,
    failureMessage
  );

  if (entityName === "projects") {
    return { createEntity: createProject, isCreating: projectCreating };
  } else if (entityName === "sites") {
    return { createEntity: createSite, isCreating: siteCreating };
  } else if (entityName === "nurseries") {
    return { createEntity: createNursery, isCreating: nurseryCreating };
  } else if (entityName === "disturbanceReports") {
    return { createEntity: createDisturbanceReport, isCreating: disturbanceReportCreating };
  } else {
    Log.warn("useCreateEntity: Invalid entityName", { entityName });
    return {};
  }
};

/**
 * Starting point of creation flow
 * Provide either
 *    frameworkKey, parent_name, parent_uuid : will create a new entity
 * or
 *    entity_uuid: providing entity_uuid will bypass creation of a new entity and takes user directly to next page
 *
 * entityName: projects/sites/nurseries/disturbance-reports/project-reports/site-reports/nursery-reports
 */
const EntityIntroPage = () => {
  const t = useT();
  const router = useRouter();
  //Allowed values projects/sites/nurseries/project-reports/site-reports/nursery-reports
  const entityName = router.query.entityName as EntityName;
  const frameworkKey = router.query.frameworkKey as string;

  //Allowed values projects/sites/nurseries/project-reports/site-reports/nursery-reports
  const parentUUID = router.query.parent_uuid as string;
  const entityUUID = router.query.entity_uuid as string | undefined;
  const from = getReportsIndexHrefFromQuery(router.query.from);

  const formUUID = entityUUID == null ? useGetReportingFrameworkFormKey(frameworkKey, entityName) : undefined;
  const [, { data: frameworkForm }] = useForm({ id: formUUID ?? undefined, enabled: formUUID != null });
  const { form: entityForm } = useEntityForm(v3EntityName(entityName) as FormEntity, entityUUID);
  const form = frameworkForm ?? entityForm;
  const reportDueAt = useReportEntityDueAt(entityName, entityUUID);
  const deadline = useMemo(
    () =>
      resolveFormIntroDeadline({
        formType: form?.type,
        reportDueAt
      }),
    [form?.type, reportDueAt]
  );
  // A new entity starts on the first section. Without a step in the URL, the form would skip ahead to the first
  // invalid section, or to Review Details when no section has a required question left empty.
  const firstStepId = form?.sections.find(({ questions }) => questions.length > 0)?.id;
  const { createEntity, isCreating } = useCreateEntity(
    v3EntityName(entityName) as FormEntity,
    useCallback(
      ({ uuid }) => {
        ApiSlice.pruneIndex(v3EntityName(entityName) as FormEntity);
        const editHref = appendQueryParams(`/entity/${entityName}/edit/${uuid}`, { [STEP_QUERY_PARAM]: firstStepId });
        router.replace(withReportsIndexReturn(editHref, from));
      },
      [entityName, firstStepId, from, router]
    ),
    `Failed to create ${kebabCase(singularEntityName(entityName)).replace("-", " ")}`
  );

  const handleCancel = useCallback(() => {
    if (entityName === "disturbance-reports" && from != null) {
      void router.replace(from);
      return;
    }
    router.back();
  }, [entityName, from, router]);

  const handleContinue = useCallback(() => {
    if (entityUUID != null) {
      router.push(withReportsIndexReturn(`/entity/${entityName}/edit/${entityUUID}`, from));
    } else {
      if (entityName === "projects") {
        (createEntity as (attributes: ProjectCreateAttributes) => void)({
          applicationUuid: parentUUID,
          formUuid: formUUID ?? ""
        });
      } else {
        (createEntity as (attributes: EntityCreateAttributes) => void)({
          parentUuid: parentUUID
        });
      }
    }
  }, [createEntity, entityName, entityUUID, formUUID, from, parentUUID, router]);

  return (
    <BackgroundLayout className="overflow-auto">
      <ContentLayout>
        <LoadingContainer loading={!form}>
          {form == null ? null : (
            <WizardFormIntro
              title={form.title}
              imageSrc={form.banner?.url ?? undefined}
              description={form.description ?? undefined}
              deadline={deadline}
              ctaProps={{
                children: form.documentationLabel ?? t("View list of questions"),
                as: Link,
                href: form.documentation ?? undefined,
                target: "_blank"
              }}
              submitButtonProps={{
                children: t("Continue"),
                disabled: isCreating,
                onClick: handleContinue
              }}
              backButtonProps={{
                children: t("Cancel"),
                onClick: handleCancel
              }}
            />
          )}
        </LoadingContainer>
      </ContentLayout>
    </BackgroundLayout>
  );
};

export default EntityIntroPage;
