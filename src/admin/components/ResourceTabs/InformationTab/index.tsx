import { Card, Grid, Stack, Typography } from "@mui/material";
import classNames from "classnames";
import { camelCase } from "lodash";
import { FC, Fragment, useMemo } from "react";
import { TabbedShowLayout, TabProps, useShowContext } from "react-admin";

import MonitoringPartnersTable from "@/admin/components/ResourceTabs/InformationTab/components/ProjectInformationAside/MonitoringPartners";
import ProjectManagersTable from "@/admin/components/ResourceTabs/InformationTab/components/ProjectInformationAside/ProjectManagersTable";
import Accordion from "@/components/elements/Accordion/Accordion";
import { getFinancialQuestionGroups } from "@/components/elements/Inputs/FinancialTableInput/types";
import Text from "@/components/elements/Text/Text";
import List from "@/components/extensive/List/List";
import TreeSpeciesTable from "@/components/extensive/Tables/TreeSpeciesTable";
import { usePlantTotalCount } from "@/components/extensive/Tables/TreeSpeciesTable/hooks";
import { SupportedEntity } from "@/connections/EntityAssociation";
import { FormEntity, FormModelType, useUpdateRequest } from "@/connections/Form";
import {
  SUMMARY_ANR_ROLLUP_HIDE,
  SUMMARY_INVASIVE_ROLLUP_HIDE,
  SUMMARY_REPLANTING_ROLLUP_HIDE
} from "@/constants/summaryRollupVisibility";
import { ContextCondition } from "@/context/ContextCondition";
import { ALL_TF, Framework, useFrameworkContext } from "@/context/framework.provider";
import WizardFormProvider, { FormModel, useApiFieldsProvider, useOrgFormDetails } from "@/context/wizardForm.provider";
import { formDefaultValues } from "@/helpers/customForms";
import { singularEntityName, v3EntityName } from "@/helpers/entity";
import { useEntityForm } from "@/hooks/useFormGet";
import { EntityName } from "@/types/common";
import { isNotNull } from "@/utils/array";
import { formatDescriptionData, formatDocumentData } from "@/utils/financialReport";

import FinancialDescriptionsSection from "../HistoryTab/components/FinancialDescriptionsSection";
import FinancialDocumentsSection from "../HistoryTab/components/FinancialDocumentsSection";
import FinancialMetrics from "../HistoryTab/components/FinancialMetrics";
import FundingSourcesSection from "../HistoryTab/components/FundingSourcesSection";
import InformationTabRow from "./components/InformationTabRow";
import NurseryInformationAside from "./components/NurseryInformationAside";
import ProjectInformationAside from "./components/ProjectInformationAside";
import ReportInformationAside from "./components/ReportInformationAside";
import SiteInformationAside from "./components/SiteInformationAside";

interface IProps extends Omit<TabProps, "label" | "children"> {
  type: Exclude<EntityName, "project-pitches">;
}
const InformationAside: FC<{ type: EntityName }> = ({ type }) => {
  switch (type) {
    case "projects":
      return <ProjectInformationAside />;
    case "sites":
      return <SiteInformationAside />;
    case "nurseries":
      return <NurseryInformationAside />;
    case "project-reports":
      return <ReportInformationAside type={type} />;
    case "site-reports":
      return <ReportInformationAside type={type} parent={{ label: "Site", source: "siteName" }} />;
    case "nursery-reports":
      return <ReportInformationAside type={type} parent={{ label: "Nursery", source: "nurseryName" }} />;
    case "financial-reports":
      return <ReportInformationAside type={type} parent={{ label: "Financial Report", source: "organisationName" }} />;
    case "disturbance-reports":
      return (
        <ReportInformationAside type={type} parent={{ label: "Disturbance Report", source: "organisationName" }} />
      );
    case "srp-reports":
      return (
        <ReportInformationAside type={type} parent={{ label: "Socio-Economic Report", source: "organisationName" }} />
      );
    default:
      return null;
  }
};
const InformationTab: FC<IProps> = props => {
  const { isLoading: ctxLoading, record } = useShowContext();
  const { framework } = useFrameworkContext();
  const entity = camelCase(props.type) as SupportedEntity;
  const entityUuid = record?.uuid;

  const totalCountNonTree = usePlantTotalCount({ entity, entityUuid, collection: "non-tree" });
  const totalCountNurserySeedling = usePlantTotalCount({ entity, entityUuid, collection: "nursery-seedling" });
  const totalCountSeeds = usePlantTotalCount({ entity, entityUuid, collection: "seeds" });
  const totalCountTreePlanted = usePlantTotalCount({ entity, entityUuid, collection: "tree-planted" });
  const totalCountReplanting = usePlantTotalCount({ entity, entityUuid, collection: "replanting" });
  const totalCountAnr = usePlantTotalCount({ entity, entityUuid, collection: "anr" });
  const totalCountInvasive = usePlantTotalCount({ entity, entityUuid, collection: "invasive" });

  const { formData, isLoading: queryLoading } = useEntityForm(v3EntityName(props.type) as FormEntity, record?.uuid);
  const [updateRequestLoaded, { data: updateRequest }] = useUpdateRequest({
    entity: v3EntityName(props.type) as FormEntity,
    uuid: record?.uuid,
    enabled: record?.uuid != null
  });
  const [providerLoaded, fieldsProvider] = useApiFieldsProvider(formData?.formUuid);

  const model = useMemo<FormModel>(
    () => ({ model: v3EntityName(props.type) as FormModelType, uuid: record?.uuid ?? "" }),
    [props.type, record?.uuid]
  );

  const values = useMemo(() => {
    if (formData?.answers == null || !updateRequestLoaded) return {};

    // If there's an update request, use the base entity answers instead because in that case,
    // formData.answers holds the update request data.
    const answers = updateRequest?.entityAnswers ?? formData?.answers;
    return formDefaultValues(answers, fieldsProvider);
  }, [fieldsProvider, formData?.answers, updateRequest?.entityAnswers, updateRequestLoaded]);

  const fields = useMemo(
    () => fieldsProvider.stepIds().flatMap(fieldsProvider.fieldNames).map(fieldsProvider.fieldByName).filter(isNotNull),
    [fieldsProvider]
  );

  const firstMetricsField = useMemo(
    () =>
      fields.find(({ inputType, collection }) => {
        if (inputType !== "financialIndicators") return false;
        const { groups, isLegacy } = getFinancialQuestionGroups(collection);
        return isLegacy || !groups.includes("documentation");
      }),
    [fields]
  );

  const [orgDetailsLoaded, orgDetails] = useOrgFormDetails(record?.organisationUuid ?? undefined);

  const tabTitle = useMemo(() => {
    switch (props.type) {
      case "projects":
        return "Project Information";
      case "sites":
        return "Site Information";
      case "nurseries":
        return "Nursery Information";
      case "project-reports":
      case "site-reports":
      case "nursery-reports":
        return "Reported Data";
      case "financial-reports":
        return "Financial History";
      case "disturbance-reports":
        return "Disturbance Report";
      case "srp-reports":
        return "SRP Report";
      default:
        return "Information";
    }
  }, [props.type]);

  const isLoading = ctxLoading || queryLoading || !providerLoaded || record == null || !orgDetailsLoaded;
  return isLoading ? null : (
    <TabbedShowLayout.Tab label={tabTitle} {...props}>
      <Grid spacing={2} container>
        <Grid size={8}>
          {record.nothingToReport ? (
            <Card sx={{ padding: 4 }}>
              <Typography variant="h5" component="h3" sx={{ marginBottom: 2 }}>
                Nothing to Report
              </Typography>
              <Typography>
                The project has indicated that there is no activity to report on for this{" "}
                {singularEntityName(props.type).split("-")[0]} during this reporting period.
              </Typography>
            </Card>
          ) : props.type === "financial-reports" ? (
            <div className="flex flex-col gap-8 p-2">
              {fields.map(field => {
                if (field.inputType === "fundingType") {
                  return (
                    <Accordion
                      key={field.name}
                      title={field.label}
                      variant="drawer"
                      className="rounded-lg bg-white px-6 py-4 shadow-all"
                    >
                      <FundingSourcesSection data={values[field.name]} currency={record.currency} />
                    </Accordion>
                  );
                }
                if (field.inputType !== "financialIndicators") return null;

                const { groups, isLegacy } = getFinancialQuestionGroups(field.collection);
                return (
                  <Fragment key={field.name}>
                    {isLegacy || !groups.includes("documentation") ? (
                      <FinancialMetrics
                        title={isLegacy ? undefined : field.label}
                        data={values[field.name]}
                        years={field.years ?? undefined}
                        // The currency and start month apply to the whole report, so they are only shown once.
                        {...(field === firstMetricsField ? { fieldsProvider, model, orgDetails, values } : {})}
                      />
                    ) : null}
                    {isLegacy ? (
                      <>
                        <Accordion
                          title="Financial Documents per Year"
                          variant="drawer"
                          className="rounded-lg bg-white px-6 py-4 shadow-all"
                        >
                          <FinancialDocumentsSection files={formatDocumentData(values[field.name])} />
                        </Accordion>
                        <Accordion
                          title="Descriptions of Financials per Year"
                          variant="drawer"
                          className="rounded-lg bg-white px-6 py-4 shadow-all"
                        >
                          <FinancialDescriptionsSection items={formatDescriptionData(values[field.name])} />
                        </Accordion>
                      </>
                    ) : groups.includes("documentation") ? (
                      <Accordion
                        title={field.label}
                        variant="drawer"
                        className="rounded-lg bg-white px-6 py-4 shadow-all"
                      >
                        <div className="flex flex-col gap-4">
                          <FinancialDocumentsSection files={formatDocumentData(values[field.name])} />
                          <FinancialDescriptionsSection items={formatDescriptionData(values[field.name])} />
                        </div>
                      </Accordion>
                    ) : null}
                  </Fragment>
                );
              })}
            </div>
          ) : (
            <Stack
              sx={{
                gap: 4
              }}
            >
              <Card sx={{ padding: 4 }} className="!shadow-none">
                <WizardFormProvider fieldsProvider={fieldsProvider} models={model} orgDetails={orgDetails}>
                  <List
                    className={classNames("space-y-12", {
                      "map-span-3": props.type === "sites"
                    })}
                    items={fieldsProvider.stepIds()}
                    render={stepId => <InformationTabRow stepId={stepId} values={values} />}
                  />
                </WizardFormProvider>
              </Card>
              <div className="pl-8">
                {["projects", "sites", "site-reports", "project-reports", "nursery-reports", "nurseries"].includes(
                  props.type
                ) ? (
                  <div className="flex flex-col gap-10">
                    {props.type !== "nursery-reports" && props.type !== "nurseries" ? (
                      <ContextCondition frameworksHide={[Framework.PPC]}>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1 py-1">
                            <Text variant="text-16-bold" className="capitalize">
                              Non-Trees Planted:
                            </Text>
                            <Text variant="text-18-semibold" className="capitalize text-primary" as="span">
                              {(totalCountNonTree ?? 0).toLocaleString()}
                            </Text>
                          </div>
                          <TreeSpeciesTable {...{ entity, entityUuid }} collection="non-tree" secondColumnWidth="45%" />
                        </div>
                      </ContextCondition>
                    ) : null}
                    {["projects", "project-reports", "nurseries"].includes(props.type) &&
                    (framework === Framework.PPC || ALL_TF.includes(framework)) ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1 py-1">
                          <Text variant="text-16-bold" className="capitalize">
                            Seedlings Grown:
                          </Text>
                          <Text variant="text-18-semibold" className="capitalize text-primary" as="span">
                            {(totalCountNurserySeedling ?? 0).toLocaleString()}
                          </Text>
                        </div>
                        <TreeSpeciesTable
                          {...{ entity, entityUuid }}
                          collection="nursery-seedling"
                          secondColumnWidth="45%"
                        />
                      </div>
                    ) : null}
                    {props.type !== "nursery-reports" && props.type !== "nurseries" ? (
                      <>
                        <ContextCondition frameworksShow={[Framework.PPC]}>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1 py-1">
                              <Text variant="text-16-bold" className="capitalize">
                                Seeds Planted:
                              </Text>
                              <Text variant="text-18-semibold" className="capitalize text-primary" as="span">
                                {(totalCountSeeds ?? 0).toLocaleString()}
                              </Text>
                            </div>
                            <TreeSpeciesTable {...{ entity, entityUuid }} collection="seeds" secondColumnWidth="45%" />
                          </div>
                        </ContextCondition>
                      </>
                    ) : null}
                    {props.type !== "nursery-reports" && props.type !== "nurseries" ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1 py-1">
                          <Text variant="text-16-bold" className="capitalize">
                            Trees Planted:
                          </Text>
                          <Text variant="text-18-semibold" className="capitalize text-primary" as="span">
                            {(totalCountTreePlanted ?? 0).toLocaleString()}
                          </Text>
                        </div>
                        <TreeSpeciesTable
                          {...{ entity, entityUuid }}
                          collection="tree-planted"
                          secondColumnWidth="45%"
                        />
                      </div>
                    ) : null}
                    {props.type === "project-reports" ? (
                      <ContextCondition frameworksShow={ALL_TF}>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1 py-1">
                            <Text variant="text-16-bold" className="capitalize">
                              Replanting:
                            </Text>
                            <Text variant="text-18-semibold" className="capitalize text-primary" as="span">
                              {(totalCountReplanting ?? 0).toLocaleString()}
                            </Text>
                          </div>
                          <TreeSpeciesTable
                            {...{ entity, entityUuid }}
                            collection="replanting"
                            secondColumnWidth="45%"
                          />
                        </div>
                      </ContextCondition>
                    ) : null}
                    {props.type === "site-reports" ? (
                      <>
                        <ContextCondition frameworksHide={SUMMARY_ANR_ROLLUP_HIDE}>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1 py-1">
                              <Text variant="text-16-bold" className="capitalize">
                                Trees Regenerating:
                              </Text>
                              <Text variant="text-18-semibold" className="capitalize text-primary" as="span">
                                {(totalCountAnr ?? 0).toLocaleString()}
                              </Text>
                            </div>
                            <TreeSpeciesTable {...{ entity, entityUuid }} collection="anr" secondColumnWidth="45%" />
                          </div>
                        </ContextCondition>
                        <ContextCondition frameworksHide={SUMMARY_REPLANTING_ROLLUP_HIDE}>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1 py-1">
                              <Text variant="text-16-bold" className="capitalize">
                                Trees Replanted:
                              </Text>
                              <Text variant="text-18-semibold" className="capitalize text-primary" as="span">
                                {(totalCountReplanting ?? 0).toLocaleString()}
                              </Text>
                            </div>
                            <TreeSpeciesTable
                              {...{ entity, entityUuid }}
                              collection="replanting"
                              secondColumnWidth="45%"
                            />
                          </div>
                        </ContextCondition>
                      </>
                    ) : null}
                    {["projects", "sites"].includes(props.type) ? (
                      <ContextCondition frameworksHide={SUMMARY_ANR_ROLLUP_HIDE}>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1 py-1">
                            <Text variant="text-16-bold" className="capitalize">
                              {props.type === "projects" ? "Tree Regenerating:" : "Trees Regenerating:"}
                            </Text>
                            <Text variant="text-18-semibold" className="capitalize text-primary" as="span">
                              {(totalCountAnr ?? 0).toLocaleString()}
                            </Text>
                          </div>
                          <TreeSpeciesTable {...{ entity, entityUuid }} collection="anr" secondColumnWidth="45%" />
                        </div>
                      </ContextCondition>
                    ) : null}
                    {["projects", "sites"].includes(props.type) ? (
                      <ContextCondition frameworksHide={SUMMARY_REPLANTING_ROLLUP_HIDE}>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1 py-1">
                            <Text variant="text-16-bold" className="capitalize">
                              Trees Replanted:
                            </Text>
                            <Text variant="text-18-semibold" className="capitalize text-primary" as="span">
                              {(totalCountReplanting ?? 0).toLocaleString()}
                            </Text>
                          </div>
                          <TreeSpeciesTable
                            {...{ entity, entityUuid }}
                            collection="replanting"
                            secondColumnWidth="45%"
                          />
                        </div>
                      </ContextCondition>
                    ) : null}
                    {["projects", "sites", "site-reports"].includes(props.type) ? (
                      <ContextCondition frameworksHide={SUMMARY_INVASIVE_ROLLUP_HIDE}>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1 py-1">
                            <Text variant="text-16-bold" className="capitalize">
                              Invasive Trees Removed:
                            </Text>
                            <Text variant="text-18-semibold" className="capitalize text-primary" as="span">
                              {(totalCountInvasive ?? 0).toLocaleString()}
                            </Text>
                          </div>
                          <TreeSpeciesTable {...{ entity, entityUuid }} collection="invasive" secondColumnWidth="45%" />
                        </div>
                      </ContextCondition>
                    ) : null}
                  </div>
                ) : null}
              </div>
              {props.type === "projects" ? (
                <>
                  <MonitoringPartnersTable project={record} />
                  <ProjectManagersTable project={record} />
                </>
              ) : null}
            </Stack>
          )}
        </Grid>
        <Grid size={4}>
          <InformationAside type={props.type} />
        </Grid>
      </Grid>
    </TabbedShowLayout.Tab>
  );
};
export default InformationTab;
