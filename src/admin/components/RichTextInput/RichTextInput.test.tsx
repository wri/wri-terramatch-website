import { render, screen } from "@testing-library/react";
import { AdminContext, SimpleForm } from "react-admin";

import { RichTextInput } from "./RichTextInput";

describe("RichTextInput", () => {
  test("mounts the tiptap editor", async () => {
    // Duplicate copies of prosemirror packages make editor creation throw
    // ("Adding different instances of a keyed plugin").
    render(
      <AdminContext>
        <SimpleForm record={{ body: "<p>Hello world</p>" }} toolbar={false}>
          <RichTextInput source="body" />
        </SimpleForm>
      </AdminContext>
    );

    expect(await screen.findByText("Hello world")).toBeTruthy();
  });
});
