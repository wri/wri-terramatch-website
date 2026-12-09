import { Flex } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import classNames from "classnames";
import { FC, useEffect, useState } from "react";

import { resolveRemSizeValue } from "@/lib/sizing";
import Button from "@/redesignComponents/actions/Buttons/Button/Button";
import {
  getImageTransform,
  ImagePosition
} from "@/redesignComponents/content/Images/ProfileImage/profileImagePosition";
import { EditIcon, RejectedIcon } from "@/redesignComponents/foundations/Icons";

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
  const [loadError, setLoadError] = useState(false);
  useEffect(() => {
    setLoadError(false);
  }, [src]);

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
        <Button
          variant="borderless"
          size="small"
          onClick={onEditClick}
          className="!h-auto max-w-[5rem] !whitespace-normal text-center"
        >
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
      {loadError ? (
        <Flex width="full" height="full" alignItems="center" justifyContent="center" background="neutral.300">
          <RejectedIcon className="h-5 w-5 text-theme-neutral-500" />
        </Flex>
      ) : (
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover"
          style={transform == null ? undefined : { transform }}
          onError={() => setLoadError(true)}
        />
      )}
      <Flex
        position="absolute"
        inset={0}
        alignItems="center"
        justifyContent="center"
        borderRadius="full"
        className="bg-theme-primary-900/80 opacity-0 transition-opacity duration-200 focus-within:opacity-100 group-hover:opacity-100"
      >
        <Button
          variant="borderless"
          typeVariant="dark"
          size="small"
          leftIcon={<EditIcon className="h-3 w-3" />}
          onClick={onEditClick}
        >
          {t("Edit")}
        </Button>
      </Flex>
    </Flex>
  );
};

export default OrganisationLogo;
