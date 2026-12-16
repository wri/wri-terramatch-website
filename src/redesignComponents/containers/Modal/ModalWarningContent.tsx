import { Flex } from "@chakra-ui/react";
import { FC, PropsWithChildren } from "react";

import { WarningIcon } from "@/redesignComponents/foundations/Icons";

/**
 * Compact warning layout for confirmation modals: a small warning icon aligned with the first line of
 * left-aligned content. Pass one `Text` per paragraph as children.
 */
const ModalWarningContent: FC<PropsWithChildren> = ({ children }) => (
  <Flex px={4} gap={2} alignItems="flex-start">
    <WarningIcon boxSize={4} color="warning.500" mt={1} flexShrink={0} />
    <Flex direction="column" gap={3} flex={1}>
      {children}
    </Flex>
  </Flex>
);

export default ModalWarningContent;
