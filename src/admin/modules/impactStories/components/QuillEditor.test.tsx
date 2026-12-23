import { render } from "@testing-library/react";

import QuillEditor from "@/admin/modules/impactStories/components/QuillEditor";

describe("QuillEditor", () => {
  it("removes scripts from the HTML it loads, but keeps embedded videos", () => {
    const { container } = render(
      <QuillEditor
        value={
          '<p>Story<img src="x" onerror="alert(1)"></p>' +
          '<iframe class="ql-video" frameborder="0" allowfullscreen="true" src="https://www.youtube.com/embed/abc"></iframe>'
        }
      />
    );

    const editor = container.querySelector(".ql-editor") as HTMLElement;
    expect(editor.innerHTML).not.toContain("onerror");
    expect(editor.querySelector("iframe")?.getAttribute("src")).toBe("https://www.youtube.com/embed/abc");
  });
});
