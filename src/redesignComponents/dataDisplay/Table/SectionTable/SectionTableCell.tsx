import { Flex, FlexProps } from "@chakra-ui/react";
import { FC } from "react";

const SectionTableCell: FC<FlexProps> = props => (
  <Flex
    align="center"
    paddingX={4}
    paddingY={3}
    bg="neutral.100"
    borderBottomWidth="0.0625rem"
    borderColor="neutral.300"
    {...props}
  />
);

export default SectionTableCell;
