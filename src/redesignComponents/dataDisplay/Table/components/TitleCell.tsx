import { Box, Flex, Text } from "@chakra-ui/react";
import classNames from "classnames";
import type { MouseEvent } from "react";

import { ChevronDownAltIcon } from "@/redesignComponents/foundations/Icons";
import Avatar, { AvatarProps } from "@/redesignComponents/navigation/Avatar/Avatar";

export interface TitleCellProps {
  label: string;
  image?: string;
  icon?: React.ReactNode;
  avatar?: AvatarProps;
  primaryText?: string;
  secondaryText?: string;
  link?: string;
  linkTarget?: "_blank" | "_self";
  showChevron?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

const TitleCell: React.FC<TitleCellProps> = ({
  label,
  image,
  icon,
  avatar,
  primaryText,
  secondaryText,
  link,
  linkTarget = "_blank",
  showChevron = true,
  onClick
}) => {
  return (
    <Box
      className={classNames("flex items-baseline gap-2", {
        "!items-center": image != null || icon != null
      })}
    >
      {showChevron && <ChevronDownAltIcon />}
      <Box width="100%" minW={0}>
        <Flex gap={2} items-center width="100%">
          {image != null && <img src={image} alt={label} className="h-6 w-6 rounded border border-theme-neutral-300" />}
          {icon != null && icon}
          {avatar != null && <Avatar {...avatar} size="small" />}
          <Box width="100%" minW={0}>
            <Text
              as={link ? "a" : "p"}
              {...(link == null ? {} : { href: link, target: linkTarget, onClick })}
              title={label}
              textStyle="400-bold"
              className="inline-block max-w-full truncate align-top text-theme-neutral-800 underline decoration-theme-primary-700 decoration-dotted underline-offset-4"
            >
              {label}
            </Text>
          </Box>
        </Flex>
        <Flex gap={2} items-center>
          {primaryText != null && (
            <Text textStyle="200" className="text-theme-neutral-700">
              {primaryText}
            </Text>
          )}
          {secondaryText != null && (
            <Text textStyle="200" className="text-theme-neutral-700">
              {secondaryText}
            </Text>
          )}
        </Flex>
      </Box>
    </Box>
  );
};

export default TitleCell;
