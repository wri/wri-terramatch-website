import { sanitizeHtml } from "@/utils/sanitizeHtml";

describe("sanitizeHtml", () => {
  it("removes event handlers and scripts", () => {
    expect(sanitizeHtml('<b onclick="alert(1)">Name</b><script>alert(2)</script>')).toBe("<b>Name</b>");
  });

  it("accepts numbers", () => {
    expect(sanitizeHtml(1000)).toBe("1000");
  });
});
