import React, { createContext, FC, PropsWithChildren, useCallback, useContext, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { useGadmChoices } from "@/connections/Gadm";
import { useLatestRef } from "@/hooks/useLatestRef";
import { toUrlValue, UrlFilters, useUrlFilters } from "@/hooks/useUrlFilters";
import { convertCodesToNames, convertNamesToCodes } from "@/utils/landscapeUtils";

export interface CountriesProps {
  data: {
    label: string;
    icon: string;
  };
  id: number;
  country_slug: string;
}

const DASHBOARD_FILTER_KEYS = ["programmes", "landscapes", "country", "organizations", "cohort", "uuid"] as const;

type DashboardFilterKey = (typeof DASHBOARD_FILTER_KEYS)[number];

export type DashboardFilters = {
  programmes: string[];
  landscapes: string[];
  country: CountriesProps;
  organizations: string[];
  cohort: string[];
  uuid: string;
};

/** The filters to change; the ones left out keep their value. The country is given by its slug. */
export type DashboardFilterChanges = Partial<Omit<DashboardFilters, "country"> & { country: string }>;

export type SetDashboardFilters = (changes: DashboardFilterChanges) => void;

export type OpenDashboardProject = (uuid: string, country?: string | null) => void;

type DashboardType = {
  filters: DashboardFilters;
  setFilters: SetDashboardFilters;
  /** Goes to the project's dashboard page, keeping the other filters. */
  openProject: OpenDashboardProject;
  searchTerm: string;
  setSearchTerm: React.Dispatch<React.SetStateAction<string>>;
  lastUpdatedAt?: string;
  setLastUpdatedAt?: React.Dispatch<React.SetStateAction<string>>;
};

const NO_COUNTRY: CountriesProps = { country_slug: "", id: 0, data: { label: "", icon: "" } };

const defaultValues: DashboardType = {
  filters: {
    programmes: [],
    landscapes: [],
    country: NO_COUNTRY,
    organizations: [],
    cohort: [],
    uuid: ""
  },
  setFilters: () => {},
  openProject: () => {},
  searchTerm: "",
  setSearchTerm: () => {},
  lastUpdatedAt: "",
  setLastUpdatedAt: () => {}
};
const DashboardContext = createContext<DashboardType>(defaultValues);

const normalizeCohort = (cohort: string) => (cohort === "terrafund-3" ? "terrafund-cohort-3" : cohort);

const toUrlFilters = ({ landscapes, country, uuid, ...lists }: DashboardFilterChanges) => {
  const urlFilters: Partial<UrlFilters<DashboardFilterKey>> = { ...lists };
  if (landscapes != null) urlFilters.landscapes = convertNamesToCodes(landscapes);
  if (country != null) urlFilters.country = toUrlValue(country);
  if (uuid != null) urlFilters.uuid = toUrlValue(uuid);
  return urlFilters;
};

export const DashboardProvider: FC<PropsWithChildren> = ({ children }) => {
  const { filters: urlFilters, setFilters: setUrlFilters } = useUrlFilters(DASHBOARD_FILTER_KEYS);
  const { search } = useLocation();
  const searchRef = useLatestRef(search);
  const navigate = useNavigate();
  const countryChoices = useGadmChoices({ level: 0 });
  const [searchTerm, setSearchTerm] = useState("");
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string>("");

  const countrySlug = urlFilters.country[0] ?? "";
  const country = useMemo<CountriesProps>(() => {
    if (countrySlug === "") return NO_COUNTRY;

    const slug = countrySlug.toLowerCase();
    const choice = countryChoices.find(({ id }) => String(id).toLowerCase() === slug);
    return { country_slug: countrySlug, id: 1, data: { label: choice?.name ?? "", icon: `/flags/${slug}.svg` } };
  }, [countryChoices, countrySlug]);

  const filters = useMemo<DashboardFilters>(
    () => ({
      programmes: urlFilters.programmes,
      landscapes: convertCodesToNames(urlFilters.landscapes),
      country,
      organizations: urlFilters.organizations,
      cohort: urlFilters.cohort.map(normalizeCohort),
      uuid: urlFilters.uuid[0] ?? ""
    }),
    [country, urlFilters]
  );

  const setFilters = useCallback<SetDashboardFilters>(changes => setUrlFilters(toUrlFilters(changes)), [setUrlFilters]);

  const openProject = useCallback<OpenDashboardProject>(
    (uuid, projectCountry) => {
      const params = new URLSearchParams(searchRef.current);
      params.set("uuid", uuid);
      if (projectCountry != null && projectCountry !== "") params.set("country", projectCountry);
      navigate({ pathname: "/dashboard", search: params.toString() });
    },
    [navigate, searchRef]
  );

  const contextValue: DashboardType = {
    filters,
    setFilters,
    openProject,
    searchTerm,
    setSearchTerm,
    lastUpdatedAt,
    setLastUpdatedAt
  };
  return <DashboardContext.Provider value={contextValue}>{children}</DashboardContext.Provider>;
};

export const useDashboardContext = () => useContext(DashboardContext);
