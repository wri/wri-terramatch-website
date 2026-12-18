import { useCallback, useEffect, useRef, useState } from "react";

import { toUrlValue, useUrlFilters } from "@/hooks/useUrlFilters";
import { useValueChanged } from "@/hooks/useValueChanged";

export const INDEX_SEARCH_DEBOUNCE_MS = 300;

export const SEARCH_URL_KEYS = ["search"] as const;

const VIEW_URL_KEYS = ["project"] as const;

/**
 * The search term of an index page. `query` follows the input as the user types. `debouncedQuery` is the
 * term in effect, and is kept in the URL. `inputKey` changes when the URL's term changes other than from the
 * input (e.g. a nav link to the page), so keying the search input on it makes the input show the new term.
 */
export const useIndexUrlSearch = () => {
  const { filters, setFilters } = useUrlFilters(SEARCH_URL_KEYS);
  const debouncedQuery = filters.search[0] ?? "";
  const [query, setQuery] = useState(debouncedQuery);
  const [inputKey, setInputKey] = useState(0);
  // The term this hook last put in the URL, to tell its own changes apart from the others.
  const writtenQueryRef = useRef(debouncedQuery);

  useValueChanged(debouncedQuery, () => {
    if (debouncedQuery === writtenQueryRef.current) return;
    writtenQueryRef.current = debouncedQuery;
    setQuery(debouncedQuery);
    setInputKey(key => key + 1);
  });

  useEffect(() => {
    const term = query.trim();
    if (term === debouncedQuery) return;

    const timeoutId = window.setTimeout(() => {
      writtenQueryRef.current = term;
      setFilters({ search: toUrlValue(term) });
    }, INDEX_SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [debouncedQuery, query, setFilters]);

  return { query, setQuery, debouncedQuery, inputKey };
};

type UseIndexViewStateOptions = {
  allProjectsValue: string;
  onViewChange: () => void;
};

/** The project view and search term of an index page, both kept in the URL. */
export const useIndexViewState = ({ allProjectsValue, onViewChange }: UseIndexViewStateOptions) => {
  const { filters, setFilters } = useUrlFilters(VIEW_URL_KEYS);
  const view = filters.project[0] ?? allProjectsValue;
  const search = useIndexUrlSearch();

  const handleViewChange = useCallback(
    (value: string) => {
      onViewChange();
      setFilters({ project: value === allProjectsValue ? [] : [value] });
    },
    [allProjectsValue, onViewChange, setFilters]
  );

  return { view, ...search, handleViewChange };
};
