import { useT } from "@transifex/react";
import { useCallback, useState } from "react";

import Button from "@/components/elements/Button/Button";
import Text from "@/components/elements/Text/Text";
import { privacyPolicyLink } from "@/constants/links";
import { browserCookies } from "@/utils/browserCookies";

const CONSENT_COOKIE = "cookieConsent";
// The consent cookie expires one year after it's given.
const CONSENT_MAX_AGE_SECONDS = 31536000;

const CookieBanner = () => {
  const t = useT();
  const [hasConsent, setHasConsent] = useState(() => browserCookies.get(CONSENT_COOKIE) === true);

  const acceptCookies = useCallback(() => {
    browserCookies.set(CONSENT_COOKIE, true, { maxAge: CONSENT_MAX_AGE_SECONDS, path: "/" });
    setHasConsent(true);
  }, []);

  if (hasConsent) {
    return null;
  } else {
    return (
      <div className="flex w-full flex-col items-center justify-center gap-4 bg-black px-8 py-4 md:flex-row">
        <Text
          variant="text-heading-200"
          containHtml
          className="u-text-center u-font-gold u-text-decoration-none text-white"
        >
          {t(
            `This website uses cookies to provide you with an improved user experience. By continuing to browse this site, you consent to the use of cookies and similar technologies. For further details please visit our <a href="{privacyPolicyLink}">privacy policy.</a>`,
            { privacyPolicyLink }
          )}
        </Text>
        <Button variant="primary" onClick={acceptCookies}>
          {t("Ok")}
        </Button>
      </div>
    );
  }
};

export default CookieBanner;
