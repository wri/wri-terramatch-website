import { appendQueryParams } from "@/utils/appendQueryParams";

describe("appendQueryParams", () => {
  it("adds params to an href, keeping its existing query and skipping null and empty values", () => {
    expect(appendQueryParams("/site/123?tab=overview", { origin: "sites", empty: "", missing: null })).toBe(
      "/site/123?tab=overview&origin=sites"
    );
  });
});
