import { fireEvent, render, screen } from "@testing-library/react";
import { AdminContext, AuthProvider, Layout } from "react-admin";

import { AppBar } from "@/admin/components/AppBar";

const authProvider: AuthProvider = {
  login: () => Promise.resolve(),
  logout: () => Promise.resolve(),
  checkAuth: () => Promise.resolve(),
  checkError: () => Promise.resolve(),
  getPermissions: () => Promise.resolve(),
  getIdentity: () => Promise.resolve({ id: "user", fullName: "Test User" })
};

const renderLayout = (content: string) => (
  <AdminContext authProvider={authProvider}>
    <Layout appBar={AppBar}>{content}</Layout>
  </AdminContext>
);

describe("AppBar", () => {
  it("keeps the user menu open when the layout re-renders", async () => {
    const { rerender } = render(renderLayout("first"));

    fireEvent.click(await screen.findByLabelText("ra.auth.user_menu"));
    expect(await screen.findByText("Dashboard")).toBeTruthy();

    rerender(renderLayout("second"));
    expect(screen.queryByText("Dashboard")).not.toBeNull();
  });
});
