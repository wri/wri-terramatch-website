import { fireEvent, render, screen } from "@testing-library/react";

import CookieBanner from "@/components/extensive/CookieBanner/CookieBanner";
import { browserCookies } from "@/utils/browserCookies";

describe("CookieBanner", () => {
  afterEach(() => {
    browserCookies.remove("cookieConsent", { path: "/" });
    window.history.replaceState(null, "", "/");
  });

  it("is hidden once consent is given, and stays hidden", () => {
    const { unmount } = render(<CookieBanner />);

    fireEvent.click(screen.getByText("Ok"));
    expect(screen.queryByText("Ok")).toBeNull();

    unmount();
    render(<CookieBanner />);
    expect(screen.queryByText("Ok")).toBeNull();
  });

  it("stays hidden on other pages once consent is given", () => {
    window.history.replaceState(null, "", "/dashboard/learn-more");
    const { unmount } = render(<CookieBanner />);
    fireEvent.click(screen.getByText("Ok"));
    unmount();

    window.history.replaceState(null, "", "/home");
    render(<CookieBanner />);
    expect(screen.queryByText("Ok")).toBeNull();
  });
});
