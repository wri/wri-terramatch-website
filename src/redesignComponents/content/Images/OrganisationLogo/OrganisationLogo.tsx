import { Flex } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import classNames from "classnames";
import { FC } from "react";

import { resolveRemSizeValue } from "@/lib/sizing";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import {
  getImageTransform,
  ImagePosition
} from "@/redesignComponents/content/Images/ProfileImage/profileImagePosition";

import EditImageOverlay from "../EditImageOverlay/EditImageOverlay";

const LOGO_SIZE_REM = resolveRemSizeValue(20);

export interface OrganisationLogoProps {
  src?: string;
  alt: string;
  scale?: number;
  position?: ImagePosition;
  onEditClick: () => void;
  className?: string;
}

const OrganisationLogo: FC<OrganisationLogoProps> = ({ src, alt, scale, position, onEditClick, className }) => {
  const t = useT();

  const transform = getImageTransform(position, scale);

  if (src == null) {
    return (
      <Flex
        width={LOGO_SIZE_REM}
        height={LOGO_SIZE_REM}
        flexShrink={0}
        alignItems="center"
        justifyContent="center"
        borderRadius="full"
        borderWidth="0.0625rem"
        borderColor="neutral.300"
        background="neutral.200"
        className={className}
      >
        <Button variant="borderless" size="small" onClick={onEditClick}>
          {t("Add logo")}
        </Button>
      </Flex>
    );
  }

  return (
    <Flex
      width={LOGO_SIZE_REM}
      height={LOGO_SIZE_REM}
      flexShrink={0}
      position="relative"
      overflow="hidden"
      borderRadius="full"
      background="neutral.100"
      className={classNames("group", className)}
    >
      <img
        src={src}
        alt={alt}
        className="h-full w-full object-cover"
        style={transform == null ? undefined : { transform }}
      />
      <EditImageOverlay onEditClick={onEditClick} />
    </Flex>
  );
};

export default OrganisationLogo;
