import { Box, Flex, Text } from "@chakra-ui/react";
import { FC } from "react";

export interface ValidationCheckLimitBarProps {
  value: number;
  maximum: number;
  maximumLabel: string;
}

/** Leaves some empty track after the larger number, so a value over the maximum doesn't look like a full bar. */
const SCALE_HEADROOM = 1.16;

const ValidationCheckLimitBar: FC<ValidationCheckLimitBarProps> = ({ value, maximum, maximumLabel }) => {
  const scale = Math.max(value, maximum) * SCALE_HEADROOM;
  const toPercentage = (amount: number) => (scale > 0 ? `${(amount / scale) * 100}%` : "0%");

  return (
    <Flex className="w-full flex-col gap-1.5">
      <Box className="relative h-2.5 w-full rounded-sm" bg="neutral.300" aria-hidden="true">
        <Box className="absolute left-0 top-0 h-full rounded-sm" bg="attention.2" width={toPercentage(value)} />
        <Box className="absolute -top-[0.1875rem] h-4 w-0.5" bg="neutral.900" left={toPercentage(maximum)} />
      </Box>
      <Flex className="items-center gap-1.5">
        <Box className="h-3 w-0.5 shrink-0" bg="neutral.900" aria-hidden="true" />
        <Text textStyle="200" color="neutral.700">
          {maximumLabel}
        </Text>
      </Flex>
    </Flex>
  );
};

export default ValidationCheckLimitBar;
