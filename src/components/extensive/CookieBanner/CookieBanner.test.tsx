import { fireEvent, render, screen } from "@testing-library/react";

import CookieBanner from "@/components/extensive/CookieBanner/CookieBanner";
import { browserCookies } from "@/utils/browserCookies";

describe("CookieBanner", () => {
  afterEach(() => browserCookies.remove("cookieConsent"));

  it("is hidden once consent is given, and stays hidden", () => {
    const { unmount } = render(<CookieBanner />);

    fireEvent.click(screen.getByText("Ok"));
    expect(screen.queryByText("Ok")).toBeNull();

    unmount();
    render(<CookieBanner />);
    expect(screen.queryByText("Ok")).toBeNull();
  });
});
