import { clearSidebarCollapsed, getSidebarCollapsed, setSidebarCollapsed } from "@/utils/sidebarCollapsedState";

describe("sidebarCollapsedState", () => {
  afterEach(() => clearSidebarCollapsed());

  it("is expanded when no cookie has been set", () => {
    expect(getSidebarCollapsed()).toBe(false);
  });

  it("remembers that the sidebar was collapsed", () => {
    setSidebarCollapsed(true);
    expect(getSidebarCollapsed()).toBe(true);
  });

  it("forgets the collapsed state when the sidebar is expanded again", () => {
    setSidebarCollapsed(true);
    setSidebarCollapsed(false);
    expect(getSidebarCollapsed()).toBe(false);
  });
});
