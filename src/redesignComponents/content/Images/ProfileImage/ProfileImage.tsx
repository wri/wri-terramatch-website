import classNames from "classnames";
import { DetailedHTMLProps, FC, HTMLAttributes } from "react";

import type { SizeValue } from "@/lib/sizing";

import BaseImage from "../Image";
import { getImageTransform, ImagePosition } from "./profileImagePosition";

export interface ProfileImageProps extends DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement> {
  src?: string;
  alt?: string;
  size?: SizeValue;
  scale?: number;
  /** Crop offset as a fraction of the image size (see `profileImagePosition.ts`). */
  position?: ImagePosition;
  className?: string;
  isAdd?: boolean;
  menuItems?: {
    label: string;
    value: string;
    startIcon?: React.ReactNode;
    onClick?: () => void;
  }[];
  menuLabel?: string;
  hoverContent?: React.ReactNode;
  onClickEdit?: () => void;
}

export const ProfileImage: FC<ProfileImageProps> = ({
  alt,
  src,
  className,
  isAdd,
  onClickEdit,
  scale,
  position,
  ...rest
}) => {
  const transform = getImageTransform(position, scale);
  const style = transform == null ? undefined : { transform };

  return (
    <BaseImage
      {...rest}
      isAdd={isAdd}
      onClickEdit={onClickEdit}
      src={src}
      alt={alt}
      style={style}
      borderRadius="rounded-full"
      defaultAlt="Profile"
      className={classNames(
        "shrink-0 border",
        { "border-theme-neutral-600": src == null, "border-theme-primary-900": src != null },
        className
      )}
    />
  );
};

export default ProfileImage;
