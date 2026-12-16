import { Flex, Grid } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";

import ContactSupport from "@/components/extensive/PageElements/ContactSupport/ContactSupport";
import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import { useMyOrg } from "@/connections/Organisation";
import { useMyUser } from "@/connections/User";
import ResponsiveTypography from "@/styles/ResponsiveTypography";

import AccountOrganisation from "./components/AccountOrganisation";
import AccountProjects from "./components/AccountProjects";
import AccountSettings from "./components/AccountSettings";
import MyAccountBanner from "./components/MyAccountBanner";

const MyAccountPage: FC = () => {
  const t = useT();
  const [, { user }] = useMyUser();
  const [, { organisation, userStatus }] = useMyOrg();

  return (
    <>
      <ResponsiveTypography />
      <title>{t("My Account")}</title>
      {user != null && (
        <>
          <MyAccountBanner user={user} />
          <PageContent heightFull={false} className="flex-1">
            <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap={7}>
              <AccountSettings user={user} />
              <Flex direction="column" gap={7} alignSelf="start">
                {organisation != null && userStatus === "approved" && (
                  <AccountOrganisation organisation={organisation} />
                )}
                <AccountProjects />
                <ContactSupport
                  message={t("If you need any help with your account, contact")}
                  subject="Support Request for My Account"
                />
              </Flex>
            </Grid>
          </PageContent>
        </>
      )}
    </>
  );
};

export default MyAccountPage;
