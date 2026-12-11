import { Icon, IconProps } from "@chakra-ui/react";
import { FC } from "react";

export const MailIcon: FC<IconProps> = props => (
  <Icon {...props}>
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
      <mask
        id="mask0_8219_3089"
        style={{ maskType: "alpha" }}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="12"
        height="12"
      >
        <rect width="12" height="12" fill="#D9D9D9" />
      </mask>
      <g mask="url(#mask0_8219_3089)">
        <path
          d="M1.2 10.8C0.87 10.8 0.5875 10.6825 0.3525 10.4475C0.1175 10.2125 0 9.92995 0 9.59995V2.39995C0 2.06995 0.1175 1.78745 0.3525 1.55245C0.5875 1.31745 0.87 1.19995 1.2 1.19995H10.8C11.13 1.19995 11.4125 1.31745 11.6475 1.55245C11.8825 1.78745 12 2.06995 12 2.39995V9.59995C12 9.92995 11.8825 10.2125 11.6475 10.4475C11.4125 10.6825 11.13 10.8 10.8 10.8H1.2ZM6 6.59995L10.8 3.59995V2.39995L6 5.39995L1.2 2.39995V3.59995L6 6.59995Z"
          fill="currentColor"
        />
      </g>
    </svg>
  </Icon>
);

export default MailIcon;
