import { Flex, Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";
import Twemoji from "react-twemoji";

import PageItem from "@/components/extensive/PageElements/PageItem/PageItem";
import { useGadmOptions } from "@/connections/Gadm";
import { OrganisationLightDto } from "@/generated/v3/userService/userServiceSchemas";
import { countryCodeToFlag } from "@/redesignComponents/content/headers/PageHeaders/ProjectHeader/projectHeader.utils";
import {
  getImageTransform,
  parseImagePosition
} from "@/redesignComponents/content/Images/ProfileImage/profileImagePosition";
import { OrganizationIcon } from "@/redesignComponents/foundations/Icons";
import EllipsisDivider from "@/redesignComponents/miscellaneous/Dividers/EllipsisDivider";
import Link from "@/router/Link";
import { formatOptionsList } from "@/utils/options";

const LOGO_SIZE = "3.5rem";

export interface AccountOrganisationProps {
  organisation: OrganisationLightDto;
}

const AccountOrganisation: FC<AccountOrganisationProps> = ({ organisation: { uuid, name, hqCountry, logo } }) => {
  const t = useT();
  const countryOptions = useGadmOptions({ level: 0 });

  const displayName = name ?? t("Organization");
  // The generated type doesn't reflect it, but logo is null for organisations without one.
  const logoUrl = logo?.url;
  const transform =
    logo == null
      ? undefined
      : getImageTransform(
          parseImagePosition(logo.profileImagePosition) ?? undefined,
          logo.profileImageScale ?? undefined
        );

  return (
    <PageItem title={t("Your Organization")}>
      <Flex backgroundColor="neutral.100" padding={5} borderRadius={1} gap={4} alignItems="center">
        <Flex
          width={LOGO_SIZE}
          height={LOGO_SIZE}
          flexShrink={0}
          alignItems="center"
          justifyContent="center"
          overflow="hidden"
          backgroundColor="neutral.200"
        >
          {logoUrl == null ? (
            <OrganizationIcon boxSize={6} color="neutral.700" />
          ) : (
            <img
              src={logoUrl}
              alt={displayName}
              className="h-full w-full object-cover"
              style={transform == null ? undefined : { transform }}
            />
          )}
        </Flex>
        <Flex direction="column" gap={1}>
          <Flex gap={2} alignItems="center" flexWrap="wrap">
            <Text textStyle="500-bold" color="neutral.900">
              {displayName}
            </Text>
            {hqCountry != null && (
              <>
                <EllipsisDivider />
                <Flex gap={1} alignItems="center">
                  <Twemoji options={{ className: "h-4 w-4" }}>{countryCodeToFlag(hqCountry)}</Twemoji>
                  <Text textStyle="300" color="neutral.900">
                    {formatOptionsList(countryOptions ?? [], [hqCountry])}
                  </Text>
                </Flex>
              </>
            )}
          </Flex>
          <Link href={`/organization/${uuid}`}>
            <Text as="span" textStyle="200-bold" color="neutral.900">
              {t("View Profile")}
            </Text>
          </Link>
        </Flex>
      </Flex>
    </PageItem>
  );
};

export default AccountOrganisation;
