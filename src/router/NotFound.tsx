import { useT } from "@transifex/react";
import { FC, useEffect } from "react";
import { useLocation } from "react-router-dom";

import Button from "@/components/elements/Button/Button";
import Text from "@/components/elements/Text/Text";
import PageBody from "@/components/extensive/PageElements/Body/PageBody";
import Link from "@/router/Link";
import Log from "@/utils/log";

/**
 * Rendered for any path that doesn't match a route. A page that exists but was never added to
 * ROUTES ends up here, so it's logged to make that easy to spot.
 */
const NotFound: FC = () => {
  const t = useT();
  const { pathname } = useLocation();

  useEffect(() => {
    Log.warn("No route matches path", { pathname });
  }, [pathname]);

  return (
    <PageBody className="flex flex-col items-center justify-center px-4 sx:px-15">
      <div className="w-full max-w-3xl rounded-lg border-neutral-100 bg-white py-15 px-8 sx:px-15">
        <Text as="h1" variant="text-bold-headline-1000" className="text-center">
          404
        </Text>
        <Text as="h1" variant="text-bold-headline-1000" className="text-center">
          {t("Page Not Found")}
        </Text>
        <Text variant="text-light-subtitle-400" className="my-8 text-center">
          {t("The page you are looking for doesn't exist or has been moved.")}
        </Text>
        <Button as={Link} href="/" className="mx-auto">
          {t("Back To Home")}
        </Button>
      </div>
    </PageBody>
  );
};

export default NotFound;
