import {
  EMPTY_POLYGON_FILTERS,
  fromPolygonFilterUrl,
  PolygonFilterState,
  selectedOptionValues,
  toPolygonFilterUrl,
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

describe("polygon filter URL conversion", () => {
  const toUrl = (state: PolygonFilterState, search = "") => ({
    ...toPolygonFilterUrl(state),
    search: search === "" ? [] : [search]
  });

  it("round trips the search and filters", () => {
    const state = filters({
      sites: [{ value: "site-1", label: "site-1" }],
      polygonStatus: ["approved", "draft"],
      validationStatus: ["failed"],
      plantStartFrom: "2024-01-01",
      calcAreaMin: 0,
      calcAreaMax: 12.5,
      practice: ["tree-planting"],
      targetSys: ["agroforest"],
      submissionCycle: ["2"],
      hasOverlap: true
    });

    expect(fromPolygonFilterUrl(toUrl(state, "north"))).toEqual({ search: "north", filters: state });
  });

  it("leaves empty filters out of the URL", () => {
    expect(Object.values(toUrl(EMPTY_POLYGON_FILTERS)).flat()).toEqual([]);
  });

  it("ignores values the filters don't offer", () => {
    const url = {
      ...toUrl(EMPTY_POLYGON_FILTERS),
      polygonStatus: ["approved", "bogus"],
      calcAreaMin: ["not-a-number"],
      hasOverlap: ["yes"]
    };

    expect(fromPolygonFilterUrl(url).filters).toEqual(filters({ polygonStatus: ["approved"] }));
  });
});
