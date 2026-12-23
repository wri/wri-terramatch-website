import Cookies from "universal-cookie";

/** Reads and writes the browser's cookies. Reads always see the current value of `document.cookie`. */
export const browserCookies = new Cookies();
