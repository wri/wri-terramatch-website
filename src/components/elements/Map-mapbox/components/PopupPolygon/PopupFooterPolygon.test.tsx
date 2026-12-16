import { ChakraProvider } from "@chakra-ui/react";
import { fireEvent, render, screen } from "@testing-library/react";

import { system } from "@/lib/theme";

import PopupFooterPolygon from "./PopupFooterPolygon";

// The map utils pull in mapbox-gl, which can't load in jsdom; the download helpers aren't under test here.
jest.mock("@/components/elements/Map-mapbox/utils", () => ({
  downloadPolygonGeoJson: jest.fn(),
  formatFileName: jest.fn()
}));

const renderAdminFooter = (props: Partial<Parameters<typeof PopupFooterPolygon>[0]> = {}) => {
  const onApprove = jest.fn();
  const onRequestInformation = jest.fn();
  render(
    <ChakraProvider value={system}>
      <PopupFooterPolygon
        isAdminReview
        polygonUuid="polygon-uuid"
        polygonName="School Grove"
        onApprove={onApprove}
        onRequestInformation={onRequestInformation}
        {...props}
      />
    </ChakraProvider>
  );
  return { onApprove, onRequestInformation };
};

describe("PopupFooterPolygon admin review action", () => {
  test("approves from the main action when the polygon can be approved", () => {
    const { onApprove } = renderAdminFooter();

    fireEvent.click(screen.getByRole("button", { name: "Approve" }));

    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Review" })).toBeNull();
  });

  test("shows only Request information when the polygon can't be approved", () => {
    const { onApprove, onRequestInformation } = renderAdminFooter({
      approveDisabled: true,
      approveDisabledTooltip: "Polygons that failed System Validation can't be approved."
    });

    fireEvent.click(screen.getByRole("button", { name: "Request information" }));

    expect(onRequestInformation).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    expect(onApprove).not.toHaveBeenCalled();
  });
});
