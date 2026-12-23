import { Box } from "@chakra-ui/react";
import {
  AlertBanner as WriAlertBanner,
  type AlertProps as WriAlertBannerProps
} from "@worldresources/wri-design-systems";
import { FC } from "react";

export interface AlertBannerProps extends WriAlertBannerProps {
  className?: string;
  width?: "full-width" | "inline";
}

const INFORMATION_STYLES = {
  "& > .chakra-alert__root": {
    backgroundColor: "information.100",
    borderBottomColor: "information.300",
    color: "information.900",
    "& > span > svg": {
      color: "information.500"
    }
  }
};

const AlertBanner: FC<AlertBannerProps> = ({ className, ...props }) => (
  <Box className={className} css={props.variant === "information" ? INFORMATION_STYLES : undefined}>
    <WriAlertBanner width={props.width} {...props} />
  </Box>
);

export default AlertBanner;
