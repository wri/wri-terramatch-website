import { Flex, Text } from "@chakra-ui/react";
import { FC } from "react";
import Twemoji from "react-twemoji";

import { MailIcon, OrganizationIcon } from "@/redesignComponents/foundations/Icons";
import EllipsisDivider from "@/redesignComponents/miscellaneous/Dividers/EllipsisDivider";

import { countryCodeToFlag } from "../ProjectHeader/projectHeader.utils";

export interface AccountHeaderProps {
  name: string;
  initials: string;
  emailAddress: string;
  roleName?: string;
  organisationName?: string;
  country?: string;
  countryCode?: string;
}

const AccountHeader: FC<AccountHeaderProps> = ({
  name,
  initials,
  emailAddress,
  roleName,
  organisationName,
  country,
  countryCode
}) => (
  <Flex gap={4} paddingX={6} paddingY={5} alignItems="center" background="primary.100" className="mobile:flex-col">
    <Flex
      aria-hidden
      flexShrink={0}
      boxSize="6rem"
      borderRadius="full"
      border="0.0625rem solid"
      borderColor="primary.900"
      background="primary.300"
      alignItems="center"
      justifyContent="center"
    >
      <Text textStyle="800" color="primary.900">
        {initials}
      </Text>
    </Flex>

    <Flex flexDirection="column" gap={1} minWidth={0}>
      <Text as="h1" textStyle="800-bold" color="primary.900">
        {name}
      </Text>

      {roleName != null && (
        <Text textStyle="500" color="primary.900">
          {roleName}
        </Text>
      )}

      {(organisationName != null || country != null) && (
        <Flex gap={2} alignItems="center" flexWrap="wrap">
          {organisationName != null && (
            <Flex gap={1} alignItems="center">
              <OrganizationIcon boxSize={4} color="primary.900" />
              <Text textStyle="400" color="primary.900">
                {organisationName}
              </Text>
            </Flex>
          )}
          {organisationName != null && country != null && <EllipsisDivider />}
          {country != null && (
            <Flex gap={1} alignItems="center">
              {countryCode != null && (
                <Twemoji options={{ className: "h-4 w-4" }}>{countryCodeToFlag(countryCode)}</Twemoji>
              )}
              <Text textStyle="400" color="primary.900">
                {country}
              </Text>
            </Flex>
          )}
        </Flex>
      )}

      <Flex gap={1} alignItems="center">
        <MailIcon boxSize={4} color="primary.900" />
        <Text textStyle="400" color="primary.900">
          {emailAddress}
        </Text>
      </Flex>
    </Flex>
  </Flex>
);

export default AccountHeader;
