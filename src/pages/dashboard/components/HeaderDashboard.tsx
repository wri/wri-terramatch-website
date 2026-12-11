import useMediaQuery from "@mui/material/useMediaQuery";
import { useT } from "@transifex/react";
import classNames from "classnames";
import React, { useEffect, useMemo, useRef, useState } from "react";

import { Choice } from "@/admin/types/common";
import CountryFlag from "@/components/dashboard/CountryFlag";
import Button from "@/components/elements/Button/Button";
import {
  VARIANT_DROPDOWN_COLLAPSE,
  VARIANT_DROPDOWN_HEADER
} from "@/components/elements/Inputs/Dropdown/DropdownVariant";
import Menu from "@/components/elements/Menu/Menu";
import { MENU_ITEM_VARIANT_SEARCH } from "@/components/elements/MenuItem/MenuItemVariant";
import FilterSearchBox from "@/components/elements/TableFilters/Inputs/FilterSearchBox";
import { FILTER_SEARCH_BOX_AIRTABLE } from "@/components/elements/TableFilters/Inputs/FilterSearchBoxVariants";
import Text from "@/components/elements/Text/Text";
import ToolTip from "@/components/elements/Tooltip/Tooltip";
import Icon, { IconNames } from "@/components/extensive/Icon/Icon";
import { CountriesProps } from "@/components/generic/Layout/DashboardLayout";
import { useDashboardContext } from "@/context/dashboard.provider";
import { useLoading } from "@/context/loaderAdmin.provider";
import { DashboardProjectsLightDto } from "@/generated/v3/dashboardService/dashboardServiceSchemas";
import { useLandscapeOptions } from "@/hooks/translation/useLandscapeMappings";
import { useOnMount } from "@/hooks/useOnMount";
import { EMPTY_I18N } from "@/i18n/util";
import { useRouter } from "@/router/useRouter";
import { OptionValue } from "@/types/common";
import { isNotNull } from "@/utils/array";
import { convertCodesToNames, convertNamesToCodes } from "@/utils/landscapeUtils";

import { useDashboardData } from "../hooks/useDashboardData";
import BlurContainer from "./BlurContainer";
import ResponsiveDropdownContainer from "./ResponsiveDropdownContainer";

export const PROJECT_INSIGHTS_SECTION_TOOLTIP =
  "In 2025, the Project Insights section will contain additional analyses showing trends and insights.";

interface HeaderDashboardProps {
  isProjectInsightsPage?: boolean;
  isProjectListPage?: boolean;
  isProjectPage?: boolean;
  isHomepage?: boolean;
  isImpactStoryPage?: boolean;
  gadmCountries: Choice[];
  defaultSelectedCountry: CountriesProps | undefined;
  setSelectedCountry: (country?: CountriesProps) => void;
}

const HeaderDashboard = (props: HeaderDashboardProps) => {
  const {
    isProjectInsightsPage,
    isProjectListPage,
    isProjectPage,
    isHomepage,
    isImpactStoryPage,
    gadmCountries,
    setSelectedCountry
  } = props;
  const t = useT();
  const landscapeOptions = useLandscapeOptions();
  const router = useRouter();
  const { showLoader, hideLoader } = useLoading();
  const { filters, setFilters, setSearchTerm, searchTerm, lastUpdatedAt, setLastUpdatedAt } = useDashboardContext();
  const { activeProjects, lastUpdatedAt: lastUpdatedFromData } = useDashboardData(filters);

  useEffect(() => {
    setLastUpdatedAt?.(lastUpdatedFromData ?? "");
  }, [setLastUpdatedAt, lastUpdatedFromData]);

  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const isMobile = useMediaQuery("(max-width: 1200px)");

  const optionsCohort = [
    { title: "TerraFund Cohort One", value: "terrafund-cohort-1" },
    { title: "TerraFund Cohort Two", value: "terrafund-cohort-2" },
    { title: "TerraFund Cohort Three", value: "terrafund-cohort-3" }
  ];

  const activeCountries = useMemo(() => {
    if (!activeProjects || !gadmCountries || !gadmCountries.length) return [];

    const uniqueCountrySlugs = [...new Set(activeProjects.map(project => project.level0Project?.[0]))].filter(
      isNotNull
    );
    const countries = uniqueCountrySlugs
      .map(slug => {
        const gadmCountry = gadmCountries.find(country => {
          return String(country.id).toLowerCase() === slug.toLowerCase();
        });

        if (!gadmCountry) return null;

        return {
          country_slug: slug,
          id: gadmCountry.id,
          data: {
            label: gadmCountry.name,
            icon: `/flags/${slug.toLowerCase()}.svg`
          }
        } as CountriesProps;
      })
      .filter((country): country is CountriesProps => country !== null);

    return countries.sort((a, b) => a.data.label.localeCompare(b.data.label));
  }, [activeProjects, gadmCountries]);

  const optionMenu = activeProjects || [];

  const organizationOptions = [
    {
      title: t("Non-profit Organization"),
      value: "non-profit-organization"
    },
    {
      title: t("Enterprise Organization"),
      value: "for-profit-organization"
    }
  ];

  const resetValues = () => {
    setFilters({
      programmes: [],
      landscapes: [],
      country: {
        country_slug: "",
        id: 0,
        data: {
          label: "",
          icon: ""
        }
      },
      organizations: [],
      cohort: [],
      uuid: ""
    });
    setSearchTerm("");
  };

  const isFirstRender = useRef(true);
  const isUpdatingRef = useRef(false);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (isUpdatingRef.current) {
      return;
    }

    const query: any = {
      ...router.query,
      programmes: filters.programmes,
      landscapes: convertNamesToCodes(filters.landscapes),
      country: filters.country?.country_slug || undefined,
      organizations: filters.organizations,
      cohort: filters.cohort,
      uuid: filters.uuid
    };

    Object.keys(query).forEach(key => !query[key]?.length && delete query[key]);

    const currentQueryString = JSON.stringify(router.query);
    const newQueryString = JSON.stringify(query);

    if (currentQueryString !== newQueryString) {
      isUpdatingRef.current = true;

      router
        .replace(
          {
            pathname: router.pathname,
            query: query
          },
          undefined,
          { shallow: true }
        )
        .finally(() => {
          isUpdatingRef.current = false;
        });
    }
  }, [
    router,
    filters.programmes,
    filters.landscapes,
    filters.country?.country_slug,
    filters.organizations,
    filters.cohort,
    filters.uuid
  ]);

  useOnMount(() => {
    const { programmes, landscapes, country, organizations, cohort, uuid } = router.query;
    const countrySlug = Array.isArray(country) ? country[0] : country;
    const selectedCountry = gadmCountries.find(
      c => String(c.id).toLowerCase() === String(countrySlug ?? "").toLowerCase()
    );

    const newFilters = {
      programmes: programmes ? (Array.isArray(programmes) ? programmes : [programmes]) : [],
      landscapes: landscapes ? convertCodesToNames(Array.isArray(landscapes) ? landscapes : [landscapes]) : [],
      country: countrySlug
        ? {
            country_slug: String(countrySlug),
            id: 1,
            data: {
              label: selectedCountry?.name ?? "",
              icon: `/flags/${String(countrySlug).toLowerCase()}.svg`
            }
          }
        : filters.country,
      organizations: organizations ? (Array.isArray(organizations) ? organizations : [organizations]) : [],
      cohort: (Array.isArray(cohort) ? cohort : cohort ? [cohort] : []).map(value =>
        value === "terrafund-3" ? "terrafund-cohort-3" : value
      ),
      uuid: (uuid as string) || ""
    };

    setFilters(newFilters);
  });

  useEffect(() => {
    if (filters.country?.country_slug == null || filters.country.country_slug === "" || gadmCountries.length === 0) {
      return;
    }

    const selectedCountry = gadmCountries.find(
      country => String(country.id).toLowerCase() === String(filters.country.country_slug).toLowerCase()
    );

    if (selectedCountry == null) {
      return;
    }

    if (filters.country.data.label === selectedCountry.name && filters.country.data.icon !== "") {
      return;
    }

    setFilters(prevValues => ({
      ...prevValues,
      country: {
        ...prevValues.country,
        id: 1,
        data: {
          label: selectedCountry.name,
          icon: `/flags/${String(prevValues.country.country_slug).toLowerCase()}.svg`
        }
      }
    }));
  }, [
    filters.country?.country_slug,
    filters.country?.data?.icon,
    filters.country?.data?.label,
    gadmCountries,
    setFilters
  ]);

  const handleChange = (selectName: string, value: OptionValue[]) => {
    setFilters(prevValues => ({
      ...prevValues,
      uuid: "",
      [selectName]: value
    }));
  };

  const handleChangeCountry = (value: OptionValue[]) => {
    const selectedCountry = activeCountries?.find((country: CountriesProps) => country.id === value[0]);

    if (selectedCountry) {
      setSelectedCountry(selectedCountry);
      setFilters(prevValues => ({
        ...prevValues,
        uuid: "",
        country: selectedCountry
      }));
    } else {
      setFilters(prevValues => ({
        ...prevValues,
        uuid: "",
        country: {
          country_slug: "",
          id: 0,
          data: {
            label: "",
            icon: ""
          }
        }
      }));
    }
  };

  const valueForCountry = useMemo(() => {
    if (filters.country?.country_slug == null || filters.country.country_slug === "") {
      return [];
    }

    const countryExists = activeCountries.some(country => String(country.id) === String(filters.country?.id));

    if (countryExists) {
      return [filters.country.id];
    }

    if (filters.country.country_slug) {
      const matchingCountry = activeCountries.find(country => country.country_slug === filters.country.country_slug);

      if (matchingCountry) {
        return [matchingCountry.id];
      }
    }

    return [];
  }, [filters.country, activeCountries]);

  const valueForCohort = useMemo(
    () => (filters.cohort && filters.cohort.length > 0 ? filters.cohort : []),
    [filters.cohort]
  );

  const getHeaderTitle = () => {
    if (isProjectInsightsPage) {
      return t("Project Insights");
    }
    if (isProjectListPage) {
      return t("Project List");
    }
    if (isHomepage) {
      return t("Learn More");
    }
    if (isImpactStoryPage) {
      return t("Impact Story");
    }
    return t("TerraMatch Dashboards");
  };

  const isValidDate = (value: string | undefined): boolean => {
    return value != null && !isNaN(new Date(value).getTime());
  };

  return (
    <header
      className={classNames("flex max-w-full justify-between gap-3 bg-dashboardHeader bg-cover", {
        "px-4 pb-4 pt-5": !isHomepage,
        "bg-center px-14 pt-5 pb-4": isHomepage
      })}
    >
      <div className="flex max-w-full flex-1 flex-wrap gap-3">
        <Text
          variant={isMobile ? "text-24-bold" : "text-28-bold"}
          className="relative w-full whitespace-nowrap text-white"
        >
          {getHeaderTitle()}
          {isProjectInsightsPage && (
            <ToolTip
              title={EMPTY_I18N}
              content={t(PROJECT_INSIGHTS_SECTION_TOOLTIP)}
              placement="top"
              width="w-64 lg:w-96"
              trigger="click"
              className="ml-1 !inline-block !whitespace-normal"
            >
              <Icon name={IconNames.INFO_CIRCLE} className="h-3.5 w-3.5 text-white lg:h-5 lg:w-5" />
            </ToolTip>
          )}
          <Text variant={isMobile ? "text-16" : "text-18"} as={"span"} className="absolute top-1 text-white lg:top-2">
            &nbsp;&nbsp;{t("BETA")}
          </Text>
        </Text>
        {!isHomepage && (
          <Text variant="text-16" className="absolute top-3 right-3 text-white">
            {t("Last Updated on {date}", {
              date: isValidDate(lastUpdatedAt) ? new Date(String(lastUpdatedAt))?.toISOString().split("T")[0] : ""
            })}
          </Text>
        )}
        {!isProjectInsightsPage && !isHomepage && (
          <>
            <div className="hidden w-full items-center gap-2 mobile:flex">
              {router.pathname !== "/dashboard" && (
                <BlurContainer className="hidden lg:min-w-[287px] mobile:block">
                  <FilterSearchBox
                    onChange={e => setSearchTerm(e)}
                    placeholder="Search"
                    variant={FILTER_SEARCH_BOX_AIRTABLE}
                    value={searchTerm}
                  />
                </BlurContainer>
              )}
              {!isImpactStoryPage && (
                <BlurContainer
                  className={classNames("flex min-w-0 items-center justify-center", {
                    "h-10 max-h-10 w-10 flex-none": router.pathname !== "/dashboard"
                  })}
                >
                  <button
                    onClick={() => {
                      setIsFiltersOpen(true);
                    }}
                    className={classNames("relative z-[4] flex w-full items-center justify-center gap-2 py-2")}
                  >
                    <Icon name={IconNames.FILTER} className="h-3 w-3 text-white" />
                    {(router.pathname === "/dashboard" || isProjectInsightsPage) && (
                      <Text variant="text-14-bold" className="text-white">
                        Filters
                      </Text>
                    )}
                  </button>
                </BlurContainer>
              )}
            </div>
            <div
              className={classNames(
                "flexl-col flex w-full max-w-full items-start gap-3 overflow-x-clip overflow-y-visible transition-all duration-300 small:items-center mobile:absolute mobile:left-0 mobile:z-30 mobile:flex-col mobile:bg-white",
                {
                  "mobile:top-[60px] mobile:h-[calc(100vh-60px)]": isFiltersOpen,
                  "mobile:-top-full": !isFiltersOpen
                }
              )}
            >
              <div className="hidden w-full items-center justify-center py-4 mobile:flex">
                <Text variant={"text-16-bold"} className="text-black">
                  Filters
                </Text>
                <button
                  onClick={() => {
                    setIsFiltersOpen(false);
                  }}
                >
                  <Icon name={IconNames.CLEAR} className="absolute right-0 mr-2 h-4 w-4 text-black" />
                </button>
              </div>
              <div className="flex max-w-[90%] flex-wrap items-center gap-3 overflow-visible small:flex-nowrap mobile:w-full mobile:max-w-full mobile:flex-col">
                <ResponsiveDropdownContainer
                  className="min-w-[196px] lg:min-w-[216px] wide:min-w-[236px]"
                  disabled={isProjectPage}
                  isMobile={isMobile}
                  showClear
                  showSelectAll
                  showLabelAsMultiple
                  multiSelect
                  prefix={
                    <Text variant={isMobile ? "text-14-semibold" : "text-14-light"}>
                      {isMobile ? t("Landscape") : t("Landscape:")}
                    </Text>
                  }
                  inputVariant="text-14-semibold"
                  variant={isMobile ? VARIANT_DROPDOWN_COLLAPSE : VARIANT_DROPDOWN_HEADER}
                  placeholder={t("All Data")}
                  multipleText={t("Multiple Landscapes")}
                  value={filters.landscapes}
                  onChange={value => {
                    handleChange("landscapes", value);
                  }}
                  onClear={() => {
                    handleChange("landscapes", []);
                  }}
                  options={landscapeOptions}
                  optionClassName="hover:bg-grey-200"
                  containerClassName="z-[4] w-full"
                />
                <ResponsiveDropdownContainer
                  key={`country-${filters.country?.id || "empty"}-${valueForCountry.join("-")}`}
                  className="z-[3] min-w-[175px] lg:min-w-[195px] wide:min-w-[215px] [&:has([aria-expanded=true])]:z-[60]"
                  disabled={isProjectPage}
                  isMobile={isMobile}
                  showClear
                  prefix={
                    <Text variant={isMobile ? "text-14-semibold" : "text-14-light"}>
                      {isMobile ? t("Country") : t("Country:")}
                    </Text>
                  }
                  inputVariant="text-14-semibold"
                  variant={isMobile ? VARIANT_DROPDOWN_COLLAPSE : VARIANT_DROPDOWN_HEADER}
                  placeholder={t("All Data")}
                  value={valueForCountry}
                  onChange={value => {
                    handleChangeCountry(value);
                  }}
                  onClear={() => {
                    setSelectedCountry(undefined);
                    setFilters(prevValues => ({
                      ...prevValues,
                      uuid: "",
                      country: {
                        country_slug: "",
                        id: 0,
                        data: {
                          label: "",
                          icon: ""
                        }
                      }
                    }));
                  }}
                  options={activeCountries.map((country: CountriesProps) => ({
                    title: t(country.data.label),
                    value: country.id,
                    prefix: <CountryFlag src={country.data.icon} size="sm" />
                  }))}
                  optionClassName="hover:bg-grey-200"
                  containerClassName="w-full"
                />
                <ResponsiveDropdownContainer
                  className="min-w-[242px] lg:min-w-[272px] wide:min-w-[292px]"
                  disabled={isProjectPage}
                  isMobile={isMobile}
                  showSelectAll
                  showLabelAsMultiple
                  showClear
                  prefix={
                    <Text variant={isMobile ? "text-14-semibold" : "text-14-light"}>
                      {isMobile ? t("Organization Type") : t("Organization Type:")}
                    </Text>
                  }
                  inputVariant="text-14-semibold"
                  multiSelect
                  variant={isMobile ? VARIANT_DROPDOWN_COLLAPSE : VARIANT_DROPDOWN_HEADER}
                  placeholder={t("All Data")}
                  multipleText={t("Multiple Organizations Types")}
                  value={filters.organizations}
                  onChange={value => {
                    handleChange("organizations", value);
                  }}
                  onClear={() => {
                    handleChange("organizations", []);
                  }}
                  options={organizationOptions}
                  optionClassName="hover:bg-grey-200"
                  containerClassName="z-[2] w-full"
                />
                <ResponsiveDropdownContainer
                  key={`cohort-${filters.cohort.join("-") || "empty"}`}
                  className="z-[1] min-w-[200px] lg:min-w-[220px] wide:min-w-[240px] [&:has([aria-expanded=true])]:z-[60]"
                  disabled={isProjectPage}
                  isMobile={isMobile}
                  showSelectAll
                  showLabelAsMultiple
                  showClear
                  prefix={
                    <Text variant={isMobile ? "text-14-semibold" : "text-14-light"}>
                      {isMobile ? t("Cohort") : t("Cohort:")}
                    </Text>
                  }
                  inputVariant="text-14-semibold"
                  multiSelect
                  variant={isMobile ? VARIANT_DROPDOWN_COLLAPSE : VARIANT_DROPDOWN_HEADER}
                  placeholder={t("All Data")}
                  multipleText={t("Multiple Cohorts")}
                  value={valueForCohort}
                  onChange={(value: OptionValue[]) => {
                    handleChange("cohort", value);
                  }}
                  onClear={() => {
                    handleChange("cohort", []);
                  }}
                  options={optionsCohort}
                  optionClassName="hover:bg-grey-200"
                  containerClassName="w-full"
                />
              </div>
              <div className="flex h-full w-auto flex-col items-start justify-between gap-3 lg:min-w-[287px] small:w-[-webkit-fill-available] small:flex-row small:items-center mobile:w-full mobile:justify-end mobile:p-4">
                {isMobile && (
                  <Button variant="primary" fullWidth onClick={resetValues} disabled={isProjectPage}>
                    {t("Clear Filters")}
                  </Button>
                )}
                {!isMobile && (
                  <button
                    className="text-14-semibold min-h-10 whitespace-nowrap p-1 text-white disabled:opacity-70"
                    onClick={resetValues}
                    disabled={isProjectPage}
                  >
                    {t("Clear Filters")}
                  </button>
                )}
                {isProjectListPage && (
                  <Menu
                    classNameContentMenu="max-w-[196px] lg:max-w-[287px] w-inherit max-h-[252px]"
                    menuItemVariant={MENU_ITEM_VARIANT_SEARCH}
                    disabled={searchTerm.length < 3 || !optionMenu.length}
                    isDefaultOpen={true}
                    menu={optionMenu.map((option: DashboardProjectsLightDto, index: number) => ({
                      id: String(index),
                      render: () => (
                        <span
                          className="leading-[normal] tracking-[normal]"
                          onClick={async () => {
                            showLoader();
                            setFilters(prevValues => ({
                              ...prevValues,
                              uuid: option.uuid,
                              country:
                                activeCountries?.find(country => country.country_slug === option.level0Project?.[0]) ||
                                prevValues.country
                            }));
                            router.push({
                              pathname: "/dashboard",
                              query: {
                                country: option.level0Project?.[0] ?? "",
                                uuid: option.uuid
                              }
                            });
                            hideLoader();
                          }}
                        >
                          <Text variant="text-12-semibold" className="text-darkCustom" as="span">
                            {t(option.level0Project?.[0] ?? "")},&nbsp;{t(option.organisationName ?? "")},&nbsp;
                          </Text>
                          <Text variant="text-12-light" className="text-darkCustom" as="span">
                            {t(option.name ?? "")},&nbsp;{t(option.frameworkKey ?? "")}
                          </Text>
                        </span>
                      )
                    }))}
                  >
                    {!isMobile && (
                      <BlurContainer className="lg:min-w-[287px]">
                        <FilterSearchBox
                          onChange={e => setSearchTerm(e)}
                          placeholder="Search"
                          variant={FILTER_SEARCH_BOX_AIRTABLE}
                          value={searchTerm}
                        />
                      </BlurContainer>
                    )}
                  </Menu>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </header>
  );
};

export default HeaderDashboard;
