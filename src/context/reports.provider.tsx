import React, { createContext, ReactNode, useCallback, useContext, useMemo } from "react";

import { IndexAccordionStates } from "@/hooks/useIndexAccordionOpen";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import {
  EMPTY_REPORT_FILTERS,
  fromReportFilterUrl,
  REPORT_FILTER_URL_KEYS,
  ReportFilterState,
  toReportFilterUrl
} from "@/pages/reports/components/reportFilter.constants";

export type ReportsFilterValues = {
  dueDateFrom: string;
  dueDateTo: string;
  dueMonth: string;
  dueYear: string;
  reportTypes: string[];
  statuses: string[];
  updateStatuses: string[];
};

type ReportsType = {
  // Each tab keeps its own filters, so a filter applied in one tab doesn't affect the other, and is still there after
  // switching back.
  filtersByTab: Record<string, ReportFilterState>;
  setFiltersByTab: React.Dispatch<React.SetStateAction<Record<string, ReportFilterState>>>;
  searchTerm: string;
  setSearchTerm: React.Dispatch<React.SetStateAction<string>>;
  queryByTab: Record<string, string>;
  setQueryByTab: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  accordionStates: IndexAccordionStates;
};

const ReportsContext = createContext<ReportsType | undefined>(undefined);

export const ReportsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [filtersByTab, setFiltersByTab] = React.useState<Record<string, ReportFilterState>>({});
  const [searchTerm, setSearchTerm] = React.useState("");
  const [queryByTab, setQueryByTab] = React.useState<Record<string, string>>({});
  const [accordionStates] = React.useState<IndexAccordionStates>(() => new Map());

  return (
    <ReportsContext.Provider
      value={{
        filtersByTab,
        setFiltersByTab,
        searchTerm,
        setSearchTerm,
        queryByTab,
        setQueryByTab,
        accordionStates
      }}
    >
      {children}
    </ReportsContext.Provider>
  );
};

export const useReportsContext = () => {
  const context = useContext(ReportsContext);
  if (context == null) {
    throw new Error("useReportsContext must be used within a ReportsProvider");
  }
  return context;
};

/**
 * The report filters of the given tab, and a setter that only changes that tab's filters. With `inUrl`, for the tab
 * in view on the reports index, the filters are kept in the URL instead, and `filtersByTab` only remembers the
 * filters of the other tabs.
 */
export const useReportsTabFilters = (tab: string, inUrl = false) => {
  const { filtersByTab, setFiltersByTab } = useReportsContext();
  const setTabFilters = useCallback(
    (filters: ReportFilterState) => setFiltersByTab(current => ({ ...current, [tab]: filters })),
    [setFiltersByTab, tab]
  );

  const { filters: urlFilters, setFilters: setUrlFilters } = useUrlFilters(REPORT_FILTER_URL_KEYS);
  const urlReportFilters = useMemo(() => fromReportFilterUrl(urlFilters), [urlFilters]);
  const setUrlReportFilters = useCallback(
    (filters: ReportFilterState) => setUrlFilters(toReportFilterUrl(filters)),
    [setUrlFilters]
  );

  return inUrl
    ? { filters: urlReportFilters, setFilters: setUrlReportFilters }
    : { filters: filtersByTab[tab] ?? EMPTY_REPORT_FILTERS, setFilters: setTabFilters };
};
