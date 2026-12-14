import { Box, Flex, Text } from "@chakra-ui/react";
import { FC } from "react";

// Decorative placeholder bar heights, matching the design's empty-chart silhouette.
const PLACEHOLDER_BAR_HEIGHTS = ["74%", "100%", "54%", "84%", "30%"];

const DEFAULT_PLACEHOLDER_MIN_HEIGHT = "7.5rem";

export type ChartEmptyStateProps = {
  message?: string;
  placeholderMinHeight?: string;
};

export const ChartEmptyState: FC<ChartEmptyStateProps> = ({
  message,
  placeholderMinHeight = DEFAULT_PLACEHOLDER_MIN_HEIGHT
}) => (
  <Flex direction="column" gap={3} flex={1}>
    {message != null && (
      <Text textStyle="400" color="neutral.900">
        {message}
      </Text>
    )}
    <Box position="relative" flex={1} minHeight={placeholderMinHeight} aria-hidden="true">
      <Flex position="absolute" inset={0} alignItems="flex-end" gap={4}>
        {PLACEHOLDER_BAR_HEIGHTS.map(height => (
          <Box key={height} flex={1} height={height} backgroundColor="neutral.200" />
        ))}
      </Flex>
    </Box>
  </Flex>
);

export default ChartEmptyState;
