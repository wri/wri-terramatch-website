import { Text } from "@chakra-ui/react";
import { useT } from "@transifex/react";
import { FC } from "react";

import { useIsMobile } from "@/hooks/useIsMobile";

/** The "Needs Action (X)" count on a project header. Plain text: the quick filter in the filter bar is what filters. */
const AttentionBadge: FC<{ count: number }> = ({ count }) => {
  const t = useT();
  const isMobile = useIsMobile();

  if (count <= 0) return null;

  return (
    <Text as="span" textStyle="300" color="neutral.900" className="whitespace-nowrap">
      {isMobile ? (
        count
      ) : (
        <>
          {`${t("Needs Action")} `}
          <Text as="span" textStyle="300-bold">{`(${count})`}</Text>
        </>
      )}
    </Text>
  );
};

export default AttentionBadge;
