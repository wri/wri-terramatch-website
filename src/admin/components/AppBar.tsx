import { AppBar as RaAppBar, AppBarProps, Link, Logout, MenuItemLink, useBasename, UserMenu } from "react-admin";

import Icon, { IconNames } from "@/components/extensive/Icon/Icon";
import { useMyUser } from "@/connections/User";

export const AppBar = (props: AppBarProps) => {
  const basename = useBasename();
  const [, { isProjectManager }] = useMyUser();
  const CustomUserMenu = (props: any) => (
    <UserMenu {...props}>
      {isProjectManager && (
        <MenuItemLink
          to="#"
          primaryText="My Account"
          leftIcon={<Icon name={IconNames.IC_USER} className="p-0.5" />}
          onClick={() => {
            window.location.href = "/account";
          }}
        />
      )}
      <MenuItemLink
        to="#"
        primaryText="Dashboard"
        leftIcon={<Icon name={IconNames.IC_SWITCH} className="p-0.5" />}
        onClick={() => {
          window.location.href = "/dashboard";
        }}
      />
      <Logout redirectTo="/auth/login" />
    </UserMenu>
  );

  return (
    <RaAppBar {...props} userMenu={<CustomUserMenu />}>
      <div className="logo-header">
        <Link to={`${basename}/`} title="Homepage" aria-label="Homepage">
          <div className="ic-header" />
        </Link>
      </div>
    </RaAppBar>
  );
};
