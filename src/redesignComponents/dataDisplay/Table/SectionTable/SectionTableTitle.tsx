import { Flex, Text } from "@chakra-ui/react";
import { FC, PropsWithChildren } from "react";

const SectionTableTitle: FC<PropsWithChildren> = ({ children }) => (
  <Flex
    gridColumn="1 / -1"
    align="center"
    paddingX={3}
    paddingY={2.5}
    bg="primary.900"
    borderBottomWidth="0.0625rem"
    borderColor="primary.200"
  >
    <Text textStyle="400-bold" color="neutral.100">
      {children}
    </Text>
  </Flex>
);

export default SectionTableTitle;
