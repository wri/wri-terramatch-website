import { Flex, Text } from "@chakra-ui/react";
import { FC } from "react";
import { twMerge } from "tailwind-merge";

import { CheckApprovedIcon } from "@/redesignComponents/foundations/Icons";

export interface ValidationCheckSummaryProps {
  result: "passed" | "not-checked";
  title: string;
  description: string;
  className?: string;
}

const ValidationCheckSummary: FC<ValidationCheckSummaryProps> = ({ result, title, description, className }) => (
  <Flex
    className={twMerge("w-full items-start gap-2 rounded-md border border-solid px-3 py-2.5", className)}
    borderColor="neutral.300"
  >
    <CheckApprovedIcon
      boxSize={3.5}
      className="mt-0.5 shrink-0"
      color={result === "passed" ? "success.900" : "neutral.600"}
      aria-hidden="true"
    />
    <Flex className="min-w-0 flex-1 flex-col gap-0.5">
      <Text textStyle="300" color="neutral.900">
        {title}
      </Text>
      <Text textStyle="200" color="neutral.700">
        {description}
      </Text>
    </Flex>
  </Flex>
);

export default ValidationCheckSummary;
