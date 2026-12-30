import { FC } from "react";

import Banner, { BannerProps } from "@/redesignComponents/content/Banner/Banner";

import AccountHeader, { AccountHeaderProps } from "../../headers/PageHeaders/AccountHeader/AccountHeader";

export interface AccountBannerProps extends Omit<BannerProps, "children"> {
  header: AccountHeaderProps;
}

const AccountBanner: FC<AccountBannerProps> = ({ header, ...bannerProps }) => (
  <Banner {...bannerProps}>
    <AccountHeader {...header} />
  </Banner>
);

export default AccountBanner;
