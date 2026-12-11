import { useT } from "@transifex/react";
import classNames from "classnames";
import { DetailedHTMLProps, Fragment, HTMLAttributes } from "react";

import LanguagesDropdown from "@/components/elements/Inputs/LanguageDropdown/LanguagesDropdown";
import MyAccountDropdown from "@/components/elements/Inputs/MyAccountDropdown/MyAccountDropdown";
import { IconNames } from "@/components/extensive/Icon/Icon";
import List from "@/components/extensive/List/List";
import { useLogin } from "@/connections/Login";
import { useMyOrg } from "@/connections/Organisation";
import { ValidLocale } from "@/connections/User";
import { useLocale } from "@/context/locale.provider";
import { useNavbarContext } from "@/context/navbar.provider";
import { useRouter } from "@/router/useRouter";

import NavbarItem from "./NavbarItem";
import { getNavbarItems } from "./navbarItems";

interface NavbarContentProps extends DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement> {
  handleClose?: () => void;
}

const NavbarContent = ({ handleClose, ...rest }: NavbarContentProps) => {
  const [, { data: login }] = useLogin({});
  const router = useRouter();
  const t = useT();
  const { setLocale } = useLocale();
  const [, myOrg] = useMyOrg();
  const { private: privateNavItems, public: publicNavItems } = getNavbarItems(t, myOrg);

  const navItems = (login != null ? privateNavItems : publicNavItems).filter(item => item.visibility);

  const { linksDisabled } = useNavbarContext();

  const changeLanguageHandler = (lang: string) => {
    setLocale(lang as ValidLocale);

    handleClose?.();
  };

  return (
    <div {...rest}>
      <div className="absolute top-4 left-[50%] translate-x-[-50%]">
        <LanguagesDropdown onChange={changeLanguageHandler} className="block sm:hidden" />
      </div>
      <List
        as={Fragment}
        itemAs="div"
        items={navItems}
        render={item => (
          <NavbarItem
            href={item.url}
            active={router.asPath === item.url || router.asPath === `${item.url}#`}
            className={classNames("text-darkCustom sm:mr-2", item.tourTarget)}
            onClick={handleClose}
            disabled={linksDisabled}
          >
            {item.title}
          </NavbarItem>
        )}
      />
      {navItems.length === 0 ? undefined : <div className="hidden h-4 w-[1px] bg-neutral-500 sm:mx-2 sm:block" />}
      {login == null ? (
        <NavbarItem href="/auth/login" iconName={IconNames.LOGIN} onClick={handleClose}>
          {t("Sign in")}
        </NavbarItem>
      ) : (
        <MyAccountDropdown isLoggedIn={true} />
      )}
      <LanguagesDropdown onChange={changeLanguageHandler} className="hidden sm:block" />
    </div>
  );
};

export default NavbarContent;
