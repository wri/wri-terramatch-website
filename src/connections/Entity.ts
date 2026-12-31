import { EnabledProp, FilterProp, IdProp, SideloadsProp, v3Resource } from "@/connections/util/apiConnectionFactory";
import { connectionHook, connectionLoader, creationHook } from "@/connections/util/connectionShortcuts";
import { deleterAsync } from "@/connections/util/resourceDeleter";
import {
  entityCreate,
  EntityCreateError,
  EntityCreateResponse,
  EntityCreateVariables,
  entityDelete,
  entityGet,
  EntityGetPathParams,
  entityIndex,
  EntityIndexQueryParams,
  EntityIndexVariables,
  entityNurseriesMetaIndex,
  EntityNurseriesMetaIndexQueryParams,
  entityProjectsMetaFilterOptions,
  entityProjectsMetaIndex,
  EntityProjectsMetaIndexQueryParams,
  entityReportsMetaIndex,
  EntityReportsMetaIndexQueryParams,
  entitySitesMetaIndex,
  EntitySitesMetaIndexQueryParams,
  entityUpdate,
  EntityUpdateVariables,
  nurseriesCountsGet,
  NurseriesCountsGetQueryParams,
  reportCountsGet,
  ReportCountsGetQueryParams,
  sitesCountsGet,
  SitesCountsGetQueryParams
} from "@/generated/v3/entityService/entityServiceComponents";
import { SupportedEntities } from "@/generated/v3/entityService/entityServiceConstants";
import {
  DisturbanceReportCreateData,
  DisturbanceReportFullDto,
  DisturbanceReportLightDto,
  DisturbanceReportUpdateData,
  EntityCountsDto,
  FinancialReportFullDto,
  FinancialReportLightDto,
  FinancialReportUpdateData,
  NurseryCreateData,
  NurseryFullDto,
  NurseryLightDto,
  NurseryReportFullDto,
  NurseryReportLightDto,
  NurseryReportUpdateData,
  NurseryUpdateData,
  ProjectCreateData,
  ProjectFullDto,
  ProjectLightDto,
  ProjectMetaDto,
  ProjectMetaFilterOptionsDto,
  ProjectNurseriesMetaDto,
  ProjectReportFullDto,
  ProjectReportLightDto,
  ProjectReportMetaDto,
  ProjectReportUpdateData,
  ProjectSitesMetaDto,
  ProjectUpdateData,
  ReportCountsDto,
  SiteCreateData,
  SiteFullDto,
  SiteLightDto,
  SiteReportFullDto,
  SiteReportLightDto,
  SiteReportUpdateData,
  SiteUpdateData,
  SrpReportFullDto,
  SrpReportLightDto,
  SrpReportUpdateData
} from "@/generated/v3/entityService/entityServiceSchemas";
import { getStableQuery } from "@/generated/v3/utils";
import { useConnection } from "@/hooks/useConnection";
import ApiSlice from "@/store/apiSlice";
import { EntityName } from "@/types/common";
import { Filter, PaginatedConnectionProps } from "@/types/connection";

export type ReportFullDto =
  | DisturbanceReportFullDto
  | FinancialReportFullDto
  | NurseryReportFullDto
  | ProjectReportFullDto
  | SiteReportFullDto
  | SrpReportFullDto;

export type EntityFullDto = ReportFullDto | ProjectFullDto | SiteFullDto | NurseryFullDto;
export type EntityLightDto =
  | ProjectLightDto
  | SiteLightDto
  | NurseryLightDto
  | ProjectReportLightDto
  | NurseryReportLightDto
  | SiteReportLightDto
  | FinancialReportLightDto
  | DisturbanceReportLightDto
  | SrpReportLightDto;
export type EntityDtoType = EntityFullDto | EntityLightDto;

export type EntityUpdateData =
  | ProjectUpdateData
  | SiteUpdateData
  | NurseryUpdateData
  | ProjectReportUpdateData
  | SiteReportUpdateData
  | NurseryReportUpdateData
  | FinancialReportUpdateData
  | DisturbanceReportUpdateData
  | SrpReportUpdateData;

export type EntityIndexConnectionProps = PaginatedConnectionProps &
  FilterProp<Filter<EntityIndexQueryParams>> &
  EnabledProp &
  SideloadsProp<EntityIndexQueryParams["sideloads"]>;

export type SupportedEntity = EntityGetPathParams["entity"];

const specificEntityParams = (entity: SupportedEntity, uuid?: string) => ({ pathParams: { entity, uuid: uuid ?? "" } });

const createEntityGetConnection = <D extends EntityDtoType, U extends EntityUpdateData>(
  entity: U["type"],
  requireFullEntity: boolean = true
) => {
  const pathParamsFactory = ({ id }: IdProp) => (id == null ? undefined : { pathParams: { entity, uuid: id } });
  const factory = requireFullEntity
    ? v3Resource(entity, entityGet).singleFullResource<D>(pathParamsFactory)
    : v3Resource(entity, entityGet).singleResource<D>(pathParamsFactory);
  return factory
    .isDeleted()
    .refetch(({ id }) => {
      if (id != null) ApiSlice.pruneCache(entity, [id]);
    })
    .update<U["attributes"], EntityUpdateVariables>(entityUpdate)
    .enabledProp()
    .buildConnection();
};

const createEntityIndexConnection = <T extends EntityLightDto>(entity: SupportedEntity) =>
  v3Resource(entity, entityIndex)
    .index<T>(() => ({ pathParams: { entity } } as EntityIndexVariables))
    .pagination()
    .filter<Filter<EntityIndexQueryParams>>()
    .sideloads()
    .enabledProp()
    .refetch(() => ApiSlice.pruneIndex(entity, ""))
    .buildConnection();

const createEntityDeleter = (entity: SupportedEntity) =>
  deleterAsync(entity, entityDelete, uuid => specificEntityParams(entity, uuid));

export type EntityCreateData = EntityCreateVariables["body"]["data"];
type SpecificEntityCreateVariables<C extends EntityCreateData> = Omit<EntityCreateVariables, "body"> & {
  body: { data: C };
};
const createEntityCreateConnection = <D extends EntityDtoType, C extends EntityCreateData>(entity: C["type"]) => {
  return v3Resource<EntityCreateResponse, EntityCreateError, SpecificEntityCreateVariables<C>, {}>(entity, entityCreate)
    .create<D>(() => ({ pathParams: { entity } }))
    .buildConnection();
};

export const entityIsSupported = (entity: EntityName): entity is SupportedEntity =>
  SupportedEntities.ENTITY_TYPES.includes(entity as SupportedEntity);

export const pruneEntityCache = (entity: EntityName, uuid: string) => {
  if (entityIsSupported(entity)) {
    ApiSlice.pruneCache(entity, [uuid]);
  }
};

// The "light" version of entity connections will return the full DTO if it's what's cached in the store. However,
// the type of the entity will use the Light DTO. For the "full" version of the entity connection, if the version that's
// currently cached is the "light" version, it will issue a request to the server to get the full version.

// Projects
const fullProjectConnection = createEntityGetConnection<ProjectFullDto, ProjectUpdateData>("projects");
export const loadFullProject = connectionLoader(fullProjectConnection);
export const useFullProject = connectionHook(fullProjectConnection);
export const deleteProject = createEntityDeleter("projects");
const lightProjectConnection = createEntityGetConnection<ProjectLightDto, ProjectUpdateData>("projects", false);
export const useLightProject = connectionHook(lightProjectConnection);
export const indexProjectConnection = createEntityIndexConnection<ProjectLightDto>("projects");
export const loadProjectIndex = connectionLoader(indexProjectConnection);
export const useProjectIndex = connectionHook(indexProjectConnection);

/** Projects matching the filters, with only what the My Projects cards show. */
export const projectMetaIndexConnection = v3Resource("projectMetas", entityProjectsMetaIndex)
  .index<ProjectMetaDto>(() => ({ pathParams: { entity: "projects" } }))
  .pagination()
  .filter<Filter<EntityProjectsMetaIndexQueryParams>>()
  .enabledProp()
  .buildConnection();
export const useProjectMetaIndex = connectionHook(projectMetaIndexConnection);

/** The programmes and countries of the projects the My Projects index can list. */
const projectMetaFilterOptionsConnection = v3Resource("projectMetaFilterOptions", entityProjectsMetaFilterOptions)
  .singleByCustomId<ProjectMetaFilterOptionsDto, Record<string, unknown>>(
    () => ({ pathParams: { entity: "projects" } }),
    () => "projects"
  )
  .enabledProp()
  .buildConnection();
export const useProjectMetaFilterOptions = connectionHook(projectMetaFilterOptionsConnection);
export const useCreateProject = creationHook(
  createEntityCreateConnection<ProjectFullDto, ProjectCreateData>("projects")
);

// Sites
const fullSiteConnection = createEntityGetConnection<SiteFullDto, EntityUpdateData>("sites");
export const loadFullSite = connectionLoader(fullSiteConnection);
export const useFullSite = connectionHook(fullSiteConnection);
export const deleteSite = createEntityDeleter("sites");
export const indexSiteConnection = createEntityIndexConnection<SiteLightDto>("sites");

/** Projects with at least one site matching the filters, with site counts and trees / hectares totals. */
export const projectSitesMetaIndexConnection = v3Resource("projectSitesMetas", entitySitesMetaIndex)
  .index<ProjectSitesMetaDto>(() => ({ pathParams: { entity: "projects" } }))
  .pagination()
  .filter<Filter<EntitySitesMetaIndexQueryParams>>()
  .enabledProp()
  .buildConnection();
export const loadSiteIndex = connectionLoader(indexSiteConnection);
export const useSiteIndex = connectionHook(indexSiteConnection);
export const useCreateSite = creationHook(createEntityCreateConnection<SiteFullDto, SiteCreateData>("sites"));
const lightSiteConnection = createEntityGetConnection<SiteLightDto, SiteUpdateData>("sites");
export const loadLightSite = connectionLoader(lightSiteConnection);
export const useLightSite = connectionHook(lightSiteConnection);
const siteListConnection = v3Resource("sites").list<SiteLightDto>().buildConnection();
export const useLightSiteList = connectionHook(siteListConnection);

// Nurseries
const fullNurseryConnection = createEntityGetConnection<NurseryFullDto, EntityUpdateData>("nurseries");
export const loadFullNursery = connectionLoader(fullNurseryConnection);
export const useFullNursery = connectionHook(fullNurseryConnection);
export const deleteNursery = createEntityDeleter("nurseries");
export const indexNurseryConnection = createEntityIndexConnection<NurseryLightDto>("nurseries");

/**
 * Totals for the sites and nurseries index. The BE sends the entity plus the stable request query as the ID, so each
 * filter combination has its own cached count, sites and nurseries don't share one, and a response that arrives late
 * can't replace the count for a different filter.
 */
const siteCountsConnection = v3Resource("entityCounts", sitesCountsGet)
  .singleByCustomId<EntityCountsDto, FilterProp<SitesCountsGetQueryParams>>(
    ({ filter }) => ({ queryParams: filter }),
    ({ filter }) => `sitesCounts${getStableQuery(filter)}`
  )
  .enabledProp()
  .buildConnection();

export const useSiteCounts = (filter: SitesCountsGetQueryParams, enabled = true) =>
  useConnection(siteCountsConnection, { filter, enabled });

const nurseryCountsConnection = v3Resource("entityCounts", nurseriesCountsGet)
  .singleByCustomId<EntityCountsDto, FilterProp<NurseriesCountsGetQueryParams>>(
    ({ filter }) => ({ queryParams: filter }),
    ({ filter }) => `nurseriesCounts${getStableQuery(filter)}`
  )
  .enabledProp()
  .buildConnection();

export const useNurseryCounts = (filter: NurseriesCountsGetQueryParams, enabled = true) =>
  useConnection(nurseryCountsConnection, { filter, enabled });

/** Projects with at least one nursery matching the filters, with nursery counts and seedlings grown. */
export const projectNurseriesMetaIndexConnection = v3Resource("projectNurseriesMetas", entityNurseriesMetaIndex)
  .index<ProjectNurseriesMetaDto>(() => ({ pathParams: { entity: "projects" } }))
  .pagination()
  .filter<Filter<EntityNurseriesMetaIndexQueryParams>>()
  .enabledProp()
  .buildConnection();
export const loadNurseryIndex = connectionLoader(indexNurseryConnection);
export const useNurseryIndex = connectionHook(indexNurseryConnection);
export const useCreateNursery = creationHook(
  createEntityCreateConnection<NurseryFullDto, NurseryCreateData>("nurseries")
);
const lightNurseryConnection = createEntityGetConnection<NurseryLightDto, NurseryUpdateData>("nurseries");
export const useLightNursery = connectionHook(lightNurseryConnection);

// Project Reports
export const indexProjectReportConnection = createEntityIndexConnection<ProjectReportLightDto>("projectReports");
export const loadProjectReportIndex = connectionLoader(indexProjectReportConnection);
const fullProjectReportConnection = createEntityGetConnection<ProjectReportFullDto, ProjectReportUpdateData>(
  "projectReports"
);
const lightProjectReportConnection = createEntityGetConnection<ProjectReportLightDto, ProjectReportUpdateData>(
  "projectReports",
  false
);
export const loadFullProjectReport = connectionLoader(fullProjectReportConnection);
export const loadLightProjectReport = connectionLoader(lightProjectReportConnection);
export const useFullProjectReport = connectionHook(fullProjectReportConnection);
export const useLightProjectReport = connectionHook(lightProjectReportConnection);
export const deleteProjectReport = createEntityDeleter("projectReports");
const projectReportListConnection = v3Resource("projectReports").list<ProjectReportLightDto>().buildConnection();
/**
 * Delivers the cached light DTOs for project reports corresponding to the UUIDs in the props. Does
 * not attempt to load them from the server.
 */
export const useLightProjectReportList = connectionHook(projectReportListConnection);

// Site Reports
export const indexSiteReportConnection = createEntityIndexConnection<SiteReportLightDto>("siteReports");
export const loadSiteReportIndex = connectionLoader(indexSiteReportConnection);
const fullSiteReportConnection = createEntityGetConnection<SiteReportFullDto, SiteReportUpdateData>("siteReports");
const lightSiteReportConnection = createEntityGetConnection<SiteReportLightDto, SiteReportUpdateData>(
  "siteReports",
  false
);
export const loadFullSiteReport = connectionLoader(fullSiteReportConnection);
export const useFullSiteReport = connectionHook(fullSiteReportConnection);
export const useLightSiteReport = connectionHook(lightSiteReportConnection);
const siteReportListConnection = v3Resource("siteReports").list<SiteReportLightDto>().buildConnection();
/**
 * Delivers the cached light DTOs for site reports corresponding to the UUIDs in the props. Does
 * not attempt to load them from the server.
 */
export const useLightSiteReportList = connectionHook(siteReportListConnection);
export const loadLightSiteReportList = connectionLoader(siteReportListConnection);
export const deleteSiteReport = createEntityDeleter("siteReports");

// Nursery Reports
export const indexNurseryReportConnection = createEntityIndexConnection<NurseryReportLightDto>("nurseryReports");
export const loadNurseryReportIndex = connectionLoader(indexNurseryReportConnection);
const fullNurseryReportConnection = createEntityGetConnection<NurseryReportFullDto, NurseryReportUpdateData>(
  "nurseryReports"
);
const lightNurseryReportConnection = createEntityGetConnection<NurseryReportLightDto, NurseryReportUpdateData>(
  "nurseryReports",
  false
);
export const loadFullNurseryReport = connectionLoader(fullNurseryReportConnection);
export const useFullNurseryReport = connectionHook(fullNurseryReportConnection);
export const loadLightNurseryReport = connectionLoader(lightNurseryReportConnection);
export const useLightNurseryReport = connectionHook(lightNurseryReportConnection);
const nurseryReportListConnection = v3Resource("nurseryReports").list<NurseryReportLightDto>().buildConnection();
/**
 * Delivers the cached light DTOs for nursery reports corresponding to the UUIDs in the props. Does
 * not attempt to load them from the server.
 */
export const useLightNurseryReportList = connectionHook(nurseryReportListConnection);
export const loadLightNurseryReportList = connectionLoader(nurseryReportListConnection);
export const deleteNurseryReport = createEntityDeleter("nurseryReports");

// Financial Reports
export const indexFinancialReportConnection = createEntityIndexConnection<FinancialReportLightDto>("financialReports");
export const loadFinancialReportIndex = connectionLoader(indexFinancialReportConnection);
export const useFinancialReportIndex = connectionHook(indexFinancialReportConnection);
const fullFinancialReportConnection = createEntityGetConnection<FinancialReportFullDto, FinancialReportUpdateData>(
  "financialReports"
);
export const loadFullFinancialReport = connectionLoader(fullFinancialReportConnection);
export const useFullFinancialReport = connectionHook(fullFinancialReportConnection);
export const deleteFinancialReport = createEntityDeleter("financialReports");

// Disturbance Reports
export const indexDisturbanceReportConnection =
  createEntityIndexConnection<DisturbanceReportLightDto>("disturbanceReports");
export const loadDisturbanceReportIndex = connectionLoader(indexDisturbanceReportConnection);
export const useDisturbanceReportIndex = connectionHook(indexDisturbanceReportConnection);
const fullDisturbanceReportConnection = createEntityGetConnection<
  DisturbanceReportFullDto,
  DisturbanceReportUpdateData
>("disturbanceReports");
const lightDisturbanceReportConnection = createEntityGetConnection<
  DisturbanceReportLightDto,
  DisturbanceReportUpdateData
>("disturbanceReports", false);
export const loadFullDisturbanceReport = connectionLoader(fullDisturbanceReportConnection);
export const useFullDisturbanceReport = connectionHook(fullDisturbanceReportConnection);
export const useLightDisturbanceReport = connectionHook(lightDisturbanceReportConnection);
export const deleteDisturbanceReport = createEntityDeleter("disturbanceReports");
export const useCreateDisturbanceReport = creationHook(
  createEntityCreateConnection<DisturbanceReportFullDto, DisturbanceReportCreateData>("disturbanceReports")
);
// SRP Reports
export const indexSRPReportConnection = createEntityIndexConnection<SrpReportLightDto>("srpReports");
export const loadSRPReportIndex = connectionLoader(indexSRPReportConnection);
export const useSRPReportIndex = connectionHook(indexSRPReportConnection);
const fullSRPReportConnection = createEntityGetConnection<SrpReportFullDto, EntityUpdateData>("srpReports");
const lightSRPReportConnection = createEntityGetConnection<SrpReportLightDto, EntityUpdateData>("srpReports", false);
export const loadFullSRPReport = connectionLoader(fullSRPReportConnection);
export const useFullSRPReport = connectionHook(fullSRPReportConnection);
export const useLightSRPReport = connectionHook(lightSRPReportConnection);
const srpReportListConnection = v3Resource("srpReports").list<SrpReportLightDto>().buildConnection();
/**
 * Delivers the cached light DTOs for disturbance reports corresponding to the UUIDs in the props. Does
 * not attempt to load them from the server.
 */
export const useLightSRPReportList = connectionHook(srpReportListConnection);
export const deleteSRPReport = createEntityDeleter("srpReports");

// Report meta / counts
export const projectReportsMetaIndexConnection = v3Resource("projectReportsMetas", entityReportsMetaIndex)
  .index<ProjectReportMetaDto>(() => ({ pathParams: { entity: "projects" } }))
  .pagination()
  .filter<Filter<EntityReportsMetaIndexQueryParams>>()
  .enabledProp()
  .buildConnection();

/**
 * Prunes the cached report meta and report counts, so that any mounted connections refetch them.
 * Needed after reports are changed in a way that may affect their counts (e.g. a status change).
 */
export const pruneReportsMeta = () => {
  ApiSlice.pruneCache("projectReportsMetas");
  ApiSlice.pruneCache("reportCounts");
};

const reportCountsConnection = v3Resource("reportCounts", reportCountsGet)
  .singleByFilter<ReportCountsDto, ReportCountsGetQueryParams>()
  .enabledProp()
  .buildConnection();

/** The BE sends the stable request query as the ID, so each filter combination has its own cached counts. */
export const useReportCounts = (filter: ReportCountsGetQueryParams, enabled = true) =>
  useConnection(reportCountsConnection, { filter, enabled });

/**
 * Get the full entity connection in a component that is shared amongst entity types. It's technically
 * against the rules of hooks to use control logic to select hooks, but each of these hooks has the
 * same number of dependencies internally (they're all different versions of the same hook), so we're
 * skirting the rules in a safe way here. That being said, please don't use this if you're expecting
 * the entity value to change within the lifecycle of a mounted component.
 */
export const useFullEntity = (entity: SupportedEntity, id: string) => {
  switch (entity) {
    case "projects":
      return useFullProject({ id });
    case "sites":
      return useFullSite({ id });
    case "nurseries":
      return useFullNursery({ id });
    case "projectReports":
      return useFullProjectReport({ id });
    case "siteReports":
      return useFullSiteReport({ id });
    case "nurseryReports":
      return useFullNurseryReport({ id });
    case "financialReports":
      return useFullFinancialReport({ id });
    case "disturbanceReports":
      return useFullDisturbanceReport({ id });
    case "srpReports":
      return useFullSRPReport({ id });
    default:
      throw new Error(`Unsupported entity type [${entity}]`);
  }
};
