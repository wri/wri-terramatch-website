import { act, renderHook } from "@testing-library/react";
import { FC, PropsWithChildren } from "react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";

import { toUrlValue, useIsFilterChangeUrl, useUrlFilters } from "./useUrlFilters";

const KEYS = ["status", "search"] as const;

const renderUrlFilters = (initialUrl: string) => {
  const wrapper: FC<PropsWithChildren> = ({ children }) => (
    <MemoryRouter initialEntries={[initialUrl]}>{children}</MemoryRouter>
  );
  return renderHook(
    () => ({
      ...useUrlFilters(KEYS),
      isFilterChangeUrl: useIsFilterChangeUrl(),
      location: useLocation(),
      navigate: useNavigate()
    }),
    {
      wrapper
    }
  );
};

describe("useUrlFilters", () => {
  it("reads the filters from the URL", () => {
    const { result } = renderUrlFilters("/sites?status=draft&status=approved&search=forest&project=abc");

    expect(result.current.filters).toEqual({ status: ["draft", "approved"], search: ["forest"] });
  });

  it("writes only the changed filters, and keeps the other params", () => {
    const { result } = renderUrlFilters("/sites?project=abc&status=draft&search=forest");

    act(() => result.current.setFilters({ status: ["approved", "due"] }));

    expect(result.current.location.pathname).toBe("/sites");
    expect(new URLSearchParams(result.current.location.search).getAll("status")).toEqual(["approved", "due"]);
    expect(result.current.filters).toEqual({ status: ["approved", "due"], search: ["forest"] });
    expect(new URLSearchParams(result.current.location.search).get("project")).toBe("abc");
  });

  it("tells its own changes apart from a link that replaces the URL", () => {
    const { result } = renderUrlFilters("/sites?status=draft");
    expect(result.current.isFilterChangeUrl).toBe(false);

    act(() => result.current.setFilters({ status: ["approved"] }));
    expect(result.current.isFilterChangeUrl).toBe(true);

    act(() => result.current.navigate("/sites", { replace: true }));
    expect(result.current.isFilterChangeUrl).toBe(false);
  });

  it("removes a filter that is set to no values", () => {
    const { result } = renderUrlFilters("/sites?status=draft&search=forest");

    act(() => result.current.setFilters({ search: toUrlValue("") }));

    expect(result.current.location.search).toBe("?status=draft");
  });

  it("keeps both of two changes made one after the other", () => {
    const { result } = renderUrlFilters("/sites?project=abc&status=draft&search=forest");

    act(() => {
      result.current.setFilters({ status: [] });
      result.current.setFilters({ search: [] });
    });

    expect(result.current.location.search).toBe("?project=abc");
  });

  it("keeps the same filters object when another param changes", () => {
    const { result } = renderUrlFilters("/sites?status=draft");
    const { filters } = result.current;

    act(() => result.current.navigate("/sites?status=draft&project=abc"));

    expect(result.current.location.search).toBe("?status=draft&project=abc");
    expect(result.current.filters).toBe(filters);
  });
});
