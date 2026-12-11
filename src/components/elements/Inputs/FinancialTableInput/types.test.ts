import { formatFinancialData } from "./types";

describe("formatFinancialData", () => {
  it("builds one standalone revenue row per year", () => {
    const { revenueAnalysisData } = formatFinancialData(
      [{ uuid: "revenue-2024", collection: "revenue", year: 2024, amount: 1000 }],
      [2024, 2025],
      "USD"
    );

    expect(revenueAnalysisData).toEqual([
      { uuid: "revenue-2024", year: 2024, revenue: 1000, revenueUuid: "revenue-2024" },
      { uuid: expect.any(String), year: 2025, revenue: 0, revenueUuid: null }
    ]);
  });
});
