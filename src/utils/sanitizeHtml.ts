import DOMPurify from "isomorphic-dompurify";

/**
 * Removes anything that could run script from HTML that's about to be put on the page. Beyond DOMPurify's
 * defaults, it keeps `target` on links (many translated strings open links in a new tab) and embedded videos, which
 * are iframes in impact stories. DOMPurify still removes `javascript:` URLs from both.
 */
export const sanitizeHtml = (html: string | number) =>
  DOMPurify.sanitize(`${html}`, { ADD_TAGS: ["iframe"], ADD_ATTR: ["target", "allowfullscreen", "frameborder"] });
