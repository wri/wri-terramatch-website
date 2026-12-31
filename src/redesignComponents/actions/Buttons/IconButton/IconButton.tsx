import { IconButton as WriIconButton } from "@worldresources/wri-design-systems";
import { FC, MouseEventHandler, ReactNode } from "react";
import { twMerge } from "tailwind-merge";

interface IconButtonProps {
  "aria-controls"?: string;
  "aria-expanded"?: boolean;
  "aria-label"?: string;
  className?: string;
  disabled?: boolean;
  icon: ReactNode;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  size?: "default" | "small";
  variant?: "primary" | "secondary" | "borderless";
}

const IconButton: FC<IconButtonProps> = ({
  icon,
  disabled,
  onClick,
  variant = "primary",
  size = "default",
  className,
  ...props
}) => {
  return (
    <WriIconButton
      icon={icon}
      disabled={disabled}
      onClick={onClick}
      {...props}
      className={twMerge("hover:bg-theme-primary-500/20 active:bg-theme-primary-500/40 h-6 w-6 rounded-sm", className)}
    />
  );
};

export default IconButton;
