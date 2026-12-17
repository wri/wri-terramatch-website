import { useMediaQuery } from "@mui/material";
import { ColumnDef } from "@tanstack/react-table";
import { useT } from "@transifex/react";
import classNames from "classnames";
import { useEffect } from "react";

import CountryFlag from "@/components/dashboard/CountryFlag";
import Table from "@/components/elements/Table/Table";
import { formatTableNumber, numericSortingFn } from "@/components/elements/Table/tableUtils";
import { VARIANT_TABLE_DASHBOARD_LIST } from "@/components/elements/Table/TableVariants";
import Text from "@/components/elements/Text/Text";
import Icon, { IconNames } from "@/components/extensive/Icon/Icon";
import { useGadmChoices } from "@/connections/Gadm";
import { DASHBOARD_PROJECT_LIST_PATH, DASHBOARD_RETURN_PATH_STORAGE_KEY } from "@/constants/dashboardConsts";
import { useDashboardContext } from "@/context/dashboard.provider";
import { useRouter } from "@/router/useRouter";
import { getFrameworkName } from "@/utils/dashboardUtils";

import { useDashboardData } from "../hooks/useDashboardData";

export interface DashboardTableDataProps {
  label: string;
  valueText: string;
  value: number;
}

export interface GraphicLegendProps {
  label: string;
  value: string;
  color: string;
}

export interface DashboardDataProps {
  value?: string;
  unit?: string;
  secondValue?: string;
  graphic?: string;
  tableData?: DashboardTableDataProps[];
  maxValue?: number;
  graphicLegend?: GraphicLegendProps[];
  graphicTargetLandUseTypes?: DashboardTableDataProps[];
  objetiveText?: string;
  preferredLanguage?: string;
  landTenure?: string;
}

export interface ProjectListTableRow {
  uuid: string;
  project: string;
  organization: string;
  programme: string;
  country: { country_slug: string; label: string | undefined; image: string };
  treesPlanted: number;
  restorationHectares: number;
  jobsCreated: number;
}

const ProjectList = () => {
  const t = useT();
  const isMobile = useMediaQuery("(max-width: 1200px)");

  const desktopColumns = [
    {
      header: t("Organization"),
      accessorKey: "organization",
      meta: { width: "19%" }
    },
    {
      header: t("Programme"),
      accessorKey: "programme",
      meta: { width: "13%" }
    },
    {
      header: t("Country"),
      accessorKey: "country",
      cell: ({ getValue }) => {
        const { label, image } = getValue() as ProjectListTableRow["country"];
        return (
          <div className="flex items-center gap-2">
            <CountryFlag src={image} size="md" />
            <Text variant="text-14-light">{label}</Text>
          </div>
        );
      },
      meta: { width: "13%" }
    },
    {
      header: t("Trees Planted"),
      accessorKey: "treesPlanted",
      sortingFn: numericSortingFn,
      cell: ({ getValue }) => <span>{formatTableNumber(getValue() as number)}</span>
    },
    {
      header: t("Restoration Hectares"),
      accessorKey: "restorationHectares",
      sortingFn: numericSortingFn,
      cell: ({ getValue }) => <span>{formatTableNumber(getValue() as number)}</span>
    },
    {
      header: t("Jobs Created"),
      accessorKey: "jobsCreated",
      sortingFn: numericSortingFn,
      cell: ({ getValue }) => <span>{formatTableNumber(getValue() as number)}</span>
    }
  ] as ColumnDef<ProjectListTableRow>[];

  const columns: ColumnDef<ProjectListTableRow>[] = [
    {
      header: t("Project"),
      accessorKey: "project",
      meta: { width: isMobile ? "90%" : "23%" },
      cell: ({ row }: { row: { original: { project: string; country: { image: string }; organization: string } } }) => {
        const { project, country, organization } = row.original;
        if (isMobile) {
          return (
            <div className="flex items-start gap-2">
              <CountryFlag src={country.image} size="md" />
              <div>
                <Text variant="text-14-light">{project}</Text>
                <Text variant="text-14-light" className=" text-neutral-650">
                  {organization}
                </Text>
              </div>
            </div>
          );
        }
        return project;
      }
    },
    ...(isMobile ? [] : desktopColumns),

    {
      header: "",
      accessorKey: "link",
      enableSorting: false,
      cell: () => {
        return (
          <Icon
            name={IconNames.IC_ARROW_COLLAPSE}
            className={classNames(
              "h-3 w-3 rotate-90 text-darkCustom hover:cursor-pointer hover:text-primary",
              "mobile:h-4 mobile:w-4"
            )}
          />
        );
      }
    }
  ];

  const router = useRouter();
  const { filters, setFilters, dashboardCountries } = useDashboardContext();
  const { activeProjects } = useDashboardData(filters);
  const countryChoices = useGadmChoices({ level: 0 });

  useEffect(() => {
    sessionStorage.removeItem(DASHBOARD_RETURN_PATH_STORAGE_KEY);
  }, []);

  const DATA_TABLE_PROJECT_LIST: ProjectListTableRow[] = activeProjects
    ? activeProjects
        .map((item: any) => {
          const country = item.level0Project?.[0];
          return {
            uuid: item.uuid,
            project: item.name,
            organization: item.organisationName,
            programme: getFrameworkName(item.frameworkKey),
            country: {
              country_slug: country ?? "",
              label: countryChoices.find(choice => choice.id === country)?.name,
              image: `/flags/${country?.toLowerCase()}.svg`
            },
            treesPlanted: item.treesPlantedCount ?? 0,
            restorationHectares: item.totalHectaresRestoredSum ?? 0,
            jobsCreated: item.totalJobsCreated ?? 0
          };
        })
        .sort(
          (a: { organization: string }, b: { organization: any }) => a.organization?.localeCompare(b.organization) || 0
        )
    : [];

  return (
    <div className="h-full overflow-scroll bg-neutral-70 py-8 px-14 mobile:overflow-hidden mobile:p-0">
      <Table
        columns={columns}
        data={DATA_TABLE_PROJECT_LIST}
        variant={VARIANT_TABLE_DASHBOARD_LIST}
        contentClassName="h-full max-h-full overflow-auto pr-2 mobile:pr-0 pb-[120px]"
        hasPagination={true}
        classNameWrapper="!overflow-visible mobile:px-0"
        invertSelectPagination={true}
        onRowClick={(row: {
          project: string;
          country: { image: string; country_slug: string };
          organization: string;
          uuid: string;
        }) => {
          const countrySlug = row.country.country_slug;
          const selectedCountry =
            dashboardCountries?.find(country => country.country_slug === countrySlug) ?? filters.country;

          setFilters(prevValues => ({
            ...prevValues,
            uuid: row.uuid,
            country: selectedCountry
          }));
          sessionStorage.setItem(DASHBOARD_RETURN_PATH_STORAGE_KEY, DASHBOARD_PROJECT_LIST_PATH);
          router.push({
            pathname: "/dashboard",
            query: {
              country: countrySlug,
              uuid: row.uuid
            }
          });
        }}
        initialTableState={{ pagination: { pageSize: 10 } }}
        classPagination="mobile:absolute mobile:bottom-0 mobile:bg-neutral-70 mobile:py-4 mobile:w-full mobile:shadow-dashboard"
      />
    </div>
  );
};

export default ProjectList;
