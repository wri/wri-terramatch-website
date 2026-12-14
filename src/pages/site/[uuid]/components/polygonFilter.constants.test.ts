import {
  EMPTY_POLYGON_FILTERS,
  PolygonFilterState,
  selectedOptionValues,
  toSitePolygonFilter,
  withOptionCounts
} from "./polygonFilter.constants";

const t = (key: string, params?: Record<string, unknown>) =>
  Object.entries(params ?? {}).reduce((text, [name, value]) => text.replace(`{${name}}`, String(value)), key);

const filters = (overrides: Partial<PolygonFilterState>): PolygonFilterState => ({
  ...EMPTY_POLYGON_FILTERS,
  ...overrides
});

describe("selectedOptionValues", () => {
  const options = [{ value: "tree-planting" as const }, { value: "direct-seeding" as const }];

  it("keeps selected values in option order", () => {
    expect(selectedOptionValues(options, ["direct-seeding", "tree-planting"])).toEqual([
      "tree-planting",
      "direct-seeding"
    ]);
  });

  it("drops values that are not in the option list", () => {
    expect(selectedOptionValues(options, ["sapling-planting", "direct-seeding"])).toEqual(["direct-seeding"]);
  });
});

describe("withOptionCounts", () => {
  const options = [
    { value: "approved", label: "Approved" },
    { value: "draft", label: "Draft" }
  ];

  it("leaves labels unchanged until counts load", () => {
    expect(withOptionCounts(t, options, undefined)).toBe(options);
  });

  it("appends counts, with 0 for options missing from the response", () => {
    expect(withOptionCounts(t, options, { approved: 1200 }).map(({ label }) => label)).toEqual([
      `Approved (${(1200).toLocaleString()})`,
      "Draft (0)"
    ]);
  });
});

describe("toSitePolygonFilter", () => {
  it("returns an empty filter for empty state and no search", () => {
    expect(toSitePolygonFilter(EMPTY_POLYGON_FILTERS, "")).toEqual({});
  });

  it("maps selections, dates and search", () => {
    expect(
      toSitePolygonFilter(
        filters({ polygonStatus: ["approved"], practice: ["tree-planting"], plantStartFrom: "2025-01-01" }),
        "KN"
      )
    ).toEqual({
      search: "KN",
      searchFields: ["polyName", "polygonUuid"],
      polygonStatus: ["approved"],
      practice: ["tree-planting"],
      plantStartFrom: "2025-01-01T00:00:00.000Z"
    });
  });

  it("ignores other filters when showing deleted polygons", () => {
    expect(toSitePolygonFilter(filters({ showDeleted: true, polygonStatus: ["approved"] }), "")).toEqual({
      deletedOnly: true
    });
  });
});
