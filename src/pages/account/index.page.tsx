import { useT } from "@transifex/react";
import { useRouter } from "next/router";
import { FC } from "react";

import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import { AccountIcon } from "@/redesignComponents/foundations/Icons/NavigationSections/AccountIcon";
import ToolbarObject from "@/redesignComponents/navigation/Toolbar/ToolbarObject";
import ResponsiveTypography from "@/styles/ResponsiveTypography";

const MyAccountPage: FC = () => {
  const t = useT();
  const router = useRouter();

  return (
    <>
      <ResponsiveTypography />
      <ToolbarObject
        className="sticky top-0 z-20 !px-6"
        breadcrumbs={{
          linkRouter: router,
          links: [{ icon: <AccountIcon />, label: t("My Account"), link: "/account" }]
        }}
      />
      <title>{t("My Account")}</title>
      <PageContent />
    </>
  );
};

export default MyAccountPage;
