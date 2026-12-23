import { useT } from "@transifex/react";
import { FC } from "react";

import { InfoIcon } from "@/redesignComponents/foundations/Icons";
import InlineMessage from "@/redesignComponents/status/InlineMessage/InlineMessage";

const BackgroundJobMessage: FC = () => {
  const t = useT();

  return (
    <InlineMessage
      label={t("This runs in the background, you can leave this page.")}
      variant="info-grey"
      size="full-width"
      icon={<InfoIcon />}
    />
  );
};

export default BackgroundJobMessage;
