import { useT } from "@transifex/react";
import { FC, useMemo } from "react";

import { useGadmOptions } from "@/connections/Gadm";
import { useMyUser } from "@/connections/User";
import { Roles } from "@/generated/v3/userService/userServiceConstants";
import { UserDto } from "@/generated/v3/userService/userServiceSchemas";
import AccountBanner from "@/redesignComponents/content/Banner/AccountBanner/AccountBanner";
import { AccountHeaderProps } from "@/redesignComponents/content/headers/PageHeaders/AccountHeader/AccountHeader";
import { AccountIcon } from "@/redesignComponents/foundations/Icons/NavigationSections/AccountIcon";
import ResponsiveTypography from "@/styles/ResponsiveTypography";
import { formatOptionsList } from "@/utils/options";

type RoleName = keyof typeof Roles.ROLE_NAMES;

const isRoleName = (role: string): role is RoleName => role in Roles.ROLE_NAMES;

const getInitials = ({ firstName, lastName, emailAddress }: UserDto) => {
  const initials = [firstName, lastName].map(name => name?.trim().charAt(0) ?? "").join("");
  return (initials.length > 0 ? initials : emailAddress.charAt(0)).toUpperCase();
};

const MyAccountPage: FC = () => {
  const t = useT();
  const [, { user }] = useMyUser();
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
      {header != null && (
        <AccountBanner
          header={header}
          breadcrumbs={[{ icon: <AccountIcon />, label: t("My Account"), link: "/account" }]}
          suffix={null}
        />
      )}
    </>
  );
};

export default MyAccountPage;
