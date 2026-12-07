import { Flex, Grid } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import PageContent from "@/components/extensive/PageElements/PageContent/PageContent";
import { useGadmOptions } from "@/connections/Gadm";
import { useMyOrg } from "@/connections/Organisation";
import { useMyUser } from "@/connections/User";
import { Roles } from "@/generated/v3/userService/userServiceConstants";
import { UserDto } from "@/generated/v3/userService/userServiceSchemas";
import AccountBanner from "@/redesignComponents/content/Banner/AccountBanner/AccountBanner";
import { AccountHeaderProps } from "@/redesignComponents/content/headers/PageHeaders/AccountHeader/AccountHeader";
import { AccountIcon } from "@/redesignComponents/foundations/Icons/NavigationSections/AccountIcon";
import ResponsiveTypography from "@/styles/ResponsiveTypography";
import { formatOptionsList } from "@/utils/options";

import AccountOrganisation from "./components/AccountOrganisation";
import AccountProjects from "./components/AccountProjects";
import AccountSettings from "./components/AccountSettings";

type RoleName = keyof typeof Roles.ROLE_NAMES;

const isRoleName = (role: string): role is RoleName => role in Roles.ROLE_NAMES;

const getInitials = ({ firstName, lastName, emailAddress }: UserDto) => {
  const initials = [firstName, lastName].map(name => name?.trim().charAt(0) ?? "").join("");
  return (initials.length > 0 ? initials : emailAddress.charAt(0)).toUpperCase();
};

const MyAccountPage: FC = () => {
  const t = useT();
  const [, { user }] = useMyUser();
  const [, { organisation, userStatus }] = useMyOrg();
  const countryOptions = useGadmOptions({ level: 0 });

  const header = useMemo((): AccountHeaderProps | undefined => {
    if (user == null) return undefined;

    const roleName = user.roles.find(isRoleName);
    return {
      name: user.fullName ?? user.emailAddress,
      initials: getInitials(user),
      emailAddress: user.emailAddress,
      roleName: roleName == null ? undefined : t(Roles.ROLE_NAMES[roleName]),
      organisationName: user.organisationName ?? undefined,
      country: user.country == null ? undefined : formatOptionsList(countryOptions ?? [], [user.country]),
      countryCode: user.country ?? undefined
    };
  }, [countryOptions, t, user]);

  return (
    <>
      <ResponsiveTypography />
      <title>{t("My Account")}</title>
      {user != null && header != null && (
        <>
          <AccountBanner
            header={header}
            breadcrumbs={[{ icon: <AccountIcon />, label: t("My Account"), link: "/account" }]}
            suffix={null}
          />
          <PageContent heightFull={false} className="flex-1">
            <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr" }} gap={7}>
              <AccountSettings user={user} />
              <Flex direction="column" gap={7}>
                {organisation != null && userStatus === "approved" && (
                  <AccountOrganisation organisation={organisation} />
                )}
                <AccountProjects />
              </Flex>
            </Grid>
          </PageContent>
        </>
      )}
    </>
  );
};

export default MyAccountPage;
