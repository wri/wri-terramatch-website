import { render } from "@testing-library/react";

import Text from "@/components/elements/Text/Text";

const renderHtml = (html: string) =>
  render(
    <Text variant="text-14" containHtml>
      {html}
    </Text>
  ).container.firstElementChild as HTMLElement;

describe("Text with containHtml", () => {
  it("removes anything that could run script", () => {
    const el = renderHtml(
      '<p>Hi<img src="x" onerror="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)">link</a></p>'
    );

    expect(el.innerHTML).not.toMatch(/onerror|<script|javascript:/);
    expect(el.textContent).toBe("Hilink");
  });

  it("keeps links that open in a new tab, classes and line breaks", () => {
    const el = renderHtml('Line one\n<a href="https://example.org" target="_blank" class="underline">Help</a>');

    expect(el.querySelector("br")).not.toBeNull();
    const link = el.querySelector("a") as HTMLAnchorElement;
    expect(link.getAttribute("href")).toBe("https://example.org");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.className).toBe("underline");
  });

  it("keeps embedded videos", () => {
    const el = renderHtml(
      '<iframe class="ql-video" allowfullscreen="true" src="https://www.youtube.com/embed/abc"></iframe>'
    );

    expect(el.querySelector("iframe")?.getAttribute("src")).toBe("https://www.youtube.com/embed/abc");
  });
});
