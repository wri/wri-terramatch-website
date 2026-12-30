import { render, screen } from "@testing-library/react";
import { RecordContextProvider } from "react-admin";

import SimpleChipFieldArray from "./SimpleChipFieldArray";

const CHOICES = [{ id: "project-manager", name: "Project Manager" }];

describe("SimpleChipFieldArray", () => {
  it("renders the empty text while the record is still loading", () => {
    render(<SimpleChipFieldArray source="roles" choices={CHOICES} />);

    expect(screen.getByText("Not Provided")).toBeTruthy();
  });

  it("renders the empty text when the source value is not an array", () => {
    render(
      <RecordContextProvider value={{ id: "user", roles: null }}>
        <SimpleChipFieldArray source="roles" choices={CHOICES} emptyText="No roles" />
      </RecordContextProvider>
    );

    expect(screen.getByText("No roles")).toBeTruthy();
  });
});
