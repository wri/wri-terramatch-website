import { render, screen } from "@testing-library/react";
import { Admin, CreateButton, DataProvider, Resource } from "react-admin";
import { createMemoryRouter, RouterProvider } from "react-router-dom";

const dataProvider = {
  getList: () => Promise.resolve({ data: [], total: 0 })
} as unknown as DataProvider;

const UserList = () => <CreateButton />;

describe("react-admin", () => {
  test("translates its built-in labels with the default i18n provider", async () => {
    render(
      <Admin dataProvider={dataProvider}>
        <Resource name="user" list={UserList} create={() => null} />
      </Admin>
    );

    await screen.findByLabelText("Create");
    expect(screen.queryByText("ra.action.create")).toBeNull();
    expect(screen.getAllByText("Users").length).toBeGreaterThan(0);
    expect(screen.queryByText("resources.user.name")).toBeNull();
  });

  test("renders inside the app's router under the /admin basename", async () => {
    // If react-admin resolves a different copy of react-router than the app, it doesn't see the app's
    // router and creates its own hash router, which renders nothing at /admin.
    const router = createMemoryRouter(
      [
        {
          path: "/admin/*",
          element: (
            <Admin basename="/admin" dataProvider={dataProvider}>
              <Resource name="user" list={UserList} create={() => null} />
            </Admin>
          )
        }
      ],
      { initialEntries: ["/admin/user"] }
    );
    render(<RouterProvider router={router} />);

    expect(await screen.findByLabelText("Create")).toBeTruthy();
  });
});
