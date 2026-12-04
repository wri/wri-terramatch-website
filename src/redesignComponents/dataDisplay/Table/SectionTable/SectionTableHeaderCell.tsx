import { Flex, FlexProps, Text } from "@chakra-ui/react";
import { FC } from "react";

const SectionTableHeaderCell: FC<FlexProps> = ({ children, ...props }) => (
  <Flex align="center" paddingX={3} paddingY={2} bg="neutral.200" {...props}>
    <Text textStyle="300-bold" color="neutral.800">
      {children}
    </Text>
  </Flex>
);

export default SectionTableHeaderCell;
