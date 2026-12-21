/** Campaign params from email links. GA4 reads them from the first page view of the visit. */
const UTM_PARAM_PREFIX = "utm_";

/** Copies the UTM params from `source` to `target`, so a redirect keeps the campaign of the visit. */
export const appendUtmParams = (target: URLSearchParams, source: URLSearchParams) => {
  source.forEach((value, key) => {
    if (key.startsWith(UTM_PARAM_PREFIX)) target.append(key, value);
  });
};
