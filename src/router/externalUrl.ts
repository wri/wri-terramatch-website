/** URLs with a scheme ("https:", "mailto:") or protocol relative URLs ("//host") leave the app. */
const EXTERNAL_URL = /^([a-z][a-z\d+.-]*:|\/\/)/i;

export const isExternalUrl = (url: string) => EXTERNAL_URL.test(url);
