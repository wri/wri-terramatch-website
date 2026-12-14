import { Flex, Text } from "@chakra-ui/react";
import { Password as WriPassword } from "@worldresources/wri-design-systems";
import type { ComponentProps } from "react";
import { FC } from "react";

type PasswordProps = ComponentProps<typeof WriPassword> & {
  /** Error message rendered below the input; the design system component has no error state of its own. */
  errorMessage?: string;
};

const Password: FC<PasswordProps> = ({ errorMessage, ...props }) => (
  <Flex direction="column" gap={1}>
    <WriPassword {...props} />
    {errorMessage != null && (
      <Text textStyle="300" color="error.900" role="alert">
        {errorMessage}
      </Text>
    )}
  </Flex>
);

export default Password;
