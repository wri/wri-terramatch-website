import { FC } from "react";
import {
  AppBar as RaAppBar,
  AppBarProps,
  Link,
  Logout,
  MenuItemLink,
  useBasename,
  UserMenu,
  UserMenuProps
} from "react-admin";

import Icon, { IconNames } from "@/components/extensive/Icon/Icon";

// Defined outside AppBar so that it isn't a new component on every render, which would remount it and close the menu.
const CustomUserMenu: FC<UserMenuProps> = props => (
  <UserMenu {...props}>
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

export const AppBar = (props: AppBarProps) => {
  const basename = useBasename();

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
