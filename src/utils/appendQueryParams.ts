import queryString from "query-string";

/**
 * Appends `params` to `href` (which may already have a query string), skipping null / empty values. A list is added as
 * one param per value.
 */
export const appendQueryParams = (href: string, params: Record<string, string | string[] | null | undefined>) =>
  queryString.stringifyUrl({ url: href, query: params }, { skipNull: true, skipEmptyString: true, sort: false });
