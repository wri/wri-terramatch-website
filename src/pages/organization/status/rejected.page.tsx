import { useT } from "@transifex/react";

import Button from "@/components/elements/Button/Button";
import Text from "@/components/elements/Text/Text";
import Icon, { IconNames } from "@/components/extensive/Icon/Icon";
import BackgroundLayout from "@/components/generic/Layout/BackgroundLayout";
import ContentLayout from "@/components/generic/Layout/ContentLayout";
import { helpCenterLink, zendeskSupportLink } from "@/constants/links";
import Link from "@/router/Link";

const SUPPORT_EMAIL = "info@terramatch.org";

const OrganizationRejectedPage = () => {
  const t = useT();

  return (
    <BackgroundLayout>
      <ContentLayout>
        <div className="flex w-full flex-col items-center gap-8 bg-white py-15">
          <Icon name={IconNames.X_CIRCLE} className="fill-error-500" width={50} />
          <div className="px-16">
            <Text variant="text-body-1000" className="text-center" containHtml>
              {t(
                'Your organization profile was not approved on TerraMatch. This may be because it is a duplicate of an organization already on the platform, or because it doesn’t meet our criteria. Please visit the <a href="{helpCenterLink}" target="_blank" rel="noreferrer" class="underline">Help Center</a> or contact the support team at <a href="mailto:{email}" class="underline">{email}</a> with any questions.',
                { helpCenterLink, email: SUPPORT_EMAIL }
              )}
            </Text>
          </div>
          <Button as={Link} href={zendeskSupportLink}>
            {t("More Info")}
          </Button>
        </div>
      </ContentLayout>
    </BackgroundLayout>
  );
};

export default OrganizationRejectedPage;
