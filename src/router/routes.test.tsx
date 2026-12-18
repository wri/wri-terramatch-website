import { ROUTES } from "@/router/routes";

const pageRoutes = () => (ROUTES[0].children ?? []).filter(({ id }) => id != null);

describe("ROUTES", () => {
  it("creates a route for each page file, at the path its file path gives", () => {
    const routes = Object.fromEntries(pageRoutes().map(({ id, path }) => [id, path]));

    expect(routes).toMatchObject({
      "/": "/",
      "/home": "/home",
      "/dashboard": "/dashboard",
      "/site/[uuid]": "/site/:uuid",
      "/site/[uuid]/polygon-review": "/site/:uuid/polygon-review",
      "/entity/[entityName]/edit/[uuid]/confirm": "/entity/:entityName/edit/:uuid/confirm",
      "/admin/[[...path]]": "/admin/*",
      "/admin/auth/reset-password/[token]": "/admin/auth/reset-password/:token"
    });
  });

  it("only creates routes for page files", () => {
    const ids = pageRoutes().map(({ id }) => id);

    expect(ids).not.toContain("/500");
    expect(ids.some(id => id?.includes("components"))).toBe(false);
  });
});
