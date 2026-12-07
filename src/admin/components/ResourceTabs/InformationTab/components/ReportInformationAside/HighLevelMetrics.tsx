import { Box, Card, Divider, Stack, SxProps, Theme, Typography } from "@mui/material";
import { type JSX, ComponentType, FC, useMemo } from "react";
import { FunctionField, Labeled, NumberField, useShowContext } from "react-admin";

import { usePlantTotalCount } from "@/components/extensive/Tables/TreeSpeciesTable/hooks";
import useCollectionsTotal from "@/components/extensive/TrackingCollapseGrid/hooks";
import { TrackingEntity, TrackingType } from "@/components/extensive/TrackingCollapseGrid/types";
import { SupportedEntity } from "@/connections/EntityAssociation";
import { SUMMARY_ANR_ROLLUP_HIDE } from "@/constants/summaryRollupVisibility";
import { ContextCondition } from "@/context/ContextCondition";
import { ALL_TF, Framework } from "@/context/framework.provider";
import { DemographicCollections } from "@/generated/v3/entityService/entityServiceConstants";

import { HiddenConditionalData, trackingCollectionKey } from "../../hiddenConditionalData";

type TotalsType = "workdays" | "workdaysPaid" | "workdaysVolunteer" | "jobs" | "restorationPartners";
type DemographicResource = "projectReport" | "siteReport";
type CollectionValue = Record<DemographicResource, readonly string[] | undefined> & {
  demographicType: TrackingType;
};
const COLLECTIONS: Record<TotalsType, CollectionValue> = {
  workdays: {
    projectReport: DemographicCollections.WORKDAYS_PROJECT,
    siteReport: DemographicCollections.WORKDAYS_SITE,
    demographicType: "workdays"
  },
  workdaysPaid: {
    projectReport: DemographicCollections.WORKDAYS_PROJECT.filter(c => c.startsWith("paid-")),
    siteReport: DemographicCollections.WORKDAYS_SITE.filter(c => c.startsWith("paid-")),
    demographicType: "workdays"
  },
  workdaysVolunteer: {
    projectReport: DemographicCollections.WORKDAYS_PROJECT.filter(c => c.startsWith("volunteer-")),
    siteReport: DemographicCollections.WORKDAYS_SITE.filter(c => c.startsWith("volunteer-")),
    demographicType: "workdays"
  },
  jobs: {
    projectReport: ["all", "full-time", "part-time"],
    siteReport: undefined,
    demographicType: "jobs"
  },
  restorationPartners: {
    projectReport: DemographicCollections.RESTORATION_PARTNERS_PROJECT,
    siteReport: undefined,
    demographicType: "restorationPartners"
  }
};

type TotalShowProps = {
  totalsType: TotalsType;
  hiddenData: HiddenConditionalData;
};
type CollectionsProps = {
  demographicType: TrackingType;
  entity: TrackingEntity;
  collections: readonly string[];
};
// An HOC to make sure the wrapped component is only added to the component tree if there is a valid
// demographic entity and set of collections for this totalsType and shown resource. That allows
// DemographicsTotalField to assume that it's valid to run its connection hooks and display data.
const withTotalsShow = <T extends CollectionsProps>(WrappedComponent: ComponentType<T>) => {
  const displayName = WrappedComponent.displayName ?? WrappedComponent.name ?? "Component";
  const TotalsShow = (props: Omit<T, "demographicType" | "entity" | "collections"> & TotalShowProps) => {
    const { totalsType, hiddenData, ...rest } = props;
    const { resource } = useShowContext();
    const entity: TrackingEntity = resource === "projectReport" ? "projectReports" : "siteReports";
    const demographicType = COLLECTIONS[totalsType]?.demographicType;
    // Collections answered only under a hidden conditional question are excluded from the total.
    const collections = useMemo(
      () =>
        COLLECTIONS[totalsType]?.[resource as DemographicResource]?.filter(
          collection => !hiddenData.trackingCollections.has(trackingCollectionKey(demographicType, collection))
        ),
      [demographicType, hiddenData, resource, totalsType]
    );

    return collections == null || entity == null ? null : (
      <WrappedComponent
        {...{ demographicType, entity, collections }}
        {...(rest as unknown as T & JSX.IntrinsicAttributes)}
      />
    );
  };

  TotalsShow.displayName = `withTotalsShow(${displayName})`;
  return TotalsShow;
};

type DemographicsTotalFieldProps = CollectionsProps & {
  label: string;
  sx: SxProps<Theme>;
};
const DemographicsTotalField: FC<Omit<DemographicsTotalFieldProps, keyof CollectionsProps> & TotalShowProps> =
  withTotalsShow<DemographicsTotalFieldProps>(({ label, entity, demographicType, collections, sx }) => {
    const {
      record: { uuid }
    } = useShowContext();
    const total =
      useCollectionsTotal({ entity, uuid, domain: "demographics", trackingType: demographicType, collections }) ?? 0;

    return (
      <Labeled {...{ label, sx }}>
        <FunctionField render={() => total} />
      </Labeled>
    );
  });

const SITE_REPORT_ANR_ESTIMATE_KEY = "site-rep-num-trees-regenerating";

const HiddenTotal: FC = () => <FunctionField render={() => 0} />;

type HighLevelMetricsProps = {
  // Answers given under a conditional question that hides them are excluded from the totals.
  hiddenData: HiddenConditionalData;
};

const HighLevelMetrics: FC<HighLevelMetricsProps> = ({ hiddenData }) => {
  const { record, resource } = useShowContext();
  const isCollectionHidden = (collection: string) => hiddenData.collections.has(collection);

  const seedlingsEntity: SupportedEntity =
    resource === "nurseryReport"
      ? "nurseryReports"
      : resource === "projectReport"
      ? "projectReports"
      : (resource as SupportedEntity);
  const totalCountNurserySeedling = usePlantTotalCount({
    entity: seedlingsEntity,
    entityUuid: record?.uuid ?? "",
    collection: "nursery-seedling"
  });

  const inlineLabelSx: SxProps<Theme> = {
    flexDirection: "row",
    justifyContent: "space-between"
  };

  const workdaysType = resource === "projectReport" ? "Project" : resource === "siteReport" ? "Site" : null;

  return (
    <Card>
      <Box paddingX={3.75} paddingY={2}>
        <Typography variant="h5">High Level Metrics</Typography>
      </Box>

      <Divider />

      <Box paddingX={3.75} paddingY={2}>
        <Stack gap={3}>
          <ContextCondition frameworksHide={ALL_TF}>
            {record.taskTotalWorkdays == null ? (
              <DemographicsTotalField
                hiddenData={hiddenData}
                label="Total Number of Workdays Created"
                sx={inlineLabelSx}
                totalsType="workdays"
              />
            ) : (
              <Labeled label="Total Number Of Workdays Created" sx={inlineLabelSx}>
                <NumberField source="taskTotalWorkdays" />
              </Labeled>
            )}
            <DemographicsTotalField
              hiddenData={hiddenData}
              label={`Total Number of Paid ${workdaysType} Workdays Created`}
              sx={inlineLabelSx}
              totalsType="workdaysPaid"
            />
            <DemographicsTotalField
              hiddenData={hiddenData}
              label={`Total Number of Volunteer ${workdaysType} Workdays Created`}
              sx={inlineLabelSx}
              totalsType="workdaysVolunteer"
            />
          </ContextCondition>
          <ContextCondition frameworksShow={ALL_TF}>
            <DemographicsTotalField
              hiddenData={hiddenData}
              label="Total Number of Jobs Created"
              sx={inlineLabelSx}
              totalsType="jobs"
            />
          </ContextCondition>
          {resource !== "nurseryReport" && (
            <Labeled label="Total Number Of Trees Planted" sx={inlineLabelSx}>
              {isCollectionHidden("tree-planted") ? (
                <HiddenTotal />
              ) : (
                <NumberField
                  source={record.treesPlantedCount ? "treesPlantedCount" : "totalTreesPlantedCount"}
                  emptyText="0"
                />
              )}
            </Labeled>
          )}
          <ContextCondition frameworksHide={SUMMARY_ANR_ROLLUP_HIDE}>
            {resource === "siteReport" && (
              <Labeled label="Total Number of Trees Regenerating" sx={inlineLabelSx}>
                {isCollectionHidden("anr") ? (
                  <HiddenTotal />
                ) : (
                  <NumberField source="totalTreesRegeneratingSpeciesCount" emptyText="0" />
                )}
              </Labeled>
            )}
            {resource === "projectReport" && (
              <Labeled label="Total Number of Trees Regenerating" sx={inlineLabelSx}>
                {isCollectionHidden("anr") ? (
                  <HiddenTotal />
                ) : (
                  <NumberField source="treesRegeneratingSpeciesCount" emptyText="0" />
                )}
              </Labeled>
            )}
          </ContextCondition>
          <ContextCondition frameworksShow={[Framework.PPC]}>
            {(resource === "projectReport" || resource === "siteReport") && (
              <Labeled label="Total Number Of Seeds Planted" sx={inlineLabelSx}>
                {isCollectionHidden("seeds") ? (
                  <HiddenTotal />
                ) : (
                  <NumberField
                    source={record.seedsPlantedCount ? "seedsPlantedCount" : "totalSeedsPlantedCount"}
                    emptyText="0"
                  />
                )}
              </Labeled>
            )}
          </ContextCondition>
          <ContextCondition frameworksShow={[Framework.PPC]}>
            {(resource === "projectReport" || resource === "siteReport") && (
              <Labeled label="Estimate Number of Trees Restored via ANR" sx={inlineLabelSx}>
                {resource === "siteReport" && hiddenData.linkedFieldKeys.has(SITE_REPORT_ANR_ESTIMATE_KEY) ? (
                  <HiddenTotal />
                ) : (
                  <NumberField
                    source={resource === "projectReport" ? "regeneratedTreesCount" : "numTreesRegenerating"}
                    emptyText="0"
                  />
                )}
              </Labeled>
            )}
          </ContextCondition>
          <ContextCondition frameworksShow={ALL_TF}>
            {resource !== "siteReport" && (
              <Labeled label="Seedlings Grown" sx={inlineLabelSx}>
                <FunctionField
                  render={() => (isCollectionHidden("nursery-seedling") ? 0 : totalCountNurserySeedling ?? 0)}
                />
              </Labeled>
            )}
          </ContextCondition>
          <ContextCondition frameworksShow={[Framework.PPC]}>
            <DemographicsTotalField
              hiddenData={hiddenData}
              label="Total Number of Restoration Partners (allowing double-counting)"
              sx={inlineLabelSx}
              totalsType="restorationPartners"
            />
          </ContextCondition>
        </Stack>
      </Box>
    </Card>
  );
};

export default HighLevelMetrics;
